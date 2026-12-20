import type {
  ConsumableDefinition,
  MaterialDefinition,
  SpecialItemDefinition,
} from '../types/rpg';

export const CONSUMABLES_CATALOG: readonly ConsumableDefinition[] = [
  {
    id: 'cons_binary_potion',
    name: 'Poción Binaria',
    rarity: 'common',
    iconKey: 'potion_hp',
    description: 'Restaura inmediatamente +14 HP durante el combate.',
    effectType: 'heal_hp',
    potency: 14,
    shopCostPoints: 80,
  },
  {
    id: 'cons_great_elixir',
    name: 'Elixir de Determinación',
    rarity: 'rare',
    iconKey: 'potion_great',
    description: 'Restaura +32 HP y estabiliza el alma en combates críticos.',
    effectType: 'heal_hp',
    potency: 32,
    shopCostPoints: 210,
  },
  {
    id: 'cons_chrono_tonic',
    name: 'Tónico Crono',
    rarity: 'uncommon',
    iconKey: 'potion_cd',
    description: 'Reinicia al instante los enfriamientos de tus 4 habilidades.',
    effectType: 'cooldown_reset',
    potency: 1,
    shopCostPoints: 160,
  },
  {
    id: 'cons_fury_vial',
    name: 'Frasco de Furia (∞)',
    rarity: 'epic',
    iconKey: 'potion_fury',
    description: 'Aumenta todo tu daño en un +35% durante 8 segundos.',
    effectType: 'attack_boost',
    potency: 0.35,
    durationMs: 8000,
    shopCostPoints: 260,
  },
  {
    id: 'cons_aegis_capsule',
    name: 'Cápsula Égida',
    rarity: 'rare',
    iconKey: 'potion_shield',
    description: 'Otorga un escudo protector instantáneo de +22 puntos.',
    effectType: 'shield_grant',
    potency: 22,
    durationMs: 8000,
    shopCostPoints: 190,
  },
];

export const MATERIALS_CATALOG: readonly MaterialDefinition[] = [
  {
    id: 'mat_code_scrap',
    name: 'Retazo de Código',
    rarity: 'common',
    iconKey: 'mat_scrap',
    description: 'Material básico obtenido al resolver ecuaciones. Sirve para mejorar habilidades Nv.2-3.',
    shopCostPoints: 50,
    shopCostShards: 4,
  },
  {
    id: 'mat_arith_essence',
    name: 'Esencia Aritmética',
    rarity: 'uncommon',
    iconKey: 'mat_essence',
    description: 'Polvo lógico concentrado usado en mejoras de habilidades medias.',
    shopCostPoints: 110,
    shopCostShards: 8,
  },
  {
    id: 'mat_fracture_core',
    name: 'Núcleo de Fractura',
    rarity: 'rare',
    iconKey: 'mat_core',
    description: 'Fragmento cristalizado de la grieta. Requerido para mejoras Nv.3-4.',
    shopCostPoints: 220,
    shopCostShards: 16,
  },
  {
    id: 'mat_star_dust',
    name: 'Polvo Estelar',
    rarity: 'epic',
    iconKey: 'mat_dust',
    description: 'Residuo cósmico de jefes poderosos para maestría Nv.4-5.',
    shopCostPoints: 420,
    shopCostShards: 30,
  },
  {
    id: 'mat_divine_crystal',
    name: 'Cristal Divino',
    rarity: 'legendary',
    iconKey: 'mat_crystal',
    description: 'Material supremo para llevar habilidades al nivel máximo (Nv.5).',
    shopCostPoints: 850,
    shopCostShards: 60,
  },
];

export const SPECIAL_ITEMS_CATALOG: readonly SpecialItemDefinition[] = [
  {
    id: 'spec_first_fracture_seal',
    name: 'Sello de la Primera Grieta',
    rarity: 'uncommon',
    iconKey: 'seal',
    description: 'Emblema conmemorativo otorgado por tu primera victoria RPG.',
    passiveBonusText: 'Prueba de iniciación del calculista.',
  },
  {
    id: 'spec_boss_hunter_emblem',
    name: 'Emblema Cazajefes',
    rarity: 'rare',
    iconKey: 'emblem',
    description: 'Trofeo obtenido al derrotar a un Jefe de Ecuación por primera vez.',
    passiveBonusText: 'Acredita dominio frente a jefes multi-fase.',
  },
  {
    id: 'spec_master_key_100',
    name: 'Llave del Centenario',
    rarity: 'epic',
    iconKey: 'key',
    description: 'Reliquia otorgada al superar el Nivel 100 de dificultad matemática.',
    passiveBonusText: 'Símbolo de rango Experto.',
  },
  {
    id: 'spec_omega_relic',
    name: 'Reliquia Omega 1000',
    rarity: 'divine',
    iconKey: 'relic',
    description: 'Objeto único legendario reservado para quienes conquistan el Desafío Final Nv.1000.',
    passiveBonusText: 'Honor supremo de Calculator Fracture.',
  },
];

export const CONSUMABLES_BY_ID: Record<string, ConsumableDefinition> = Object.fromEntries(
  CONSUMABLES_CATALOG.map((c) => [c.id, c])
);

export const MATERIALS_BY_ID: Record<string, MaterialDefinition> = Object.fromEntries(
  MATERIALS_CATALOG.map((m) => [m.id, m])
);

export const SPECIAL_ITEMS_BY_ID: Record<string, SpecialItemDefinition> = Object.fromEntries(
  SPECIAL_ITEMS_CATALOG.map((s) => [s.id, s])
);
