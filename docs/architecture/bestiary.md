# Bestiário — Inimigos e Chefes dos Mitos

> **SSOT (Fonte Única de Verdade):** Este documento define os adversários (básicos, Elites e Chefes) de cada mito e seus papéis táticos compatíveis com o núcleo de combate ([Sistema de Combate](combat-system.md)).

> **Histórico de Reformulação:** O elenco genérico anterior (*Cão de Vala*, *Espantalho de Turfa*, etc.) foi removido por não pertencer a mitos específicos. As mecânicas complexas prototipadas anteriormente (exílio de mão, ocultação de intenção, inserção de maldições e auto-atordoamento) foram simplificadas para utilizar exclusivamente os status oficiais do MVP (`Bloqueio`, `Veneno`, `Queimadura`, `Força`, `Fraqueza` e golpes simples/múltiplos).

> **Estado Atual:** **Implementado (`v0.1`) em `src/data/enemies.ts` com 6 mitos jogáveis.**

---

Todos os adversários seguem a estética monocromática *chiaroscuro* baseada em **LIMBO** ([Direção Artística e UI](art-and-ui-direction.md)): silhuetas negras/carvão *lineless* voltadas para a **esquerda** em *side view* estrito, sem contorno de HQ, sem anatomia heróica de RPG e com apenas 1–2 pontos focais pálidos ou em `#A34942`/`#769194`.

## 1. Mito I (Menor): *O Labirinto de Dédalo* (Mitologia Grega)
Criaturas e construtos corroídos emergindo da névoa fria do labirinto, todos em *side view* puro voltado para a **esquerda**.

### Monstros e Elites
1. **Tributo Perdido de Atenas (*Lost Tribute* — Básico)**
   - *Origem:* Os jovens tributos atenienses enviados ao labirinto segundo a lenda cretense.
   - *Visual e Combate:* Silhueta cadavérica extremamente esguia e curvada em `#090B0D`, envolta em trapos negros fundidos à sombra e segurando haste partida; apenas pontos fundos pálidos/carmesim apagado (`#A34942`) denunciam presença. Alterna ataque direto (`4`), **Bloqueio** (`DEFEND 5`) e **Fraqueza** (`DEBUFF 1 WEAK`).
2. **Guarda Cretense Corrompido (*Cretan Labyrinth Guard* — Básico)**
   - *Origem:* Antigos sentinelas do palácio de Cnossos aprisionados nas galerias profundas.
   - *Visual e Combate:* Silhueta pesada, curvada e oca em armadura escurecida e calcário gasto (`#080A0C` / `#1D2125`), escudo retangular monolítico formando bloco frontal e lança curta — sem músculos expostos ou bronze polido; única fenda ocular em `#A34942`. Alterna **Bloqueio** alto com golpes moderados.
3. **Autômato de Bronze Menor (`automato_bronze_menor` — Básico):**
   - *Origem:* Construtos mecânicos criados por Dédalo (precursores de Talos).
   - *Visual e Combate:* Monólito mecânico arcaico em ferro/carvão fosco (`#0A0C0F` / `#1D2125`) com membros assimétricos e ponto interno aceso em `#9E7D4A`/`#A34942`. Alterna **Queimadura** (`DEBUFF 3 BURN`), ataques simples (`5`, `6`) e ganho de **Força** (`BUFF 1`).
4. **Ave de Bronze de Dédalo (`ave_bronze` — Básico):**
   - *Origem:* Inspirada nas asas construídas por Dédalo em Creta.
   - *Visual e Combate:* Silhueta predatória angular em suspensão com asas de lâminas escuras sobrepostas (`#07090B`) contra a névoa e ponto ocular solitário em `#A34942`. Alterna ataque simples (`4`) e **múltiplos golpes rápidos** (`3×2`).
5. **Protótipo de Talos (`prototipo_talos` — Elite):**
   - *Origem:* O gigante de bronze guardião de Creta em versão inacabada.
   - *Visual e Combate:* Silhueta colossal assimétrica de placas escuras sobre estrutura vazada em `#050608`, deixando ver fenda estreita de brasa `#A34942` no tórax. Combina golpe pesado (`7`), **Bloqueio** (`DEFEND 8`) e aumento de **Força** (`BUFF 2`).

### Chefe Principal
- **O Minotauro — Astérion (*The Minotaur*)**
  - *Origem:* Filho de Pasífae e do Touro de Creta, confinado no centro do Labirinto.
  - *Visual:* Silhueta monumental e opressiva (`80–85%` em `512 × 512`) quase toda em breu/carvão, dorso arqueado, chifres pálidos lascados (`#898F92`), correntes partidas pendendo dos pulsos e único ponto ocular ardente em `#A34942` segurando *labrys* pesado.
  - *Identidade de Combate:* Alterna turnos de aumento de **Força** e **Bloqueio** com ataques físicos pesados bem telegrafados.

