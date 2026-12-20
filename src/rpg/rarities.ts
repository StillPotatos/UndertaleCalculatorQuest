import type { RarityId, RarityMeta } from '../types/rpg';

export const RARITIES: Record<RarityId, RarityMeta> = {
  common: {
    id: 'common',
    label: 'Común',
    shortLabel: 'COM',
    color: '#b8b8c2',
    bgColor: '#141418',
    borderColor: '#484854',
    glowColor: 'rgba(184, 184, 194, 0.16)',
    dropRatePct: 45,
    statMultiplier: 1.0,
    duplicateShards: 5,
    rankOrder: 1,
  },
  uncommon: {
    id: 'uncommon',
    label: 'Poco común',
    shortLabel: 'P.COM',
    color: '#4ade80',
    bgColor: '#0c1912',
    borderColor: '#22c55e',
    glowColor: 'rgba(74, 222, 128, 0.22)',
    dropRatePct: 25,
    statMultiplier: 1.25,
    duplicateShards: 12,
    rankOrder: 2,
  },
  rare: {
    id: 'rare',
    label: 'Raro',
    shortLabel: 'RARO',
    color: '#38bdf8',
    bgColor: '#0b1722',
    borderColor: '#0ea5e9',
    glowColor: 'rgba(56, 189, 248, 0.26)',
    dropRatePct: 15,
    statMultiplier: 1.55,
    duplicateShards: 25,
    rankOrder: 3,
  },
  epic: {
    id: 'epic',
    label: 'Épico',
    shortLabel: 'ÉPICO',
    color: '#c084fc',
    bgColor: '#181024',
    borderColor: '#a855f7',
    glowColor: 'rgba(192, 132, 252, 0.32)',
    dropRatePct: 8,
    statMultiplier: 1.95,
    duplicateShards: 50,
    rankOrder: 4,
  },
  legendary: {
    id: 'legendary',
    label: 'Legendario',
    shortLabel: 'LEG',
    color: '#f59e0b',
    bgColor: '#1e1508',
    borderColor: '#d97706',
    glowColor: 'rgba(245, 158, 11, 0.38)',
    dropRatePct: 4,
    statMultiplier: 2.45,
    duplicateShards: 100,
    rankOrder: 5,
  },
  mythic: {
    id: 'mythic',
    label: 'Mítico',
    shortLabel: 'MÍT',
    color: '#fb7185',
    bgColor: '#210c14',
    borderColor: '#e11d48',
    glowColor: 'rgba(251, 113, 133, 0.44)',
    dropRatePct: 2,
    statMultiplier: 3.1,
    duplicateShards: 200,
    rankOrder: 6,
  },
  divine: {
    id: 'divine',
    label: 'Divino',
    shortLabel: 'DIV',
    color: '#fde047',
    bgColor: '#221d08',
    borderColor: '#eab308',
    glowColor: 'rgba(253, 224, 71, 0.52)',
    dropRatePct: 1,
    statMultiplier: 3.9,
    duplicateShards: 400,
    rankOrder: 7,
  },
};

export const RARITY_ORDER: readonly RarityId[] = [
  'common',
  'uncommon',
  'rare',
  'epic',
  'legendary',
  'mythic',
  'divine',
];

export function getRarityMeta(rarity: RarityId): RarityMeta {
  return RARITIES[rarity] ?? RARITIES.common;
}

export function isHighRarity(rarity: RarityId): boolean {
  return rarity === 'legendary' || rarity === 'mythic' || rarity === 'divine';
}
