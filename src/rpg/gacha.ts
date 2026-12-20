import type {
  EquipmentDefinition,
  PityState,
  RarityId,
  RpgSaveState,
  SkillDefinition,
  SummonHistoryEntry,
} from '../types/rpg';
import { RARITIES, RARITY_ORDER } from './rarities';
import { SKILLS_CATALOG, STARTER_SKILL_ID } from './skills';
import { EQUIPMENT_CATALOG } from './equipment';

export const SUMMON_SINGLE_COST = 350;
export const SUMMON_TEN_COST = 3200;

export const PITY_EPIC_THRESHOLD = 10;
export const PITY_LEGENDARY_THRESHOLD = 40;
export const PITY_MYTHIC_THRESHOLD = 90;

export interface SummonOutcomeItem {
  kind: 'skill' | 'equipment';
  id: string;
  name: string;
  rarity: RarityId;
  categoryLabel: string;
  description: string;
  isDuplicate: boolean;
  shardsGained: number;
  bonusMaterialId?: string;
}

export interface SummonBatchResult {
  ok: boolean;
  message?: string;
  costPaid: number;
  items: SummonOutcomeItem[];
  nextSave: RpgSaveState;
}

function rollRarityWithWeights(
  minRarityRank = 1,
  rng: () => number = Math.random
): RarityId {
  const candidates = RARITY_ORDER.filter((r) => RARITIES[r].rankOrder >= minRarityRank);
  const totalWeight = candidates.reduce((acc, r) => acc + RARITIES[r].dropRatePct, 0);
  let roll = rng() * totalWeight;
  for (const r of candidates) {
    roll -= RARITIES[r].dropRatePct;
    if (roll <= 0) return r;
  }
  return candidates[candidates.length - 1];
}

function pickPoolItemForRarity(
  rarity: RarityId,
  rng: () => number = Math.random
): { kind: 'skill'; item: SkillDefinition } | { kind: 'equipment'; item: EquipmentDefinition } {
  // Exclude starter binary_slash from gacha pool so pulls always give exciting skills
  const skillPool = SKILLS_CATALOG.filter(
    (s) => s.rarity === rarity && s.id !== STARTER_SKILL_ID
  );
  const equipPool = EQUIPMENT_CATALOG.filter((e) => e.rarity === rarity);

  // ~45% chance for skill if skills exist at that rarity, ~55% for equipment
  const preferSkill = skillPool.length > 0 && (equipPool.length === 0 || rng() < 0.45);
  if (preferSkill) {
    const picked = skillPool[Math.floor(rng() * skillPool.length)];
    return { kind: 'skill', item: picked };
  }

  if (equipPool.length > 0) {
    const picked = equipPool[Math.floor(rng() * equipPool.length)];
    return { kind: 'equipment', item: picked };
  }

  // Fallback safety
  const fallbackSkills = SKILLS_CATALOG.filter((s) => s.id !== STARTER_SKILL_ID);
  return {
    kind: 'skill',
    item: fallbackSkills[Math.floor(rng() * fallbackSkills.length)] ?? SKILLS_CATALOG[0],
  };
}

