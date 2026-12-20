import React from 'react';
import type { CharacterAttributes, RpgSaveState } from '../../types/rpg';
import { computePlayerCombatStats, getXpForNextCharLevel } from '../../rpg/stats';
import { getEquipmentById } from '../../rpg/equipment';
import { CharacterSpritePreview } from './CharacterSpritePreview';
import { soundEngine } from '../../audio/soundEngine';

interface CharacterPanelProps {
  username: string;
  save: RpgSaveState;
  onAllocateAttribute: (attr: keyof CharacterAttributes) => void;
  onGoToEquipment: () => void;
  onGoToSkills: () => void;
}

const ATTRIBUTE_ROWS: Array<{
  key: keyof CharacterAttributes;
  label: string;
  bonusDesc: string;
}> = [
  { key: 'vitality', label: 'Vitalidad', bonusDesc: '+4 HP Máx · +0.12 Regen/s' },
  { key: 'strength', label: 'Fuerza', bonusDesc: '+2.5 Daño Físico' },
  { key: 'intellect', label: 'Intelecto', bonusDesc: '+2.5 Magia · +1.5% Celeridad CD' },
  { key: 'agility', label: 'Agilidad', bonusDesc: '+6 Velocidad · +1.2% Crítico' },
  { key: 'resilience', label: 'Resistencia', bonusDesc: '+1.5 Defensa' },
];

