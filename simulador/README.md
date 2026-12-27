# Simulador de Combate e Campanhas — Myths of the Abyss

Simulador determinístico *headless* criado na Fase 2 (`simulador/combate`), **sem alterar nenhum valor ou regra de `src/`**, reutilizando diretamente o motor puro do jogo (`initCombat`, `playCard`, `endPlayerTurn`, `resolveCardValue`, `applyDivineElementChoice`, `createInitialRunState` e `runReducer`).

## Estrutura

- `profiles.ts`: 3 perfis independentes de decisão (`aleatorio`, `agressivo`, `defensivo`) para combate, navegação de mapa (`>= 5` batalhas vs rota aleatória), recompensas, Dádivas Divinas, Lojas, Altares de Preparação e Eventos.
- `engine.ts`: adaptadores *headless* de combate isolado (`simulateSingleCombat`) e campanha completa de 3 Atos (`simulateCampaign`) dirigidos diretamente por `src/core/`.
- `parity.ts`: bateria de verificação de paridade passo a passo entre o simulador e chamadas diretas a `src/core/` (`PLAYER_FIRST`, `ENEMY_FIRST`/emboscada Turno 0, determinismo de seeds e campanhas completas via `runReducer`).
- `benchmarks.ts`: matriz de 1.000 lutas por perfil contra cada um dos 36 inimigos (108.000 combates) + 1.000 campanhas completas por perfil (3.000 campanhas cobrindo todas as 8 ordens de mitos).
- `experiments.ts`: ensaios adicionais com pacotes reais de grupos/duplas e escolta do Chefe (`< 5` batalhas), análise do **Yamata no Orochi** (forma atual vs queda por 8 cabeças), sensibilidade quantitativa da **Issue `#71`** (`POISON`/`WEAK`) e simulação comparativa **Antes vs Depois** via `GameCatalogs` clonado (exclusivo em memória).
- `main.ts` / `run.mjs`: compilação via `esbuild` local e geração de `results.json`.
- `RELATORIO.md`: relatório consolidado com os 5 maiores problemas de balanceamento, métricas completas e validação antes/depois dos ajustes sugeridos.

## Como Executar

```bash
node simulador/run.mjs
```

A execução roda primeiro os testes de paridade (`runParityChecks()`) e aborta imediatamente em caso de divergência antes de iniciar as simulações em massa.
