# Sistema de Combate

> **SSOT (Fonte Única de Verdade):** Este documento define todas as regras do combate por turnos, fórmula de escalonamento, pilhas de cartas e o conjunto oficial de status do MVP.

## 1. Objetivo do Documento
Especificar a mecânica de combate por turnos baseada em cartas, o escalonamento dinâmico por atributos e a arquitetura de execução de efeitos e *hooks*.

## 2. Descrição do Sistema
O combate é **baseado em turnos usando cartas**. O jogador gerencia Energia limitada a cada turno para jogar cartas de ataque, defesa, cura ou efeito, reagindo às **intenções sempre visíveis** dos inimigos.

Os números das cartas são calculados em tempo real a partir dos atributos do personagem ([Progressão de Personagem](character-progression.md)) e dos modificadores ativos em combate.

## 3. Responsabilidades
- Gerenciar as 3 pilhas de cartas do combate: Compra (*Draw Pile*), Mão (*Hand*) e Descarte (*Discard Pile*).
- Controlar Energia por turno e validar se uma carta pode ser jogada.
- Calcular valores finais via `resolveCardValue(effect, stats, activeModifiers)`.
- Executar efeitos das cartas (incluindo golpes múltiplos) e disparar *Event Hooks* para **Relíquias obtidas em Elites** e futuras mutações.
- Executar padrões simples de intenção dos inimigos.

## 4. Funcionamento Esperado

### Ciclo de Turno e Regras Confirmadas
```mermaid
sequenceDiagram
    participant P as Jogador
    participant C as Motor de Combate
    participant E as Inimigo

    C->>C: Inicio do Turno (Zera Defesa do Jogador + Tick Veneno/Queimadura + onTurnStart)
    C->>P: Restaura Energia (3) e compra 5 cartas (limite 10 na mao)
    C->>E: Exibe Intencao do proximo turno
    loop Enquanto houver Energia e cartas jogaveis
        P->>C: Joga Carta
        C->>C: resolveCardValue(effect, stats, activeModifiers) com Math.ceil
        C->>E: Aplica dano/status ou concede Defesa/Cura ao Jogador
    end
    P->>C: Encerra Turno
    C->>E: Fase Inimiga (Zera Defesa se nao permanente + Tick Veneno/Queimadura + Executa Intencao)
    C->>C: Pos-fase Inimiga (Hook ON_TURN_END + Descarta mao restante)
    C->>C: Verifica vitoria (HP inimigo <= 0) ou derrota (HP Sombra <= 0)
```

### Escalonamento por Atributos (Decidido)
`Valor Final = Math.ceil(Valor Base + (Atributo do Personagem * Multiplicador))`

- **Arredondamento:** Sempre **para mais (`Math.ceil`)** caso o multiplicador produza frações.
- **Exemplo:** Uma carta de *Poção de Vida* possui `Cura: 5 + Constituição`. Com `Constituição = 1` (A Sombra inicial), cura `6`; após obter um Elemento Divino focado em Constituição (`Constituição = 3`), passa a curar `8`, mantendo sua relevância durante toda a jornada.

### Regras Fechadas do Combate (Decidido)
| Regra | Definição Oficial no MVP |
|---|---|
| **Energia por turno** | **3** (padrão inicial) |
| **Iniciativa por turno** | Definida no **início de cada turno** comparando `player.agility` vs `enemy.agility` (`player.agility >= enemy.agility` → jogador age primeiro) |
| **Compra por turno** | **5 cartas** (se a pilha de compras acabar, embaralha o descarte na pilha de compras determinísticamente) |
| **Limite máximo de mão** | **10 cartas** (cartas compradas acima de 10 vão direto para o descarte) |
| **Defesa** | Absorve dano até o início do próximo turno do portador, quando **zera** |
| **Veneno (`X`)** | Causa **`-X` de HP por turno** e **dura o combate todo** (na Sombra, limitado ao teto de `max(3, floor(HP máx × 0.2))` para evitar acúmulo infinito) |
| **Queimadura (`X`)** | Causa **`-X` de HP no turno** e **passa em seguida** (expira após aplicar o dano do turno) |
| **Força (`X`)** | Concede **`+X` de dano por golpe/ataque** (em cartas do jogador e ataques/multi-hits dos inimigos) e **dura o combate todo** |
| **Fraqueza (`X`)** | Reduz o dano por golpe proporcionalmente em **`-20%` por pilha** (teto `-50%`, arredondado para baixo com mínimo `1` quando o dano bruto `> 0`) e **dura o combate todo** |
| **Intenções** | Sempre visíveis antes da ação do jogador (ataque simples, ataque múltiplo `Dano × N`, defesa ou aplicação de status) |
| **Vitória Rápida (≤ 3 turnos)** | Ao vencer combate não-Chefe em até **3 turnos**, a Sombra recupera até **`+8 HP`** (limitado ao `HP máx.`) |

## 5. Relacionamento com Outros Sistemas
- Valores atuais dos 4 atributos: [Progressão de Personagem](character-progression.md).
- Relíquias de Elites escutam eventos via *Event Hooks*: [Arquitetura de Sistemas](system-architecture.md) e [Eventos e Recompensas](events-and-rewards.md).
- Inimigos e chefes que utilizam esses status: [Bestiário](bestiary.md).

## 6. Regras e Restrições
- A interface deve exibir o **valor final já calculado** na carta usando a mesma função pura `resolveCardValue(effect, stats, activeModifiers)` do motor `core/`.
- Não codificar efeitos por ID de carta; usar composição declarativa ([Modelos de Dados](data-models.md)).

## 7. Estado Atual (`v0.1`)
- **Estado de Implementação:** **Implementado e ativo (`v0.1`) em `src/core/combat/`.**
- **Catálogo de Cartas (`src/data/cards.ts`):** `4` cartas iniciais (formando o deck inicial de `8` cartas) + `60` cartas temáticas (`10` por mito em `6` mitos jogáveis) = `64` definições, todas com aprimoramento `+` declarativo (`upgrade`), incluindo `6` Poderes contínuos (`POWER`) com `powerHooks` e `1` carta temporária exclusiva de encontro (`TEMP_COMBAT_CARDS.temp_loki_illusion`).
- **Chave Ancestral & Passivas em Combate:** Carga `1/1` por Mito (`USE_ANCESTRAL_KEY` com modos `SEAL` e `RIFT` a custo `0`), pipeline unificado `dispatchCombatHooks` (`CHALLENGE_PACTS -> BOSS_TRAITS -> MUTATIONS -> DIVINE_PASSIVES -> RELICS -> ACTIVE_POWERS -> PREPARED_OFFERING`), traits exclusivos nos `6` Chefes e preservação de escudo inicial durante emboscadas `ENEMY_FIRST`.
- **Rebalanceamento e Calibração (`#94–#110`):** Vitória rápida (`<= 3t`, `+8 HP`), defesa/roubo de vida exaurível em cartas ofensivas e calibração dos Chefes validada no `simulador/`.
