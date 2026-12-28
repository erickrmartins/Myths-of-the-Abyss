# Eventos, Relíquias, Lojas e Recompensas

> **SSOT (Fonte Única de Verdade):** Este documento é a referência oficial para recompensas de combate, o **sistema híbrido de Relíquias de Elite**, o **Nó de Preparação (Hex 9)**, as **Lojas (`SHOP`)** e os eventos narrativos.

## 1. Objetivo do Documento
Definir a economia, a obtenção de cartas/ouro, o pool de habilidades de Relíquias, as regras de Preparação pré-Chefe e as Lojas do MVP.

---

## 2. Recompensas por Tipo de Encontro

### A. Combates Comuns (Hexágonos 1–8)
- **Sem XP:** Vitórias não concedem experiência nem níveis.
- **Recompensa:** Concede **Ouro** e escolha de **1 entre 3 cartas** (com opção de pular para não inflar o baralho).

### B. Elites (Posicionamento Procedural `floor >= 4`) — **Sistema Híbrido de Relíquias (Decidido)**
Ao derrotar um **Elite**, o jogador recebe uma **Relíquia passiva única** (além de Ouro/cartas):
- **Separação Visual × Habilidade:**
  - **Nome e Visual da Relíquia (`30` templates visuais):** Vêm de um **pool visual temático do mito** atual (ex.: *Engrenagem de Dédalo* no Labirinto de Dédalo; *Sapatos de Loki* no Ragnarök).
  - **Habilidade Passiva (`18` efeitos únicos):** Vem de um **pool global de 18 efeitos de Relíquias** (`src/data/relics.ts`, ex.: *"permite ignorar os caminhos traçados no mapa até 3 vezes para escolher qualquer sala do próximo andar"* via `MAP_BYPASS`).
- **Regra de Unicidade na Partida:** O sistema **nunca sorteia nem adiciona duas relíquias com a mesma habilidade** nem visual repetido na mesma partida.
- **Arquitetura:** Habilidades utilizam o pipeline unificado de combate `dispatchCombatHooks` ([Arquitetura de Sistemas](system-architecture.md)).

### C. Chefes de Mito (Hexágono 10)
- **Mito 1 (Menor) e Mito 2 (Épico):** Habilitam a escolha de **1 entre 4 Elementos Divinos** daquele mito (`+2/+1` atributos + item visual modular — [Progressão de Personagem](character-progression.md)).
- **Mito 3 (Apocalíptico):** Conclui a partida diretamente com **Vitória** (sem Elemento Divino).

---

## 3. Nó de Preparação (Hexágono 9 — Decidido)
Sempre presente imediatamente antes do Chefe (9º hexágono de cada mito), oferecendo três ações:
1. **Cura:** Recupera **`25%` do HP Máximo** (`Math.ceil(maxHp * ratio)`, reduzido para `15%` sob `PACT_FRUGAL_SHRINE`).
2. **Altar de Transmutação (Sacrifício + Carta Garantida):** Disponível com ao menos **2 cartas no deck** (`deck.length > 1`). Sacrifica **1 carta** e garante **1 carta do pool do mito atual** (`PREPARATION_GACHA_NOTHING_CHANCE = 0`), exibindo feedback visual antes de seguir ao Chefe.
3. **Temperar na Névoa (`CHOOSE_PREPARATION_UPGRADE`, `#105`):** Aprimora gratuitamente **1 carta** do baralho para sua versão `+`.

---

## 4. Lojas (`SHOP` — Presentes nos 6 Mitos, Andares `2–8`)
- Distribuídas proceduralmente nos andares `2–8` de todos os **6 mitos jogáveis** ([Mapa e Exploração](map-and-exploration.md)).
- Permitem **comprar cartas** (`4` ofertas), **comprar Relíquias** (`2` ofertas do pool global sem repetição), **adquirir Oferenda Preparada** (`3` definições em `PREPARED_OFFERINGS` para o próximo combate, a partir do Ato 2), **aprimorar carta** (`UPGRADE_SHOP_CARD`, `60` Ouro base a partir do Ato 2), **remover carta** (`40` Ouro base com piso mínimo de 1 carta) e **renovar ofertas de cartas** (`15` Ouro base, 1 vez por visita), escalados por `PACT_TAX` e `mut_avarice_echo`.

---

## 5. Eventos Narrativos & Mutações Abissais Duais (`#111`, `#113`, `#121`)
- **19 Eventos (`src/data/events.ts`):** `13` eventos culturais dos 6 mitos (`>= 2` por mito), `3` eventos transversais ligados à Chave (`shared_key`, nos Atos 2–3) e `3` eventos exclusivos de **Mutação Abissal Dual** (`shared_mutation`, Opção A). Alguns eventos exigem pré-requisitos (`requiresCondition`).
- **7 Pactos & 6 Mutações Duais:** Os `7` Pactos Pós-Vitória e as `3` Mutações Opção B (`POST_VICTORY`) liberam no Menu Inicial após a 1ª vitória; os `3` Eventos de Mutação Opção A (`EVENT`, catálogo distinto, máx. `2` Mutações ativas) só surgem nos Atos 2–3 em runs pós-vitória após concluir ao menos 1 Mito carregando uma Mutação.

---

## 6. Relacionamento com Outros Sistemas
- Posição procedural dos encontros, Elites, Lojas e Eventos: [Mapa e Exploração](map-and-exploration.md) e [Sistema de Mitos](myths-system.md).
- Efeito dos atributos sobre as cartas obtidas: [Sistema de Combate](combat-system.md).
- Contratos de `RelicVisualTemplate`, `RelicEffectDefinition`, `PreparedOfferingDefinition`, `AbyssalMutationDefinition` e `ShopState`: [Modelos de Dados](data-models.md).

## 7. Estado Atual
- **Estado de Implementação:** **Implementado e ativo (`v0.1`)** em `src/core/events/`, `src/core/run/`, `src/data/` (`18 × 30` Relíquias, `19` Eventos com SVG autoral, `3` Oferendas, `7` Pactos, `6` Mutações) e testado em `tests/core/`.