---

## 2. Mito II (Épico): *A Odisseia de Odisseu* (Mitologia Grega)
Silhuetas marítimas sinistras e nevoentas inspiradas na *Odisseia* de Homero.

### Monstros e Elites
1. **Lestrigão Costeiro (*Laestrygonian Marauder* — Básico)**
   - *Origem:* Gigantes canibais que destroem navios arremessando rochedos.
   - *Visual e Combate:* Vulto descomunal e atarracado em `#080A0D` erguendo rochedo basáltico irregular acima da silhueta; olhos diminutos em `#A34942`. Ataques pesados e aplicação de **Força**.
2. **Fera Enfeitiçada de Eéia (`fera_enfeiticada` — Básico):**
   - *Origem:* Marinheiros transformados em javalis/feras selvagens pelo filtro de Circe.
   - *Visual e Combate:* Besta corcunda em silhueta peluda áspera (`#080A0C`) com presas pálidas (`#898F92`) e olhos turvos (`#7A5366`). Alterna ataque físico (`8`) e **Veneno** (`DEBUFF 3 POISON`).
3. **Sereia Homérica (*Homeric Siren* — Básico)**
   - *Origem:* Na mitologia grega arcaica/homérica, **aves com rosto de mulher** (não mulheres-peixe).
   - *Visual e Combate:* Silhueta negra de ave de rapina em voo com perfil pálido minimalista de máscara/rosto sem expressão detalhada (`#898F92`) e olhar frio (`#769194`). Aplica **Fraqueza** intensa combinada a ataques leves.
4. **Sombra da Nekyia (*Shade of the Outer Sea* — Básico)**
   - *Origem:* Espíritos evocados por Odisseu às margens do Oceano para consultar Tirésias.
   - *Visual e Combate:* Vulto espectral esguio dissolvido na base com leve halo de névoa fria (`#769194` / `#4E5458`). Aplica **Fraqueza** (`DEBUFF 2 WEAK`) e executa ataque direto (`9`).
5. **Polifemo, o Ciclope (*Polyphemus* — Elite)**
   - *Origem:* Filho de Posêidon na caverna do rebanho.
   - *Visual e Combate:* Silhueta gigantesca encurvada segurando tronco nodoso, definida quase inteiramente por um único olho grande pálido-carmesim (`#A34942`) na massa escura da cabeça. Alterna **Bloqueio** alto, **Força** e golpes pesados.

### Chefe Principal
- **Cila do Estreito (*Scylla*)**
  - *Origem:* Monstro marinho de seis cabeças no penhasco em frente a Caríbdis.
  - *Visual:* Entidade colosal em silhueta pura (`512 × 512`) com seis pescoços serpentinos sinuosos recortando a névoa branca-acinzentada atrás e olhos hostis em `#A34942` / espinhas tênues em `#769194`.
  - *Identidade de Combate:* Rajadas de **múltiplos acertos** por turno (representando as cabeças) combinadas com golpe pesado, **Veneno** e **Fraqueza**.

---

## 3. Mito III (Apocalíptico): *Ragnarök* (Mitologia Nórdica)
Formas apocalípticas em cinza, carvão e neve escura segundo a *Völuspá* e o *Gylfaginning*.

### Monstros e Elites
1. **Jotun do Fimbulvetr (`jotun_fimbulvetr` — Básico):**
   - *Origem:* Gigantes de gelo do inverno contínuo de três anos.
   - *Visual e Combate:* Silhueta larga e maciça com crostas de gelo acinzentado (`#769194` / `#898F92`) nas ombreiras e machado pesado em `#080A0D`. Alterna ataque pesado (`14`) e **Bloqueio** espesso (`DEFEND 12`).
2. **Vargr de Járnviðr (`vargr_jarnvidr` — Básico):**
   - *Origem:* Lobos monstruosos da Floresta de Ferro.
   - *Visual e Combate:* Silhueta lupina esquálida e eriçada em salto rente ao solo (`#06080A`), presas pálidas (`#CFD4D6`) e olhos estreitos em `#A34942`. Alterna **múltiplos ataques rápidos** (`7×2`) e ganho de **Força** (`BUFF 3`).
3. **Guerreiro Draugr de Naglfar (`guerreiro_draugr` — Básico):**
   - *Origem:* Os mortos de Helheim que navegam em *Naglfar*.
   - *Visual e Combate:* Cadáver esguio e inclinado em silhueta gasta carregando machado oxidado, com brilho mínimo em `#A34942`. Alterna golpe (`13`) e **Veneno** (`DEBUFF 3 POISON`).
