# Roadmap de Desenvolvimento

## 1. Objetivo do Documento
Organizar as etapas incrementais de implementação do projeto, suas dependências e o checklist de entregas.

## 2. Estado Atual
O projeto encontra-se com a **Etapa 0 concluída** (Game Design, Narrativa de Mitos, Direção Artística da Sombra e Contratos Arquiteturais alinhados). Nenhuma linha de código de aplicação foi escrita ainda.

## 3. Plano de Implementação em Etapas

### Etapa 0 — Alinhamento e Documentação (Concluída)
Decisões de stack, protagonista **A Sombra** com chave física, remoção de classes em favor dos **Elementos Divinos** (Mitos I e II), Relíquias híbridas de Elites, Lojas nos 3 mitos, Preparação (25% cura / descarte + gacha 10% nada), números base (`HP = Constituição × 10`, `Ouro = 0`, status `-X`/`+X`, mão `10`, `Math.ceil`) e topologia linear de 10 hexes fechadas.

### Etapa 1 — Fundação Técnica e Motor Core (Sem UI)
**Objetivo:** Ter todo o motor puro validado via Vitest em `tests/core/` antes de montar telas.
1. Inicializar projeto **Vite + React + TypeScript + Vitest** (`base: './'` no Vite, CSS Modules e `public/assets/`).
2. Criar contratos em `src/core/types/` conforme [Modelos de Dados](data-models.md).
3. Implementar `src/core/rng/` (RNG determinístico com *seed*).
4. Implementar `resolveCardValue` (`Math.ceil`), pilhas, energia, mão (`10`), bloqueio e status (`Veneno`, `Queimadura`, `Força`, `Fraqueza`) em `src/core/combat/`.
5. Implementar seleção e acúmulo de Elementos Divinos em `src/core/divine/` (`+2/+1`, recálculo de `maxHp = constitution * 10`).
6. Implementar sorteio único de Relíquias de Elite, Preparação (Hex 9), Lojas e máquina de estados em `src/core/events/` e `src/core/run/`.
7. Escrever suíte de testes unitários em `tests/core/`.

### Etapa 2 — MVP Jogável Vertical (Vertical Slice) e Assets Base
**Objetivo:** Completar 1 *run* inteira no navegador através dos 3 mitos.
1. Implementar `src/core/map/` carregando a sequência exata de 10 hexágonos por mito (suportando `nextNodeIds[]` e bypass de Relíquia).
2. Povoar `src/data/` para os 3 mitos (*Labirinto de Dédalo*, *Odisseia de Odisseu*, *Ragnarök*): baralho inicial, ~25–30 cartas, inimigos/Elites/Chefes, pool inicial de habilidades de Relíquias, 8 Elementos Divinos (Mitos I e II), Lojas e Eventos.
3. Implementar `useReducer` + React Context e adaptador de `localStorage` entre nós em `src/ui/hooks/`.
4. Construir as 9 telas em `src/ui/screens/` (`Start`, `Map`, `Combat`, `Reward`, `Shop`, `Preparation`, `DivineChoice`, `Event`, `EndRun`) + `ShadowLayeredSprite`.
5. Produzir sprite base transparente da Sombra (`384×384`), itens modulares dos Mitos I e II e sprites/placeholders dos inimigos e Chefes.

### Etapa 3 — Balanceamento Completo e Polimento Visual
1. Ajustar HP/dano exatos dos monstros de [Bestiário](bestiary.md), preços das Lojas e curvas de raridade das cartas.
2. Refinar feedback visual de palco (animações procedurais CSS na Sombra e nos inimigos, intenções e composição em camadas).

### Etapa 4 — Expansões Pós-MVP (Futuro)
- Ativar **ramificação completa** no mapa de 10 hexágonos (`nextNodeIds[]` múltiplos por camada).
- Adicionar novos mitos em cada categoria (Menor, Épico, Apocalíptico) para ampliar a variedade aleatória.
- Novas origens jogáveis além de `A Sombra` e sistema de mutações.
- Meta-progressão opcional e empacotamento Desktop (Tauri/Electron) para distribuição além do itch.io.

## 4. Relacionamento com Outros Sistemas
- Escopo geral: [Visão Geral do Projeto](project-overview.md).
- Testes em `tests/core/`: [Estratégia de Testes](testing-strategy.md).
- Organização dos arquivos: [Estrutura de Pastas](folder-structure.md).
