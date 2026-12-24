# Relatório Individual — PLAYER_04 (COMPETITIVO)

1. **Perfil, versão e seed**:
   - Perfil: `PLAYER_04 — COMPETITIVO`
   - Versão visível: `v0.1`
   - Seed visível: `SEED-1798011600656`

2. **Resultado da partida**: `VITÓRIA` (*Vitória sobre o Crepúsculo!*)

3. **Onde a partida terminou e estado final**:
   - Mapa atual: Mapa 3 — `Ragnarök` (Mitologia Nórdica), nó `3-10` (`10. Convés de Naglfar`)
   - Encontro/inimigo: Chefe `Loki` (190/190 HP iniciais, AGI 4)
   - Turno: Turno 5 (derrotado por dano contínuo de Veneno/Queimadura ao encerrar o Turno 5)
   - Motivo do encerramento: Vitória ao superar os 3 mitos e derrotar o chefe final Loki em `http://localhost:5175/`
   - Estado final:
     - HP: `40/40`
     - Ouro: `105` na carteira (`495` de Ouro acumulado na partida)
     - Atributos: `F3 · A5 · I3 · C4` | Dádivas Divinas: `2/2` (`Minos — Égide de Bronze` no Mapa 1 e `Zeus — Raio da Tempestade` no Mapa 2)
     - Baralho (27 cartas): `2× Foco do Artesão`, `1× Fio Guia`, `1× Gole de Néctar`, `1× Poção de Vida`, `1× Essência de Moly`, `1× Golpe Mágico`, `1× Lâmina de Bronze`, `1× Égide do Corredor`, `1× Brado do Touro`, `2× Picada de Estátua`, `1× Centelha de Autômato`, `3× Névoa do Egeu`, `2× Aperto de Cila`, `1× Lança de Relâmpago`, `2× Mortalha de Helheim`, `2× Fenda da Bifrost`, `2× Salto de Fenrir`, `1× Presa da Serpente`, `1× Muralha de Fimbulvetr`
     - Relíquias (6): `Engrenagem de Dédalo`, `Ramo de Ítaca`, `Odre dos Ventos`, `Arco Encordoado de Ítaca`, `Núcleo do Fimbulvetr`, `Elo de Gleipnir`

4. **Progresso alcançado**:
   - Mapas concluídos: `3/3` (`O Labirinto de Dédalo`, `A Odisseia de Odisseu` e `Ragnarök`)
   - Encontros realizados: 30 nós totais — 21 batalhas vencidas (incluindo 3 elites: `Protótipo de Talos`, `Polifemo`, `Fenrir` e 3 chefes: `Minotauro`, `Cila`, `Loki`), 3 eventos, 3 lojas e 3 santuários de preparação
   - Duração aproximada: ~18 minutos
   - Decisões importantes: investir em `Agilidade` no evento *O Fio de Ariadne* (+1 AGI, -2 HP) e na Dádiva de *Zeus* (+2 AGI, alcançando AGI 5 para controlar a iniciativa de Turno 1 até o chefe final); escolher *Minos* no Mapa 1 (+20 HP máx.) para amortecer picos de dano; expurgar/sacrificar todas as cartas iniciais fracas (`Golpe Sombrio` e `Manto de Bruma`); pular recompensas inferiores nos nós `2-7` e `3-7`; e montar um motor de compra/energia + `Força`/multi-hit + `Veneno`.

5. **Notas de 0 a 10 por categoria**:
   - Diversão: **8/10**
   - Jogabilidade: **8/10**
   - Estratégia: **8/10**
   - Balanceamento: **5/10**
   - Dificuldade (nota alta = bem calibrada): **5/10**
   - Progressão: **7/10**
   - Variedade: **6/10**
   - Estética: **7/10**
   - HUD/UI: **6/10**
   - Clareza das mecânicas: **5/10**
   - Feedback visual: **7/10**
   - Polimento geral: **6/10**

6. **Justificativas das notas**:
   - **Diversão (8), Jogabilidade (8) e Estratégia (8):** O loop de combate com controle de iniciativa por Agilidade, compra de cartas em cadeia (`Fio Guia`, `Névoa do Egeu`, `Fenda da Bifrost`), energia grátis (`Foco do Artesão`, `Gole de Néctar`) e sinergia entre `Força` + multi-hits (`Aperto de Cila`, `Salto de Fenrir`) + DoTs (`Veneno`/`Queimadura`) é muito fluido e recompensa planejamento.
   - **Balanceamento (5) e Dificuldade (5):** Há um contraste brusco na curva. No Mapa 1, iniciar com 10 HP máx. e AGI 1 causa dano inevitável de emboscada logo no nó `1-2` (`Ave de Bronze` com AGI 2 bate -4 HP antes da primeira ação do jogador). Em contrapartida, do meio do Mapa 2 até o fim do Mapa 3 o escalonamento do jogador explode: cartas de custo 1 entregam valor muito acima do risco (ex.: `Névoa do Egeu` dando 14 Defesa + compra 1, `Salto de Fenrir` dando 30 de dano base) e o acúmulo de 6 relíquias + 2 Dádivas Divinas tornou o Elite `Fenrir` e o Chefe final `Loki` encontros sem ameaça real (venci ambos sem perder HP, fechando em `40/40`).
   - **Progressão (7) e Variedade (6):** A evolução temática entre Grécia, Odisseia e Ragnarök e o salto de poder das cartas por mito são claros, porém os três mapas repetem a mesma trilha linear de 10 nós sem bifurcações ou escolhas de risco/recompensa de rota.
   - **Estética (7) e Feedback visual (7):** A direção de arte sombria funciona muito bem nos cenários, cartas e ícones; os números de dano/escudo flutuantes, a prévia visual das Dádivas na Sombra e o `Registro` de combate dão bom retorno tático. Porém, vários inimigos (como `Sereia Homérica`, `Lestrigão Costeiro` e `Loki`) e eventos usam silhuetas geométricas bem simples.
   - **HUD/UI (6), Clareza das mecânicas (5) e Polimento geral (6):** A HUD de combate é prática, mas falta informação acessível fora do combate: ícones de relíquias no canto superior esquerdo não têm tooltip ao passar o mouse (e o evento `3. Bosque de Circe` não mostrou o nome nem o efeito do `Ramo de Ítaca` em texto); o contador `2/2` no topo não explica que representa Dádivas; intenções inimigas misturam inglês e português (`WEAK`, `BURN`, `POISON`, `STRENGTH`); e regras importantes — como `Fraqueza` ser subtração fixa por golpe que não decai entre turnos, e escudos de início de combate (`Odre dos Ventos`) expirarem antes do Turno 1 se o inimigo agir primeiro sem atacar — só ficam claras por tentativa e erro ou lendo o `Registro`. Nos modais de expurgo/sacrifício e escolha de cartas há desalinhamento de cartas e corte da fileira inferior.