function performOneRoll(
  pity: PityState,
  unlockedSkills: Record<string, number>,
  ownedEquipment: Record<string, number>,
  rng: () => number = Math.random
): {
  outcome: SummonOutcomeItem;
  nextPity: PityState;
} {
  const nextTotal = pity.totalPulls + 1;
  const nextEpic = pity.pullsSinceEpic + 1;
  const nextLeg = pity.pullsSinceLegendary + 1;
  const nextMyth = pity.pullsSinceMythic + 1;

  let minRank = 1;
  if (nextMyth >= PITY_MYTHIC_THRESHOLD) {
    minRank = RARITIES.mythic.rankOrder;
  } else if (nextLeg >= PITY_LEGENDARY_THRESHOLD) {
    minRank = RARITIES.legendary.rankOrder;
  } else if (nextEpic >= PITY_EPIC_THRESHOLD) {
    minRank = RARITIES.epic.rankOrder;
  }

  const rarity = rollRarityWithWeights(minRank, rng);
  const rank = RARITIES[rarity].rankOrder;
  const picked = pickPoolItemForRarity(rarity, rng);

  const updatedPity: PityState = {
    totalPulls: nextTotal,
    pullsSinceEpic: rank >= RARITIES.epic.rankOrder ? 0 : nextEpic,
    pullsSinceLegendary: rank >= RARITIES.legendary.rankOrder ? 0 : nextLeg,
    pullsSinceMythic: rank >= RARITIES.mythic.rankOrder ? 0 : nextMyth,
  };

  if (picked.kind === 'skill') {
    const alreadyOwned = Boolean(unlockedSkills[picked.item.id]);
    const shardsGained = alreadyOwned ? RARITIES[rarity].duplicateShards : 0;
    if (!alreadyOwned) {
      unlockedSkills[picked.item.id] = 1;
    }
    return {
      outcome: {
        kind: 'skill',
        id: picked.item.id,
        name: picked.item.name,
        rarity,
        categoryLabel: 'Habilidad',
        description: picked.item.description,
        isDuplicate: alreadyOwned,
        shardsGained,
      },
      nextPity: updatedPity,
    };
  }

  const eq = picked.item;
  const alreadyOwned = (ownedEquipment[eq.id] ?? 0) > 0;
  // Accessories can be worn in 2 slots so only duplicates above 2 convert immediately, OR keep 1 copy + convert extra for clean duplicate rewards!
  // Converting duplicates cleanly from 2nd copy (or 3rd for accessories) keeps collection uncluttered while rewarding shards:
  const maxUsefulCopies = eq.category === 'accessory' ? 2 : 1;
  const currentCount = ownedEquipment[eq.id] ?? 0;
  const convertDuplicate = currentCount >= maxUsefulCopies;
  const shardsGained = convertDuplicate ? RARITIES[rarity].duplicateShards : 0;
  if (!convertDuplicate) {
    ownedEquipment[eq.id] = currentCount + 1;
  }

  return {
    outcome: {
      kind: 'equipment',
      id: eq.id,
      name: eq.name,
      rarity,
      categoryLabel: eq.category === 'accessory' ? 'Accesorio' : 'Armadura',
      description: eq.description,
      isDuplicate: convertDuplicate && alreadyOwned,
      shardsGained,
    },
    nextPity: updatedPity,
  };
}

export function executeGachaSummon(
  save: RpgSaveState,
  count: 1 | 10,
  rng: () => number = Math.random
): SummonBatchResult {
  const cost = count === 10 ? SUMMON_TEN_COST : SUMMON_SINGLE_COST;
  if (save.shopPoints < cost) {
    return {
      ok: false,
      message: `Puntos insuficientes. Necesitas ${cost.toLocaleString('es-ES')} PTS.`,
      costPaid: 0,
      items: [],
      nextSave: save,
    };
  }

  const unlockedSkills = { ...save.unlockedSkills };
  const ownedEquipment = { ...save.ownedEquipment };
  const materials = { ...save.materials };
  let pity: PityState = { ...save.pity };
  let shardsToAdd = 0;
  let dupCount = 0;
  const items: SummonOutcomeItem[] = [];
  const historyAdditions: SummonHistoryEntry[] = [];
  const nowIso = new Date().toISOString();

  for (let i = 0; i < count; i++) {
    // On a 10-pull, if last slot and no Epic+ rolled in this batch, guarantee Epic+
    const hasEpicInBatch = items.some(
      (it) => RARITIES[it.rarity].rankOrder >= RARITIES.epic.rankOrder
    );
    if (count === 10 && i === 9 && !hasEpicInBatch && pity.pullsSinceEpic < PITY_EPIC_THRESHOLD - 1) {
      pity = { ...pity, pullsSinceEpic: PITY_EPIC_THRESHOLD - 1 };
    }

    const { outcome, nextPity } = performOneRoll(pity, unlockedSkills, ownedEquipment, rng);
    pity = nextPity;
    if (outcome.isDuplicate) {
      dupCount++;
      shardsToAdd += outcome.shardsGained;
    }
    items.push(outcome);
    historyAdditions.push({
      id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: nowIso,
      kind: outcome.kind,
      itemId: outcome.id,
      itemName: outcome.name,
      rarity: outcome.rarity,
      isDuplicate: outcome.isDuplicate,
      shardsGained: outcome.shardsGained,
    });
  }

  // Small bonus scrap material every 10-pull to fuel upgrades
  if (count === 10) {
    materials.mat_code_scrap = (materials.mat_code_scrap ?? 0) + 2;
  }

  const nextSave: RpgSaveState = {
    ...save,
    shopPoints: save.shopPoints - cost,
    shards: save.shards + shardsToAdd,
    unlockedSkills,
    ownedEquipment,
    materials,
    pity,
    summonHistory: [...historyAdditions.reverse(), ...save.summonHistory].slice(0, 60),
    combatStats: {
      ...save.combatStats,
      totalSummons: save.combatStats.totalSummons + count,
      duplicatesConverted: save.combatStats.duplicatesConverted + dupCount,
    },
  };

  return {
    ok: true,
    costPaid: cost,
    items,
    nextSave,
  };
}
