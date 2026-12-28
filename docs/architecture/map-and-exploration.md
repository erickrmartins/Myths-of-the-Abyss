# Mapa e Exploração

> **SSOT (Fonte Única de Verdade):** Este documento define a estrutura de 10 hexágonos dos mapas mitológicos procedurais, os tipos de nós, o mínimo de combates e a topologia em 3 raias do motor `src/core/map/mapEngine.ts`.

## 1. Objetivo do Documento
Descrever a estrutura dos mapas de 10 hexágonos por mito, os tipos de encontros, o gerador procedural ramificado (`buildProceduralMythMapNodes`) e o suporte à habilidade `MAP_BYPASS` de Relíquias.

## 2. Descrição do Sistema
Cada partida é composta por **3 mapas sequenciais de exatamente 10 hexágonos** (1 Mito Menor → 1 Mito Épico → 1 Mito Apocalíptico).

> **Histórico de Decisão:** Antes do Sistema de Mitos, o mapa utilizava 3 blocos temáticos genéricos (*Decadente, Gótico, Cósmico*) e Santuários de evolução de classe. Na estrutura atual, cada mapa representa um **Mito completo** sem retorno a nós anteriores.

## 3. Responsabilidades
- Carregar ou gerar os 10 hexágonos do mito atual garantindo **no mínimo 5 combates** nos hexágonos `1–8` antes da **Preparação** (9º) e do **Chefe** (10º).
- Controlar a posição atual no mapa e liberar apenas os próximos hexágonos conectados em `nextNodeIds` (permitindo que Relíquias com habilidade de atalho ignorem restrições de conexão quando a ramificação estiver ativa).

## 4. Funcionamento Esperado

```mermaid
flowchart TD
    Start["Hex 1: Encontro Inicial"] --> N2["Hex 2-8: Encontros do Mito (Combates >= 5, Evento, Loja, Elite -> Reliquia)"]
    N2 --> Prep["Hex 9: Preparacao (Cura 25% / Altar 100% / Temperar +)"]
    Prep --> Boss1["Hex 10: Chefe do Mito 1"]
    Boss1 -->|Vitoria| Div1["Escolhe 1 de 4 Elementos Divinos (+2/+1 + Passiva + Item Visual)"]
    Div1 --> B2["Mito 2 (Epico): 10 Hex -> Chefe 2 -> Escolhe 2o Elemento Divino"]
    B2 --> B3["Mito 3 (Apocaliptico): 10 Hex -> Chefe 3 -> Vitoria"]
```

### Tipos de Nós no Mapa (Implementado)
| Tipo de Nó (`NodeType`) | Função no Gameplay |
|---|---|
| **`COMBAT`** | Combate comum; concede Ouro e 1 entre 3 cartas |
| **`ELITE`** | Combate mais difícil (posicionado a partir do andar `4` na geração procedural); concede **Relíquia única** + recompensa |
| **`EVENT`** | Encontro narrativo coerente com o mito (pool de `16` eventos base/chave + `3` Eventos de Mutação exclusivos dos Atos 2–3 pós-desbloqueio; 1 nó por mapa) |
| **`SHOP`** | Loja presente em todos os mitos (distribuída entre andares `2–8` na geração procedural) para gastar Ouro |
| **`PREPARATION`** | Obrigatório no 9º hexágono: **Cura 25% HP**, **Altar de Transmutação (`100%` carta garantida)** *OU* **Temperar na Névoa (aprimora 1 carta para `+`)** |
| **`BOSS`** | Chefe no 10º hexágono com trait exclusivo (`#110`); Mitos 1 e 2 dão Elemento Divino + recarga da Chave (`1/1`); Mito 3 dá Vitória |

*(Nota: O antigo nó `SANCTUARY` foi removido junto com as classes).*

## 5. Relacionamento com Outros Sistemas
- Sequência exata dos 10 hexágonos de cada mito inicial: [Sistema de Mitos](myths-system.md).
- Regras de recompensa de Elites, Lojas e Preparação: [Eventos e Recompensas](events-and-rewards.md).
- Contratos de `MapNode` e `NodeType`: [Modelos de Dados](data-models.md).

## 6. Regras e Restrições
- **Avanço Unidirecional:** O jogador só avança pelas arestas em `nextNodeIds` (ou via atalho `MAP_BYPASS` para nó à frente não desbloqueado nem concluído); não é permitido retornar a nós anteriores.
- **Mínimo de 5 Batalhas (Decidido — `#99` Opção B / `#121`):** Os hexágonos `1–8` exigem por padrão **mínimo de 5 batalhas** (`minBattles = 5`, ou `6` sob `PACT_LONG_MARCH`); se o jogador alcançar o Chefe (Hex 10) com menos batalhas que o mínimo, o Chefe convoca **`1` Elite + `1` Inimigo Básico** do mito como escolta (sujeito ainda a `PACT_ESCORT` pós-vitória).
- **Topologia Ramificada (`mapEngine.ts`):** Os andares `1–8` possuem até **4 caminhos sem cruzamentos** distribuídos em **3 raias (`lane: 0 | 1 | 2`)** horizontalmente, convergindo para `PREPARATION` (Hex 9) e `BOSS` (Hex 10). Na geração procedural, `ELITE` respeita `floor >= 4`, `SHOP` e `EVENT` são distribuídos nos andares `2–8` sem colisões entre irmãos não-combate, e nós `COMBAT` sorteiam templates de `myth.hexes` com estratificação solo/duplo por andar.
- **Modo Linear Legado (`buildMythMapNodes` sem RNG):** Permanece disponível como fallback determinístico sobre `myth.hexes`.

## 7. Estado Atual
- **Estado de Implementação:** **Implementado** em `src/core/map/mapEngine.ts` com invariantes multi-seed validadas em `tests/core/map.test.ts`.
