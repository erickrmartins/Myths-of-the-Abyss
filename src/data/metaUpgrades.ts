import type {
  MetaStatUpgradeDefinition,
  MetaUpgradeCategoryDefinition,
  StatKey,
} from '../core/types';

/**
 * Extensible category registry for the permanent shop (Section 7.3).
 * Initial implementation exposes ATTRIBUTES cleanly while preserving typed slots
 * for future cosmetic, economy, or pool-expansion upgrades.
 */
export const META_UPGRADE_CATEGORIES: readonly MetaUpgradeCategoryDefinition[] = [
  {
    id: 'ATTRIBUTES',
    title: 'Atributos da Sombra',
    description:
      'Modificadores permanentes aplicados ao início de cada nova jornada sem alterar os atributos-base.',
    enabled: true,
  },
  {
    id: 'COSMETICS',
    title: 'Ecos Visuais (Em Breve)',
    description: 'Variações sutis da silhueta e halos de cinza da Sombra.',
    enabled: false,
  },
  {
    id: 'ECONOMY',
    title: 'Presságios de Riqueza (Em Breve)',
    description: 'Ajustes de economia e controle de escolhas entre mitos.',
    enabled: false,
  },
];

/**
 * Vampire-Survivors-inspired permanent stat upgrades across all 4 core character stats.
 * Fixed tier progression: 100 / 500 / 1,000 per attribute (total across all 4 stats = 6,400 coins).
 * Victory gates: Level 1 = no requirement, Level 2 = 1 victory, Level 3 = 5 victories.
 */
export const META_STAT_UPGRADES: Record<StatKey, MetaStatUpgradeDefinition> = {
  agility: {
    stat: 'agility',
    name: 'Agilidade',
    description:
      'Aumenta a iniciativa inicial contra emboscadas e escala cartas baseadas em Agilidade.',
    category: 'ATTRIBUTES',
    tiers: [
      {
        level: 1,
        id: 'agility_1',
        title: 'Agilidade I',
        cost: 100,
        statDelta: 1,
        requiredVictories: 0,
        summary: '+1 Agilidade inicial',
      },
      {
        level: 2,
        id: 'agility_2',
        title: 'Agilidade II',
        cost: 500,
        statDelta: 1,
        requiredVictories: 1,
        summary: '+1 Agilidade inicial',
      },
      {
        level: 3,
        id: 'agility_3',
        title: 'Agilidade III',
        cost: 1000,
        statDelta: 1,
        requiredVictories: 5,
        summary: '+1 Agilidade inicial',
      },
    ],
  },
  strength: {
    stat: 'strength',
    name: 'Força',
    description:
      'Amplifica o dano das cartas de combate físico escaladas por Força.',
    category: 'ATTRIBUTES',
    tiers: [
      {
        level: 1,
        id: 'strength_1',
        title: 'Força I',
        cost: 100,
        statDelta: 1,
        requiredVictories: 0,
        summary: '+1 Força inicial',
      },
      {
        level: 2,
        id: 'strength_2',
        title: 'Força II',
        cost: 500,
        statDelta: 1,
        requiredVictories: 1,
        summary: '+1 Força inicial',
      },
      {
        level: 3,
        id: 'strength_3',
        title: 'Força III',
        cost: 1000,
        statDelta: 1,
        requiredVictories: 5,
        summary: '+1 Força inicial',
      },
    ],
  },
  intellect: {
    stat: 'intellect',
    name: 'Intelecto',
    description:
      'Potencializa cartas de Defesa, Cura e aplicação de status escaladas por Intelecto.',
    category: 'ATTRIBUTES',
    tiers: [
      {
        level: 1,
        id: 'intellect_1',
        title: 'Intelecto I',
        cost: 100,
        statDelta: 1,
        requiredVictories: 0,
        summary: '+1 Intelecto inicial',
      },
      {
        level: 2,
        id: 'intellect_2',
        title: 'Intelecto II',
        cost: 500,
        statDelta: 1,
        requiredVictories: 1,
        summary: '+1 Intelecto inicial',
      },
      {
        level: 3,
        id: 'intellect_3',
        title: 'Intelecto III',
        cost: 1000,
        statDelta: 1,
        requiredVictories: 5,
        summary: '+1 Intelecto inicial',
      },
    ],
  },
  constitution: {
    stat: 'constitution',
    name: 'Constituição',
    description:
      'Cada nível concede +1 Constituição (+10 HP Máx., guarda inicial contra emboscada e escala de cartas).',
    category: 'ATTRIBUTES',
    tiers: [
      {
        level: 1,
        id: 'constitution_1',
        title: 'Constituição I',
        cost: 100,
        statDelta: 1,
        requiredVictories: 0,
        summary: '+1 Constituição (+10 HP Máx.)',
      },
      {
        level: 2,
        id: 'constitution_2',
        title: 'Constituição II',
        cost: 500,
        statDelta: 1,
        requiredVictories: 1,
        summary: '+1 Constituição (+10 HP Máx.)',
      },
      {
        level: 3,
        id: 'constitution_3',
        title: 'Constituição III',
        cost: 1000,
        statDelta: 1,
        requiredVictories: 5,
        summary: '+1 Constituição (+10 HP Máx.)',
      },
    ],
  },
};
