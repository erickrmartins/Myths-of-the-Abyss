# Estratégia de Testes

> **SSOT (Fonte Única de Verdade):** Este documento define os critérios de validação automatizada em `tests/core/` com Vitest.

## 1. Objetivo do Documento
Estabelecer como os sistemas críticos serão validados automaticamente para evitar regressões conforme novos mitos, cartas, inimigos e Relíquias forem adicionados.

## 2. Organização e Ferramental (Decidido)
- **Framework:** **Vitest** rodando sobre Node (sem renderização de UI).
- **Localização Oficial dos Testes:** Pasta dedicada **`tests/core/`**, espelhando os módulos de `src/core/` e validando a integridade de `src/data/`.

## 3. Sistemas Críticos e Critérios de Validação

### 1. Combate, Escalonamento e Status
- `resolveCardValue`: confirmar fórmula `Math.ceil(baseValue + stats[scaleStat] * scaleRatio)` com modificadores ativos (`Força` `+X`, `Fraqueza` `-X`, mínimo `0`).
- Testar Energia (`3`), compra (`5`), limite máximo de mão (`10` enviando excedente ao descarte), reembaralhamento determinístico do descarte, reset de `Bloqueio` no início do turno e dano `-X` por turno de `Veneno` e `Queimadura`.

### 2. Elementos Divinos, HP e Relíquias Híbridas
- **Elementos Divinos:** Garantir que cada mito Menor e Épico expõe 4 opções (1 por stat), que escolher uma aplica **`+2` no stat principal e `+1` nos demais**, recalcula **`maxHp = constitution * 10`** (ajustando o `hp`), empilha normalmente entre Mito 1 e Mito 2 e registra `divineElementIds`. Confirmar que Mitos Apocalípticos (Mito 3) não possuem Elementos Divinos e encerram em `VICTORY`.
- **Unicidade de Relíquias de Elites:** Garantir que habilidades sorteadas do pool global para as Relíquias temáticas do mito nunca se repetem na mesma partida (`usedRelicEffectIds`), e validar cargas limitadas (ex.: 3 usos da Relíquia de atalho no mapa).

### 3. Preparação (Hex 9), Lojas (`SHOP`) e Mapas
- **Preparação:** Validar `Cura` (`Math.ceil(maxHp * 0.25)`) e `Descarte + Gacha` (remoção permanente de 1 carta + sorteio determinístico com `10%` de chance de nada).
- **Mapas dos Mitos:** Validar sorteio `MINOR → EPIC → APOCALYPTIC`, exatos `10` hexágonos por mito (`1–8` com `>= 5` combates e 1 `SHOP`, `9` `PREPARATION`, `10` `BOSS`) e navegação linear/com atalho.

### 4. Integridade dos Dados Estáticos (`src/data/`) e RNG
- Validar que todo ID referenciado em `myths.ts`, `divineElements.ts`, `enemies.ts`, `relics.ts`, `cards.ts`, `events.ts` e `races.ts` existe, que todo caminho relativo `./assets/...` de sprite PNG existe/está formatado corretamente e que uma mesma `seed` reproduz resultados idênticos.

## 4. Relacionamento com Outros Sistemas
- Separação entre `core/` e `ui/`: [Arquitetura de Sistemas](system-architecture.md).
- Estrutura de pastas com `tests/core/`: [Estrutura de Pastas](folder-structure.md).
- Contratos validados: [Modelos de Dados](data-models.md).

## 5. Estado Atual
- **Estado de Implementação:** **Não implementado.**
