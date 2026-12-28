# Bestiário — Inimigos e Chefes dos Mitos

> **SSOT (Fonte Única de Verdade):** Este documento define os adversários (básicos, Elites e Chefes) de cada mito e seus papéis táticos compatíveis com o núcleo de combate ([Sistema de Combate](combat-system.md)).

> **Histórico de Reformulação:** O elenco genérico anterior (*Cão de Vala*, *Espantalho de Turfa*, etc.) foi removido por não pertencer a mitos específicos. As mecânicas complexas prototipadas anteriormente (exílio de mão, ocultação de intenção, inserção de maldições e auto-atordoamento) foram simplificadas para utilizar exclusivamente os status oficiais do MVP (`Defesa`, `Veneno`, `Queimadura`, `Força`, `Fraqueza` e golpes simples/múltiplos).

> **Estado Atual:** **Implementado (`v0.1`) em `src/data/enemies.ts` com 6 mitos jogáveis.**

---

Todos os adversários seguem a estética monocromática *chiaroscuro* baseada em **LIMBO** ([Direção Artística e UI](art-and-ui-direction.md)): silhuetas negras/carvão *lineless* voltadas para a **esquerda** em *side view* estrito, sem contorno de HQ, sem anatomia heróica de RPG e com apenas 1–2 pontos focais pálidos ou em `#A34942`/`#769194`.

## 1. Mito I (Menor): *O Labirinto de Dédalo* (Mitologia Grega)
Criaturas e construtos corroídos emergindo da névoa fria do labirinto, todos em *side view* puro voltado para a **esquerda**.

### Monstros e Elites
1. **Tributo Perdido de Atenas (*Lost Tribute* — Básico)**
   - *Origem:* Os jovens tributos atenienses enviados ao labirinto segundo a lenda cretense.
   - *Visual e Combate:* Silhueta cadavérica extremamente esguia e curvada em `#090B0D`, envolta em trapos negros fundidos à sombra e segurando haste partida; apenas pontos fundos pálidos/carmesim apagado (`#A34942`) denunciam presença. Alterna ataques diretos (`5`, `4`) e **Defesa** (`DEFEND 5`).
2. **Guarda Cretense Corrompido (*Cretan Labyrinth Guard* — Básico)**
   - *Origem:* Antigos sentinelas do palácio de Cnossos aprisionados nas galerias profundas.
   - *Visual e Combate:* Silhueta pesada, curvada e oca em armadura escurecida e calcário gasto (`#080A0C` / `#1D2125`), escudo retangular monolítico formando bloco frontal e lança curta — sem músculos expostos ou bronze polido; única fenda ocular em `#A34942`. Alterna **Defesa** alto (`8`) com golpe de lança (`7`).
3. **Autômato de Bronze Menor (`automato_bronze_menor` — Básico):**
   - *Origem:* Construtos mecânicos criados por Dédalo (precursores de Talos).
   - *Visual e Combate:* Monólito mecânico arcaico em ferro/carvão fosco (`#0A0C0F` / `#1D2125`) com membros assimétricos e ponto interno aceso em `#9E7D4A`/`#A34942`. Alterna **Queimadura** (`DEBUFF 3 BURN`), ataques simples (`5`, `6`) e ganho de **Força** (`BUFF 1`).
4. **Ave de Bronze de Dédalo (`ave_bronze` — Básico):**
   - *Origem:* Inspirada nas asas construídas por Dédalo em Creta.
   - *Visual e Combate:* Silhueta predatória angular em suspensão com asas de lâminas escuras sobrepostas (`#07090B`) contra a névoa e ponto ocular solitário em `#A34942`. Alterna ataque simples (`3`) e **múltiplos golpes rápidos** (`3×2`).
5. **Protótipo de Talos (`prototipo_talos` — Elite):**
   - *Origem:* O gigante de bronze guardião de Creta em versão inacabada.
   - *Visual e Combate:* Silhueta colossal assimétrica de placas escuras sobre estrutura vazada em `#050608`, deixando ver fenda estreita de brasa `#A34942` no tórax. Combina golpe pesado (`5`), **Defesa** (`DEFEND 7`) e aumento de **Força** (`BUFF 2`).

