import React, { useState, useMemo } from 'react';
import type {
  EquipmentSlot,
  InventoryCategory,
  RarityId,
  RpgSaveState,
} from '../../types/rpg';
import { SKILLS_CATALOG, SKILL_CATEGORY_LABELS } from '../../rpg/skills';
import { EQUIPMENT_CATALOG, EQUIPMENT_SLOT_LABELS } from '../../rpg/equipment';
import {
  CONSUMABLES_CATALOG,
  MATERIALS_CATALOG,
  SPECIAL_ITEMS_CATALOG,
} from '../../rpg/items';
import { getRarityMeta, RARITY_ORDER } from '../../rpg/rarities';
import { soundEngine } from '../../audio/soundEngine';

interface InventoryPanelProps {
  save: RpgSaveState;
  onEquipSkill: (skillId: string, slotIndex: 0 | 1 | 2 | 3) => void;
  onEquipGear: (equipmentId: string, slot: EquipmentSlot) => void;
  onSelectBattleConsumable: (consumableId: string) => void;
}

const CATEGORY_TABS: Array<{ id: InventoryCategory; label: string }> = [
  { id: 'skills', label: 'Habilidades' },
  { id: 'armor', label: 'Armaduras' },
  { id: 'accessories', label: 'Accesorios' },
  { id: 'consumables', label: 'Consumibles' },
  { id: 'materials', label: 'Materiales' },
  { id: 'special', label: 'Especiales' },
];

type SortMode = 'rarity' | 'name' | 'quantity';

interface UnifiedInventoryRow {
  id: string;
  name: string;
  rarity: RarityId;
  quantity: number;
  subtitle: string;
  description: string;
  statsSummary?: string;
  equippedLabel?: string;
  actionKind?: 'skill' | 'armor' | 'accessory' | 'consumable';
  allowedSlots?: EquipmentSlot[];
}

