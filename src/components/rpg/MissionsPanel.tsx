import React, { useState } from 'react';
import type { MissionPeriod, RpgSaveState } from '../../types/rpg';
import {
  DAILY_MISSIONS,
  MILESTONE_MISSIONS,
  WEEKLY_MISSIONS,
  type MissionDefinition,
} from '../../rpg/missions';
import { MATERIALS_BY_ID, CONSUMABLES_BY_ID } from '../../rpg/items';
import { soundEngine } from '../../audio/soundEngine';

interface MissionsPanelProps {
  save: RpgSaveState;
  onClaimMission: (missionId: string) => void;
}

export const MissionsPanel: React.FC<MissionsPanelProps> = ({ save, onClaimMission }) => {
  const [period, setPeriod] = useState<MissionPeriod>('daily');

  const list: readonly MissionDefinition[] =
    period === 'daily'
      ? DAILY_MISSIONS
      : period === 'weekly'
      ? WEEKLY_MISSIONS
      : MILESTONE_MISSIONS;

  const bucket =
    period === 'daily'
      ? save.dailyMissions
      : period === 'weekly'
      ? save.weeklyMissions
      : save.milestoneMissions;

  return (
    <div className="w-full max-w-[920px] mx-auto px-3 py-4 space-y-4 animate-panel-enter">
      <div className="rpg-panel pixel-corners p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-pixel text-xs text-[#f4f4f2]">MISIONES Y HITOS</h2>
          <span className="font-mono-rpg text-[10px] text-[#8e8e96]">
            Diarias ({save.dailyKey}) · Semanales ({save.weeklyKey})
          </span>
        </div>

        <div className="flex gap-2">
          {(
            [
              ['daily', 'DIARIAS'],
              ['weekly', 'SEMANALES'],
              ['milestone', 'HITOS'],
            ] as Array<[MissionPeriod, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                soundEngine.playKeyPress();
                setPeriod(id);
              }}
              className={`rpg-btn text-[11px] px-4 py-2 ${
                period === id ? 'rpg-btn--selected' : ''
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2.5">
        {list.map((m) => {
          const entry = bucket[m.id] ?? { progress: 0, claimed: false };
          const progress = Math.min(m.target, entry.progress);
          const pct = Math.round((progress / Math.max(1, m.target)) * 100);
          const lockedByLevel = Boolean(m.minCharLevel && save.charLevel < m.minCharLevel);
          const canClaim = !lockedByLevel && !entry.claimed && progress >= m.target;

          return (
            <div
              key={m.id}
              className="rpg-panel p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1.5 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-display text-xs text-[#f4f4f2]">{m.title}</span>
                  {lockedByLevel && (
                    <span className="px-1.5 py-0.5 text-[9px] font-display border border-[#c82832] text-[#c82832]">
                      REQ. PERSONAJE NV.{m.minCharLevel}
                    </span>
                  )}
                  {entry.claimed && (
                    <span className="px-1.5 py-0.5 text-[9px] font-display border border-[#4ade80] text-[#4ade80]">
                      RECLAMADA
                    </span>
                  )}
                </div>
                <p className="text-[11px] font-mono-rpg text-[#9a9aa2]">{m.description}</p>

                <div className="flex items-center gap-2">
                  <div className="flex-1 max-w-xs h-2 bg-[#121216] border border-[#2c2c34]">
                    <div
                      className="h-full bg-[#38bdf8] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="font-mono-rpg text-[10px] text-[#f4f4f2] tabular-nums">
                    {progress}/{m.target}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 text-[10px] font-mono-rpg text-[#fde047]">
                  <span>+{m.rewards.shopPoints} PTS</span>
                  <span className="text-[#38bdf8]">+{m.rewards.charXp} XP</span>
                  {m.rewards.shards && <span className="text-[#c084fc]">+{m.rewards.shards} FRAG</span>}
                  {m.rewards.materialId && (
                    <span className="text-[#f4f4f2]">
                      +{m.rewards.materialQty}× {MATERIALS_BY_ID[m.rewards.materialId]?.name}
                    </span>
                  )}
                  {m.rewards.consumableId && (
                    <span className="text-[#4ade80]">
                      +{m.rewards.consumableQty}× {CONSUMABLES_BY_ID[m.rewards.consumableId]?.name}
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                disabled={!canClaim}
                onClick={() => {
                  soundEngine.playEqualsResult();
                  onClaimMission(m.id);
                }}
                className={`rpg-btn px-4 py-2 text-xs shrink-0 ${
                  canClaim ? 'rpg-btn--primary' : ''
                }`}
              >
                {entry.claimed ? 'COMPLETADA' : canClaim ? 'RECLAMAR' : 'EN PROGRESO'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