### Chefe Principal
- **O Minotauro — Astérion (*The Minotaur*)**
  - *Origem:* Filho de Pasífae e do Touro de Creta, confinado no centro do Labirinto.
  - *Visual:* Silhueta monumental e opressiva (`80–85%` em `512 × 512`) quase toda em breu/carvão, dorso arqueado, chifres pálidos lascados (`#898F92`), correntes partidas pendendo dos pulsos e único ponto ocular ardente em `#A34942` segurando *labrys* pesado.
  - *Identidade de Combate:* `56 HP`, alterna golpes físicos pesados (`6`, `8`) e ganho de **Força + Defesa** (`+1 Força`, `+4 Def`), com trait **Fúria do Labirinto** (`+3 Força` a cada `25%` de HP perdido em `75% / 50% / 25%`). Escolta com `< 5` batalhas: `1` Elite + `1` Básico.

---

## 2. Mito II (Épico): *A Odisseia de Odisseu* (Mitologia Grega)
Silhuetas marítimas sinistras e nevoentas inspiradas na *Odisseia* de Homero.

### Monstros e Elites
1. **Lestrigão Costeiro (*Laestrygonian Marauder* — Básico)**
   - *Origem:* Gigantes canibais que destroem navios arremessando rochedos.
   - *Visual e Combate:* Vulto descomunal e atarracado em `#080A0D` erguendo rochedo basáltico irregular acima da silhueta; olhos diminutos em `#A34942`. Alterna golpes pesados (`12`, `15`) e ganho de **Força** (`+4`).
2. **Fera Enfeitiçada de Eéia (`fera_enfeiticada` — Básico):**
   - *Origem:* Marinheiros transformados em javalis/feras selvagens pelo filtro de Circe.
   - *Visual e Combate:* Besta corcunda em silhueta peluda áspera (`#080A0C`) com presas pálidas (`#898F92`) e olhos turvos (`#7A5366`). Alterna ataque físico (`10`), **Veneno** (`DEBUFF 3 POISON`) e **Defesa** (`11`).
3. **Sereia Homérica (*Homeric Siren* — Básico)**
   - *Origem:* Na mitologia grega arcaica/homérica, **aves com rosto de mulher** (não mulheres-peixe).
   - *Visual e Combate:* Silhueta negra de ave de rapina em voo com perfil pálido minimalista de máscara/rosto sem expressão detalhada (`#898F92`) e olhar frio (`#769194`). Aplica **Fraqueza** (`2`), golpes duplos (`6×2`) e **Defesa** (`10`).
4. **Sombra da Nekyia (*Shade of the Outer Sea* — Básico)**
   - *Origem:* Espíritos evocados por Odisseu às margens do Oceano para consultar Tirésias.
   - *Visual e Combate:* Vulto espectral esguio dissolvido na base com leve halo de névoa fria (`#769194` / `#4E5458`). Alterna **Fraqueza** (`2`), ataque direto (`11`) e golpe duplo (`6×2`).
5. **Polifemo, o Ciclope (*Polyphemus* — Elite)**
   - *Origem:* Filho de Posêidon na caverna do rebanho.
   - *Visual e Combate:* Silhueta gigantesca encurvada segurando tronco nodoso, definida quase inteiramente por um único olho grande pálido-carmesim (`#A34942`) na massa escura da cabeça. Alterna ataque (`15`), **Defesa** alto (`15`) e **Força** (`+5`).

### Chefe Principal
- **Cila do Estreito (*Scylla*)**
  - *Origem:* Monstro marinho de seis cabeças no penhasco em frente a Caríbdis.
  - *Visual:* Entidade colosal em silhueta pura (`512 × 512`) com seis pescoços serpentinos sinuosos recortando a névoa branca-acinzentada atrás e olhos hostis em `#A34942` / espinhas tênues em `#769194`.
  - *Identidade de Combate:* `144 HP`, rajadas de **múltiplos acertos** (`4×3`), **Veneno** (`2`), investida (`13`) e **Fraqueza** (`1`), com trait **Escamas do Estreito** (`+5 Defesa` permanente a cada round e `+5` extra se não sofrer dano direto).

---

## 3. Mito III (Apocalíptico): *Ragnarök* (Mitologia Nórdica)
Formas apocalípticas em cinza, carvão e neve escura segundo a *Völuspá* e o *Gylfaginning*.

