import type { BattleResult } from '../types/game';
import type {
  CharacterAttributes,
  EquipmentSlot,
  RarityId,
  RpgBattleRewardSummary,
  RpgSaveState,
} from '../types/rpg';
import { getDifficultyTier } from '../game/difficulty';
import { getXpForNextCharLevel, getSkillUpgradeCost } from './stats';
import { getEquipmentById } from './equipment';
import { getSkillById, STARTER_SKILL_ID } from './skills';
import {
  CONSUMABLES_BY_ID,
  MATERIALS_BY_ID,
  SPECIAL_ITEMS_BY_ID,
} from './items';
import {
  ACHIEVEMENTS_CATALOG,
  ALL_MISSIONS,
  getTodayKey,
  getWeekKey,
} from './missions';

export function createInitialRpgSaveState(initialPoints = 400): RpgSaveState {
  return {
    version: 1,
    shopPoints: Math.max(0, Math.round(initialPoints)),
    shards: 0,
    charLevel: 1,
    charXp: 0,
    attributePoints: 0,
    attributes: {
      vitality: 0,
      strength: 0,
      intellect: 0,
      agility: 0,
      resilience: 0,
    },
    unlockedSkills: {
      [STARTER_SKILL_ID]: 1,
    },
    equippedSkills: [STARTER_SKILL_ID, null, null, null],
    ownedEquipment: {},
    equippedGear: {
      helmet: null,
      chest: null,
      gloves: null,
      boots: null,
      accessory1: null,
      accessory2: null,
    },
    visibleGear: {
      helmet: true,
      chest: true,
      gloves: true,
      boots: true,
      accessories: true,
    },
    consumables: {
      cons_binary_potion: 2,
    },
    equippedConsumableId: 'cons_binary_potion',
    materials: {
      mat_code_scrap: 3,
    },
    specialItems: {},
    pity: {
      pullsSinceEpic: 0,
      pullsSinceLegendary: 0,
      pullsSinceMythic: 0,
      totalPulls: 0,
    },
    summonHistory: [],
    dailyKey: getTodayKey(),
    weeklyKey: getWeekKey(),
    dailyMissions: {},
    weeklyMissions: {},
    milestoneMissions: {},
    unlockedAchievements: {},
    claimedAchievements: {},
    combatStats: {
      totalDamageDealt: 0,
      totalHealingDone: 0,
      bossesDefeated: 0,
      skillsCastCount: 0,
      criticalHitsCount: 0,
      noHitVictories: 0,
      highestSingleHit: 0,
      totalSummons: 0,
      duplicatesConverted: 0,
      firstClearTiers: [],
    },
  };
}

export function refreshPeriodicMissions(save: RpgSaveState): RpgSaveState {
  const today = getTodayKey();
  const week = getWeekKey();
  if (save.dailyKey === today && save.weeklyKey === week) return save;

  return {
    ...save,
    dailyKey: today,
    weeklyKey: week,
    dailyMissions: save.dailyKey === today ? save.dailyMissions : {},
    weeklyMissions: save.weeklyKey === week ? save.weeklyMissions : {},
  };
}

function addXpAndLevelUp(
  charLevel: number,
  charXp: number,
  attributePoints: number,
  xpGain: number
): {
  charLevel: number;
  charXp: number;
  attributePoints: number;
  leveledUpTo: number | null;
  attributePointsGained: number;
} {
  let lvl = Math.max(1, charLevel);
  let xp = Math.max(0, charXp + Math.max(0, Math.round(xpGain)));
  let attrPts = Math.max(0, attributePoints);
  let gainedPts = 0;
  let leveled = false;

  while (lvl < 200) {
    const needed = getXpForNextCharLevel(lvl);
    if (xp < needed) break;
    xp -= needed;
    lvl += 1;
    attrPts += 2;
    gainedPts += 2;
    leveled = true;
  }

  return {
    charLevel: lvl,
    charXp: xp,
    attributePoints: attrPts,
    leveledUpTo: leveled ? lvl : null,
    attributePointsGained: gainedPts,
  };
}

