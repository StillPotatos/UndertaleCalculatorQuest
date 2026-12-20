import React, { useState } from 'react';
import type { RarityId, RpgSaveState, SkillCategory } from '../../types/rpg';
import {
  SKILLS_CATALOG,
  SKILL_CATEGORY_LABELS,
  getScaledSkillValues,
  getSkillById,
} from '../../rpg/skills';
import { getRarityMeta, RARITY_ORDER } from '../../rpg/rarities';
import { getSkillUpgradeCost } from '../../rpg/stats';
import { MATERIALS_BY_ID } from '../../rpg/items';
import { soundEngine } from '../../audio/soundEngine';

interface SkillsPanelProps {
  save: RpgSaveState;
  onEquipSkill: (skillId: string, slotIndex: 0 | 1 | 2 | 3) => void;
  onUnequipSlot: (slotIndex: 0 | 1 | 2 | 3) => void;
  onUpgradeSkill: (skillId: string) => void;
}

export const SkillsPanel: React.FC<SkillsPanelProps> = ({
  save,
  onEquipSkill,
  onUnequipSlot,
  onUpgradeSkill,
}) => {
  const [selectedSkillId, setSelectedSkillId] = useState<string>(
    save.equippedSkills[0] ?? 'binary_slash'
  );
  const [filterCat, setFilterCat] = useState<SkillCategory | 'all'>('all');
  const [filterRarity, setFilterRarity] = useState<RarityId | 'all'>('all');
  const [showLocked, setShowLocked] = useState(true);

  const filteredSkills = SKILLS_CATALOG.filter((s) => {
    const unlocked = Boolean(save.unlockedSkills[s.id]);
    if (!showLocked && !unlocked) return false;
    if (filterCat !== 'all' && s.category !== filterCat) return false;
    if (filterRarity !== 'all' && s.rarity !== filterRarity) return false;
    return true;
  }).sort((a, b) => {
    const aUn = save.unlockedSkills[a.id] ? 1 : 0;
    const bUn = save.unlockedSkills[b.id] ? 1 : 0;
    if (aUn !== bUn) return bUn - aUn;
    return getRarityMeta(b.rarity).rankOrder - getRarityMeta(a.rarity).rankOrder;
  });

  const selectedSkill = getSkillById(selectedSkillId) ?? SKILLS_CATALOG[0];
  const selectedLevel = save.unlockedSkills[selectedSkill.id] ?? 0;
  const isUnlocked = selectedLevel > 0;
  const scaled = getScaledSkillValues(selectedSkill, Math.max(1, selectedLevel));
  const upgCost = getSkillUpgradeCost(Math.max(1, selectedLevel));
  const rarityMeta = getRarityMeta(selectedSkill.rarity);
  const matOwned = save.materials[upgCost.materialId] ?? 0;
  const canUpgrade =
    isUnlocked &&
    upgCost.canUpgrade &&
    save.shards >= upgCost.shardsCost &&
    matOwned >= upgCost.materialQty;

  return (
    <div className="w-full max-w-[960px] mx-auto px-3 py-4 space-y-4 animate-panel-enter">
      {/* 4 Active Equipped Slots */}
      <div className="rpg-panel pixel-corners p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="font-pixel text-xs text-[#f4f4f2]">
            RANURAS ACTIVAS EN COMBATE (MÁX. 4)
          </h2>
          <span className="font-mono-rpg text-[11px] text-[#9a9aa2]">
            Desbloqueadas: {Object.keys(save.unlockedSkills).length}/{SKILLS_CATALOG.length} · Fragmentos:{' '}
            <strong className="text-[#c084fc]">{save.shards}</strong>
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {save.equippedSkills.map((sid, idx) => {
            const skill = getSkillById(sid);
            const rMeta = skill ? getRarityMeta(skill.rarity) : null;
            const lvl = sid ? save.unlockedSkills[sid] ?? 1 : 0;

            return (
              <div
                key={idx}
                className="p-2.5 bg-[#0a0a0c] border flex flex-col justify-between min-h-[84px]"
                style={{ borderColor: rMeta?.borderColor ?? '#2c2c34' }}
              >
                <div className="flex items-center justify-between text-[9px] font-display text-[#8e8e96]">
                  <span>RANURA {idx + 1}</span>
                  {skill && <span style={{ color: rMeta?.color }}>NV.{lvl}</span>}
                </div>

                {skill ? (
                  <>
                    <div
                      onClick={() => setSelectedSkillId(skill.id)}
                      className="flex items-center gap-2 my-1 cursor-pointer"
                    >
                      <span className="text-lg" style={{ color: skill.accentColor }}>
                        {skill.glyph}
                      </span>
                      <div className="min-w-0">
                        <div className="font-display text-[11px] text-[#f4f4f2] truncate">
                          {skill.name}
                        </div>
                        <div className="font-mono-rpg text-[9px] text-[#8e8e96]">
                          {SKILL_CATEGORY_LABELS[skill.category]}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playKeyPress();
                        onUnequipSlot(idx as 0 | 1 | 2 | 3);
                      }}
                      className="text-[9px] font-display text-[#9a9aa2] hover:text-[#c82832] text-left cursor-pointer"
                    >
                      DESEQUIPAR
                    </button>
                  </>
                ) : (
                  <div className="text-[10px] font-mono-rpg text-[#5e5e66] my-auto">
                    Ranura vacía
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Collection + Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-4">
        <div className="rpg-panel p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2 justify-between">
            <h3 className="font-display text-xs text-[#f4f4f2]">COLECCIÓN DE HABILIDADES</h3>
            <label className="flex items-center gap-1.5 text-[10px] font-mono-rpg text-[#9a9aa2] cursor-pointer">
              <input
                type="checkbox"
                checked={showLocked}
                onChange={(e) => setShowLocked(e.target.checked)}
                className="accent-[#f4f4f2]"
              />
              Mostrar bloqueadas
            </label>
          </div>

          <div className="flex flex-wrap gap-2 text-[10px] font-mono-rpg">
            <select
              value={filterCat}
              onChange={(e) => setFilterCat(e.target.value as SkillCategory | 'all')}
              className="rpg-input py-1 px-2 w-auto text-[11px]"
            >
              <option value="all">Todas las categorías</option>
              {(Object.keys(SKILL_CATEGORY_LABELS) as SkillCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {SKILL_CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>

            <select
              value={filterRarity}
              onChange={(e) => setFilterRarity(e.target.value as RarityId | 'all')}
              className="rpg-input py-1 px-2 w-auto text-[11px]"
            >
              <option value="all">Todas las rarezas</option>
              {RARITY_ORDER.map((r) => (
                <option key={r} value={r}>
                  {getRarityMeta(r).label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[420px] overflow-y-auto pr-1">
            {filteredSkills.map((skill) => {
              const unlockedLvl = save.unlockedSkills[skill.id] ?? 0;
              const rMeta = getRarityMeta(skill.rarity);
              const equippedIdx = save.equippedSkills.indexOf(skill.id);
              const isSelected = selectedSkill.id === skill.id;

              return (
                <button
                  key={skill.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playKeyPress();
                    setSelectedSkillId(skill.id);
                  }}
                  className={`p-2.5 text-left border transition-all cursor-pointer ${
                    unlockedLvl === 0 ? 'opacity-50' : ''
                  }`}
                  style={{
                    backgroundColor: isSelected ? '#191922' : '#0b0b0f',
                    borderColor: isSelected ? '#ffffff' : rMeta.borderColor,
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-lg shrink-0" style={{ color: skill.accentColor }}>
                        {skill.glyph}
                      </span>
                      <div className="min-w-0">
                        <div className="font-display text-[11px] text-[#f4f4f2] truncate">
                          {skill.name}
                        </div>
                        <div className="text-[9px] font-mono-rpg" style={{ color: rMeta.color }}>
                          {rMeta.label} · {SKILL_CATEGORY_LABELS[skill.category]}
                        </div>
                      </div>
                    </div>

                    {unlockedLvl > 0 ? (
                      <span className="px-1.5 py-0.5 bg-[#15151c] border border-[#3a3a44] font-pixel text-[8px] text-[#f4f4f2] shrink-0">
                        NV.{unlockedLvl}
                      </span>
                    ) : (
                      <span className="text-[9px] font-display text-[#6b6b74] shrink-0">BLOQ</span>
                    )}
                  </div>
                  {equippedIdx !== -1 && (
                    <div className="mt-1 text-[9px] font-display text-[#4ade80]">
                      ★ EQUIPADA EN RANURA {equippedIdx + 1}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Detail / Equip / Upgrade Panel */}
        <div
          className="rpg-panel p-4 space-y-3 border"
          style={{ borderColor: rarityMeta.borderColor }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 flex items-center justify-center border text-2xl shrink-0"
              style={{
                borderColor: rarityMeta.borderColor,
                backgroundColor: rarityMeta.bgColor,
                color: selectedSkill.accentColor,
              }}
            >
              {selectedSkill.glyph}
            </div>
            <div className="min-w-0">
              <div className="font-pixel text-xs text-[#f4f4f2]">{selectedSkill.name}</div>
              <div className="text-[10px] font-display mt-0.5" style={{ color: rarityMeta.color }}>
                {rarityMeta.label.toUpperCase()} · {SKILL_CATEGORY_LABELS[selectedSkill.category]}
              </div>
            </div>
          </div>

          <p className="text-xs font-mono-rpg text-[#c8c8d0] leading-relaxed">
            {selectedSkill.description}
          </p>

          <div className="p-2.5 bg-[#0a0a0c] border border-[#26262c] space-y-1 text-[11px] font-mono-rpg">
            {scaled.damage > 0 && (
              <div className="flex justify-between">
                <span className="text-[#9a9aa2]">Daño base:</span>
                <span className="text-[#f4f4f2]">{scaled.damage}</span>
              </div>
            )}
            {scaled.heal > 0 && (
              <div className="flex justify-between">
                <span className="text-[#9a9aa2]">Curación:</span>
                <span className="text-[#4ade80]">+{scaled.heal} HP</span>
              </div>
            )}
            {scaled.shield > 0 && (
              <div className="flex justify-between">
                <span className="text-[#9a9aa2]">Escudo:</span>
                <span className="text-[#38bdf8]">+{scaled.shield}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#9a9aa2]">Cooldown:</span>
              <span className="text-[#f4f4f2]">{(scaled.cooldownMs / 1000).toFixed(2)}s</span>
            </div>
            {selectedSkill.statusEffect && (
              <div className="flex justify-between">
                <span className="text-[#9a9aa2]">Efecto especial:</span>
                <span className="text-[#fb923c]">
                  {selectedSkill.statusEffect.type.toUpperCase()} ({scaled.statusPotency}/tick)
                </span>
              </div>
            )}
            <div className="pt-1 border-t border-[#1e1e24] text-[10px] text-[#9a9aa2]">
              <div>• Nv.3: {selectedSkill.lv3BonusDesc}</div>
              <div>• Nv.5: {selectedSkill.lv5BonusDesc}</div>
            </div>
          </div>

          {isUnlocked ? (
            <>
              <div className="space-y-1.5">
                <div className="font-display text-[10px] text-[#9a9aa2]">
                  EQUIPAR EN RANURA:
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {([0, 1, 2, 3] as const).map((slotIdx) => {
                    const activeInSlot = save.equippedSkills[slotIdx] === selectedSkill.id;
                    return (
                      <button
                        key={slotIdx}
                        type="button"
                        onClick={() => {
                          soundEngine.playOperatorPress();
                          onEquipSkill(selectedSkill.id, slotIdx);
                        }}
                        className={`rpg-btn py-1.5 text-[10px] ${
                          activeInSlot ? 'rpg-btn--selected' : ''
                        }`}
                      >
                        R{slotIdx + 1}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 border-t border-[#24242c] space-y-2">
                <div className="flex justify-between text-[11px] font-mono-rpg">
                  <span className="text-[#f4f4f2]">MEJORA DE HABILIDAD</span>
                  <span className="text-[#fde047]">NV.{selectedLevel} / 5</span>
                </div>

                {upgCost.canUpgrade ? (
                  <>
                    <div className="text-[10px] font-mono-rpg text-[#9a9aa2] space-y-0.5">
                      <div>
                        Fragmentos: <strong className={save.shards >= upgCost.shardsCost ? 'text-[#4ade80]' : 'text-[#c82832]'}>{save.shards}/{upgCost.shardsCost}</strong>
                      </div>
                      <div>
                        Material ({MATERIALS_BY_ID[upgCost.materialId]?.name}):{' '}
                        <strong className={matOwned >= upgCost.materialQty ? 'text-[#4ade80]' : 'text-[#c82832]'}>
                          {matOwned}/{upgCost.materialQty}
                        </strong>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!canUpgrade}
                      onClick={() => {
                        soundEngine.playEqualsResult();
                        onUpgradeSkill(selectedSkill.id);
                      }}
                      className="rpg-btn rpg-btn--primary w-full py-2 text-xs"
                    >
                      MEJORAR A NV.{selectedLevel + 1}
                    </button>
                  </>
                ) : (
                  <div className="text-[11px] font-display text-[#fde047]">
                    ★ NIVEL MÁXIMO ALCANZADO
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="p-2.5 border border-[#3a3a44] bg-[#0a0a0c] text-[11px] font-mono-rpg text-[#9a9aa2]">
              Habilidad bloqueada. Consíguela en la sección <strong className="text-[#f4f4f2]">INVOCACIONES</strong> de la tienda.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
