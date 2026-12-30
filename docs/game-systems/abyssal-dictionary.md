# Sistema: Dicionário do Abismo — *Myths of the Abyss*

## 1. Objetivo do Sistema

O **Dicionário do Abismo** é o centro unificado de consulta e progressão permanente de *Myths of the Abyss* (`A Sombra — Ecos dos Mitos`). Ele centraliza em uma única interface monocromática (*LIMBO dark fantasy*) o aprendizado das regras reais, a enciclopédia dinâmica do universo (*Códice Abissal*), as `50` Conquistas, o *Altar das Cinzas*, o *Sistema de Combate*, a *Progressão e Economia*, um *Glossário* alfabético e o panorama de *Mitologia & Referências*.

### Benefícios Centrais
- Elimina a fragmentação da Tela Inicial (`Como Jogar`, `Altar das Cinzas`, `Conquistas` e `Códice Abissal` separados em quatro botões/modais isolados).
- Permite consulta **durante qualquer fase da partida** (`MAP`, `COMBAT`, `EVENT`, `SHOP`, `PREPARATION`, `REWARD`, `DIVINE_CHOICE`) através da barra superior (`HudBar`) ou do *Menu da Jornada* (`GlobalModals`), sem obrigar o jogador a abandonar a tela atual.
- Consome diretamente os catálogos de `src/data/` (`GameCatalogs`) e o estado persistido (`RunHistoryState` / `MetaProgressionState`), impedindo divergência entre interface e regras reais.

---

## 2. Pesquisa e Referências de Design

- ***Slay the Spire* — Compendium (Card Library / Relics / Potion Lab):** catálogo central vivo ligado diretamente aos bancos reais de dados, com filtros limpos por categoria e ausência de texto decorativo excessivo em combate.
- ***Hades* — Códice do Submundo:** registros que se preenchem progressivamente por encontros e vitórias, recompensando exploração sem esconder regras fundamentais de combate.
- **Princípio de *Just-in-Time* & *Progressive Disclosure*:** manter na tela principal apenas o que orienta a decisão imediata do jogador, deslocando fórmulas, tabelas econômicas, estratégias de chefe e referências mitológicas para consulta rápida sob demanda.

---

## 3. Inventário de Informações e Classificação

| Domínio | Exemplo de Dado | Classificação | Destino Final |
|---|---|---|---|
| Prévia de dano pós-Defesa, ameaça inimiga, intenções, Energia, Status em campo | `CombatScreen`, `EnemyStageView`, `EntityHealthBar` | **Essencial (A)** | Mantido na arena de combate |
| Descrição da Dádiva selecionada e projeção de HP/atributos | `DivineChoiceScreen` | **Contextual (B)** | Mantido na escolha divinizada |
| Detalhes de atributos ao clicar `F·A·I·C` / Relíquias na HUD | `HudBar` | **Contextual (B)** | Popover sob demanda na HUD |
| Regras estendidas de Turno 0, Custo X, Escolta `< 5` batalhas, tabela de Moedas Abissais e estratégias de Chefe | Anteriormente resumidos ou ausentes | **Consulta (C)** | Centralizados no **Dicionário do Abismo** |
| Dica estática pós-batalha em `RewardScreen` e 4 entradas fragmentadas no Menu Inicial | `RewardScreen`, `StartScreen` | **Redundante (D)** | Movido/consolidado no **Dicionário** |

---

## 4. Estrutura das 8 Categorias e Hierarquia de Navegação

1. **`Como Jogar` (`HOW_TO_PLAY`)** — 5 artigos curtos e expansíveis: *Objetivo & Mitos*, *Hexágonos & Escolta*, *Energia, Atalhos & Chave Ancestral*, *Atributos & Status* e *Evolução & Dicas*.
2. **`Códice Abissal` (`CODEX`)** — 6 sub-abas dinâmicas lendo `GameCatalogs`:
   - `Mitos (6)`: miniatura, cultura, categoria (`Menor` / `Épico` / `Apocalíptico`), progresso (`Não Visitado` / `Explorado` / `Chefe Abatido` / `Vitória Completa`) e Chefe.
   - `Bestiário Vivo (36)`: filtro `Todos / Comuns / Elites / Chefes`, traços especiais (`traitTitle` / `traitSummary`), guia tático dos Chefes (`BOSS_GUIDES`) e `Ciclo de Intenções` após `1ª` derrota.
   - `Eventos (19)`: agrupados em Eventos dos Mitos, Transversais da Chave (`Atos 2–3`) e Mutações Duais (`Atos 2–3`), exibindo `EventArtwork`, narrativa e escolhas após registro.
   - `Arquivo da Sombra`: `70` cartas coletáveis (com prévia de versão `+`), `temp_loki_illusion` isolada em *Cartas Temporárias*, `30` Relíquias + `18` passivas, `16` Dádivas Divinas, `3` Oferendas Preparadas, `8` Ecos de Abertura, `7` Pactos de Desafio e `6` Mutações Duais.
   - `Atributos & Status`: ficha dinâmica de `A Sombra` (`catalogs.races.shadow`) + matriz exata dos 4 atributos e 4 status.
   - `Crônica de Jornadas`: vitórias, derrotas, histórico recente e **Exportar / Restaurar Save (.json)**.