export function evaluateAchievements(save: RpgSaveState, currentStreak = 0): {
  nextSave: RpgSaveState;
  newlyUnlocked: string[];
} {
  const unlocked = { ...save.unlockedAchievements };
  const newlyUnlocked: string[] = [];
  const nowIso = new Date().toISOString();

  const unlockIf = (id: string, condition: boolean) => {
    if (condition && !unlocked[id]) {
      unlocked[id] = nowIso;
      newlyUnlocked.push(id);
    }
  };

  const distinctCollectionCount =
    Object.keys(save.unlockedSkills).length + Object.keys(save.ownedEquipment).length;
  const maxSkillLevel = Math.max(1, ...Object.values(save.unlockedSkills));
  const hasLegendaryOrAbove =
    Object.keys(save.unlockedSkills).some((id) => {
      const r = getSkillById(id)?.rarity;
      return r === 'legendary' || r === 'mythic' || r === 'divine';
    }) ||
    Object.keys(save.ownedEquipment).some((id) => {
      const r = getEquipmentById(id)?.rarity;
      return r === 'legendary' || r === 'mythic' || r === 'divine';
    });
  const hasDivine =
    Object.keys(save.unlockedSkills).some((id) => getSkillById(id)?.rarity === 'divine') ||
    Object.keys(save.ownedEquipment).some((id) => getEquipmentById(id)?.rarity === 'divine');

  unlockIf('ach_first_win', Boolean(save.specialItems.spec_first_fracture_seal));
  unlockIf('ach_first_boss', save.combatStats.bossesDefeated >= 1);
  unlockIf('ach_no_hit', save.combatStats.noHitVictories >= 1);
  unlockIf('ach_streak_5', currentStreak >= 5);
  unlockIf('ach_summon_10', save.combatStats.totalSummons >= 10);
  unlockIf('ach_collector_12', distinctCollectionCount >= 12);
  unlockIf('ach_skill_lv5', maxSkillLevel >= 5);
  unlockIf('ach_legendary_pull', hasLegendaryOrAbove);
  unlockIf('ach_divine_pull', hasDivine);
  unlockIf(
    'ach_level_100',
    (save.milestoneMissions.mile_lvl_100?.progress ?? 0) >= 1
  );

  if (newlyUnlocked.length === 0) {
    return { nextSave: save, newlyUnlocked: [] };
  }

  return {
    nextSave: { ...save, unlockedAchievements: unlocked },
    newlyUnlocked,
  };
}

