import type {
  CharacterAttributes,
  CombatStats,
  EquipmentDefinition,
  EquipmentSlot,
  PassiveEffectId,
  RpgSaveState,
} from '../types/rpg';
import { getEquipmentById } from './equipment';
import { getSkillById } from './skills';

export const BASE_CHARACTER_STATS: CombatStats = {
  maxHp: 24,
  defense: 0,
  attack: 10,
  magicPower: 10,
  speed: 215,
  critChance: 0.08,
  critDamage: 1.5,
  regenPerSec: 0,
  cooldownHaste: 0,
};

export function getXpForNextCharLevel(level: number): number {
  const safe = Math.max(1, Math.floor(level));
  return Math.round(90 + safe * 45 + Math.pow(safe, 1.35) * 14);
}

export function computePlayerCombatStats(save: RpgSaveState): {
  stats: CombatStats;
  passives: PassiveEffectId[];
  buildLabel: string;
} {
  const lvlBonus = Math.max(0, save.charLevel - 1);
  const attr: CharacterAttributes = save.attributes;

  const stats: CombatStats = {
    maxHp: BASE_CHARACTER_STATS.maxHp + lvlBonus * 2 + attr.vitality * 4,
    defense: BASE_CHARACTER_STATS.defense + Math.floor(lvlBonus * 0.4) + attr.resilience * 1.5,
    attack: BASE_CHARACTER_STATS.attack + Math.floor(lvlBonus * 0.9) + attr.strength * 2.5,
    magicPower: BASE_CHARACTER_STATS.magicPower + Math.floor(lvlBonus * 0.9) + attr.intellect * 2.5,
    speed: BASE_CHARACTER_STATS.speed + attr.agility * 6,
    critChance: BASE_CHARACTER_STATS.critChance + attr.agility * 0.012,
    critDamage: BASE_CHARACTER_STATS.critDamage,
    regenPerSec: BASE_CHARACTER_STATS.regenPerSec + attr.vitality * 0.12,
    cooldownHaste: BASE_CHARACTER_STATS.cooldownHaste + attr.intellect * 0.015,
  };

  const passivesSet = new Set<PassiveEffectId>();
  const slots: EquipmentSlot[] = [
    'helmet',
    'chest',
    'gloves',
    'boots',
    'accessory1',
    'accessory2',
  ];

  for (const slot of slots) {
    const eqId = save.equippedGear[slot];
    const eq = getEquipmentById(eqId);
    if (!eq) continue;
    applyEquipmentStats(stats, eq);
    if (eq.passiveId && eq.passiveId !== 'none') {
      passivesSet.add(eq.passiveId);
    }
  }

  // Clamp sensible bounds so builds stay balanced and playable
  stats.maxHp = Math.max(20, Math.round(stats.maxHp));
  stats.defense = Math.max(0, Math.round(stats.defense));
  stats.attack = Math.max(6, Math.round(stats.attack));
  stats.magicPower = Math.max(6, Math.round(stats.magicPower));
  stats.speed = Math.min(340, Math.max(185, Math.round(stats.speed)));
  stats.critChance = Math.min(0.75, Math.max(0, Number(stats.critChance.toFixed(3))));
  stats.critDamage = Math.min(3.2, Math.max(1.25, Number(stats.critDamage.toFixed(2))));
  stats.regenPerSec = Math.min(12, Math.max(0, Number(stats.regenPerSec.toFixed(2))));
  stats.cooldownHaste = Math.min(0.45, Math.max(0, Number(stats.cooldownHaste.toFixed(3))));

  if (passivesSet.has('mana_surge')) {
    stats.cooldownHaste = Math.min(0.48, Number((stats.cooldownHaste + 0.06).toFixed(3)));
  }

  const buildLabel = detectBuildArchetype(stats, save.equippedSkills);

  return {
    stats,
    passives: Array.from(passivesSet),
    buildLabel,
  };
}

function applyEquipmentStats(target: CombatStats, eq: EquipmentDefinition): void {
  const s = eq.stats;
  if (s.maxHp) target.maxHp += s.maxHp;
  if (s.defense) target.defense += s.defense;
  if (s.attack) target.attack += s.attack;
  if (s.magicPower) target.magicPower += s.magicPower;
  if (s.speed) target.speed += s.speed;
  if (s.critChance) target.critChance += s.critChance;
  if (s.critDamage) target.critDamage += s.critDamage;
  if (s.regenPerSec) target.regenPerSec += s.regenPerSec;
  if (s.cooldownHaste) target.cooldownHaste += s.cooldownHaste;
}

export function detectBuildArchetype(
  stats: CombatStats,
  equippedSkills: [string | null, string | null, string | null, string | null]
): string {
  const skillCats = equippedSkills
    .map((id) => getSkillById(id)?.category)
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  if (stats.regenPerSec >= 1.4 || skillCats.filter((c) => c === 'heal').length >= 2) {
    return 'Build Regeneración';
  }
  if (stats.critChance >= 0.28) {
    return 'Build Crítico';
  }
  if (stats.defense >= 14 || skillCats.includes('shield')) {
    return 'Build Defensiva';
  }
  if (stats.speed >= 265) {
    return 'Build Velocidad';
  }
  if (stats.magicPower > stats.attack + 6 || stats.cooldownHaste >= 0.16) {
    return 'Build Mágica';
  }
  if (stats.attack >= 22) {
    return 'Build Daño';
  }
  return 'Calculista Equilibrado';
}

export function getSkillUpgradeCost(currentLevel: number): {
  canUpgrade: boolean;
  shardsCost: number;
  materialId: string;
  materialQty: number;
} {
  if (currentLevel >= 5) {
    return { canUpgrade: false, shardsCost: 0, materialId: 'mat_divine_crystal', materialQty: 0 };
  }
  switch (currentLevel) {
    case 1:
      return { canUpgrade: true, shardsCost: 10, materialId: 'mat_code_scrap', materialQty: 3 };
    case 2:
      return { canUpgrade: true, shardsCost: 22, materialId: 'mat_arith_essence', materialQty: 3 };
    case 3:
      return { canUpgrade: true, shardsCost: 45, materialId: 'mat_fracture_core', materialQty: 3 };
    case 4:
      return { canUpgrade: true, shardsCost: 85, materialId: 'mat_star_dust', materialQty: 2 };
    default:
      return { canUpgrade: false, shardsCost: 0, materialId: 'mat_divine_crystal', materialQty: 0 };
  }
}
