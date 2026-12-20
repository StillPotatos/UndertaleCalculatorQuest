import React, { useState } from 'react';
import type {
  EquipmentDefinition,
  EquipmentSlot,
  RpgSaveState,
  VisualVisibilityPrefs,
} from '../../types/rpg';
import {
  EQUIPMENT_CATALOG,
  EQUIPMENT_SLOT_LABELS,
  getEquipmentById,
} from '../../rpg/equipment';
import { getRarityMeta } from '../../rpg/rarities';
import { CharacterSpritePreview } from './CharacterSpritePreview';
import { soundEngine } from '../../audio/soundEngine';

interface EquipmentPanelProps {
  save: RpgSaveState;
  onEquipGear: (equipmentId: string, slot: EquipmentSlot) => void;
  onUnequipSlot: (slot: EquipmentSlot) => void;
  onToggleVisual: (key: keyof VisualVisibilityPrefs) => void;
}

const SLOTS_ORDER: EquipmentSlot[] = [
  'helmet',
  'chest',
  'gloves',
  'boots',
  'accessory1',
  'accessory2',
];

function formatStatBadges(eq: EquipmentDefinition): string[] {
  const out: string[] = [];
  if (eq.stats.maxHp) out.push(`+${eq.stats.maxHp} HP`);
  if (eq.stats.defense) out.push(`+${eq.stats.defense} DEF`);
  if (eq.stats.attack) out.push(`+${eq.stats.attack} ATQ`);
  if (eq.stats.magicPower) out.push(`+${eq.stats.magicPower} MAG`);
  if (eq.stats.speed) out.push(`+${eq.stats.speed} VEL`);
  if (eq.stats.critChance) out.push(`+${Math.round(eq.stats.critChance * 100)}% CRIT`);
  if (eq.stats.critDamage) out.push(`+${Math.round(eq.stats.critDamage * 100)}% DMG.CRIT`);
  if (eq.stats.regenPerSec) out.push(`+${eq.stats.regenPerSec}/s REGEN`);
  if (eq.stats.cooldownHaste) out.push(`-${Math.round(eq.stats.cooldownHaste * 100)}% CD`);
  return out;
}

function getStatDeltaLines(
  candidate: EquipmentDefinition,
  current: EquipmentDefinition | null
): Array<{ label: string; delta: number; suffix?: string }> {
  const fields: Array<{ key: keyof EquipmentDefinition['stats']; label: string; pct?: boolean }> = [
    { key: 'maxHp', label: 'HP' },
    { key: 'defense', label: 'DEF' },
    { key: 'attack', label: 'ATQ' },
    { key: 'magicPower', label: 'MAG' },
    { key: 'speed', label: 'VEL' },
    { key: 'critChance', label: 'CRIT', pct: true },
    { key: 'regenPerSec', label: 'REGEN' },
    { key: 'cooldownHaste', label: 'CD%', pct: true },
  ];

  const diffs: Array<{ label: string; delta: number; suffix?: string }> = [];
  for (const f of fields) {
    const a = Number(candidate.stats[f.key] ?? 0);
    const b = Number(current?.stats[f.key] ?? 0);
    const d = f.pct ? Math.round((a - b) * 100) : Number((a - b).toFixed(2));
    if (d !== 0) {
      diffs.push({ label: f.label, delta: d, suffix: f.pct ? '%' : '' });
    }
  }
  return diffs;
}