export function applyBattleOutcomeToRpgSave(
  rawSave: RpgSaveState,
  result: BattleResult,
  currentStreakAfterBattle: number
): { nextSave: RpgSaveState; summary: RpgBattleRewardSummary } {
  const save = refreshPeriodicMissions(rawSave);
  const tier = getDifficultyTier(result.difficultyLevel);
  const isBoss = Boolean(result.enemyIsBoss);
  const dmgTaken = result.damageTaken ?? 0;
  const noDamageBonus = result.won && dmgTaken === 0;
  const isFirstVictoryEver = result.won && !save.specialItems.spec_first_fracture_seal;
  const isFirstTierClear =
    result.won && !save.combatStats.firstClearTiers.includes(tier.name);

  // Base points from RPG combat (scales with difficulty, boss, performance, streak)
  const basePts = result.rewardPoints > 0
    ? result.rewardPoints
    : result.won
    ? 110 + result.difficultyLevel * 7
    : 25 + Math.round((result.damageDealt ?? 0) * 0.4);

  const bossPts = result.won && isBoss ? Math.round(90 + result.difficultyLevel * 2.5) : 0;
  const firstVictoryPts = isFirstVictoryEver ? 200 : 0;
  const firstTierPts = isFirstTierClear ? 140 + result.difficultyLevel * 2 : 0;
  const streakBonusPoints =
    result.won && currentStreakAfterBattle > 1
      ? Math.min(350, (currentStreakAfterBattle - 1) * 25)
      : 0;
  const noHitPts = noDamageBonus ? 65 : 0;

  const shopPointsEarned =
    basePts + bossPts + firstVictoryPts + firstTierPts + streakBonusPoints + noHitPts;

  const charXpEarned = result.won
    ? Math.round(38 + result.difficultyLevel * 1.4 + (isBoss ? 55 : 0) + (noDamageBonus ? 20 : 0))
    : Math.round(12 + Math.min(35, (result.damageDealt ?? 0) * 0.2));

  const xpRes = addXpAndLevelUp(
    save.charLevel,
    save.charXp,
    save.attributePoints,
    charXpEarned
  );

  const materials = { ...save.materials };
  const consumables = { ...save.consumables };
  const specialItems = { ...save.specialItems };

  // Consume used battle consumable if any
  let nextEquippedConsumableId = save.equippedConsumableId;
  if ((result.consumableUsedCount ?? 0) > 0 && save.equippedConsumableId) {
    const cid = save.equippedConsumableId;
    const rem = Math.max(0, (consumables[cid] ?? 0) - (result.consumableUsedCount ?? 0));
    if (rem === 0) {
      delete consumables[cid];
      const nextAvailable = Object.keys(consumables).find((k) => (consumables[k] ?? 0) > 0) ?? null;
      nextEquippedConsumableId = nextAvailable;
    } else {
      consumables[cid] = rem;
    }
  }

  const materialsGained: RpgBattleRewardSummary['materialsGained'] = [];
  const consumablesGained: RpgBattleRewardSummary['consumablesGained'] = [];
  const specialItemsGained: RpgBattleRewardSummary['specialItemsGained'] = [];

  const grantMaterial = (id: string, qty: number) => {
    if (qty <= 0) return;
    materials[id] = (materials[id] ?? 0) + qty;
    const def = MATERIALS_BY_ID[id];
    if (def) materialsGained.push({ id, name: def.name, qty, rarity: def.rarity });
  };
  const grantConsumable = (id: string, qty: number) => {
    if (qty <= 0) return;
    consumables[id] = (consumables[id] ?? 0) + qty;
    const def = CONSUMABLES_BY_ID[id];
    if (def) consumablesGained.push({ id, name: def.name, qty, rarity: def.rarity });
  };
  const grantSpecial = (id: string, qty = 1) => {
    if (specialItems[id]) return;
    specialItems[id] = qty;
    const def = SPECIAL_ITEMS_BY_ID[id];
    if (def) specialItemsGained.push({ id, name: def.name, qty, rarity: def.rarity });
  };

  if (result.won) {
    grantMaterial('mat_code_scrap', 1 + (result.difficultyLevel >= 15 ? 1 : 0));
    if (result.difficultyLevel >= 11 || isBoss) {
      grantMaterial('mat_arith_essence', isBoss ? 2 : 1);
    }
    if (result.difficultyLevel >= 51 || (isBoss && result.difficultyLevel >= 25)) {
      grantMaterial('mat_fracture_core', isBoss ? 2 : 1);
    }
    if (result.difficultyLevel >= 150 || (isBoss && result.difficultyLevel >= 100)) {
      grantMaterial('mat_star_dust', 1);
    }
    if (isBoss && result.difficultyLevel >= 500) {
      grantMaterial('mat_divine_crystal', 1);
    }

    if (isBoss || noDamageBonus) {
      grantConsumable(
        result.difficultyLevel >= 50 ? 'cons_great_elixir' : 'cons_binary_potion',
        1
      );
    }

    if (isFirstVictoryEver) grantSpecial('spec_first_fracture_seal');
    if (isBoss) grantSpecial('spec_boss_hunter_emblem');
    if (result.difficultyLevel >= 100) grantSpecial('spec_master_key_100');
    if (result.difficultyLevel >= 1000) grantSpecial('spec_omega_relic');
  } else if ((result.damageDealt ?? 0) >= 20) {
    grantMaterial('mat_code_scrap', 1);
  }

  // Update Daily, Weekly & Milestone mission progress
  const dailyMissions = { ...save.dailyMissions };
  const weeklyMissions = { ...save.weeklyMissions };
  const milestoneMissions = { ...save.milestoneMissions };

  const bump = (
    map: Record<string, { progress: number; claimed: boolean }>,
    id: string,
    delta: number,
    setFloor = false
  ) => {
    const cur = map[id] ?? { progress: 0, claimed: false };
    map[id] = {
      ...cur,
      progress: setFloor ? Math.max(cur.progress, delta) : cur.progress + delta,
    };
  };

  if (result.won) {
    bump(dailyMissions, 'daily_win_2', 1);
    bump(weeklyMissions, 'weekly_win_10', 1);
    if (isBoss) bump(dailyMissions, 'daily_boss_1', 1);
    if (result.difficultyLevel >= 25) bump(weeklyMissions, 'weekly_high_lvl', 1);
    if (result.difficultyLevel >= 10) bump(milestoneMissions, 'mile_lvl_10', 1, true);
    if (result.difficultyLevel >= 50) bump(milestoneMissions, 'mile_lvl_50', 1, true);
    if (result.difficultyLevel >= 100) bump(milestoneMissions, 'mile_lvl_100', 1, true);
  }
  if ((result.skillsCast ?? 0) > 0) {
    bump(dailyMissions, 'daily_cast_12', result.skillsCast ?? 0);
  }
  bump(milestoneMissions, 'mile_char_lv5', xpRes.charLevel, true);

  const firstClearTiers = isFirstTierClear
    ? [...save.combatStats.firstClearTiers, tier.name]
    : save.combatStats.firstClearTiers;

  let nextSave: RpgSaveState = {
    ...save,
    shopPoints: save.shopPoints + shopPointsEarned,
    charLevel: xpRes.charLevel,
    charXp: xpRes.charXp,
    attributePoints: xpRes.attributePoints,
    materials,
    consumables,
    equippedConsumableId: nextEquippedConsumableId,
    specialItems,
    dailyMissions,
    weeklyMissions,
    milestoneMissions,
    combatStats: {
      ...save.combatStats,
      totalDamageDealt: save.combatStats.totalDamageDealt + (result.damageDealt ?? 0),
      totalHealingDone: save.combatStats.totalHealingDone + (result.healingDone ?? 0),
      bossesDefeated: save.combatStats.bossesDefeated + (result.won && isBoss ? 1 : 0),
      skillsCastCount: save.combatStats.skillsCastCount + (result.skillsCast ?? 0),
      criticalHitsCount: save.combatStats.criticalHitsCount + (result.criticalHits ?? 0),
      noHitVictories: save.combatStats.noHitVictories + (noDamageBonus ? 1 : 0),
      highestSingleHit: Math.max(
        save.combatStats.highestSingleHit,
        result.highestHit ?? 0
      ),
      firstClearTiers,
    },
  };

  const achCheck = evaluateAchievements(nextSave, currentStreakAfterBattle);
  nextSave = achCheck.nextSave;

  return {
    nextSave,
    summary: {
      shopPointsEarned,
      charXpEarned,
      leveledUpTo: xpRes.leveledUpTo,
      attributePointsGained: xpRes.attributePointsGained,
      isFirstVictoryEver,
      isFirstTierClear,
      streakBonusPoints,
      noDamageBonus,
      materialsGained,
      consumablesGained,
      specialItemsGained,
      newlyUnlockedAchievements: achCheck.newlyUnlocked,
    },
  };
}

