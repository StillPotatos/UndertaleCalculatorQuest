import type { MissionPeriod, RarityId } from '../types/rpg';

export interface MissionDefinition {
  id: string;
  period: MissionPeriod;
  title: string;
  description: string;
  target: number;
  minCharLevel?: number;
  rewards: {
    shopPoints: number;
    charXp: number;
    shards?: number;
    materialId?: string;
    materialQty?: number;
    consumableId?: string;
    consumableQty?: number;
  };
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  rarity: RarityId;
  rewardPoints: number;
  rewardShards: number;
  rewardCharXp: number;
}

export const DAILY_MISSIONS: readonly MissionDefinition[] = [
  {
    id: 'daily_win_2',
    period: 'daily',
    title: 'Calentamiento Aritmético',
    description: 'Gana 2 combates RPG hoy.',
    target: 2,
    rewards: { shopPoints: 220, charXp: 80, materialId: 'mat_code_scrap', materialQty: 2 },
  },
  {
    id: 'daily_cast_12',
    period: 'daily',
    title: 'Dominio Táctico',
    description: 'Usa 12 habilidades en combate.',
    target: 12,
    rewards: { shopPoints: 180, charXp: 70, consumableId: 'cons_binary_potion', consumableQty: 1 },
  },
  {
    id: 'daily_boss_1',
    period: 'daily',
    title: 'Cazador de Jefes Diario',
    description: 'Derrota a 1 Jefe de Ecuación.',
    target: 1,
    rewards: { shopPoints: 340, charXp: 120, shards: 12 },
  },
];

export const WEEKLY_MISSIONS: readonly MissionDefinition[] = [
  {
    id: 'weekly_win_10',
    period: 'weekly',
    title: 'Maestro de la Grieta',
    description: 'Consigue 10 victorias esta semana.',
    target: 10,
    rewards: { shopPoints: 950, charXp: 320, materialId: 'mat_fracture_core', materialQty: 2 },
  },
  {
    id: 'weekly_summon_5',
    period: 'weekly',
    title: 'Invocador Constante',
    description: 'Realiza 5 invocaciones en la tienda.',
    target: 5,
    rewards: { shopPoints: 650, charXp: 220, shards: 25 },
  },
  {
    id: 'weekly_high_lvl',
    period: 'weekly',
    title: 'Desafío Elevado',
    description: 'Supera 3 combates de nivel 25 o superior.',
    target: 3,
    minCharLevel: 2,
    rewards: { shopPoints: 1100, charXp: 400, materialId: 'mat_star_dust', materialQty: 1 },
  },
];

export const MILESTONE_MISSIONS: readonly MissionDefinition[] = [
  {
    id: 'mile_lvl_10',
    period: 'milestone',
    title: 'Hito: Nivel Matemático 10',
    description: 'Supera un combate de dificultad NV.10 o superior.',
    target: 1,
    rewards: { shopPoints: 450, charXp: 150, consumableId: 'cons_great_elixir', consumableQty: 2 },
  },
  {
    id: 'mile_lvl_50',
    period: 'milestone',
    title: 'Hito: Nivel Matemático 50',
    description: 'Supera un combate de dificultad NV.50 o superior.',
    target: 1,
    rewards: { shopPoints: 1200, charXp: 420, shards: 40, materialId: 'mat_fracture_core', materialQty: 3 },
  },
  {
    id: 'mile_lvl_100',
    period: 'milestone',
    title: 'Hito: Centenario NV.100',
    description: 'Supera un combate de dificultad NV.100 o superior.',
    target: 1,
    rewards: { shopPoints: 2500, charXp: 900, shards: 80, materialId: 'mat_divine_crystal', materialQty: 1 },
  },
  {
    id: 'mile_char_lv5',
    period: 'milestone',
    title: 'Ascenso del Calculista NV.5',
    description: 'Alcanza el nivel de personaje 5.',
    target: 5,
    rewards: { shopPoints: 600, charXp: 200, shards: 25 },
  },
];

export const ALL_MISSIONS: readonly MissionDefinition[] = [
  ...DAILY_MISSIONS,
  ...WEEKLY_MISSIONS,
  ...MILESTONE_MISSIONS,
];

export const ACHIEVEMENTS_CATALOG: readonly AchievementDefinition[] = [
  {
    id: 'ach_first_win',
    title: 'Primera Fractura Sellada',
    description: 'Obtén tu primera victoria en combate RPG.',
    rarity: 'common',
    rewardPoints: 250,
    rewardShards: 10,
    rewardCharXp: 60,
  },
  {
    id: 'ach_first_boss',
    title: 'Matador de Guardianes',
    description: 'Derrota a tu primer Jefe.',
    rarity: 'uncommon',
    rewardPoints: 400,
    rewardShards: 15,
    rewardCharXp: 120,
  },
  {
    id: 'ach_no_hit',
    title: 'Intocable',
    description: 'Gana un combate RPG sin recibir ningún punto de daño.',
    rarity: 'rare',
    rewardPoints: 650,
    rewardShards: 30,
    rewardCharXp: 180,
  },
  {
    id: 'ach_streak_5',
    title: 'Racha Imparable',
    description: 'Alcanza una racha de 5 victorias seguidas.',
    rarity: 'rare',
    rewardPoints: 700,
    rewardShards: 25,
    rewardCharXp: 200,
  },
  {
    id: 'ach_summon_10',
    title: 'Llamado del Vacío',
    description: 'Realiza 10 invocaciones en total.',
    rarity: 'uncommon',
    rewardPoints: 450,
    rewardShards: 20,
    rewardCharXp: 110,
  },
  {
    id: 'ach_collector_12',
    title: 'Arsenal Creciente',
    description: 'Colecciona al menos 12 habilidades o piezas de equipo distintas.',
    rarity: 'epic',
    rewardPoints: 900,
    rewardShards: 45,
    rewardCharXp: 250,
  },
  {
    id: 'ach_skill_lv5',
    title: 'Maestría Absoluta',
    description: 'Mejora una habilidad hasta el nivel máximo (Nv.5).',
    rarity: 'epic',
    rewardPoints: 1000,
    rewardShards: 50,
    rewardCharXp: 300,
  },
  {
    id: 'ach_legendary_pull',
    title: 'Destino Dorado',
    description: 'Consigue un objeto o habilidad Legendario, Mítico o Divino.',
    rarity: 'legendary',
    rewardPoints: 1200,
    rewardShards: 60,
    rewardCharXp: 350,
  },
  {
    id: 'ach_divine_pull',
    title: 'Bendición Divina',
    description: 'Obtén una reliquia o habilidad de rareza Divina.',
    rarity: 'divine',
    rewardPoints: 2500,
    rewardShards: 120,
    rewardCharXp: 600,
  },
  {
    id: 'ach_level_100',
    title: 'Conquistador Centenario',
    description: 'Supera el nivel matemático 100.',
    rarity: 'mythic',
    rewardPoints: 2200,
    rewardShards: 90,
    rewardCharXp: 550,
  },
];

export function getTodayKey(d = new Date()): string {
  return d.toISOString().slice(0, 10);
}

export function getWeekKey(d = new Date()): string {
  const date = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}