3. **`Conquistas` (`ACHIEVEMENTS`)** — Reutiliza integralmente `AchievementsPanel` (`50` conquistas, `7` categorias, `4` dificuldades, segredos ocultos, barra geral e soma exata `6.400` moedas).
4. **`Altar das Cinzas` (`ALTAR`)** — Reutiliza integralmente `MetaShopPanel` (loja única, `100 / 500 / 1.000`, travas `0 / 1 / 5` vitórias, alternância ON/OFF e reembolso `100%`, sem loja duplicada).
5. **`Sistema de Combate` (`COMBAT_SYSTEM`)** — Ordem do Turno 0 / Emboscada, fórmula de escala (`teto`), ordem `Força -> Fraqueza`, Custo `X`, Poderes, Exaurir e tabela dos 6 Chefes.
6. **`Progressão & Economia` (`PROGRESSION`)** — Curva entre atos, tabela de Ouro (combates/Loja/Santuário) e fórmula exata de Moedas Abissais + Multiplicadores de Risco.
7. **`Glossário` (`GLOSSARY`)** — Índice alfabético A–Z e filtro por categoria de termos mecânicos reais.
8. **`Mitologia & Referências` (`MYTHOLOGY`)** — Separação explícita entre tradição mitológica (Grega, Japonesa, Nórdica), adaptação mecânica e criações originais do universo da Sombra.

---

## 5. Regras de Descoberta Progressiva

- **Justiça tática:** regras de combate, atributos, status, ofertas públicas e descrições gerais dos 6 Mitos estão sempre acessíveis e nunca bloqueiam decisões justas.
- **Registro exploratório (`RunHistoryState`):**
  - `visitedMythIds` registra automaticamente cada Mito visitado na jornada.
  - `seenEventIds` registra eventos encontrados em nós `?`.
  - `encounteredEnemyIds` / `defeatedEnemyIds` registram criaturas ao entrar em combate (liberando HP/AGI/lore e traço do Chefe em curso) e revelam o `Ciclo de Intenções` após a 1ª derrota.
  - `seenCardIds`, `seenRelicVisualIds` e `seenDivineElementIds` registram itens obtidos ou oferecidos ao jogador.
  - Conquistas com `secret: true` mantêm título/descrição ocultos até serem desbloqueadas.
- Compatibilidade total preservada com saves `v1`, `v2`, `v3` (`HISTORY_SCHEMA_VERSION = 3`).

---

## 6. Decisões de UX e Arquitetura Técnica

- **Pesquisa global em títulos e conteúdo (`src/core/meta/dictionarySearch.ts`):** busca normalizada (sem dependência de acentos) varre títulos, sumários, corpos de artigos, linhas de tabelas, definições do glossário, entradas reveladas do Códice, Conquistas não-secretas e melhorias do Altar, respeitando sigilo de entidades ainda não encontradas.
- **Navegação histórica & Links internos:** pilha `Voltar` (`←`) / `Avançar` (`→`), histórico recente de consultas e links internos diretos entre artigos, glossário, Códice, Conquistas e Altar.
- **Favoritos leves:** salvamento de artigos/verbetes favoritos em `shadow_myths_dict_bookmarks_v1` via `safeStorage`.
- **Arquivos principais:**
  - `src/core/types/dictionary.ts` e `src/core/meta/dictionarySearch.ts`
  - `src/core/persistence/migrations.ts` (`visitedMythIds`, `seenEventIds`)
  - `src/data/abyssalDictionary.ts`
  - `src/ui/components/AbyssalDictionaryModal.tsx` e `AbyssalDictionaryModal.module.css`
  - `src/ui/components/CodexModal.tsx` (`CodexPanel`), `AchievementsModal.tsx` (`AchievementsPanel`), `MetaShopModal.tsx` (`MetaShopPanel`)
  - `src/ui/context/GameContext.tsx`, `GlobalModals.tsx`, `HudBar.tsx`, `StartScreen.tsx`, `RewardScreen.tsx`
