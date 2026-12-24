# Mapa e Exploração

> **SSOT (Fonte Única de Verdade):** Este documento define a estrutura de 10 hexágonos dos mapas mitológicos, os tipos de nós, o mínimo de combates e a topologia linear-para-ramificada do motor `core/map/`.

## 1. Objetivo do Documento
Descrever a estrutura dos mapas de 10 hexágonos por mito, os tipos de encontros, o controle de topologia (linear no v0.1, pronto para ramificação) e o suporte à habilidade de atalho de Relíquias.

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
    N2 --> Prep["Hex 9: Preparacao (Cura 25% OU Descarte + Gacha)"]
    Prep --> Boss1["Hex 10: Chefe do Mito 1"]
    Boss1 -->|Vitoria| Div1["Escolhe 1 de 4 Elementos Divinos (+2/+1 + Item Visual)"]
    Div1 --> B2["Mito 2 (Epico): 10 Hex -> Chefe 2 -> Escolhe 2o Elemento Divino"]
    B2 --> B3["Mito 3 (Apocaliptico): 10 Hex -> Chefe 3 -> Vitoria"]
```

### Tipos de Nós no Mapa (Decidido)
| Tipo de Nó (`NodeType`) | Função no Gameplay |
|---|---|
| **`COMBAT`** | Combate comum; concede Ouro e 1 entre 3 cartas |
| **`ELITE`** | Combate mais difícil (Hex 7); concede **Relíquia única** + recompensa |
| **`EVENT`** | Encontro narrativo coerente com o mito (ex.: *Fio de Ariadne*, *Circe*, *Jörmungandr*) |
| **`SHOP`** | Loja presente em todos os 3 mitos (Hex 6) para gastar Ouro |
| **`PREPARATION`** | Obrigatório no 9º hexágono: **Cura 25% HP** *OU* **Descarte 1 carta + Gacha** |
| **`BOSS`** | Chefe no 10º hexágono (Mitos 1 e 2 dão Elemento Divino; Mito 3 dá Vitória) |

*(Nota: O antigo nó `SANCTUARY` foi removido junto com as classes).*

## 5. Relacionamento com Outros Sistemas
- Sequência exata dos 10 hexágonos de cada mito inicial: [Sistema de Mitos](myths-system.md).
- Regras de recompensa de Elites, Lojas e Preparação: [Eventos e Recompensas](events-and-rewards.md).
- Contratos de `MapNode` e `NodeType`: [Modelos de Dados](data-models.md).

## 6. Regras e Restrições
- **Avanço Unidirecional:** O jogador só avança para o próximo hexágono; não é permitido retornar a nós anteriores.
- **Mínimo de 5 Batalhas (Decidido):** Os hexágonos `1–8` de todo mito possuem **no mínimo 5 combates obrigatórios** (nos 3 mitos iniciais, cada mapa conta com 5 `COMBAT` + 1 `ELITE` = 6 batalhas).
- **Topologia v0.1 vs. Ramificação Futura (Decidido):** A estrutura (`MapNode.nextNodeIds` e `column`) suporta **grafos ramificados** desde o início (inclusive para habilidades de Relíquia que ignoram caminhos traçados para escolher qualquer sala do próximo andar). No **MVP v0.1**, cada mito segue exatamente a **sequência linear de 10 hexágonos** definida em [Sistema de Mitos](myths-system.md), com ativação futura de ramificações sem refatorar os tipos.

## 7. Estado Atual e Pontos em Aberto
- **Estado de Implementação:** **Não implementado.**
- **Pendente (Pós-v0.1):** Quantidade de colunas/ramificações paralelas por camada quando o modo ramificado completo for ativado.
