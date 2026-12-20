import { supabase } from './supabaseClient';
import { captureGameError } from './sentry';
import type { GameSettings, UserProfile } from '../types/game';
import type { RpgSaveState } from '../types/rpg';
import {
  createInitialRpgSaveState,
  evaluateAchievements,
  refreshPeriodicMissions,
} from '../rpg/progression';
import { STARTER_SKILL_ID } from '../rpg/skills';

const RPG_STORAGE_PREFIX = 'ucq_rpg_save_v1_';
const OFFLINE_PROFILE_KEY = 'ucq_offline_profile_v1';

export function mergeRpgSaveState(partial?: Partial<RpgSaveState> | null): RpgSaveState {
  const base = createInitialRpgSaveState(400);
  if (!partial || typeof partial !== 'object') return base;

  const unlockedSkills: Record<string, number> = {
    [STARTER_SKILL_ID]: 1,
    ...(partial.unlockedSkills ?? {}),
  };

  const eqSkillsRaw = Array.isArray(partial.equippedSkills)
    ? partial.equippedSkills.slice(0, 4)
    : base.equippedSkills;
  while (eqSkillsRaw.length < 4) eqSkillsRaw.push(null);
  const equippedSkills = eqSkillsRaw.map((id) =>
    id && unlockedSkills[id] ? id : null
  ) as [string | null, string | null, string | null, string | null];
  if (equippedSkills.every((id) => id === null)) {
    equippedSkills[0] = STARTER_SKILL_ID;
  }

  const merged: RpgSaveState = {
    ...base,
    ...partial,
    shopPoints: Number.isFinite(partial.shopPoints) ? Math.max(0, Math.round(partial.shopPoints!)) : base.shopPoints,
    shards: Number.isFinite(partial.shards) ? Math.max(0, Math.round(partial.shards!)) : base.shards,
    charLevel: Number.isFinite(partial.charLevel) ? Math.max(1, Math.round(partial.charLevel!)) : base.charLevel,
    charXp: Number.isFinite(partial.charXp) ? Math.max(0, Math.round(partial.charXp!)) : base.charXp,
    attributePoints: Number.isFinite(partial.attributePoints)
      ? Math.max(0, Math.round(partial.attributePoints!))
      : base.attributePoints,
    attributes: {
      ...base.attributes,
      ...(partial.attributes ?? {}),
    },
    unlockedSkills,
    equippedSkills,
    ownedEquipment: { ...(partial.ownedEquipment ?? {}) },
    equippedGear: {
      ...base.equippedGear,
      ...(partial.equippedGear ?? {}),
    },
    visibleGear: {
      ...base.visibleGear,
      ...(partial.visibleGear ?? {}),
    },
    consumables: {
      ...base.consumables,
      ...(partial.consumables ?? {}),
    },
    materials: {
      ...base.materials,
      ...(partial.materials ?? {}),
    },
    specialItems: {
      ...(partial.specialItems ?? {}),
    },
    pity: {
      ...base.pity,
      ...(partial.pity ?? {}),
    },
    summonHistory: Array.isArray(partial.summonHistory) ? partial.summonHistory.slice(0, 60) : [],
    dailyMissions: { ...(partial.dailyMissions ?? {}) },
    weeklyMissions: { ...(partial.weeklyMissions ?? {}) },
    milestoneMissions: { ...(partial.milestoneMissions ?? {}) },
    unlockedAchievements: { ...(partial.unlockedAchievements ?? {}) },
    claimedAchievements: { ...(partial.claimedAchievements ?? {}) },
    combatStats: {
      ...base.combatStats,
      ...(partial.combatStats ?? {}),
      firstClearTiers: Array.isArray(partial.combatStats?.firstClearTiers)
        ? partial.combatStats.firstClearTiers
        : [],
    },
  };

  return evaluateAchievements(refreshPeriodicMissions(merged)).nextSave;
}

export function loadLocalRpgSave(userId: string): RpgSaveState {
  try {
    const raw = localStorage.getItem(`${RPG_STORAGE_PREFIX}${userId}`);
    if (!raw) return createInitialRpgSaveState(400);
    return mergeRpgSaveState(JSON.parse(raw) as Partial<RpgSaveState>);
  } catch {
    return createInitialRpgSaveState(400);
  }
}

export function saveLocalRpgSave(userId: string, save: RpgSaveState): void {
  try {
    localStorage.setItem(`${RPG_STORAGE_PREFIX}${userId}`, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Persists RPG save both locally and inside Supabase `profiles.settings.rpg` when authenticated,
 * preserving all existing GameSettings fields untouched.
 */
export async function persistRpgSave(
  userId: string,
  save: RpgSaveState,
  currentSettings: GameSettings,
  isOfflineGuest = false
): Promise<void> {
  saveLocalRpgSave(userId, save);
  if (!supabase || isOfflineGuest) return;

  try {
    const payloadSettings = {
      ...currentSettings,
      rpg: save,
    };
    const { error } = await supabase
      .from('profiles')
      .update({ settings: payloadSettings })
      .eq('id', userId);

    if (error) {
      captureGameError(error, { action: 'persistRpgSave', userId });
    }
  } catch (err) {
    captureGameError(err, { action: 'persistRpgSave', userId });
  }
}

export function extractRpgSaveFromProfile(profile: UserProfile | null): RpgSaveState | null {
  if (!profile?.settings) return null;
  const rawSettings = profile.settings as Record<string, unknown>;
  if (!rawSettings.rpg || typeof rawSettings.rpg !== 'object') return null;
  return mergeRpgSaveState(rawSettings.rpg as Partial<RpgSaveState>);
}

export function loadOfflineGuestProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(OFFLINE_PROFILE_KEY);
    if (raw) {
      return JSON.parse(raw) as UserProfile;
    }
  } catch {
    // Ignore parse error
  }
  const now = new Date().toISOString();
  const fallback: UserProfile = {
    id: 'local-calculista',
    username: 'Calculista',
    created_at: now,
    avatar_url: null,
    avatar_path: null,
    level: 1,
    xp: 0,
    total_battles: 0,
    wins: 0,
    losses: 0,
    best_difficulty: 0,
    max_level_reached: 1,
    max_level_cleared: 0,
    personal_record: 0,
    current_streak: 0,
    best_streak: 0,
    total_score: 0,
    is_online: true,
    settings: {},
  };
  saveOfflineGuestProfile(fallback);
  return fallback;
}

export function saveOfflineGuestProfile(profile: UserProfile): void {
  try {
    localStorage.setItem(OFFLINE_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota
  }
}