### Monstros e Elites
1. **Jotun do Fimbulvetr (`jotun_fimbulvetr` — Básico):**
   - *Origem:* Gigantes de gelo do inverno contínuo de três anos.
   - *Visual e Combate:* Silhueta larga e maciça com crostas de gelo acinzentado (`#769194` / `#898F92`) nas ombreiras e machado pesado em `#080A0D`. Alterna golpe pesado (`20`), ganho de **Força** (`+7`) e **Defesa** espessa (`DEFEND 20`).
2. **Vargr de Járnviðr (`vargr_jarnvidr` — Básico):**
   - *Origem:* Lobos monstruosos da Floresta de Ferro.
   - *Visual e Combate:* Silhueta lupina esquálida e eriçada em salto rente ao solo (`#06080A`), presas pálidas (`#CFD4D6`) e olhos estreitos em `#A34942`. Alterna golpe duplo (`10×2`), **Força** (`+7`) e bote pesado (`21`).
3. **Guerreiro Draugr de Naglfar (`guerreiro_draugr` — Básico):**
   - *Origem:* Os mortos de Helheim que navegam em *Naglfar*.
   - *Visual e Combate:* Cadáver esguio e inclinado em silhueta gasta carregando machado oxidado, com brilho mínimo em `#A34942`. Alterna golpe (`19`), **Veneno** (`DEBUFF 8 POISON`) e **Defesa** (`20`).
4. **Batedor de Muspelheim (`batedor_muspelheim` — Básico):**
   - *Origem:* Filhos de Muspel que cavalgam sobre Bifröst.
   - *Visual e Combate:* Silhueta esguia em armadura carbonizada negra cortada por fissuras minúsculas de brasa `#A34942`. Alterna golpe (`18`), **Queimadura** (`DEBUFF 8 BURN`) e rajada dupla (`10×2`).
5. **Fenrir, o Desacorrentado (`fenrir` — Elite):**
   - *Origem:* O lobo que rompe *Gleipnir* e enfrenta Odin em Vígríðr.
   - *Visual e Combate:* Silhueta lupina colossal com elos pálidos partidos (`#769194` / `#CFD4D6`) e olhos em `#A34942`. Alterna golpe duplo (`11×2`), **Força** (`+6`) e estocada (`23`).
*(Nota: **Jörmungandr** atua como **Evento** no `hex-3a` nos templates autorais de Ragnarök).*

### Chefe Principal
- **Loki, o Timoneiro de Naglfar (`loki`):**
  - *Origem:* Escapa da punição subterrânea e conduz *Naglfar* e Helheim até Vígríðr.
  - *Visual:* Silhueta alta, esguia e perturbadora com chifres/diadema estilizado, mantos esfarrapados dissolvidos na névoa e adagas gêmeas com corte `#7A5366` / `#A34942`.
  - *Identidade de Combate:* `370 HP`, alterna **Veneno** (`7`), golpes duplos (`11×2`), **Força + Defesa** (`+7` / `+14 Def`), **Fraqueza** (`1`), **Queimadura** (`7`) e golpe final (`22`), com trait **Miragem de Naglfar** (insere `2` cartas `Ilusão` temporárias por turno na pilha de compras), testando os **2 Elementos Divinos acumulados e as Relíquias sorteadas do pool global (`18` efeitos)**.

---

## 4. Mitos Adicionais Implementados (`src/data/enemies.ts`)

### Mito Menor Alternativo: *Susanoo e Yamata no Orochi* (`myth_orochi`)
- **Básicos:** *Serpente de Orochi* (`17 HP`, `AGI 1` · `4 / Veneno 2`), *Oni da Névoa* (`25 HP`, `AGI 1` · `7 / +7 Def`), *Kappa do Rio Hi* (`21 HP`, `AGI 1` · `4 / Fraq. 1 / 6`), *Tengu Corvo* (`17 HP`, `AGI 2` · `3 / 3×2 / +1 Força`).
- **Elite:** *Cabeça Desgarrada de Orochi* (`39 HP`, `AGI 2` · `5 / Queim. 2 / +2 Força, +6 Def`).
- **Chefe:** **Yamata no Orochi** (`66 HP`, `AGI 1` · `3×2 / Veneno 2 / 10` · Trait **Escamas Peçonhentas**: sempre que atacada, retorna `+1 Veneno` para A Sombra).
  - *Decisão de Design (`#101` Opção A):* **Yamata no Orochi permanece como entidade única multi-hit** (sem degradação mecânica de cabeças por perda de HP), pois simulações demonstraram que enfraquecer o chefe ao perder cabeças torna o confronto excessivamente permissivo no Ato 1.

