# Bestiário — Inimigos e Chefes dos Mitos

> **SSOT (Fonte Única de Verdade):** Este documento define os adversários (básicos, Elites e Chefes) de cada mito e seus papéis táticos compatíveis com o núcleo de combate ([Sistema de Combate](combat-system.md)).

> **Histórico de Reformulação:** O elenco genérico anterior (*Cão de Vala*, *Espantalho de Turfa*, etc.) foi removido por não pertencer a mitos específicos. As mecânicas complexas prototipadas anteriormente (exílio de mão, ocultação de intenção, inserção de maldições e auto-atordoamento) foram simplificadas para utilizar exclusivamente os status oficiais do MVP (`Bloqueio`, `Veneno`, `Queimadura`, `Força`, `Fraqueza` e golpes simples/múltiplos).

> **Estado Atual:** **Especificação conceitual planejada (não implementada em código).**

---

Todos os adversários seguem a estética monocromática *chiaroscuro* baseada em **LIMBO** ([Direção Artística e UI](art-and-ui-direction.md)): silhuetas negras/carvão *lineless* voltadas para a **esquerda** em *side view* estrito, sem contorno de HQ, sem anatomia heróica de RPG e com apenas 1–2 pontos focais pálidos ou em `#A34942`/`#769194`.

## 1. Mito I (Menor): *O Labirinto de Dédalo* (Mitologia Grega)
Criaturas e construtos corroídos emergindo da névoa fria do labirinto, todos em *side view* puro voltado para a **esquerda**.

### Monstros e Elites
1. **Tributo Perdido de Atenas (*Lost Tribute* — Básico)**
   - *Origem:* Os jovens tributos atenienses enviados ao labirinto segundo a lenda cretense.
   - *Visual e Combate:* Silhueta cadavérica extremamente esguia e curvada em `#090B0D`, envolta em trapos negros fundidos à sombra e segurando haste partida; apenas pontos fundos pálidos/carmesim apagado (`#A34942`) denunciam presença. Ataques diretos simples.
2. **Guarda Cretense Corrompido (*Cretan Labyrinth Guard* — Básico)**
   - *Origem:* Antigos sentinelas do palácio de Cnossos aprisionados nas galerias profundas.
   - *Visual e Combate:* Silhueta pesada, curvada e oca em armadura escurecida e calcário gasto (`#080A0C` / `#1D2125`), escudo retangular monolítico formando bloco frontal e lança curta — sem músculos expostos ou bronze polido; única fenda ocular em `#A34942`. Alterna **Bloqueio** alto com golpes moderados.
3. **Autômato de Bronze Menor (*Bronze Automaton* — Básico)**
   - *Origem:* Construtos mecânicos criados por Dédalo (precursores de Talos).
   - *Visual e Combate:* Monólito mecânico arcaico em ferro/carvão fosco (`#0A0C0F` / `#1D2125`) sem estética *steampunk* ou brilho metálico exagerado, com membros assimétricos e apenas uma fenda interna apagada (`#9E7D4A`/`#A34942`). Alterna **Bloqueio** com golpes pesados telegrafados.
4. **Ave de Bronze de Dédalo (*Daedalian Wing-Construct* — Básico)**
   - *Origem:* Inspirada nas asas construídas por Dédalo em Creta.
   - *Visual e Combate:* Silhueta predatória angular em suspensão com asas de lâminas escuras sobrepostas (`#07090B`) contra a névoa e ponto ocular solitário em `#A34942`. Executa **múltiplos golpes rápidos** e aplica **Fraqueza**.
5. **Protótipo de Talos (*Unfinished Talos* — Elite)**
   - *Origem:* O gigante de bronze guardião de Creta em versão inacabada.
   - *Visual e Combate:* Silhueta colossal assimétrica (`76–82%` altura) de placas escuras sobre estrutura vazada em `#050608`, deixando ver fenda estreita de brasa profunda `#A34942` no tórax e braço-martelo descomunal. Combina golpes de alto impacto, **Bloqueio** e **Queimadura**.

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
2. **Fera Enfeitiçada de Eéia (*Aeaean Beast* — Básico)**
   - *Origem:* Marinheiros transformados em javalis/feras selvagens pelo filtro de Circe.
   - *Visual e Combate:* Besta corcunda em silhueta peluda áspera (`#080A0C`) com presas pálidas (`#898F92`) e olhos turvos (`#7A5366`). Ataques agressivos e ganho de **Força**.
3. **Sereia Homérica (*Homeric Siren* — Básico)**
   - *Origem:* Na mitologia grega arcaica/homérica, **aves com rosto de mulher** (não mulheres-peixe).
   - *Visual e Combate:* Silhueta negra de ave de rapina em voo com perfil pálido minimalista de máscara/rosto sem expressão detalhada (`#898F92`) e olhar frio (`#769194`). Aplica **Fraqueza** intensa combinada a ataques leves.
4. **Sombra da Nekyia (*Shade of the Outer Sea* — Básico)**
   - *Origem:* Espíritos evocados por Odisseu às margens do Oceano para consultar Tirésias.
   - *Visual e Combate:* Vulto espectral esguio dissolvido na base com leve halo de névoa fria (`#769194` / `#4E5458`). Aplica **Veneno** e **Fraqueza**.