export const CharacterPanel: React.FC<CharacterPanelProps> = ({
  username,
  save,
  onAllocateAttribute,
  onGoToEquipment,
  onGoToSkills,
}) => {
  const { stats, passives, buildLabel } = computePlayerCombatStats(save);
  const xpNeeded = getXpForNextCharLevel(save.charLevel);
  const xpPct = Math.min(100, Math.round((save.charXp / Math.max(1, xpNeeded)) * 100));

  const activePassives = Object.values(save.equippedGear)
    .map((id) => getEquipmentById(id))
    .filter((eq): eq is NonNullable<typeof eq> => Boolean(eq && eq.passiveId && eq.passiveId !== 'none'));

  return (
    <div className="w-full max-w-[920px] mx-auto px-3 py-4 space-y-4 animate-panel-enter">
      <div className="rpg-panel pixel-corners p-4 sm:p-5 grid grid-cols-1 md:grid-cols-[240px_1fr] gap-5">
        {/* Left: Live Character Sprite & Build Identity */}
        <div className="flex flex-col items-center text-center space-y-3 border-b md:border-b-0 md:border-r border-[#26262e] pb-4 md:pb-0 md:pr-4">
          <CharacterSpritePreview
            equippedGear={save.equippedGear}
            visibleGear={save.visibleGear}
            size={144}
          />
          <div>
            <div className="font-pixel text-xs text-[#f4f4f2]">{username}</div>
            <div className="mt-1 inline-block px-2 py-0.5 border border-[#4a4a55] bg-[#141418] font-display text-[10px] text-[#38bdf8]">
              {buildLabel}
            </div>
          </div>

          <div className="w-full space-y-1 text-left">
            <div className="flex justify-between text-[10px] font-mono-rpg">
              <span className="text-[#fde047] font-semibold">NV.{save.charLevel}</span>
              <span className="text-[#9a9aa2]">
                {save.charXp} / {xpNeeded} XP
              </span>
            </div>
            <div className="w-full h-2 bg-[#121216] border border-[#2c2c34]">
              <div className="h-full bg-[#38bdf8]" style={{ width: `${xpPct}%` }} />
            </div>
          </div>

          <div className="flex gap-2 w-full">
            <button
              type="button"
              onClick={() => {
                soundEngine.playKeyPress();
                onGoToEquipment();
              }}
              className="rpg-btn flex-1 text-[10px] py-2"
            >
              EQUIPAR
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playKeyPress();
                onGoToSkills();
              }}
              className="rpg-btn flex-1 text-[10px] py-2"
            >
              SKILLS
            </button>
          </div>
        </div>

        {/* Right: Computed Combat Stats + Attribute Points Allocator */}
        <div className="space-y-4">
          <div>
            <h2 className="font-pixel text-xs text-[#f4f4f2] mb-2.5">
              ESTADÍSTICAS DE COMBATE
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono-rpg">
              <div className="p-2.5 bg-[#0a0a0c] border border-[#26262c]">
                <div className="text-[10px] text-[#9a9aa2]">VIDA MÁXIMA</div>
                <div className="font-pixel text-xs text-[#c82832] mt-1">{stats.maxHp} HP</div>
              </div>
              <div className="p-2.5 bg-[#0a0a0c] border border-[#26262c]">
                <div className="text-[10px] text-[#9a9aa2]">ATAQUE FÍSICO</div>
                <div className="font-pixel text-xs text-[#f4f4f2] mt-1">{stats.attack}</div>
              </div>
              <div className="p-2.5 bg-[#0a0a0c] border border-[#26262c]">
                <div className="text-[10px] text-[#9a9aa2]">PODER MÁGICO</div>
                <div className="font-pixel text-xs text-[#c084fc] mt-1">{stats.magicPower}</div>
              </div>
              <div className="p-2.5 bg-[#0a0a0c] border border-[#26262c]">
                <div className="text-[10px] text-[#9a9aa2]">DEFENSA</div>
                <div className="font-pixel text-xs text-[#38bdf8] mt-1">{stats.defense}</div>
              </div>
              <div className="p-2.5 bg-[#0a0a0c] border border-[#26262c]">
                <div className="text-[10px] text-[#9a9aa2]">VELOCIDAD</div>
                <div className="font-pixel text-xs text-[#4ade80] mt-1">{stats.speed}</div>
              </div>
              <div className="p-2.5 bg-[#0a0a0c] border border-[#26262c]">
                <div className="text-[10px] text-[#9a9aa2]">CRÍTICO</div>
                <div className="font-pixel text-xs text-[#f59e0b] mt-1">
                  {Math.round(stats.critChance * 100)}% (×{stats.critDamage})
                </div>
              </div>
              <div className="p-2.5 bg-[#0a0a0c] border border-[#26262c]">
                <div className="text-[10px] text-[#9a9aa2]">REGENERACIÓN</div>
                <div className="font-pixel text-xs text-[#4ade80] mt-1">
                  {stats.regenPerSec}/s
                </div>
              </div>
              <div className="p-2.5 bg-[#0a0a0c] border border-[#26262c]">
                <div className="text-[10px] text-[#9a9aa2]">CELERIDAD CD</div>
                <div className="font-pixel text-xs text-[#38bdf8] mt-1">
                  -{Math.round(stats.cooldownHaste * 100)}%
                </div>
              </div>
            </div>
          </div>

          {/* Attribute Allocation */}
          <div className="p-3.5 bg-[#0a0a0c] border border-[#26262c] space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xs text-[#f4f4f2]">ATRIBUTOS DEL CALCULISTA</h3>
              <span className="font-mono-rpg text-xs text-[#fde047]">
                Disponibles: <strong>{save.attributePoints}</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {ATTRIBUTE_ROWS.map((row) => (
                <div
                  key={row.key}
                  className="flex items-center justify-between gap-2 px-3 py-2 bg-[#111115] border border-[#25252d]"
                >
                  <div className="min-w-0">
                    <div className="font-display text-[11px] text-[#f4f4f2]">
                      {row.label}: <span className="text-[#fde047]">{save.attributes[row.key]}</span>
                    </div>
                    <div className="font-mono-rpg text-[10px] text-[#8e8e96]">{row.bonusDesc}</div>
                  </div>
                  <button
                    type="button"
                    disabled={save.attributePoints <= 0}
                    onClick={() => {
                      soundEngine.playOperatorPress();
                      onAllocateAttribute(row.key);
                    }}
                    className="rpg-btn px-2.5 py-1 text-xs shrink-0"
                  >
                    +1
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Active Passives */}
          {passives.length > 0 && (
            <div className="p-3 bg-[#0a0a0c] border border-[#26262c] space-y-1.5">
              <div className="font-display text-[11px] text-[#f59e0b]">
                PASIVAS DE EQUIPAMIENTO ACTIVAS
              </div>
              {activePassives.map((eq) => (
                <div key={eq.id} className="text-[11px] font-mono-rpg text-[#d4d4dc]">
                  <strong className="text-[#f4f4f2]">{eq.passiveName}:</strong> {eq.passiveDesc}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