4. **Batedor de Muspelheim (`batedor_muspelheim` — Básico):**
   - *Origem:* Filhos de Muspel que cavalgam sobre Bifröst.
   - *Visual e Combate:* Silhueta esguia em armadura carbonizada negra cortada por fissuras minúsculas de brasa `#A34942`. Alterna golpe (`11`) e **Queimadura** intensa (`DEBUFF 5 BURN`).
5. **Fenrir, o Desacorrentado (`fenrir` — Elite):**
   - *Origem:* O lobo que rompe *Gleipnir* e enfrenta Odin em Vígríðr.
   - *Visual e Combate:* Silhueta lupina colossal com elos pálidos partidos (`#769194` / `#CFD4D6`) e olhos em `#A34942`. Alterna golpe duplo (`12×2`), **Força** (`BUFF 4`) e golpe devastador (`22`).
*(Nota: **Jörmungandr** atua como **Evento** no `hex-3a` nos templates autorais de Ragnarök).*

### Chefe Principal
- **Loki, o Timoneiro de Naglfar (`loki`):**
  - *Origem:* Escapa da punição subterrânea e conduz *Naglfar* e Helheim até Vígríðr.
  - *Visual:* Silhueta alta, esguia e perturbadora com chifres/diadema estilizado, mantos esfarrapados dissolvidos na névoa e adagas gêmeas com corte `#7A5366` / `#A34942`.
  - *Identidade de Combate:* Alterna **Fraqueza** (`2`), golpes duplos (`10×2`), **Veneno** (`4`), **Força + Bloqueio** (`4` / `+16 BLK`), **Queimadura** (`4`) e golpe pesado (`24`), testando os **2 Elementos Divinos acumulados e as Relíquias sorteadas do pool global (`18` efeitos) via Elites, Lojas e Eventos**.

---

## 4. Mitos Adicionais Implementados (`src/data/enemies.ts`)

### Mito Menor Alternativo: *Susanoo e Yamata no Orochi* (`myth_orochi`)
- **Básicos:** *Serpente de Orochi* (`17 HP`, `AGI 2`), *Oni da Névoa* (`24 HP`, `AGI 1`), *Kappa do Rio Hi* (`20 HP`, `AGI 2`), *Tengu Corvo* (`18 HP`, `AGI 2`).
- **Elite:** *Cabeça Desgarrada de Orochi* (`44 HP`, `AGI 2`).
- **Chefe:** **Yamata no Orochi** (`72 HP`, `AGI 2`).

### Mito Épico Alternativo: *Sigurd e o Dragão Fafnir* (`myth_volsung`)
- **Básicos:** *Úlfhéðinn* (`42 HP`, `AGI 3`), *Loba de Siggeir* (`36 HP`, `AGI 4`), *Anão de Andvari* (`46 HP`, `AGI 2`), *Serpente de Gnitaheiðr* (`38 HP`, `AGI 3`).
- **Elite:** *Regin, o Ferreiro Traidor* (`112 HP`, `AGI 3`).
- **Chefe:** **Fafnir** (`170 HP`, `AGI 3`).

### Mito Apocalíptico Alternativo: *Tifonomaquia — A Ira de Tífon* (`myth_typhon`)
- **Básicos:** *Cria de Equidna* (`64 HP`, `AGI 4`), *Hidra Menor* (`74 HP`, `AGI 3`), *Cão de Ortro* (`60 HP`, `AGI 5`), *Harpia da Tempestade* (`56 HP`, `AGI 5`).
- **Elite:** *Equidna, Mãe dos Monstros* (`170 HP`, `AGI 4`).
- **Chefe:** **Tífon** (`250 HP`, `AGI 4`).

## 5. Relacionamento com Outros Sistemas
- Mitos e ordem dos 10 hexágonos: [Sistema de Mitos](myths-system.md).
- Padrão visual e sprites transparentes: [Direção Artística e UI](art-and-ui-direction.md).
- Regras de turno e valores exatos de status: [Sistema de Combate](combat-system.md).

## 6. Referência Numérica Implementada (`src/data/enemies.ts`)
- **Mito I — *Labirinto de Dédalo* (`myth_daedalus`):** Básicos `16–24 HP` (`AGI 1–2`); Elite *Protótipo de Talos* `42 HP` (`AGI 2`); Chefe *Minotauro* `68 HP` (`AGI 1`).
- **Mito II — *A Odisseia de Odisseu* (`myth_odyssey`):** Básicos `34–48 HP` (`AGI 2–4`); Elite *Polifemo* `110 HP` (`AGI 2`); Chefe *Cila* `165 HP` (`AGI 3`).
- **Mito III — *Ragnarök* (`myth_ragnarok`):** Básicos `54–78 HP` (`AGI 3–5`); Elite *Fenrir* `165 HP` (`AGI 4`); Chefe *Loki* `240 HP` (`AGI 4`).