### Mito Épico Alternativo: *Sigurd e o Dragão Fafnir* (`myth_volsung`)
- **Básicos:** *Úlfhéðinn* (`48 HP`, `AGI 3`), *Loba de Siggeir* (`42 HP`, `AGI 3`), *Anão de Andvari* (`52 HP`, `AGI 2`), *Serpente de Gnitaheiðr* (`42 HP`, `AGI 2`).
- **Elite:** *Regin, o Ferreiro Traidor* (`144 HP`, `AGI 3`).
- **Chefe:** **Fafnir** (`152 HP`, `AGI 3` · `+4 Força / 13 / Veneno 2 / 15` · Trait **Couraça da Avareza**: Turno 1 ergue Escudo igual ao Ouro da Sombra mantido até quebrar; nunca possui intent de Defesa).

### Mito Apocalíptico Alternativo: *Tifonomaquia — A Ira de Tífon* (`myth_typhon`)
- **Básicos:** *Cria de Equidna* (`102 HP`, `AGI 4`), *Hidra Menor* (`112 HP`, `AGI 3`), *Cão de Ortro* (`98 HP`, `AGI 4`), *Harpia da Tempestade* (`96 HP`, `AGI 4`).
- **Elite:** *Equidna, Mãe dos Monstros* (`270 HP`, `AGI 4`).
- **Chefe:** **Tífon** (`390 HP`, `AGI 4` · `Queim. 8 / 8×3 / +9 Força, +16 Def / Veneno 6 / 24` · Trait **Tempestade do Etna**: turnos ímpares aplicam Fraqueza `1`, turnos pares aplicam Queimadura `3`).

## 5. Relacionamento com Outros Sistemas
- Mitos e ordem dos 10 hexágonos: [Sistema de Mitos](myths-system.md).
- Padrão visual e sprites transparentes: [Direção Artística e UI](art-and-ui-direction.md).
- Regras de turno e valores exatos de status: [Sistema de Combate](combat-system.md).

## 6. Referência Numérica Implementada (`src/data/enemies.ts` — 36 Inimigos)
- **Mito I — *Labirinto de Dédalo* (`myth_daedalus`):** Básicos `16–25 HP` (`AGI 1–2`); Elite *Protótipo de Talos* `38 HP` (`AGI 2`); Chefe *Minotauro* `56 HP` (`AGI 1`).
- **Mito II — *A Odisseia de Odisseu* (`myth_odyssey`):** Básicos `40–56 HP` (`AGI 2–4`); Elite *Polifemo* `144 HP` (`AGI 2`); Chefe *Cila* `144 HP` (`AGI 3`).
- **Mito III — *Ragnarök* (`myth_ragnarok`):** Básicos `96–112 HP` (`AGI 3–4`); Elite *Fenrir* `264 HP` (`AGI 4`); Chefe *Loki* `370 HP` (`AGI 4`).
- **Mito IV — *Susanoo e Orochi* (`myth_orochi`):** Básicos `17–25 HP` (`AGI 1–2`); Elite *Cabeça Desgarrada* `39 HP` (`AGI 2`); Chefe *Yamata no Orochi* `66 HP` (`AGI 1`).
- **Mito V — *Sigurd e Fafnir* (`myth_volsung`):** Básicos `42–52 HP` (`AGI 2–3`); Elite *Regin* `144 HP` (`AGI 3`); Chefe *Fafnir* `152 HP` (`AGI 3`).
- **Mito VI — *Tifonomaquia* (`myth_typhon`):** Básicos `96–112 HP` (`AGI 3–4`); Elite *Equidna* `270 HP` (`AGI 4`); Chefe *Tífon* `390 HP` (`AGI 4`).
