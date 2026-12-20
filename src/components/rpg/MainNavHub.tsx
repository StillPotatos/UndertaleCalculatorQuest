import React from 'react';
import { soundEngine } from '../../audio/soundEngine';
import type { RpgSaveState } from '../../types/rpg';
import { ALL_MISSIONS, ACHIEVEMENTS_CATALOG } from '../../rpg/missions';

export type HubSection =
  | 'play'
  | 'character'
  | 'inventory'
  | 'skills'
  | 'equipment'
  | 'shop'
  | 'summon'
  | 'missions'
  | 'achievements'
  | 'stats';

interface MainNavHubProps {
  activeSection: HubSection;
  save: RpgSaveState;
  onSelectSection: (section: HubSection) => void;
  onOpenSettings: () => void;
}

const NAV_ITEMS: Array<{ id: HubSection; label: string }> = [
  { id: 'play', label: 'JUGAR' },
  { id: 'character', label: 'PERSONAJE' },
  { id: 'inventory', label: 'INVENTARIO' },
  { id: 'skills', label: 'HABILIDADES' },
  { id: 'equipment', label: 'EQUIPAMIENTO' },
  { id: 'shop', label: 'TIENDA' },
  { id: 'summon', label: 'INVOCACIONES' },
  { id: 'missions', label: 'MISIONES' },
  { id: 'achievements', label: 'LOGROS' },
  { id: 'stats', label: 'ESTADÍSTICAS' },
];

export const MainNavHub: React.FC<MainNavHubProps> = ({
  activeSection,
  save,
  onSelectSection,
  onOpenSettings,
}) => {
  const claimableMissions = ALL_MISSIONS.filter((m) => {
    const bucket =
      m.period === 'daily'
        ? save.dailyMissions
        : m.period === 'weekly'
        ? save.weeklyMissions
        : save.milestoneMissions;
    const entry = bucket[m.id];
    const levelOk = !m.minCharLevel || save.charLevel >= m.minCharLevel;
    return levelOk && entry && !entry.claimed && entry.progress >= m.target;
  }).length;

  const claimableAchievements = ACHIEVEMENTS_CATALOG.filter(
    (a) => Boolean(save.unlockedAchievements[a.id]) && !save.claimedAchievements[a.id]
  ).length;

  return (
    <div className="w-full max-w-[980px] mx-auto px-3 pt-3 pb-1">
      {/* Compact Currency & RPG Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 mb-2 bg-[#0c0c10] border border-[#282832] text-[11px] font-mono-rpg">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[#f4f4f2] font-display">
            PERSONAJE <strong className="text-[#fde047]">NV.{save.charLevel}</strong>
          </span>
          <span className="text-[#fde047] font-semibold">
            {save.shopPoints.toLocaleString('es-ES')} PTS
          </span>
          <span className="text-[#c084fc] font-semibold">
            {save.shards.toLocaleString('es-ES')} FRAG
          </span>
          {save.attributePoints > 0 && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playKeyPress();
                onSelectSection('character');
              }}
              className="px-1.5 py-0.5 bg-[#1e1a08] border border-[#f59e0b] text-[#fde047] text-[9px] font-display cursor-pointer animate-pulse"
            >
              +{save.attributePoints} PUNTOS ATRIBUTO
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            soundEngine.playKeyPress();
            onOpenSettings();
          }}
          className="px-2.5 py-1 border border-[#34343d] bg-[#121216] font-display text-[10px] text-[#c8c8d0] hover:border-[#f4f4f2] hover:text-[#f4f4f2] cursor-pointer"
        >
          AJUSTES / TECLAS
        </button>
      </div>

      {/* Main RPG Sections Navigation */}
      <nav
        aria-label="Menú principal RPG"
        className="flex flex-wrap gap-1.5 justify-center"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeSection === item.id;
          const badgeCount =
            item.id === 'missions'
              ? claimableMissions
              : item.id === 'achievements'
              ? claimableAchievements
              : item.id === 'character'
              ? save.attributePoints
              : 0;

          return (
            <button
              key={item.id}
              type="button"
              data-testid={`nav-${item.id}`}
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playKeyPress();
                onSelectSection(item.id);
              }}
              className={`relative px-2.5 py-1.5 border font-display text-[10px] tracking-wider transition-colors cursor-pointer ${
                isActive
                  ? 'border-[#f4f4f2] bg-[#f4f4f2] text-[#050506]'
                  : 'border-[#2c2c34] bg-[#0e0e12] text-[#b8b8c2] hover:border-[#f4f4f2] hover:text-[#f4f4f2]'
              }`}
            >
              {item.label}
              {badgeCount > 0 && (
                <span className="ml-1.5 px-1 py-0.2 bg-[#c82832] text-[#f4f4f2] text-[8px] font-mono-rpg">
                  {badgeCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
};
