# Relatório Consolidado de Playtesting — A Sombra: Ecos dos Mitos (`v0.1`)

## 1. Resultado das Cinco Partidas

| Jogador | Perfil | Versão | Seed | Resultado | Onde Terminou | HP Final | Mapas Concluídos |
|---|---|---|---|---|---|---|---|
| `PLAYER_01` | Casual | `v0.1` | `SEED-1797988789226` | **VITÓRIA** | Mapa 3 (`Ragnarök`), nó `3-10` (Loki, Turno 5) | `38/40` | `3/3` |
| `PLAYER_02` | Estrategista | `v0.1` | `SEED-1797998503002` | **VITÓRIA** | Mapa 3 (`Ragnarök`), nó `3-10` (Loki, Turno 5) | `40/40` | `3/3` |
| `PLAYER_03` | Explorador | `v0.1` | `SEED-1798005466846` | **VITÓRIA** | Mapa 3 (`Ragnarök`), nó `3-10` (Loki, Turno 6) | `30/30` | `3/3` |
| `PLAYER_04` | Competitivo | `v0.1` | `SEED-1798011600656` | **VITÓRIA** | Mapa 3 (`Ragnarök`), nó `3-10` (Loki, Turno 5) | `40/40` | `3/3` |
| `PLAYER_05` | Crítico | `v0.1` | `SEED-1798018451822` | **VITÓRIA** | Mapa 3 (`Ragnarök`), nó `3-10` (Loki, Turno 4) | `40/40` | `3/3` |

---

## 2. Taxas e Estatísticas Gerais

- **Taxa de vitória:** `100%` (`5/5`)
- **Taxa de morte:** `0%` (`0/5`)
- **Taxa de desistência:** `0%` (`0/5`)
- **Taxa de bloqueio técnico:** `0%` (`0/5`)
- **Progresso médio:** `3.0 / 3` mapas concluídos (`30` nós por partida; `21` batalhas vencidas, `3` Elites e `3` Chefes por sessão).

### Média das Avaliações (0–10)

| Categoria | P01 | P02 | P03 | P04 | P05 | Média |
|---|---|---|---|---|---|---|
| Diversão | 8.0 | 8.0 | 8.5 | 8.0 | 6.0 | **7.70** |
| Jogabilidade | 7.0 | 8.0 | 8.0 | 8.0 | 7.0 | **7.60** |
| Estratégia | 7.0 | 8.0 | 8.5 | 8.0 | 6.0 | **7.50** |
| Balanceamento | 6.0 | 5.0 | 7.0 | 5.0 | 4.0 | **5.40** |
| Dificuldade | 6.0 | 5.0 | 7.0 | 5.0 | 5.0 | **5.60** |
| Progressão | 7.0 | 8.0 | 8.0 | 7.0 | 5.0 | **7.00** |
| Variedade | 7.0 | 7.0 | 8.0 | 6.0 | 4.0 | **6.40** |
| Estética | 6.0 | 7.0 | 8.5 | 7.0 | 5.0 | **6.70** |
| HUD/UI | 4.0 | 6.0 | 6.5 | 6.0 | 4.0 | **5.30** |
| Clareza das mecânicas | 6.0 | 7.0 | 7.0 | 5.0 | 4.0 | **5.80** |
| Feedback visual | 6.0 | 6.0 | 7.5 | 7.0 | 4.0 | **6.10** |
| Polimento geral | 5.0 | 6.0 | 6.5 | 6.0 | 4.0 | **5.50** |

---

## 3. Problemas Recorrentes (Observados por Múltiplos Agentes)

