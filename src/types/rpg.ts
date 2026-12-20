import type { BattleOperator } from './game';

export type RarityId =
  | 'common'
  | 'uncommon'
  | 'rare'
  | 'epic'
  | 'legendary'
  | 'mythic'
  | 'divine';

export interface RarityMeta {
  id: RarityId;
  label: string;
  shortLabel: string;
  color: string;
  bgColor: string;
  borderColor: string;
  glowColor: string;
  dropRatePct: number; // Sum across all 7 rarities = 100
  statMultiplier: number;
  duplicateShards: number;
  rankOrder: number;
}

export type SkillCategory =
  | 'quick'
  | 'charged'
  | 'aoe'
  | 'projectile'
  | 'magic'
  | 'shield'
  | 'heal'
  | 'poison'
  | 'burn'
  | 'ultimate';

export type SkillVisualStyle =
  | 'slash'
  | 'heavy_slash'
  | 'charged_beam'
  | 'shockwave'
  | 'homing_bolts'
  | 'arcane_sigil'
  | 'aegis_barrier'
  | 'vital_pulse'
  | 'venom_cloud'
  | 'solar_flare'
  | 'supernova';

export type StatusEffectType = 'poison' | 'burn' | 'shield' | 'regen' | 'fury' | 'slow';

export interface SkillStatusPayload {
  type: StatusEffectType;
  target: 'enemy' | 'player';
  durationMs: number;
  potency: number; // damage/tick, heal/tick, or shield HP
}

export interface SkillDefinition {
  id: string;
  name: string;
  iconKey: string;
  glyph: string;
  rarity: RarityId;
  category: SkillCategory;
  description: string;
  baseDamage: number;
  healAmount?: number;
  shieldAmount?: number;
  cooldownMs: number;
  chargeMs?: number;
  scalingStat: 'attack' | 'magicPower' | 'maxHp' | 'hybrid';
  critBonus?: number;
  projectileCount?: number;
  clearsEnemyProjectiles?: boolean;
  statusEffect?: SkillStatusPayload;
  visualStyle: SkillVisualStyle;
  accentColor: string;
  soundKey:
    | 'skill_slash'
    | 'skill_charged'
    | 'skill_aoe'
    | 'skill_projectile'
    | 'skill_magic'
    | 'skill_shield'
    | 'skill_heal'
    | 'skill_dot'
    | 'skill_ultimate';
  lv3BonusDesc: string;
  lv5BonusDesc: string;
}

export type EquipmentSlot =
  | 'helmet'
  | 'chest'
  | 'gloves'
  | 'boots'
  | 'accessory1'
  | 'accessory2';

export type EquipmentCategory = 'armor' | 'accessory';

export type ArmorSlot = 'helmet' | 'chest' | 'gloves' | 'boots';

export type PassiveEffectId =
  | 'none'
  | 'thorns'
  | 'vampiric'
  | 'mana_surge'
  | 'iron_fortress'
  | 'ember_aura'
  | 'chrono_step'
  | 'executioner'
  | 'divine_grace';

export interface CombatStats {
  maxHp: number;
  defense: number;
  attack: number;
  magicPower: number;
  speed: number;
  critChance: number; // 0..0.75
  critDamage: number; // e.g. 1.55 = +55%
  regenPerSec: number;
  cooldownHaste: number; // 0..0.45 reduction
}

export interface EquipmentDefinition {
  id: string;
  name: string;
  category: EquipmentCategory;
  allowedSlots: EquipmentSlot[];
  rarity: RarityId;
  iconKey: string;
  description: string;
  stats: Partial<CombatStats>;
  passiveId?: PassiveEffectId;
  passiveName?: string;
  passiveDesc?: string;
  visualStyle: {
    primaryColor: string;
    secondaryColor: string;
    trimColor: string;
    pattern: 'visor' | 'crest' | 'horns' | 'crown' | 'halo' | 'plate' | 'robe' | 'core' | 'wings' | 'gauntlet' | 'claw' | 'greaves' | 'thruster' | 'ring' | 'amulet';
  };
}

export type ConsumableEffectType =
  | 'heal_hp'
  | 'cooldown_reset'
  | 'attack_boost'
  | 'shield_grant'
  | 'regen_boost';

export interface ConsumableDefinition {
  id: string;
  name: string;
  rarity: RarityId;
  iconKey: string;
  description: string;
  effectType: ConsumableEffectType;
  potency: number;
  durationMs?: number;
  shopCostPoints: number;
}

