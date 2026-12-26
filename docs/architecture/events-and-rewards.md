# Eventos, Relíquias, Lojas e Recompensas

> **SSOT (Fonte Única de Verdade):** Este documento é a referência oficial para recompensas de combate, o **sistema híbrido de Relíquias de Elite**, o **Nó de Preparação (Hex 9)**, as **Lojas (`SHOP`)** e os eventos narrativos.

## 1. Objetivo do Documento
Definir a economia, a obtenção de cartas/ouro, o pool de habilidades de Relíquias, as regras de Preparação pré-Chefe e as Lojas do MVP.

---

## 2. Recompensas por Tipo de Encontro

### A. Combates Comuns (Hexágonos 1–8)
- **Sem XP:** Vitórias não concedem experiência nem níveis.
- **Recompensa:** Concede **Ouro** e escolha de **1 entre 3 cartas** (com opção de pular para não inflar o baralho).

### B. Elites (Hexágono 7) — **Sistema Híbrido de Relíquias (Decidido)**
Ao derrotar um **Elite**, o jogador recebe uma **Relíquia passiva única** (além de Ouro/cartas):
- **Separação Visual × Habilidade:**
  - **Nome e Visual da Relíquia:** Vêm de um **pool visual temático do mito** atual (ex.: *Engrenagem de Dédalo* no Labirinto de Dédalo; *Sapatos de Loki* no Ragnarök).
  - **Habilidade Passiva:** Vem de um **pool geral global de habilidades de Relíquias** do jogo (ex.: *"permite ignorar os caminhos traçados no mapa até 3 vezes para escolher qualquer sala do próximo andar"* — funcionando como atalho quando a ramificação completa de mapa estiver ativa).
- **Regra de Unicidade na Partida:** O sistema **nunca sorteia nem adiciona duas relíquias com a mesma habilidade** na mesma partida (habilidades já sorteadas são removidas do pool disponível da *run*).
- **Arquitetura:** Habilidades utilizam o sistema de *Event Hooks* ([Arquitetura de Sistemas](system-architecture.md)) ou modificadores de navegação.

### C. Chefes de Mito (Hexágono 10)
- **Mito 1 (Menor) e Mito 2 (Épico):** Habilitam a escolha de **1 entre 4 Elementos Divinos** daquele mito (`+2/+1` atributos + item visual modular — [Progressão de Personagem](character-progression.md)).
- **Mito 3 (Apocalíptico):** Conclui a partida diretamente com **Vitória** (sem Elemento Divino).

---

## 3. Nó de Preparação (Hexágono 9 — Decidido)
Sempre presente imediatamente antes do Chefe (9º hexágono de cada mito), oferecendo uma escolha binária mutuamente exclusiva:
1. **Cura:** Recupera **`25%` do HP Máximo** (arredondado para mais com `Math.ceil`).
2. **Altar de Transmutação (Sacrifício + Carta Garantida):** Só fica disponível se o jogador possuir **ao menos 2 cartas no deck** (`deck.length > 1`, preservando piso mínimo de 1 carta). Sacrifica **1 carta permanentemente da *run*** e transmuta-a em **1 carta garantida do pool do mito atual** (`PREPARATION_GACHA_NOTHING_CHANCE = 0`, preferindo carta distinta quando o pool tem 2+ opções), exibindo um **banner de feedback** com o resultado antes de retornar ao mapa.

---

## 4. Lojas (`SHOP` — Presente no MVP v0.1 em Todos os 3 Mitos)
- Presentes explicitamente no 6º hexágono dos 3 mitos iniciais ([Sistema de Mitos](myths-system.md)).
- Permitem gastar o **Ouro** acumulado (`15–35` por combate) para **comprar cartas** (`25–55` Ouro), **comprar Relíquias** (`75` Ouro, respeitando o mesmo pool global sem repetição de habilidades na *run*) ou **remover cartas do deck** (`40` Ouro).

---

## 5. Eventos Narrativos
- Situados dentro da tradição cultural do mito atual (ex.: *O Fio de Ariadne*, *Ilha de Circe*, *Jörmungandr*), oferecendo escolhas de risco/recompensa com RNG determinístico ([Persistência](persistence.md)) e futuras portas de entrada para mutações.

---

## 6. Relacionamento com Outros Sistemas
- Posição fixa dos encontros e Lojas nos 10 hexágonos: [Sistema de Mitos](myths-system.md) e [Mapa e Exploração](map-and-exploration.md).
- Efeito dos atributos sobre as cartas obtidas: [Sistema de Combate](combat-system.md).
- Contratos de `RelicVisualTemplate`, `RelicEffectDefinition` e `ShopState`: [Modelos de Dados](data-models.md).

## 7. Estado Atual e Pontos em Aberto
- **Estado de Implementação:** **Implementado no MVP v0.1** (`relicPool.ts`, `preparationEngine.ts`, `shopEngine.ts`, `eventEngine.ts`).
- **Pendente (Pós-v0.1):** Meta-desbloqueio pós-vitória e expansão futura de novos Eventos e Relíquias além dos 6 Mitos jogáveis atuais.
