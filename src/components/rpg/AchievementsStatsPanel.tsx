import React from 'react';
import type { UserProfile } from '../../types/game';
import type { RpgSaveState } from '../../types/rpg';
import { ACHIEVEMENTS_CATALOG } from '../../rpg/missions';
import { getRarityMeta } from '../../rpg/rarities';
import { soundEngine } from '../../audio/soundEngine';

interface AchievementsPanelProps {
  save: RpgSaveState;
  onClaimAchievement: (id: string) => void;
}

export const AchievementsPanel: React.FC<AchievementsPanelProps> = ({
  save,
  onClaimAchievement,
}) => {
  const unlockedCount = Object.keys(save.unlockedAchievements).length;

  return (
    <div className="w-full max-w-[920px] mx-auto px-3 py-4 space-y-4 animate-panel-enter">
      <div className="rpg-panel pixel-corners p-4 flex items-center justify-between">
        <h2 className="font-pixel text-xs text-[#f4f4f2]">LOGROS DEL CALCULISTA</h2>
        <span className="font-mono-rpg text-xs text-[#fde047]">
          {unlockedCount} / {ACHIEVEMENTS_CATALOG.length} DESBLOQUEADOS
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {ACHIEVEMENTS_CATALOG.map((ach) => {
          const unlockedAt = save.unlockedAchievements[ach.id];
          const claimed = Boolean(save.claimedAchievements[ach.id]);
          const meta = getRarityMeta(ach.rarity);

          return (
            <div
              key={ach.id}
              className={`rpg-panel p-3.5 flex flex-col justify-between gap-2.5 border ${
                !unlockedAt ? 'opacity-55' : ''
              }`}
              style={{ borderColor: unlockedAt ? meta.borderColor : '#25252d' }}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-xs" style={{ color: meta.color }}>
                    {ach.title}
                  </span>
                  <span className="text-[9px] font-display text-[#9a9aa2]">{meta.label}</span>
                </div>
                <p className="text-[11px] font-mono-rpg text-[#b8b8c2] mt-1">
                  {ach.description}
                </p>
                <div className="flex gap-2 mt-1.5 text-[10px] font-mono-rpg">
                  <span className="text-[#fde047]">+{ach.rewardPoints} PTS</span>
                  <span className="text-[#c084fc]">+{ach.rewardShards} FRAG</span>
                  <span className="text-[#38bdf8]">+{ach.rewardCharXp} XP</span>
                </div>
              </div>

              <button
                type="button"
                disabled={!unlockedAt || claimed}
                onClick={() => {
                  soundEngine.playEqualsResult();
                  onClaimAchievement(ach.id);
                }}
                className={`rpg-btn py-1.5 text-[10px] ${
                  unlockedAt && !claimed ? 'rpg-btn--primary' : ''
                }`}
              >
                {claimed ? 'RECLAMADO' : unlockedAt ? 'RECLAMAR RECOMPENSA' : 'BLOQUEADO'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface StatsPanelProps {
  profile: UserProfile;
  save: RpgSaveState;
  onOpenProfileModal: () => void;
}

export const StatsPanel: React.FC<StatsPanelProps> = ({
  profile,
  save,
  onOpenProfileModal,
}) => {
  const winRate =
    profile.total_battles > 0
      ? Math.round((profile.wins / profile.total_battles) * 100)
      : 0;

  return (
    <div className="w-full max-w-[920px] mx-auto px-3 py-4 space-y-4 animate-panel-enter">
      <div className="rpg-panel pixel-corners p-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-pixel text-xs text-[#f4f4f2]">ESTADÍSTICAS GENERALES Y RPG</h2>
          <p className="text-[11px] font-mono-rpg text-[#9a9aa2] mt-1">
            Registro completo de combates, daño, invocaciones y récords de {profile.username}.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            soundEngine.playKeyPress();
            onOpenProfileModal();
          }}
          className="rpg-btn text-[10px] px-3 py-1.5"
        >
          HISTORIAL Y PERFIL DETALLADO
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono-rpg">
        {[
          ['COMBATES TOTALES', String(profile.total_battles)],
          ['VICTORIAS / DERROTAS', `${profile.wins} / ${profile.losses} (${winRate}%)`],
          ['NIVEL MÁX. SUPERADO', `NV.${profile.max_level_cleared}`],
          ['RACHA ACTUAL / MEJOR', `${profile.current_streak} / ${profile.best_streak}`],
          ['DAÑO TOTAL INFLIGIDO', save.combatStats.totalDamageDealt.toLocaleString('es-ES')],
          ['CURACIÓN TOTAL', save.combatStats.totalHealingDone.toLocaleString('es-ES')],
          ['JEFES DERROTADOS', String(save.combatStats.bossesDefeated)],
          ['MAYOR IMPACTO', String(save.combatStats.highestSingleHit)],
          ['HABILIDADES LANZADAS', String(save.combatStats.skillsCastCount)],
          ['GOLPES CRÍTICOS', String(save.combatStats.criticalHitsCount)],
          ['VICTORIAS SIN DAÑO', String(save.combatStats.noHitVictories)],
          ['INVOCACIONES REALIZADAS', String(save.combatStats.totalSummons)],
        ].map(([label, value]) => (
          <div key={label} className="rpg-panel p-3">
            <div className="text-[9px] font-display text-[#9a9aa2]">{label}</div>
            <div className="font-pixel text-xs text-[#f4f4f2] mt-1.5">{value}</div>
          </div>
        ))}
      </div>
    </div>
  );
};
