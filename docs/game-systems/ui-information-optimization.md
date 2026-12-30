# Otimização de Informação e Redução de *UI Flood*

## 1. Diagnóstico Inicial da Interface

A auditoria completa de todas as telas (`StartScreen`, `MapScreen`, `CombatScreen`, `RewardScreen`, `ShopScreen`, `PreparationScreen`, `EventScreen`, `DivineChoiceScreen`, `EndRunScreen`), overlays (`GlobalModals`, `DeckModal`, `MythRouletteOverlay`, `CodexModal`, `AchievementsModal`, `MetaShopModal`) e HUD (`HudBar`, `EntityHealthBar`, `EnemyStageView`) identificou os seguintes pontos de excesso ou fragmentação:

1. **Fragmentação no Menu Principal (`StartScreen.tsx`):** 4 botões e estados separados (`Como Jogar`, `Altar das Cinzas`, `Conquistas` e `Códice Abissal`) competiam verticalmente com `Continuar Jornada` e `Nova Jornada`, comprimindo a navegação em paisagem mobile (`<= 520px` de altura) e exigindo múltiplos cliques para cruzar informações relacionadas.
2. **Ausência de Consulta em Partida (`HudBar.tsx` / `GlobalModals.tsx`):** durante combates, eventos ou lojas, o jogador não conseguia consultar guias de status (`Fraqueza`, `Veneno`, `Custo X`), regras de escolta ou o Bestiário sem sair para o Menu Inicial.
3. **Dica Repetitiva Pós-Combate (`RewardScreen.tsx`):** a mensagem fixa *"Dica: Cada mito garante ao menos 5 batalhas, 1 evento, 1 loja e o santuário antes do Chefe."* era renderizada ao pé de **toda** tela de espólios, mesmo dezenas de combates após já ter sido compreendida.
4. **Explicação Longa em Configuração de Nova Jornada (`StartScreen.tsx` — `run-setup-modal`):** texto descritivo extenso repetido na seção de Mutações Pós-Vitória, sem atalho direto para regras econômicas ou do Altar.
5. **Sub-utilização de Metadados de Chefes (`CodexModal.tsx`):** `traitTitle` e `traitSummary` dos 6 Chefes existiam em `src/data/enemies.ts`, mas não apareciam ao consultar o Códice Abissal.

---

## 2. Matriz de Decisões (Mantido vs Resumido vs Movido vs Removido)

| Elemento / Tela | Decisão | Justificativa & Regra de Clareza |
|---|---|---|
| `StartScreen.tsx`: 4 botões + 4 modais (`Como Jogar`, `Altar`, `Conquistas`, `Códice`) | **Consolidado (Movido)** no botão único **`Dicionário do Abismo`** | Menu inicial reduzido para 4 ações principais com linha compacta de status (`Altar ◆ · Conquistas · Criaturas`), preservando a silhueta *LIMBO* intacta. |
| `RewardScreen.tsx`: dica estática ao final de toda vitória | **Removido da tela de espólios (Movido)** para `Dicionário -> Como Jogar -> Hexágonos & Escolta` | Elimina poluição repetitiva após cada combate; a advertência real de escolta continua visível no `MapScreen` apenas quando `< 5` batalhas. |
| `StartScreen.tsx` (`run-setup-modal`): texto longo de Mutações Duais | **Resumido** para 1 linha objetiva + atalho direto `Ver regras →` | Reduz densidade textual do modal pré-run sem esconder a condição de desbloqueio dos Atos 2–3. |
| `HudBar.tsx` e `GlobalModals.tsx` (*Menu da Jornada*) | **Aprimorado sob demanda** com ícone discreto de livro e opção no menu de pausa | Consulta imediata mid-run de mecânicas, glossário e chefes sem perder ou interromper a partida. |
| `CombatScreen.tsx`: prévia de dano pós-Defesa, ameaça inimiga, Turno 0, atalhos `[1–0]` / toque, traço de Chefe (`EnemyStageView`) | **Mantido integralmente** | Informações essenciais à tomada de decisão tática imediata em combate. |
| `EventScreen.tsx`, `ShopScreen.tsx`, `PreparationScreen.tsx`, `DivineChoiceScreen.tsx` | **Mantido integralmente** | Todos exibem custos, condições, risco letal (`⚠`), projeção de HP/atributos e efeitos de compra diretamente no ponto de decisão. |

---

## 3. Impacto Esperado na Experiência

- **Iniciantes:** encontram um ponto único e pesquisável (`Dicionário do Abismo`) que explica passo a passo Turno 0, Escolta `< 5`, Chave Ancestral, Custo `X`, Status e Lojas, em vez de 5 tópicos soltos.
- **Jogadores experientes:** acessam fórmulas exatas, tabela de Chefes e ganhos de Moedas Abissais sem sair da partida, enquanto as telas recorrentes (*Menu Inicial*, *Espólios*, *Setup*) permanecem limpas e respiráveis em desktop e celular.
- **Manutenção e Escalabilidade:** zero duplicação de dados ou lojas — `CodexPanel`, `AchievementsPanel` e `MetaShopPanel` compartilham uma única implementação ligada a `GameCatalogs`.
