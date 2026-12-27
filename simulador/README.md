# Simulador de Combate e Campanhas — Myths of the Abyss

Simulador determinístico *headless* sincronizado com o rebalanceamento pós-`#71` (`#93–#102`), reutilizando diretamente o motor puro do jogo (`initCombat`, `playCard`, `endPlayerTurn`, `resolveCardValue`, `applyDivineElementChoice`, `createInitialRunState` e `runReducer`).

## Meta Oficial de Taxa de Vitória (`#94`)

- **`aleatorio`:** `<= 1%`
- **`agressivo`:** `20%–30%`
- **`defensivo`:** `35%–45%` *(com progressão decrescente Ato 1 → Ato 3, evitando trivialização no Ato 3)*

## Estrutura

- `profiles.ts`: 3 perfis independentes de decisão (`aleatorio`, `agressivo`, `defensivo`) para combate, navegação de mapa (`>= 5` batalhas vs rota aleatória), recompensas, Dádivas Divinas, Lojas, Altares de Preparação e Eventos.
- `engine.ts`: adaptadores *headless* de combate isolado (`simulateSingleCombat`) e campanha completa de 3 Atos (`simulateCampaign`) dirigidos diretamente por `src/core/`.
- `parity.ts`: bateria de verificação de paridade passo a passo entre o simulador e chamadas diretas a `src/core/` (`PLAYER_FIRST`, `ENEMY_FIRST`/emboscada Turno 0, cantrips de custo `0`, determinismo de seeds e campanhas completas via `runReducer`).
- `benchmarks.ts`: matriz de 1.000 lutas por perfil contra cada um dos 36 inimigos (108.000 combates) + 1.000 campanhas completas por perfil (3.000 campanhas cobrindo todas as 8 ordens de mitos).
- `experiments.ts`: ensaios adicionais com pacotes reais de grupos/duplas e escolta do Chefe (`< 5` batalhas), análise do **Yamata no Orochi** (forma atual vs queda por 8 cabeças), sensibilidade quantitativa de regras de status e simulação comparativa via `GameCatalogs` clonado (exclusivo em memória).
- `main.ts` / `run.mjs`: compilação via `esbuild` local e geração de `results.json` e `RELATORIO.md`.
- `RELATORIO.md`: relatório consolidado com métricas atualizadas pós-`#71` e avaliação comparativa contra a meta oficial.

## Como Executar

```bash
node simulador/run.mjs
```

A execução roda primeiro os testes de paridade (`runParityChecks()`) e aborta imediatamente em caso de divergência antes de iniciar as simulações em massa.