export interface MaterialDefinition {
  id: string;
  name: string;
  rarity: RarityId;
  iconKey: string;
  description: string;
  shopCostPoints?: number;
  shopCostShards?: number;
}

export interface SpecialItemDefinition {
  id: string;
  name: string;
  rarity: RarityId;
  iconKey: string;
  description: string;
  passiveBonusText?: string;
}

export type InventoryCategory =
  | 'skills'
  | 'armor'
  | 'accessories'
  | 'consumables'
  | 'materials'
  | 'special';

export type EnemyArchetype =
  | 'sum_sentinel'
  | 'sub_wraith'
  | 'mul_automaton'
  | 'div_arbiter'
  | 'prime_echo'
  | 'boss_hand'
  | 'boss_abacus'
  | 'boss_architect'
  | 'boss_omega';

export interface EnemyTemplate {
  id: string;
  name: string;
  title: string;
  archetype: EnemyArchetype;
  isBoss: boolean;
  level: number;
  tierName: string;
  maxHp: number;
  attackDamage: number;
  defense: number;
  phaseCount: number;
  operator: BattleOperator;
  specialMoveName: string;
  accentColor: string;
  taunts: string[];
}

export interface CharacterAttributes {
  vitality: number; // +MaxHP & small regen
  strength: number; // +Attack
  intellect: number; // +MagicPower & Cooldown Haste
  agility: number; // +Speed & Crit Chance
  resilience: number; // +Defense
}

export interface VisualVisibilityPrefs {
  helmet: boolean;
  chest: boolean;
  gloves: boolean;
  boots: boolean;
  accessories: boolean;
}

export interface SummonHistoryEntry {
  id: string;
  timestamp: string;
  kind: 'skill' | 'equipment';
  itemId: string;
  itemName: string;
  rarity: RarityId;
  isDuplicate: boolean;
  shardsGained: number;
}

export interface PityState {
  pullsSinceEpic: number;      // Guaranteed Epic+ at 10
  pullsSinceLegendary: number; // Guaranteed Legendary+ at 40
  pullsSinceMythic: number;    // Guaranteed Mythic+ at 90
  totalPulls: number;
}

export type MissionPeriod = 'daily' | 'weekly' | 'milestone';

export interface MissionProgressEntry {
  progress: number;
  claimed: boolean;
}

export interface RpgCombatStatsSummary {
  totalDamageDealt: number;
  totalHealingDone: number;
  bossesDefeated: number;
  skillsCastCount: number;
  criticalHitsCount: number;
  noHitVictories: number;
  highestSingleHit: number;
  totalSummons: number;
  duplicatesConverted: number;
  firstClearTiers: string[];
}

export interface RpgSaveState {
  version: number;
  shopPoints: number;
  shards: number;
  charLevel: number;
  charXp: number;
  attributePoints: number;
  attributes: CharacterAttributes;
  /** Map of skillId -> upgrade level (1..5) */
  unlockedSkills: Record<string, number>;
  /** Always length 4; null for empty slot */
  equippedSkills: [string | null, string | null, string | null, string | null];
  /** Map of equipmentId -> count owned */
  ownedEquipment: Record<string, number>;
  equippedGear: Record<EquipmentSlot, string | null>;
  visibleGear: VisualVisibilityPrefs;
  consumables: Record<string, number>;
  equippedConsumableId: string | null;
  materials: Record<string, number>;
  specialItems: Record<string, number>;
  pity: PityState;
  summonHistory: SummonHistoryEntry[];
  dailyKey: string;
  weeklyKey: string;
  dailyMissions: Record<string, MissionProgressEntry>;
  weeklyMissions: Record<string, MissionProgressEntry>;
  milestoneMissions: Record<string, MissionProgressEntry>;
  unlockedAchievements: Record<string, string>; // id -> ISO date
  claimedAchievements: Record<string, boolean>;
  combatStats: RpgCombatStatsSummary;
}

export interface RpgBattleRewardSummary {
  shopPointsEarned: number;
  charXpEarned: number;
  leveledUpTo: number | null;
  attributePointsGained: number;
  isFirstVictoryEver: boolean;
  isFirstTierClear: boolean;
  streakBonusPoints: number;
  noDamageBonus: boolean;
  materialsGained: Array<{ id: string; name: string; qty: number; rarity: RarityId }>;
  consumablesGained: Array<{ id: string; name: string; qty: number; rarity: RarityId }>;
  specialItemsGained: Array<{ id: string; name: string; qty: number; rarity: RarityId }>;
  newlyUnlockedAchievements: string[];
}