export const EquipmentPanel: React.FC<EquipmentPanelProps> = ({
  save,
  onEquipGear,
  onUnequipSlot,
  onToggleVisual,
}) => {
  const [activeSlot, setActiveSlot] = useState<EquipmentSlot>('helmet');

  const currentEquipped = getEquipmentById(save.equippedGear[activeSlot]);
  const ownedCandidates = EQUIPMENT_CATALOG.filter(
    (eq) => eq.allowedSlots.includes(activeSlot) && (save.ownedEquipment[eq.id] ?? 0) > 0
  ).sort((a, b) => getRarityMeta(b.rarity).rankOrder - getRarityMeta(a.rarity).rankOrder);

  const visKeyForSlot = (slot: EquipmentSlot): keyof VisualVisibilityPrefs =>
    slot === 'accessory1' || slot === 'accessory2' ? 'accessories' : slot;

  return (
    <div className="w-full max-w-[960px] mx-auto px-3 py-4 space-y-4 animate-panel-enter">
      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-4">
        {/* Left: Live Visual Character Preview & Visual Piece Toggles */}
        <div className="rpg-panel pixel-corners p-4 flex flex-col items-center space-y-3">
          <h2 className="font-pixel text-xs text-[#f4f4f2]">APARIENCIA Y PIEZAS</h2>
          <CharacterSpritePreview
            equippedGear={save.equippedGear}
            visibleGear={save.visibleGear}
            size={156}
          />
          <p className="text-[10px] font-mono-rpg text-[#8e8e96] text-center">
            Oculta visualmente cualquier pieza sin perder sus estadísticas ni pasivas.
          </p>

          <div className="w-full space-y-1.5 text-[11px] font-mono-rpg">
            {(
              [
                ['helmet', 'Mostrar Casco'],
                ['chest', 'Mostrar Armadura'],
                ['gloves', 'Mostrar Guantes'],
                ['boots', 'Mostrar Botas'],
                ['accessories', 'Mostrar Accesorios / Aura'],
              ] as Array<[keyof VisualVisibilityPrefs, string]>
            ).map(([k, label]) => (
              <label
                key={k}
                className="flex items-center justify-between px-2.5 py-1.5 bg-[#0a0a0c] border border-[#26262c] cursor-pointer"
              >
                <span className="text-[#d4d4dc]">{label}</span>
                <input
                  type="checkbox"
                  checked={save.visibleGear[k]}
                  onChange={() => {
                    soundEngine.playKeyPress();
                    onToggleVisual(k);
                  }}
                  className="accent-[#f4f4f2]"
                />
              </label>
            ))}
          </div>
        </div>

        {/* Right: 6 Equipment Slots + Candidate Picker with Comparison */}
        <div className="space-y-4">
          <div className="rpg-panel p-4">
            <h3 className="font-display text-xs text-[#f4f4f2] mb-2.5">
              RANURAS DE EQUIPAMIENTO (6 PIEZAS)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {SLOTS_ORDER.map((slot) => {
                const eq = getEquipmentById(save.equippedGear[slot]);
                const rMeta = eq ? getRarityMeta(eq.rarity) : null;
                const isSel = activeSlot === slot;
                const isHiddenVis = !save.visibleGear[visKeyForSlot(slot)];

                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => {
                      soundEngine.playKeyPress();
                      setActiveSlot(slot);
                    }}
                    className="p-2.5 text-left border transition-colors cursor-pointer"
                    style={{
                      backgroundColor: isSel ? '#181820' : '#0a0a0c',
                      borderColor: isSel ? '#ffffff' : rMeta?.borderColor ?? '#282832',
                    }}
                  >
                    <div className="flex items-center justify-between text-[9px] font-display text-[#8e8e96]">
                      <span>{EQUIPMENT_SLOT_LABELS[slot].toUpperCase()}</span>
                      {eq && isHiddenVis && <span className="text-[#fb923c]">OCULTO</span>}
                    </div>
                    {eq ? (
                      <>
                        <div
                          className="font-display text-[11px] truncate mt-1"
                          style={{ color: rMeta?.color }}
                        >
                          {eq.name}
                        </div>
                        <div className="text-[9px] font-mono-rpg text-[#9a9aa2] truncate">
                          {formatStatBadges(eq).slice(0, 2).join(' · ')}
                        </div>
                      </>
                    ) : (
                      <div className="text-[10px] font-mono-rpg text-[#5e5e66] mt-1">
                        — Vacío —
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rpg-panel p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xs text-[#f4f4f2]">
                {EQUIPMENT_SLOT_LABELS[activeSlot].toUpperCase()} DISPONIBLES
              </h3>
              {currentEquipped && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playKeyPress();
                    onUnequipSlot(activeSlot);
                  }}
                  className="rpg-btn text-[10px] px-2.5 py-1 border-[#c82832] text-[#c82832]"
                >
                  DESEQUIPAR ACTUAL
                </button>
              )}
            </div>

            {ownedCandidates.length === 0 ? (
              <div className="p-4 bg-[#0a0a0c] border border-[#24242c] text-xs font-mono-rpg text-[#8e8e96]">
                No tienes piezas para esta ranura todavía. Consíguelas en{' '}
                <strong className="text-[#f4f4f2]">INVOCACIONES</strong>.
              </div>
            ) : (
              <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                {ownedCandidates.map((eq) => {
                  const rMeta = getRarityMeta(eq.rarity);
                  const isEquippedHere = save.equippedGear[activeSlot] === eq.id;
                  const diffs = isEquippedHere ? [] : getStatDeltaLines(eq, currentEquipped);

                  return (
                    <div
                      key={eq.id}
                      className="p-3 bg-[#0a0a0c] border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      style={{ borderColor: isEquippedHere ? '#ffffff' : rMeta.borderColor }}
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-display text-xs" style={{ color: rMeta.color }}>
                            {eq.name}
                          </span>
                          <span className="px-1.5 py-0.5 text-[9px] font-display border border-[#32323c] text-[#9a9aa2]">
                            {rMeta.label}
                          </span>
                          {isEquippedHere && (
                            <span className="text-[9px] font-display text-[#4ade80]">EQUIPADO</span>
                          )}
                        </div>
                        <div className="text-[10px] font-mono-rpg text-[#b8b8c2]">
                          {formatStatBadges(eq).join(' · ')}
                        </div>
                        {eq.passiveName && (
                          <div className="text-[10px] font-mono-rpg text-[#f59e0b]">
                            ★ {eq.passiveName}: {eq.passiveDesc}
                          </div>
                        )}
                        {diffs.length > 0 && (
                          <div className="flex flex-wrap gap-2 text-[10px] font-mono-rpg">
                            {diffs.map((d) => (
                              <span
                                key={d.label}
                                className={d.delta > 0 ? 'text-[#4ade80]' : 'text-[#c82832]'}
                              >
                                {d.delta > 0 ? `+${d.delta}` : d.delta}
                                {d.suffix ?? ''} {d.label}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={isEquippedHere}
                        onClick={() => {
                          soundEngine.playOperatorPress();
                          onEquipGear(eq.id, activeSlot);
                        }}
                        className="rpg-btn rpg-btn--primary px-3 py-1.5 text-[10px] shrink-0"
                      >
                        {isEquippedHere ? 'ACTIVO' : 'EQUIPAR'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
