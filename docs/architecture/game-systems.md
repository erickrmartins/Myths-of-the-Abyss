# Sistemas do Jogo

## 1. Objetivo do Documento
Apresentar uma visão integrada dos subsistemas de gameplay, explicando o *core loop* completo de uma partida e apontando para as fontes oficiais de cada regra.

## 2. Descrição dos Subsistemas
1. **Gestão de Jornada (`Run`):** Controla início, sorteio de 3 mitos, derrota (*permadeath*) e vitória ([Gerenciamento de Estado](state-management.md)).
2. **Mapa e Exploração (`Map`):** Gerencia os 10 hexágonos por mito (`1–8` encontros, `9` Preparação, `10` Chefe) ([Mapa e Exploração](map-and-exploration.md)).
3. **Combate (`Combat`):** Resolve turnos, energia, compra/descarte, escalonamento por atributos e status ([Sistema de Combate](combat-system.md)).
4. **Progressão por Elementos Divinos (`Divine Progression`):** Aplica a escolha pós-Chefe (Mitos 1 e 2) de 1 entre 4 Elementos Divinos (`+2/+1` nos stats, recálculo de `HP = Constituição × 10`, passiva exclusiva e item modular em camada) ([Progressão de Personagem](character-progression.md)).
5. **Eventos, Lojas, Preparação e Relíquias (`Events & Rewards`):** Gerencia recompensas pós-combate, Relíquias únicas (`18 × 30`) em Elites, Lojas (`SHOP` com Oferendas, Aprimoramento `+` e Reroll) nos 6 mitos, Preparação (Hex 9) e 19 eventos ([Eventos e Recompensas](events-and-rewards.md)).
6. **Modificadores Passivos, Pactos e Mutações (`Modifiers / Hooks`):** Pipeline declarativo unificado (`dispatchCombatHooks`) englobando Pactos (`7`), Traits de Chefe (`6`), Mutações Duais (`6`), Passivas Divinas (`16`), Relíquias (`18`), Poderes (`6`) e Oferendas (`3`) ([Arquitetura de Sistemas](system-architecture.md)).

## 3. Fluxo do Core Loop

```mermaid
flowchart TD
    Start["Inicio: A Sombra (Stats 1/1/1/1 | HP 10) + Sorteio de 3 Mitos"] --> Map["Mapa do Mito Atual (10 Hexagonos)"]
    Map -->|Combate Comum| Combat["Combate por Turnos (Cartas)"]
    Map -->|Elite| EliteCombat["Combate Elite"]
    Combat -->|Vitoria| Reward["Recompensa: Carta (1 de 3) + Ouro"]
    EliteCombat -->|Vitoria| EliteReward["Reliquia Unica + Recompensa"]
    Combat -->|HP = 0| Defeat["Derrota (Permadeath - Reinicia do Zero)"]
    EliteCombat -->|HP = 0| Defeat
    Reward --> Map
    EliteReward --> Map
    Map -->|Evento| Event["Resolucao de Evento Mitologico"]
    Event --> Map
    Map -->|Loja| Shop["Loja (Cartas / Reliquias / Oferendas / Aprimorar + / Remover)"]
    Shop --> Map
    Map -->|Preparacao Hex 9| Prep["Cura 25% HP / Altar 100% / Temperar +"]
    Prep --> Map
    Map -->|Chefe Mito 1 ou 2 Hex 10| BossMid["Chefe do Mito"]
    BossMid -->|Vitoria| ChooseDiv["Escolhe 1 de 4 Elementos Divinos (+2/+1 + Passiva + Item)"]
    BossMid -->|HP = 0| Defeat
    ChooseDiv --> NextMyth["Proximo Mito"]
    NextMyth --> Map
    Map -->|Chefe Mito 3 Hex 10| BossFinal["Chefe Apocaliptico (Loki ou Tifon)"]
    BossFinal -->|Vitoria| Victory["Vitoria da Jornada (3 Mitos Superados)"]
    BossFinal -->|HP = 0| Defeat
```

## 4. Responsabilidades e Limites
- Nenhum subsistema acessa diretamente os detalhes internos de outro; toda troca ocorre por meio de contratos tipados no `RunState`.
- Cada mito é autocontido em seu bestiário, eventos, Lojas e Elementos Divinos (para Mitos Menores e Épicos), enquanto o pool de habilidades passivas das Relíquias de Elites é global à partida sem repetição.

## 5. Relacionamento com Outros Sistemas
- Fontes oficiais detalhadas: [Sistema de Mitos](myths-system.md), [Progressão de Personagem](character-progression.md), [Sistema de Combate](combat-system.md), [Mapa e Exploração](map-and-exploration.md), [Eventos e Recompensas](events-and-rewards.md) e [Gerenciamento de Estado](state-management.md).

## 6. Regras e Restrições
- Não há sistema de XP, subida automática de nível ou classes de RPG.
- Todos os 6 mitos incluem pelo menos 5 batalhas nos hexágonos 1–8 (`6` com `PACT_LONG_MARCH`) e 1 Loja (`SHOP`) para uso do Ouro no MVP v0.1.

## 7. Decisões de Design e Estado Atual
- **Decidido:** *Core loop* completo em torno de 3 mitos sorteados dentre 6 mitos de 10 hexágonos, Elementos Divinos pós-Chefe (1 e 2) com passivas, Relíquias híbridas em Elites/Lojas, Pactos, Mutações Duais, Códice Abissal e *permadeath*.
- **Estado de Implementação:** **Implementado e ativo (`v0.1`)** em `src/core/`, `src/data/` e `src/ui/` com paridade verificada no `simulador/`.
