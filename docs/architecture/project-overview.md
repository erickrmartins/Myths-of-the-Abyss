# Visão Geral do Projeto

> **SSOT (Fonte Única de Verdade):** Este documento define a proposta central, os pilares e os limites do MVP do projeto. As regras detalhadas residem nos documentos especializados indicados no [Índice da Arquitetura](README.md).

## 1. Objetivo do Documento
Apresentar o conceito central, os objetivos, os pilares de design e o estado atual do projeto, servindo como ponto de entrada conceitual.

## 2. Descrição do Conceito
Trata-se de um **roguelite tático de cartas e exploração** focado na **jornada de uma entidade sombria através de mitos e lendas antigas**.

O jogador controla **A Sombra** — uma criatura formada por matéria escura quase sólida, de anatomia humanoide imperfeita e sem rosto convencional, carregando uma **chave física pendurada em um colar no pescoço**. Como uma anomalia estranha às tradições mitológicas, A Sombra atravessa uma sequência sorteada de **três mitos** em escala crescente de dificuldade (**Mito Menor → Mito Épico → Mito Apocalíptico**), cada um representado por um mapa de **10 hexágonos** com identidade visual, monstros, Loja, eventos, Elite (que concede **Relíquias**) e Chefe exclusivos.

Ao derrotar o Chefe dos mitos Menor e Épico, o jogador escolhe **1 entre 4 Elementos Divinos** daquele mito (ligados a divindades ou figuras míticas que aprimoram os atributos e acoplam um item visual modular em camada sobre a Sombra). Ao superar o Chefe do mito Apocalíptico, vence a partida ([Sistema de Mitos](myths-system.md)).

## 3. Responsabilidades deste Escopo
- Estabelecer a identidade e os limites do MVP.
- Garantir que todas as decisões técnicas futuras preservem simplicidade, modularidade e expansibilidade.

## 4. Funcionamento Esperado (Resumo da Experiência)
1. A partida sorteia **1 Mito Menor**, **1 Mito Épico** e **1 Mito Apocalíptico**.
2. O jogador inicia como **A Sombra** (`Força/Agilidade/Intelecto/Constituição = 1`, `HP = 10`, `Ouro = 0`, baralho inicial fixo e chave física no pescoço).
3. Percorre os **10 hexágonos** de cada mito (hexágonos `1–8` com ao menos 5 batalhas, `9º` de Preparação, `10º` Chefe), enfrentando combates por turnos com cartas que escalam pelos atributos.
4. Derrotar **Elites** concede **Relíquias** únicas (visual temático do mito + habilidade do pool global sem repetições na *run*).
5. Derrotar o **Chefe do Mito 1 e do Mito 2** abre a escolha de **1 entre 4 Elementos Divinos** (`+2` no stat principal, `+1` nos demais, recalcula `HP = Constituição × 10` e acopla o item visual em camada sobre A Sombra).
6. Derrotar o **Chefe do Mito 3 (Apocalíptico)** encerra a partida com **Vitória**; morrer (`HP <= 0`) reinicia do zero.

## 5. Relacionamento com Outros Sistemas
- Mitos, categorias e hexágonos: [Sistema de Mitos](myths-system.md).
- Fluxo integrado dos subsistemas: [Sistemas do Jogo](game-systems.md).
- Atributos e Elementos Divinos: [Progressão de Personagem](character-progression.md).
- Regras de combate: [Sistema de Combate](combat-system.md).
- Planejamento de entregas: [Roadmap de Desenvolvimento](development-roadmap.md).

## 6. Regras e Restrições
- **Sem XP, Níveis ou Classes:** A progressão estrutural ocorre exclusivamente por **Elementos Divinos** (após Chefes 1 e 2), **Relíquias** (Elites), **Lojas**, **Preparação** e aquisição de cartas escaláveis.
- **Permadeath por Partida:** Morrer encerra a jornada atual e reinicia do zero, preservando apenas a Crônica Abissal (histórico e Pactos Pós-Vitória opcionais após a primeira vitória).
- **Escopo Implementado (`v0.1`):** Origem inicial **A Sombra** (`openingBonus` e Pactos opcionais após vitória) e **6 mitos jogáveis completos**:
  - **Menor (Mito 1):** *O Labirinto de Dédalo* e *Susanoo e Yamata no Orochi*.
  - **Épico (Mito 2):** *A Odisseia de Odisseu* e *Sigurd e o Dragão Fafnir*.
  - **Apocalíptico (Mito 3):** *Ragnarök* e *Tifonomaquia — A Ira de Tífon*.

## 7. Decisões de Design e Estado Atual
- **Decidido e Aprovado:** *Myths of the Abyss* (*A Sombra — Ecos dos Mitos*), gênero *roguelite* tático de cartas por turnos, estética monocromática inspirada em *LIMBO*, *permadeath*, progressão por **Elementos Divinos** por mito (sem classes), Relíquias híbridas em Elites/Lojas, mapas procedurais ramificados de 10 hexágonos e plataforma Web (`itch.io`).
- **Estado de Implementação:** **MVP `v0.1` implementado e funcional** (`src/core/`, `src/data/`, `src/ui/`, `public/assets/`, `tests/core/`).

## 8. Pontos em Evolução
- Refinamentos contínuos de balanceamento (Mitos 2–3), UX/acessibilidade visual e polimento narrativo conforme o [Roadmap de Desenvolvimento](development-roadmap.md).