export function allocateAttributePoint(
  save: RpgSaveState,
  attrKey: keyof CharacterAttributes
): RpgSaveState {
  if (save.attributePoints <= 0) return save;
  return {
    ...save,
    attributePoints: save.attributePoints - 1,
    attributes: {
      ...save.attributes,
      [attrKey]: (save.attributes[attrKey] ?? 0) + 1,
    },
  };
}

export function equipSkillToSlot(
  save: RpgSaveState,
  skillId: string,
  slotIndex: 0 | 1 | 2 | 3
): RpgSaveState {
  if (!save.unlockedSkills[skillId]) return save;
  const next: [string | null, string | null, string | null, string | null] = [
    ...save.equippedSkills,
  ];
  const existingIdx = next.indexOf(skillId);
  if (existingIdx !== -1 && existingIdx !== slotIndex) {
    next[existingIdx] = next[slotIndex];
  }
  next[slotIndex] = skillId;
  return { ...save, equippedSkills: next };
}

export function unequipSkillSlot(save: RpgSaveState, slotIndex: 0 | 1 | 2 | 3): RpgSaveState {
  const next: [string | null, string | null, string | null, string | null] = [
    ...save.equippedSkills,
  ];
  // Prevent leaving 0 skills equipped
  const filledCount = next.filter(Boolean).length;
  if (filledCount <= 1 && next[slotIndex] !== null) {
    return save;
  }
  next[slotIndex] = null;
  return { ...save, equippedSkills: next };
}

