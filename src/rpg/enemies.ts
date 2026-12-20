import type { BattleOperator } from '../types/game';
import type { EnemyArchetype, EnemyTemplate } from '../types/rpg';
import { getDifficultyTier } from '../game/difficulty';

const BOSS_MILESTONE_LEVELS = new Set([5, 10, 15, 25, 40, 50, 75, 100, 150, 200, 250, 350, 500, 750, 1000]);

export function isBossEncounter(level: number, resultValue: number): boolean {
  if (BOSS_MILESTONE_LEVELS.has(level)) return true;
  if (level >= 10 && level % 10 === 0) return true;
  // Also allow special boss trigger on exact multiples of 1000 or iconic 666/777/999 results >= Lv 5
  const absInt = Math.round(Math.abs(resultValue));
  if (level >= 5 && (absInt === 666 || absInt === 777 || absInt === 999)) return true;
  return false;
}

const ARCHETYPES_BY_OPERATOR: Record<
  BattleOperator,
  { archetype: EnemyArchetype; name: string; title: string; specialMoveName: string; accentColor: string }
> = {
  '+': {
    archetype: 'sum_sentinel',
    name: 'CENTINELA SUMATORIO',
    title: 'Guardián de Simetría',
    specialMoveName: 'Convergencia Binaria',
    accentColor: '#f4f4f2',
  },
  '-': {
    archetype: 'sub_wraith',
    name: 'ESPECTRO DE RESTA',
    title: 'Sombra de Sustracción',
    specialMoveName: 'Vacío Contractivo',
    accentColor: '#a1a1aa',
  },
  '*': {
    archetype: 'mul_automaton',
    name: 'AUTÓMATA FACTORIAL',
    title: 'Matriz Geométrica',
    specialMoveName: 'Espiral Exponencial',
    accentColor: '#38bdf8',
  },
  '/': {
    archetype: 'div_arbiter',
    name: 'ÁRBITRO DEL COCIENTE',
    title: 'Verdugo Seccional',
    specialMoveName: 'Fractura de Cuadrante',
    accentColor: '#c084fc',
  },
  single: {
    archetype: 'prime_echo',
    name: 'ECO PRIMORDIAL',
    title: 'Entidad Pura',
    specialMoveName: 'Resonancia Absoluta',
    accentColor: '#e4e4e7',
  },
};

export function generateEnemyForBattle(params: {
  level: number;
  operator: BattleOperator;
  resultValue: number;
  streak?: number;
}): EnemyTemplate {
  const level = Math.max(1, Math.min(1000, Math.round(params.level || 1)));
  const tier = getDifficultyTier(level);
  const boss = isBossEncounter(level, params.resultValue);

  // Sublinear RPG HP scaling so early fights feel brisk (~10-20s) and high-level bosses feel epic
  const progress = Math.pow((level - 1) / 999, 0.72);
  const baseHp = Math.round(58 + level * 1.6 + progress * 920);
  const maxHp = boss ? Math.round(baseHp * 1.65) : baseHp;

  // Enemy attack damage (player starts around 20-30 HP, scales with armor/level up to 100+ HP)
  const attackDamage = Math.max(
    3,
    Math.round(3 + progress * 16 + (boss ? 2 : 0))
  );

  // Enemy defense scales smoothly so attack upgrades & gear matter
  const defense = Math.round(progress * 18 + (boss ? 3 : 0));

  const phaseCount = boss
    ? level >= 250
      ? 3
      : 2
    : level >= 150
    ? 2
    : 1;

  if (boss) {
    if (level >= 1000) {
      return {
        id: `boss_omega_${level}`,
        name: 'SOBERANO OMEGA',
        title: 'Jefe del Desafío Final',
        archetype: 'boss_omega',
        isBoss: true,
        level,
        tierName: tier.name,
        maxHp,
        attackDamage,
        defense,
        phaseCount: 3,
        operator: params.operator,
        specialMoveName: 'Singularidad Absoluta',
        accentColor: '#fde047',
        taunts: [
          'Has llegado al límite del cálculo.',
          'Cada dígito converge en mí.',
          'FASE FINAL: ¡SOBREVIVE AL INFINITO!',
        ],
      };
    }

    if (level >= 250) {
      return {
        id: `boss_architect_${level}`,
        name: 'ARQUITECTO DE FRACTURAS',
        title: `Jefe · ${tier.name}`,
        archetype: 'boss_architect',
        isBoss: true,
        level,
        tierName: tier.name,
        maxHp,
        attackDamage,
        defense,
        phaseCount,
        operator: params.operator,
        specialMoveName: 'Colapso Matricial',
        accentColor: '#fb7185',
        taunts: [
          'Tu ecuación será reescrita.',
          'Las manos ejecutan la sentencia.',
          '¡No podrás esquivar el axioma!',
        ],
      };
    }

    if (level >= 50) {
      return {
        id: `boss_abacus_${level}`,
        name: 'EL ÁBACO ABISAL',
        title: `Jefe · ${tier.name}`,
        archetype: 'boss_abacus',
        isBoss: true,
        level,
        tierName: tier.name,
        maxHp,
        attackDamage,
        defense,
        phaseCount,
        operator: params.operator,
        specialMoveName: 'Juicio Decimal',
        accentColor: '#f59e0b',
        taunts: [
          'Cada cuenta exige un sacrificio.',
          'La balanza se inclina en tu contra.',
          '¡Aumenta la cadencia del juicio!',
        ],
      };
    }

    return {
      id: `boss_hand_${level}`,
      name: 'LA MANO DEL RESULTADO',
      title: `Jefe Guardián · NV.${level}`,
      archetype: 'boss_hand',
      isBoss: true,
      level,
      tierName: tier.name,
      maxHp,
      attackDamage,
      defense,
      phaseCount,
      operator: params.operator,
      specialMoveName: 'Puño del Operador',
      accentColor: '#c82832',
      taunts: [
        'Las manos custodian el resultado.',
        'Demuestra tu determinación.',
        '¡Prepárate para la fase final!',
      ],
    };
  }

  const base = ARCHETYPES_BY_OPERATOR[params.operator] ?? ARCHETYPES_BY_OPERATOR.single;
  return {
    id: `${base.archetype}_${level}`,
    name: base.name,
    title: `${base.title} · ${tier.name}`,
    archetype: base.archetype,
    isBoss: false,
    level,
    tierName: tier.name,
    maxHp,
    attackDamage,
    defense,
    phaseCount,
    operator: params.operator,
    specialMoveName: base.specialMoveName,
    accentColor: base.accentColor,
    taunts: [
      'Cada dígito reclama su peso.',
      'Tus reflejos desafían la ecuación.',
      'Las manos trazan la ley del cálculo.',
    ],
  };
}