1. **Tokens em inglês nas intenções inimigas (`5/5`):** `BURN`, `WEAK`, `POISON` e `STRENGTH` aparecem em inglês nas tooltips de intenção dos inimigos.
2. **Desequilíbrio extremo da economia custo `0` e acúmulo de `Fraqueza`/`Veneno` (`5/5`):** Cartas custo `0` de compra e energia sem *Exaure* (`Fio Guia`, `Foco do Artesão`, `Juramento do Draugr`) combinadas com `Fraqueza` e `Veneno` sem decaimento tornam o Ato 2 e o Ato 3 fáceis demais (4 de 5 jogadores venceram `Loki` com `100%` de HP).
3. **Emboscadas de Agilidade punitivas e inevitáveis no início/meio (`5/5`):** Sofrer `-4` a `-8 HP` no Ato 1 (`Ave de Bronze` / `Talos` com 10 HP máx.) ou `-18` a `-20 HP` no nó `3-7` antes do Turno 1 gera frustração por falta de controle tático.
4. **Mapas 100% lineares (`5/5`):** Os 3 mapas repetem a mesma trilha linear de 10 nós, tirando o peso estratégico de rota e tornando a relíquia de atalho (`MAP_BYPASS`) e `Batalhas: X/5 mín.` sem utilidade prática.
5. **Problemas de layout em `1280×720` e modais cortados (`5/5`):** Corte da fileira inferior e botão `Cancelar` sobreposto às cartas nos modais `Expurgar Carta` / `Altar Gacha`, sobreposição de seta no botão `Pular Escolha` / `Dádiva Divina`, e necessidade de scroll ou sobreposição da mão em resoluções 720p.
6. **Arte desigual entre Mito 1 e Mitos 2/3 (`5/5`):** O Mito 1 (`Minotauro`, `Guarda Cretense`, `A Sombra`) tem ótimo acabamento, mas inimigos e chefes dos Mitos 2 e 3 (`Cila`, `Loki`, `Fenrir`, `Polifemo`), além de eventos e ícones repetidos de cartas, parecem placeholders geométricos simples.
7. **Falta de clareza na HUD/Eventos (`5/5`):** O marcador `0/2`–`2/2` no topo não tem rótulo explicando que representa `Dádivas Divinas`; o evento de Circe (`Bosque de Circe`) concede uma relíquia aleatória sem mostrar seu nome ou efeito na tela; e ícones de relíquias na barra superior carecem de leitura mais clara/visível.
8. **Modal `Grimório/Baralho` invisível ao abrir pelo mapa (`2/5` — P02, P03):** Ao clicar no botão do baralho no mapa, o overlay existia e bloqueava cliques, mas não aparecia visualmente na tela.

---

## 4. Problemas Isolados Importantes

- **Intenção de Chefes omitindo ganho de Defesa (`P05`):** `Minotauro` e `Loki` declaravam apenas ganho de `STRENGTH` na intenção, mas também ganhavam `6` e `14` de Defesa no turno.
- **Escudo de início de combate expirando antes do Turno 1 (`P04`):** Quando inimigos com maior Agilidade agem primeiro apenas aplicando debuff (sem atacar), a Defesa inicial da relíquia (`+6 Defesa`) é zerada ao começar o Turno 1 do jogador antes de poder ser usada.
- **Badges de status persistindo em inimigos derrotados (`P03`):** Inimigos com `0 HP` continuavam exibindo badges de status (ex.: `Veneno 2`).
- **Números flutuantes congelados e carta esmaecida no Gacha (`P05`):** Popups de dano/escudo permaneceram na tela entre turnos e a carta ganha no `Altar Gacha` apareceu esmaecida como se estivesse desabilitada.
- **Relíquia `Selo Solar de Ícaro` percebida como inativa (`P01`):** O jogador relatou não ver Queimadura/Fraqueza aplicada ao perder HP (precisa de checagem de disparo e feedback visual explícito).
- **Inconsistência de fluxo em `Pular Escolha` e texto de iniciativa em `3-7` (`P05`):** `Pular Escolha` ora voltava para `Espólios` ora ia ao mapa; em `3-7`, o banner mostrou `"Iniciativa T2 (AGI 4 vs 3): Inimigo age primeiro"`.

---

## 5. Aspectos Mais Elogiados

1. **Sinergias de deckbuilding e Dádivas Divinas (`5/5`):** Combos entre atributos, cartas temáticas e relíquias são divertidos, e ver os acessórios divinos aplicados visualmente na Sombra foi unanimemente elogiado.
2. **Atmosfera sombria e identidade mitológica (`4/5`):** A direção *LIMBO* do Mito 1 e a transição temática entre Grécia, Odisseia e Ragnarök cativam logo na primeira impressão.
3. **Agilidade do combate e Registro tático (`4/5`):** Jogar cartas com auto-seleção em alvo único torna os turnos rápidos, e o `Registro` permite auditar o que aconteceu.

---

## 6. Comparação Entre Perfis

- **Casual (`P01`) vs Estrategista/Competitivo (`P02`, `P04`):** O jogador casual sofreu mais com falta de clareza (relíquia aparentemente sem efeito, contador `0/2` sem nome, inglês nas intenções) e emboscadas no Mito 1, enquanto os jogadores táticos identificaram imediatamente como quebrar o jogo com `Agilidade` + `Fraqueza` permanente + ciclo custo `0`, fechando o jogo sem perder HP no chefe final.
- **Explorador (`P03`) vs Crítico (`P05`):** O explorador teve a melhor experiência (`8.5` em diversão e estética) ao experimentar eventos de risco e sinergias variadas; o crítico foi o mais exigente (`4.0`–`6.0`), apontando que a linearidade do mapa e a queda visual dos Mitos 2/3 comprometem a vontade de re-jogar.