export function upgradeSkillLevel(
  save: RpgSaveState,
  skillId: string
): { ok: boolean; message?: string; nextSave: RpgSaveState } {
  const curLevel = save.unlockedSkills[skillId];
  if (!curLevel) {
    return { ok: false, message: 'No has desbloqueado esta habilidad.', nextSave: save };
  }
  const cost = getSkillUpgradeCost(curLevel);
  if (!cost.canUpgrade) {
    return { ok: false, message: 'Esta habilidad ya está al nivel máximo (Nv.5).', nextSave: save };
  }
  if (save.shards < cost.shardsCost) {
    return {
      ok: false,
      message: `Necesitas ${cost.shardsCost} fragmentos (tienes ${save.shards}).`,
      nextSave: save,
    };
  }
  const matOwned = save.materials[cost.materialId] ?? 0;
  if (matOwned < cost.materialQty) {
    const matName = MATERIALS_BY_ID[cost.materialId]?.name ?? cost.materialId;
    return {
      ok: false,
      message: `Necesitas ${cost.materialQty}× ${matName}.`,
      nextSave: save,
    };
  }

  let nextSave: RpgSaveState = {
    ...save,
    shards: save.shards - cost.shardsCost,
    materials: {
      ...save.materials,
      [cost.materialId]: matOwned - cost.materialQty,
    },
    unlockedSkills: {
      ...save.unlockedSkills,
      [skillId]: curLevel + 1,
    },
  };
  nextSave = evaluateAchievements(nextSave).nextSave;
  return { ok: true, nextSave };
}

export function equipGearItem(
  save: RpgSaveState,
  equipmentId: string,
  targetSlot?: EquipmentSlot
): RpgSaveState {
  const eq = getEquipmentById(equipmentId);
  if (!eq || (save.ownedEquipment[equipmentId] ?? 0) <= 0) return save;

  let slot: EquipmentSlot = targetSlot ?? eq.allowedSlots[0];
  if (!eq.allowedSlots.includes(slot)) {
    slot = eq.allowedSlots[0];
  }

  const nextGear = { ...save.equippedGear };

  // For accessories, if equipping the same item ID in slot 2 when only 1 copy is owned, move from slot 1
  if (eq.category === 'accessory') {
    const otherSlot: EquipmentSlot = slot === 'accessory1' ? 'accessory2' : 'accessory1';
    if (nextGear[otherSlot] === equipmentId && (save.ownedEquipment[equipmentId] ?? 0) < 2) {
      nextGear[otherSlot] = null;
    }
  }

  nextGear[slot] = equipmentId;
  return { ...save, equippedGear: nextGear };
}

export function unequipGearSlot(save: RpgSaveState, slot: EquipmentSlot): RpgSaveState {
  return {
    ...save,
    equippedGear: {
      ...save.equippedGear,
      [slot]: null,
    },
  };
}

export function buyShopConsumable(
  save: RpgSaveState,
  consumableId: string
): { ok: boolean; message?: string; nextSave: RpgSaveState } {
  const item = CONSUMABLES_BY_ID[consumableId];
  if (!item) return { ok: false, message: 'Artículo no encontrado.', nextSave: save };
  if (save.shopPoints < item.shopCostPoints) {
    return { ok: false, message: 'Puntos insuficientes.', nextSave: save };
  }
  const nextConsumables = {
    ...save.consumables,
    [consumableId]: (save.consumables[consumableId] ?? 0) + 1,
  };
  return {
    ok: true,
    nextSave: {
      ...save,
      shopPoints: save.shopPoints - item.shopCostPoints,
      consumables: nextConsumables,
      equippedConsumableId: save.equippedConsumableId ?? consumableId,
    },
  };
}

export function buyShopMaterial(
  save: RpgSaveState,
  materialId: string,
  currency: 'points' | 'shards'
): { ok: boolean; message?: string; nextSave: RpgSaveState } {
  const mat = MATERIALS_BY_ID[materialId];
  if (!mat) return { ok: false, message: 'Material no encontrado.', nextSave: save };

  if (currency === 'points') {
    const cost = mat.shopCostPoints ?? 0;
    if (!cost || save.shopPoints < cost) {
      return { ok: false, message: 'Puntos insuficientes.', nextSave: save };
    }
    return {
      ok: true,
      nextSave: {
        ...save,
        shopPoints: save.shopPoints - cost,
        materials: { ...save.materials, [materialId]: (save.materials[materialId] ?? 0) + 1 },
      },
    };
  }

  const costShards = mat.shopCostShards ?? 0;
  if (!costShards || save.shards < costShards) {
    return { ok: false, message: 'Fragmentos insuficientes.', nextSave: save };
  }
  return {
    ok: true,
    nextSave: {
      ...save,
      shards: save.shards - costShards,
      materials: { ...save.materials, [materialId]: (save.materials[materialId] ?? 0) + 1 },
    },
  };
}