5. **Polifemo, o Ciclope (*Polyphemus* — Elite)**
   - *Origem:* Filho de Posêidon na caverna do rebanho.
   - *Visual e Combate:* Silhueta gigantesca encurvada segurando tronco nodoso, definida quase inteiramente por um único olho grande pálido-carmesim (`#A34942`) na massa escura da cabeça. Alterna **Bloqueio** alto, **Força** e golpes pesados.

### Chefe Principal
- **Cila do Estreito (*Scylla*)**
  - *Origem:* Monstro marinho de seis cabeças no penhasco em frente a Caríbdis.
  - *Visual:* Entidade colosal em silhueta pura (`512 × 512`) com seis pescoços serpentinos sinuosos recortando a névoa branca-acinzentada atrás e olhos hostis em `#A34942` / espinhas tênues em `#769194`.
  - *Identidade de Combate:* Rajadas de **múltiplos acertos** por turno (representando as cabeças) combinadas com aplicação de **Veneno** e **Fraqueza**.

---

## 3. Mito III (Apocalíptico): *Ragnarök* (Mitologia Nórdica)
Formas apocalípticas em cinza, carvão e neve escura segundo a *Völuspá* e o *Gylfaginning*.

### Monstros e Elites
1. **Jotun do Fimbulvetr (*Fimbulvetr Frost Giant* — Básico)**
   - *Origem:* Gigantes de gelo do inverno contínuo de três anos.
   - *Visual e Combate:* Silhueta larga e maciça com crostas de gelo acinzentado (`#769194` / `#898F92`) nas ombreiras e machado pesado em `#080A0D`. **Bloqueio** espesso e **Fraqueza**.
2. **Vargr de Járnviðr (*Ironwood Wolf* — Básico)**
   - *Origem:* Lobos monstruosos da Floresta de Ferro.
   - *Visual e Combate:* Silhueta lupina esquálida e eriçada em salto rente ao solo (`#06080A`), presas pálidas (`#CFD4D6`) e olhos estreitos em `#A34942`. **Múltiplos ataques rápidos** e **Força**.
3. **Guerreiro Draugr de Naglfar (*Naglfar Draugr* — Básico)**
   - *Origem:* Os mortos de Helheim que navegam em *Naglfar*.
   - *Visual e Combate:* Cadáver esguio e inclinado em silhueta gasta carregando machado oxidado, com brilho mínimo em `#A34942`. Acumula **Força** ao longo do combate.
4. **Batedor de Muspelheim (*Muspel Vanguard* — Básico)**
   - *Origem:* Filhos de Muspel que cavalgam sobre Bifröst.
   - *Visual e Combate:* Silhueta esguia em armadura carbonizada negra cortada por fissuras minúsculas de brasa `#A34942`. Aplica **Queimadura** intensa.
5. **Fenrir, o Desacorrentado (*Fenrir* — Elite)**
   - *Origem:* O lobo que rompe *Gleipnir* e enfrenta Odin em Vígríðr.
   - *Visual e Combate:* Silhueta lupina colossal com elos pálidos partidos (`#769194` / `#CFD4D6`) e olhos em `#A34942`. Alterna golpes pesados com acúmulo contínuo de **Força**.
*(Nota: **Jörmungandr** atua como **Evento** no 4º hexágono).*

### Chefe Principal
- **Loki, o Timoneiro de Naglfar (*Loki*)**
  - *Origem:* Escapa da punição subterrânea e conduz *Naglfar* e Helheim até Vígríðr contra Heimdallr.
  - *Visual:* Silhueta alta, esguia e perturbadora (`512 × 512`, `80–85%`) com chifres/diadema estilizado sem detalhe exagerado, mantos esfarrapados dissolvidos na névoa e adagas gêmeas com leve corte `#7A5366` / `#A34942`.
  - *Identidade de Combate:* Combina **múltiplos golpes**, acúmulo simultâneo de **Veneno + Queimadura**, **Fraqueza** no jogador e **Bloqueio + Força**, testando o domínio completo dos **2 Elementos Divinos acumulados e das até 3 Relíquias obtidas nos Elites**.

---

## 4. Relacionamento com Outros Sistemas
- Mitos e ordem dos 10 hexágonos: [Sistema de Mitos](myths-system.md).
- Padrão visual e sprites transparentes: [Direção Artística e UI](art-and-ui-direction.md).
- Regras de turno e valores exatos de status: [Sistema de Combate](combat-system.md).

## 5. Escala Numérica Inicial (v0.1 — Curva para HP Inicial 10)
- **Mito I (*Labirinto de Dédalo*):** Básicos `12–18 HP` (`2–4` dano, Agilidade `1–2`); Elite `28 HP` (`Agilidade 2`); Minotauro `45 HP` (`Agilidade 1`).
- **Mito II (*Odisseia de Odisseu*):** Básicos `24–35 HP` (`4–7` dano, Agilidade `2–4`); Elite Polifemo `58 HP` (`Agilidade 2`); Cila `85 HP` (`Agilidade 3`).
- **Mito III (*Ragnarök*):** Básicos `38–55 HP` (`6–10` dano, Agilidade `3–5`); Elite Fenrir `85 HP` (`Agilidade 4`); Loki `130 HP` (`Agilidade 4`).