export const InventoryPanel: React.FC<InventoryPanelProps> = ({
  save,
  onEquipSkill,
  onEquipGear,
  onSelectBattleConsumable,
}) => {
  const [category, setCategory] = useState<InventoryCategory>('skills');
  const [rarityFilter, setRarityFilter] = useState<RarityId | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortMode>('rarity');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const rows = useMemo((): UnifiedInventoryRow[] => {
    const out: UnifiedInventoryRow[] = [];

    if (category === 'skills') {
      for (const s of SKILLS_CATALOG) {
        const lvl = save.unlockedSkills[s.id];
        if (!lvl) continue;
        const eqIdx = save.equippedSkills.indexOf(s.id);
        out.push({
          id: s.id,
          name: `${s.name} (Nv.${lvl})`,
          rarity: s.rarity,
          quantity: 1,
          subtitle: SKILL_CATEGORY_LABELS[s.category],
          description: s.description,
          statsSummary: `Daño base ${s.baseDamage} · CD ${(s.cooldownMs / 1000).toFixed(1)}s`,
          equippedLabel: eqIdx !== -1 ? `Ranura ${eqIdx + 1}` : undefined,
          actionKind: 'skill',
        });
      }
    } else if (category === 'armor' || category === 'accessories') {
      for (const eq of EQUIPMENT_CATALOG) {
        const count = save.ownedEquipment[eq.id] ?? 0;
        if (count <= 0) continue;
        if (category === 'armor' && eq.category !== 'armor') continue;
        if (category === 'accessories' && eq.category !== 'accessory') continue;
        const equippedIn = (Object.keys(save.equippedGear) as EquipmentSlot[]).find(
          (slot) => save.equippedGear[slot] === eq.id
        );
        const statParts: string[] = [];
        if (eq.stats.maxHp) statParts.push(`+${eq.stats.maxHp} HP`);
        if (eq.stats.defense) statParts.push(`+${eq.stats.defense} DEF`);
        if (eq.stats.attack) statParts.push(`+${eq.stats.attack} ATQ`);
        if (eq.stats.magicPower) statParts.push(`+${eq.stats.magicPower} MAG`);
        if (eq.stats.speed) statParts.push(`+${eq.stats.speed} VEL`);
        if (eq.stats.critChance) statParts.push(`+${Math.round(eq.stats.critChance * 100)}% CRIT`);
        if (eq.stats.regenPerSec) statParts.push(`+${eq.stats.regenPerSec}/s REGEN`);

        out.push({
          id: eq.id,
          name: eq.name,
          rarity: eq.rarity,
          quantity: count,
          subtitle: eq.allowedSlots.map((s) => EQUIPMENT_SLOT_LABELS[s]).join(' / '),
          description: eq.passiveDesc ? `${eq.description} [Pasiva: ${eq.passiveDesc}]` : eq.description,
          statsSummary: statParts.join(' · '),
          equippedLabel: equippedIn ? EQUIPMENT_SLOT_LABELS[equippedIn] : undefined,
          actionKind: eq.category === 'accessory' ? 'accessory' : 'armor',
          allowedSlots: eq.allowedSlots,
        });
      }
    } else if (category === 'consumables') {
      for (const c of CONSUMABLES_CATALOG) {
        const qty = save.consumables[c.id] ?? 0;
        if (qty <= 0) continue;
        out.push({
          id: c.id,
          name: c.name,
          rarity: c.rarity,
          quantity: qty,
          subtitle: 'Consumible de combate',
          description: c.description,
          equippedLabel: save.equippedConsumableId === c.id ? 'Activo en combate' : undefined,
          actionKind: 'consumable',
        });
      }
    } else if (category === 'materials') {
      for (const m of MATERIALS_CATALOG) {
        const qty = save.materials[m.id] ?? 0;
        if (qty <= 0) continue;
        out.push({
          id: m.id,
          name: m.name,
          rarity: m.rarity,
          quantity: qty,
          subtitle: 'Material de mejora',
          description: m.description,
        });
      }
    } else if (category === 'special') {
      for (const sp of SPECIAL_ITEMS_CATALOG) {
        const qty = save.specialItems[sp.id] ?? 0;
        if (qty <= 0) continue;
        out.push({
          id: sp.id,
          name: sp.name,
          rarity: sp.rarity,
          quantity: qty,
          subtitle: 'Objeto especial',
          description: sp.passiveBonusText
            ? `${sp.description} (${sp.passiveBonusText})`
            : sp.description,
        });
      }
    }

    const q = search.trim().toLowerCase();
    return out
      .filter((r) => {
        if (rarityFilter !== 'all' && r.rarity !== rarityFilter) return false;
        if (q && !r.name.toLowerCase().includes(q) && !r.description.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'name') return a.name.localeCompare(b.name, 'es');
        if (sortBy === 'quantity') return b.quantity - a.quantity;
        return getRarityMeta(b.rarity).rankOrder - getRarityMeta(a.rarity).rankOrder;
      });
  }, [category, rarityFilter, sortBy, search, save]);

  const selectedRow = rows.find((r) => r.id === selectedId) ?? rows[0] ?? null;

  return (
    <div className="w-full max-w-[960px] mx-auto px-3 py-4 space-y-4 animate-panel-enter">
      <div className="rpg-panel pixel-corners p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-pixel text-xs text-[#f4f4f2]">INVENTARIO DEL CALCULISTA</h2>
          <div className="text-[11px] font-mono-rpg text-[#9a9aa2]">
            Fragmentos de habilidad: <strong className="text-[#c084fc]">{save.shards}</strong>
          </div>
        </div>

        {/* 6 Inventory Category Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {CATEGORY_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                soundEngine.playKeyPress();
                setCategory(t.id);
                setSelectedId(null);
              }}
              className={`rpg-btn text-[10px] px-3 py-1.5 ${
                category === t.id ? 'rpg-btn--selected' : ''
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Search, Filter & Sort */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar objeto..."
            className="rpg-input py-1.5 text-xs"
          />
          <select
            value={rarityFilter}
            onChange={(e) => setRarityFilter(e.target.value as RarityId | 'all')}
            className="rpg-input py-1.5 text-xs"
          >
            <option value="all">Todas las rarezas</option>
            {RARITY_ORDER.map((r) => (
              <option key={r} value={r}>
                {getRarityMeta(r).label}
              </option>
            ))}
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortMode)}
            className="rpg-input py-1.5 text-xs"
          >
            <option value="rarity">Ordenar: Rareza</option>
            <option value="name">Ordenar: Nombre</option>
            <option value="quantity">Ordenar: Cantidad</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4">
        <div className="rpg-panel p-4">
          {rows.length === 0 ? (
            <div className="p-6 text-center text-xs font-mono-rpg text-[#8e8e96] border border-[#24242c] bg-[#0a0a0c]">
              No hay objetos en esta categoría con los filtros actuales.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[400px] overflow-y-auto pr-1">
              {rows.map((item) => {
                const rMeta = getRarityMeta(item.rarity);
                const isSel = selectedRow?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playKeyPress();
                      setSelectedId(item.id);
                    }}
                    className="p-2.5 text-left border transition-colors cursor-pointer"
                    style={{
                      backgroundColor: isSel ? '#181822' : '#0a0a0c',
                      borderColor: isSel ? '#ffffff' : rMeta.borderColor,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="font-display text-[11px] truncate"
                        style={{ color: rMeta.color }}
                      >
                        {item.name}
                      </span>
                      <span className="font-mono-rpg text-[10px] text-[#f4f4f2] shrink-0">
                        ×{item.quantity}
                      </span>
                    </div>
                    <div className="text-[10px] font-mono-rpg text-[#8e8e96] flex justify-between mt-0.5">
                      <span>{rMeta.label} · {item.subtitle}</span>
                      {item.equippedLabel && (
                        <span className="text-[#4ade80]">{item.equippedLabel}</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Item Inspector */}
        <div className="rpg-panel p-4 space-y-3">
          {selectedRow ? (
            <>
              <div>
                <div
                  className="font-pixel text-xs"
                  style={{ color: getRarityMeta(selectedRow.rarity).color }}
                >
                  {selectedRow.name}
                </div>
                <div className="text-[10px] font-display text-[#9a9aa2] mt-1">
                  {getRarityMeta(selectedRow.rarity).label.toUpperCase()} · {selectedRow.subtitle} · Cantidad: ×{selectedRow.quantity}
                </div>
              </div>

              <p className="text-xs font-mono-rpg text-[#d4d4dc] leading-relaxed">
                {selectedRow.description}
              </p>

              {selectedRow.statsSummary && (
                <div className="p-2.5 bg-[#0a0a0c] border border-[#26262c] text-[11px] font-mono-rpg text-[#f4f4f2]">
                  {selectedRow.statsSummary}
                </div>
              )}

              {selectedRow.actionKind === 'skill' && (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-display text-[#9a9aa2]">
                    EQUIPAR EN RANURA DE COMBATE:
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {([0, 1, 2, 3] as const).map((slotIdx) => (
                      <button
                        key={slotIdx}
                        type="button"
                        onClick={() => {
                          soundEngine.playOperatorPress();
                          onEquipSkill(selectedRow.id, slotIdx);
                        }}
                        className="rpg-btn py-1.5 text-[10px]"
                      >
                        R{slotIdx + 1}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {(selectedRow.actionKind === 'armor' || selectedRow.actionKind === 'accessory') &&
                selectedRow.allowedSlots && (
                  <div className="flex flex-wrap gap-2">
                    {selectedRow.allowedSlots.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => {
                          soundEngine.playOperatorPress();
                          onEquipGear(selectedRow.id, slot);
                        }}
                        className="rpg-btn rpg-btn--primary flex-1 py-2 text-[10px]"
                      >
                        EQUIPAR ({EQUIPMENT_SLOT_LABELS[slot].toUpperCase()})
                      </button>
                    ))}
                  </div>
                )}

              {selectedRow.actionKind === 'consumable' && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playOperatorPress();
                    onSelectBattleConsumable(selectedRow.id);
                  }}
                  className="rpg-btn rpg-btn--primary w-full py-2 text-[10px]"
                >
                  {save.equippedConsumableId === selectedRow.id
                    ? 'EQUIPADO PARA COMBATE'
                    : 'ASIGNAR A ACCESO RÁPIDO'}
                </button>
              )}
            </>
          ) : (
            <div className="text-xs font-mono-rpg text-[#8e8e96]">
              Selecciona un objeto para consultar detalles, rareza y estadísticas.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