---

## 7. OVERALL DO JOGO

**OVERALL: 6.5 / 10**

O núcleo de combate por cartas, a progressão de atributos vinculados às cartas e a fantasia das *Dádivas Divinas* funcionam muito bem e já geram partidas prazerosas do início ao fim (`100%` de conclusão sem travamentos fatais). Contudo, a nota não sobe mais nesta `v0.1` porque todos os perfis esbarraram nos mesmos gargalos estruturais: interface apertada/cortada em `1280×720`, mistura de inglês nas intenções, balanceamento quebrado a favor do jogador no meio/fim de jogo com cartas custo `0` e `Fraqueza` infinita, mapas lineares sem decisões de rota e arte placeholder nos Mitos 2 e 3.

---

## 8. Cinco Melhorias Mais Importantes

1. **Rebalancear cartas custo `0`, `Fraqueza`/`Veneno` e a curva dos Mitos 2 e 3** (adicionar *Exaure* em geradores de energia/compra custo `0` e decaimento/teto em `Fraqueza`).
2. **Corrigir o layout em `1280×720` e os modais (`Grimório`, `Expurgar`, `Altar Gacha`, `Espólios`)** eliminando cortes, scroll forçado e sobreposição de botões/cartas.
3. **Introduzir ramificações reais nos mapas** para dar sentido estratégico às escolhas de caminho, ao mínimo de 5 batalhas e à relíquia de atalho.
4. **Concluir a localização e clareza da HUD/Intenções** (traduzir `BURN`/`WEAK`/`POISON`/`STRENGTH`, rotular Dádivas Divinas, exibir defesa nas intenções de chefes e detalhar relíquias ganhas em eventos).
5. **Elevar a arte dos inimigos/chefes dos Mitos 2 e 3 e eventos ao padrão do Mito 1**.

---

## 9. Plano de Melhorias Priorizado (P0 a P3)

### P0 — Crítico
- **Corrigir renderização do modal `Grimório/Baralho` e corte/sobreposição nos modais de seleção (`Expurgar Carta` / `Altar Gacha`)**: garantir visibilidade imediata e scroll interno sem cortar a última linha nem sobrepor o botão `Cancelar`.
- **Ajustar layout da `CombatScreen` e `ShopScreen` em `1280×720`**: evitar que a mão cubra HP/status ou exija rolagem da página, e impedir que a 4ª carta da loja sobreponha `Sair`.

### P1 — Importante
- **Rebalanceamento de combate e status**: aplicar *Exaure* (ou limite por turno) em `Fio Guia`, `Foco do Artesão` e `Juramento do Draugr`; revisar `Fraqueza` (decaimento por turno ou redução percentual/limitada) para que chefes não fiquem com `0` de dano; calibrar emboscadas iniciais de Agilidade.
- **Traduzir 100% das intenções e corrigir intenções incompletas de chefes**: substituir `BURN`, `WEAK`, `POISON`, `STRENGTH` por português e indicar explicitamente quando `Minotauro` e `Loki` também ganham Defesa.
- **Corrigir retenção do escudo inicial contra emboscadas de debuff e checar disparo de relíquias reativas (`ON_DAMAGE_TAKEN`)**.

### P2 — Melhorias
- **Adicionar ramificações aos mapas de 10 hexágonos**, tornando relevantes o requisito de 5 batalhas e a relíquia de atalho (`MAP_BYPASS`).
- **Melhorar clareza fora de combate**: exibir nome/descrição da relíquia ganha no evento de Circe, rotular o contador de `Dádivas Divinas` no topo e destacar ícones de relíquias com tooltips legíveis.
- **Substituir placeholders artísticos**: atualizar sprites dos Mitos 2 e 3 (`Cila`, `Loki`, `Fenrir`, `Polifemo`, etc.), ilustrações de eventos e variar ícones de cartas.

### P3 — Refinamento
- **Limpar artefatos visuais em combate**: ocultar badges de status em inimigos derrotados (`0 HP`), corrigir congelamento de números flutuantes entre turnos, remover colchetes literais de botões (`[Prosseguir]`) e padronizar o destino do botão `Pular Escolha`.
