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
- **Permadeath por Partida:** Morrer encerra a jornada atual e reinicia do zero.
- **Escopo Enxuto no MVP:** Apenas 1 origem inicial (**A Sombra**, com arquitetura aberta para futuras origens/mutações) e 3 mitos jogáveis completos (*Labirinto de Dédalo*, *Odisseia de Odisseu* e *Ragnarök*), com Lojas presentes em todos os 3 mitos.

## 7. Decisões de Design e Estado Atual
- **Decidido e Aprovado:** Gênero *roguelite* de cartas por turnos, *permadeath*, progressão por **Elementos Divinos** por mito (sem classes), Relíquias híbridas em Elites, Lojas no MVP v0.1 e plataforma Web.
- **Estado de Implementação:** **Não implementado** (documentação em fase pré-código).

## 8. Pontos Ainda Não Definidos
- Título oficial do jogo, origem definitiva da Sombra e função narrativa completa da chave no colar ([Sistema de Mitos](myths-system.md)).
- Escopo exato de meta-progressão entre partidas e catálogo inicial de cartas/habilidades de Relíquias para balanceamento na Etapa 2.
