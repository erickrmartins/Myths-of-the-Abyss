# Progressão de Personagem

> **SSOT (Fonte Única de Verdade):** Este documento define os 4 atributos base, o cálculo de HP máximo, o estado inicial de **A Sombra** e as regras do **Sistema de Elementos Divinos**.

> **Histórico de Reformulação:** As antigas **classes de RPG**, **Santuários de evolução** e a regra de **substituição de cartas `base`** foram **totalmente removidos** do projeto. A progressão estrutural ocorre exclusivamente por meio dos **Elementos Divinos** (após Mitos Menores e Épicos) e **Relíquias** (obtidas de Elites).

---

## 1. Objetivo do Documento
Documentar como os atributos e o poder de **A Sombra** evoluem ao longo dos 3 mitos de uma partida.

## 2. Descrição do Sistema
1. **Estado Inicial Fixo (com Variação Opcional de Abertura):** `A Sombra` inicia toda jornada com a base de 4 atributos em `1`, `HP = 10` e `Ouro = 0`, podendo opcionalmente selecionar no Menu Inicial um bônus clássico (`+75 Ouro`, `+1 Agilidade`) ou um dos `2` **Ecos de Abertura** (`#108`) sorteados deterministicamente por `seed` (`Padrão` permanece disponível sem custo nem obrigatoriedade).
2. **Elementos Divinos com Passivas (Pós-Chefe de Mito I e II):** Ao derrotar o Chefe do 1º Mito (Menor) e do 2º Mito (Épico), o jogador escolhe **1 entre 4 Elementos Divinos** daquele mito (`+2` no atributo escolhido, `+1` nos demais + item visual em camada + passiva exclusiva via `passiveHooks` ou bônus de Agilidade em combate no caso de Tsukuyomi). **Mitos Apocalípticos (Mito III) não possuem Elementos Divinos** — derrotar seu Chefe encerra a partida com Vitória.
3. **Relíquias & Mutações Abissais Duais (`#113`):** Derrotar Elites concede Relíquias passivas únicas ([Eventos e Recompensas](events-and-rewards.md)). Após a 1ª vitória, o modo Pós-Vitória libera `7` Pactos de Desafio e até `2` **Mutações Duais** voluntárias (`3` iniciais em pool próprio e `3` eventos exclusivos nos Atos 2–3 após vencer 1 Mito com Mutação).

---

## 3. Atributos Base e HP (Decidido)
O jogo utiliza **4 atributos principais** que escalam as cartas ([Sistema de Combate](combat-system.md)):

| Atributo | Papel Principal |
|---|---|
| **Força** | Escala cartas de dano físico direto |
| **Agilidade** | **Define quem age primeiro a cada turno** (`player.agility >= enemy.agility`) e escala cartas rápidas/múltiplas |
| **Intelecto** | Escala efeitos mágicos, energia e aplicação de status |
| **Constituição** | **Define o HP Máximo (`Constituição × 10`)** e escala cartas de cura/defesa |

### Valores Iniciais de `A Sombra` (Decidido)
- **Atributos iniciais:** `Força: 1`, `Agilidade: 1`, `Intelecto: 1`, `Constituição: 1`.
- **HP Máximo inicial:** **`Constituição × 10` = `10`** (`hp: 10, maxHp: 10`).
- **Ouro inicial:** **`0`**.
- **Baralho inicial:** Conjunto fixo de **8 cartas** (`3` Ataques Força, `3` Defesas Constituição, `1` Poção de Vida `3 + 0.5×Constituição`, `1` Golpe Mágico Intelecto); cartas ganhas na jornada permanecem no deck (sem regra de substituição por tag `base`), sujeito apenas às modificações opcionais de um **Eco de Abertura** (`#108`) no início da run.

---

## 4. Sistema de Elementos Divinos (Decidido)

```mermaid
flowchart LR
    S["A Sombra (Stats 1/1/1/1 | HP 10 | Ouro 0)"] --> M1["Supera Mito 1 (Menor)"]
    M1 --> C1["Escolhe 1 de 4 Elementos Divinos (+2/+1 Stats + Recalcula HP + Item 1)"]
    C1 --> M2["Supera Mito 2 (Epico)"]
    M2 --> C2["Escolhe 1 de 4 Elementos Divinos (+2/+1 Stats + Recalcula HP + Item 2)"]
    C2 --> M3["Supera Mito 3 (Apocaliptico)"]
    M3 --> W["Vitoria da Partida"]
```

### Regras Confirmadas
1. **Específico por Mito (Mitos Menores e Épicos):** Cada mito das categorias I e II define **4 divindades ou figuras míticas** associadas aos 4 atributos e a **4 itens visuais separados** ([Sistema de Mitos](myths-system.md)). Mitos Apocalípticos (categoria III) não possuem Elementos Divinos.
2. **Atributos + Passiva Única + Visual (`16` Elementos):** Cada Elemento Divino escolhido concede **`+2` no atributo principal e `+1` nos outros 3**, acopla o **item visual em camada separada** sobre A Sombra e ativa sua passiva exclusiva (`passiveHooks` ou `combatAgilityBonus`).
3. **Empilhamento Permitido:** O jogador **pode** escolher um Elemento Divino focado no mesmo atributo em ambos os mitos (ex.: `+2 Força` no Mito 1 e `+2 Força` no Mito 2).
4. **Atualização Automática e Cura Entre Mitos:** Como `maxHp = constitution * 10`, todo aumento em `Constituição` eleva o `maxHp`, e ao escolher o Elemento Divino após o Mito 1 ou Mito 2 o HP atual é restaurado para **100% do novo `maxHp`**.
5. **Permanência e Independência da Chave:** Os até **2 Elementos Divinos** acumulados acompanham A Sombra até o fim da partida e **nunca** substituem, absorvem ou ocultam a **chave pendurada no pescoço**.

---

## 5. Relacionamento com Outros Sistemas
- Divindades e itens por mito: [Sistema de Mitos](myths-system.md).
- Escalonamento de cartas com os atributos: [Sistema de Combate](combat-system.md).
- Composição visual em camadas sobre A Sombra: [Direção Artística e UI](art-and-ui-direction.md).
- Relíquias de Elites e Lojas: [Eventos e Recompensas](events-and-rewards.md).

## 6. Estado Atual
- **Decidido e Fechado:** Regras completas de atributos, baralho inicial de 8 cartas, Elementos Divinos com passivas exclusivas, cura 100% entre mitos e Mutações Duais opt-in.
- **Estado de Implementação:** **Implementado e ativo (`v0.1`)** em `src/core/divine/`, `src/core/combat/`, `src/data/divineElements.ts` e `src/data/mutations.ts`.
