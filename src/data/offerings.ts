import type { PreparedOfferingDefinition } from '../core/types';

/**
 * Single-combat consumables sold in Shops (max 1 active slot per run before next combat, #112).
 */
export const PREPARED_OFFERINGS: Record<string, PreparedOfferingDefinition> = {
  offering_turbid_incense: {
    id: 'offering_turbid_incense',
    name: 'Incenso Turvo',
    description: 'No próximo combate, aplica 2 Fraqueza no inimigo mais ágil no início da luta.',
    price: 20,
    combatHooks: [
      {
        id: 'offering_hook_incense',
        name: 'Incenso Turvo',
        trigger: 'ON_COMBAT_START',
        effectKind: 'APPLY_FASTEST_ENEMY_STATUS',
        statusId: 'WEAK',
        value: 2,
      },
    ],
  },
  offering_protective_ash: {
    id: 'offering_protective_ash',
    name: 'Cinza Protetora',
    description: 'Inicia o próximo combate com +8 de Defesa.',
    price: 30,
    combatHooks: [
      {
        id: 'offering_hook_ash',
        name: 'Cinza Protetora',
        trigger: 'ON_COMBAT_START',
        effectKind: 'GAIN_BLOCK',
        value: 8,
      },
    ],
  },
  offering_icarus_oil: {
    id: 'offering_icarus_oil',
    name: 'Óleo de Ícaro',
    description: 'Concede +1 Energia no 1º turno do próximo combate.',
    price: 35,
    combatHooks: [
      {
        id: 'offering_hook_oil',
        name: 'Óleo de Ícaro',
        trigger: 'ON_COMBAT_START',
        effectKind: 'GAIN_ENERGY',
        value: 1,
      },
    ],
  },
};