7. **Três pontos positivos**:
   1. Sistema de iniciativa por `Agilidade` combinado com intenções explícitas e `Registro` detalhado de eventos do turno, permitindo decisões táticas precisas.
   2. Sinergias consistentes e prazerosas entre compra de cartas, aceleração de energia, multiplicação de `Força` em multi-hits e dano contínuo (`Veneno`/`Queimadura`).
   3. Boas ferramentas de controle de baralho (`Expurgar Carta` nas lojas, `Altar Gacha` nos santuários e opção de `Pular Escolha`).

8. **Três problemas identificados**:
   1. **Lacunas de clareza e localização:** Intenções inimigas com palavras em inglês (`WEAK`, `BURN`, `POISON`, `STRENGTH`), relíquias adquiridas sem tooltip na barra superior (e sem descrição textual no evento do `Ramo de Ítaca`), falta de rótulo no contador `0/2` → `2/2` e regras contra-intuitivas sem explicação prévia (`Fraqueza` permanente/fixa por golpe e expiração da Defesa do `Odre dos Ventos` quando inimigos mais rápidos aplicam debuff).
   2. **Desequilíbrio na curva de dificuldade:** Emboscada inevitável no nó `1-2` com 10 HP máximo contrastando com facilidade excessiva no Mapa 3 após acumular cartas eficientes, Dádivas Divinas e 6 relíquias.
   3. **Problemas visuais de layout:** Nos modais de `Expurgar Carta` e `Altar Gacha`, uma carta aparece elevada sobrepondo o texto superior e a última fileira fica cortada na base; na tela de recompensa, a carta central sobe acima das laterais e `Pular Escolha` encosta no ornamento direito; alguns sprites de inimigos e eventos são placeholders geométricos.

9. **Momentos mais interessantes**:
   1. Descobrir no combate `2-7` (`Mar revolto`) que `Fraqueza 8` permanecia entre turnos e zerava meus ataques multi-hit (`Aperto de Cila`), exigindo adaptar a estratégia no meio da luta para vencer via `Veneno` e `Queimadura`.
   2. Encadear compra e energia (`Foco do Artesão`, `Fio Guia`, `Fenda da Bifrost`) com `Brado do Touro` e multi-hits para derrotar `Fenrir` em 3 turnos e `Loki` em 5 turnos mantendo `40/40 HP`.
   3. Decidir usar o `Altar Gacha` no nó `3-9` em vez de descansar, transformando `Manto de Bruma` em um segundo `Salto de Fenrir` antes do chefe final.

10. **Momentos mais frustrantes**:
    1. Sofrer -4 HP inevitáveis logo na entrada do nó `1-2` (`Ave de Bronze`, AGI 2 vs AGI 1) antes de ter qualquer turno para defender, tendo apenas 10 HP de base.
    2. Investir 75 de Ouro em `Odre dos Ventos` (+6 Defesa no início do combate) e ver no `Registro` do nó `2-7` que o escudo foi removido quando o meu Turno 1 começou após os inimigos mais rápidos apenas aplicarem debuff.
    3. Receber `Ramo de Ítaca` no evento `3. Bosque de Circe` sem nenhuma descrição na tela ou tooltip para saber o que a relíquia fazia até iniciar a batalha seguinte.

11. **Vontade de jogar novamente**: **Média/Alta.** A base mecânica de combate e construção de baralho é muito gostosa de jogar e convida a testar arquétipos diferentes (ex.: focar em `Intelecto`/`Queimadura`), mas o mapa linear fixo de 10 nós e a queda de desafio no ato final diminuem o apelo competitivo de repetir imediatamente sem níveis maiores de dificuldade.

12. **Recomendação geral**: O jogo já entrega uma fundação sólida e divertida para uma `v0.1`, com excelente ritmo de turnos e economia clara de Ouro/HP. As principais prioridades de melhoria são: (1) ajustar a curva de balanceamento (evitar dano inevitável no ato inicial e aumentar a pressão/escala de chefes e cartas nos atos 2 e 3), (2) introduzir escolhas de rota nos mapas para dar mais peso estratégico fora do combate, e (3) polir tooltips (especialmente nas relíquias e no indicador de bênçãos), traduzir integralmente as intenções (`WEAK`/`BURN`/`POISON`/`STRENGTH`) e corrigir o layout dos modais de seleção de cartas.