export function claimMissionReward(
  save: RpgSaveState,
  missionId: string
): { ok: boolean; message?: string; nextSave: RpgSaveState } {
  const def = ALL_MISSIONS.find((m) => m.id === missionId);
  if (!def) return { ok: false, message: 'Misión no encontrada.', nextSave: save };
  if (def.minCharLevel && save.charLevel < def.minCharLevel) {
    return {
      ok: false,
      message: `Requiere personaje NV.${def.minCharLevel}.`,
      nextSave: save,
    };
  }

  const bucketKey =
    def.period === 'daily'
      ? 'dailyMissions'
      : def.period === 'weekly'
      ? 'weeklyMissions'
      : 'milestoneMissions';
  const bucket = { ...save[bucketKey] };
  const entry = bucket[missionId] ?? { progress: 0, claimed: false };

  if (entry.claimed) {
    return { ok: false, message: 'Recompensa ya reclamada.', nextSave: save };
  }
  if (entry.progress < def.target) {
    return { ok: false, message: 'Misión aún incompleta.', nextSave: save };
  }

  bucket[missionId] = { ...entry, claimed: true };
  const xpRes = addXpAndLevelUp(
    save.charLevel,
    save.charXp,
    save.attributePoints,
    def.rewards.charXp
  );

  const materials = { ...save.materials };
  if (def.rewards.materialId && def.rewards.materialQty) {
    materials[def.rewards.materialId] =
      (materials[def.rewards.materialId] ?? 0) + def.rewards.materialQty;
  }

  const consumables = { ...save.consumables };
  if (def.rewards.consumableId && def.rewards.consumableQty) {
    consumables[def.rewards.consumableId] =
      (consumables[def.rewards.consumableId] ?? 0) + def.rewards.consumableQty;
  }

  let nextSave: RpgSaveState = {
    ...save,
    [bucketKey]: bucket,
    shopPoints: save.shopPoints + def.rewards.shopPoints,
    shards: save.shards + (def.rewards.shards ?? 0),
    charLevel: xpRes.charLevel,
    charXp: xpRes.charXp,
    attributePoints: xpRes.attributePoints,
    materials,
    consumables,
  };
  nextSave = evaluateAchievements(nextSave).nextSave;

  return { ok: true, nextSave };
}

export function claimAchievementReward(
  save: RpgSaveState,
  achievementId: string
): { ok: boolean; nextSave: RpgSaveState } {
  const def = ACHIEVEMENTS_CATALOG.find((a) => a.id === achievementId);
  if (!def) return { ok: false, nextSave: save };
  if (!save.unlockedAchievements[achievementId] || save.claimedAchievements[achievementId]) {
    return { ok: false, nextSave: save };
  }

  const xpRes = addXpAndLevelUp(
    save.charLevel,
    save.charXp,
    save.attributePoints,
    def.rewardCharXp
  );

  return {
    ok: true,
    nextSave: {
      ...save,
      shopPoints: save.shopPoints + def.rewardPoints,
      shards: save.shards + def.rewardShards,
      charLevel: xpRes.charLevel,
      charXp: xpRes.charXp,
      attributePoints: xpRes.attributePoints,
      claimedAchievements: {
        ...save.claimedAchievements,
        [achievementId]: true,
      },
    },
  };
}

export function getRarityWeightLabel(rarity: RarityId): string {
  switch (rarity) {
    case 'common':
      return 'Común';
    case 'uncommon':
      return 'Poco común';
    case 'rare':
      return 'Raro';
    case 'epic':
      return 'Épico';
    case 'legendary':
      return 'Legendario';
    case 'mythic':
      return 'Mítico';
    case 'divine':
      return 'Divino';
  }
}
