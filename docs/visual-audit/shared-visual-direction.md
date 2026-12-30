# Direção Visual Compartilhada — Dicionário do Abismo & Tela Nova Jornada

**Status:** Documento de sistema visual compartilhado (sem alterações de código aplicadas)  
**Escopo:** Relação estética, design system, tipografia, materiais, cor e responsividade compartilhados entre [abyssal-dictionary-redesign.md](file:///c:/Users/erick/Documents/antigravity/jogo/docs/visual-audit/abyssal-dictionary-redesign.md) e [new-journey-redesign.md](file:///c:/Users/erick/Documents/antigravity/jogo/docs/visual-audit/new-journey-redesign.md)

---

## 1. Diagnóstico da Relação Atual Entre as Duas Telas

Atualmente, **Dicionário do Abismo** e **Tela Nova Jornada** parecem pertencer ao mesmo sistema **pelos motivos errados**:
- Ambas compartilham exatamente o mesmo molde visual de janela administrativa: fundo escuro com degradê linear `--panel-frame`, cantos arredondados (`border-radius: 4px–5px`), bordas fechadas `1px solid rgba(207, 212, 214, ...)`, botões-pílula planos e uso dispersivo de âmbar (`#9e7d4a`).
- Ao mesmo tempo, nenhuma das duas herda a personalidade física dos elementos centrais do jogo — a vastidão silenciosa da capa ([title_screen.jpg](file:///c:/Users/erick/Documents/antigravity/jogo/public/assets/ui/title_screen.jpg)), o contraste tático de silhueta e as placas de obsidiana fissurada de [DiegeticUi.tsx](file:///c:/Users/erick/Documents/antigravity/jogo/src/ui/components/DiegeticUi.tsx).

---

## 2. Princípio Central: Unidade Material Sem Clonagem Emocional

As duas telas devem parecer forjadas no **mesmo universo**, mas cumprir **papéis emocionais opostos**:

| Eixo | Dicionário do Abismo | Tela Nova Jornada |
|---|---|---|
| **Função psicológica** | **Arquivo de Estudo & Memória** (contemplação calma, consulta rápida no meio da partida) | **Antecâmara do Portal** (tensão antes do salto, decisão direta de partida) |
| **Metáfora espacial** | Arquivo em **Lâmina Dupla** (índice esquerdo + leitura à direita) | **Cena de Limiar Split Stage** (silhueta/portal à esquerda + decisão à direita) |
| **Densidade e respiro** | Média/alta organizada por capítulos, galerias sem caixas e Pranchas de Estudo | Baixíssima (vazio, foco absoluto em até 2 grandes blocos pós-vitória e ação única) |
| **Presença de `DiegeticUi`** | Tradução leve em CSS/SVG (sem banners pintados largos sobre leitura) | Uso monumental dos ativos pintados (`HexActionBtn`, `CornerBannerBtn`) nos gatilhos |

---

## 3. Regras Compartilhadas do Design System

### 3.1 Disciplina Cromática (`92% Monocromático` Estrito + `<= 8%` Cirúrgico)
Decisão central: eliminar o vazamento generalizado de âmbar e cores secundárias visto hoje em abas, barras de rolagem, tabelas e cards inteiros.

- **Base Monocromática (`>= 92%`):**
  - Profundidade e fundos: `#050608` (`--bg-abyss`), `#0e1013` (`--bg-slate`) e ardósia escura `#16191d` / `#1d2125`.
  - **Estados ativos e foco:** comunicados por **luz pálida (`#e4e7e8` / `#cfd4d6`)** contra fundo profundo e filete claro lateral — **não por caixas douradas ou âmbar**.
  - **Correção de contraste:** extinguir microtextos ilegíveis (`#5d6366`, `#6c7377`, `#7c8386`). Metadados secundários e estados vazios devem respeitar piso mínimo de contraste legível em telas móveis (`>= #8e9598` para informações úteis e `#7d8488` apenas para legendas auxiliares amplas).
- **Latão Oxidado (`#9e7d4a`) — Uso Sagrado/Restrito:**
  - Reservado exclusivamente a **Chave Ancestral de A Sombra**, saldo e níveis do **Altar das Cinzas (Moedas Abissais)**, **Selo do Altar** no Dicionário e marcas discretas de conquista obtida/maestria (`◆`).
  - Removido de barras de rolagem, cabeçalhos `<th>` de tabela, fundos completos de cards e abas genéricas de navegação.
- **Carmim Contido (`#a34942`) — Uso de Perigo:**
  - Reservado exclusivamente ao perigo de **Pactos & Mutações Pós-Vitória** na Nova Jornada e a ações irreversíveis/destrutivas (`Apagar e começar`, `Reembolsar Tudo`).

### 3.2 Materiais, Superfícies e Dosagem Assimétrica de `DiegeticUi`
Ao inspecionar [end_turn_btn.png](file:///c:/Users/erick/Documents/antigravity/jogo/public/assets/ui/limbo/end_turn_btn.png), [corner_ribbon_left.png](file:///c:/Users/erick/Documents/antigravity/jogo/public/assets/ui/limbo/corner_ribbon_left.png) e [ribbon_title.png](file:///c:/Users/erick/Documents/antigravity/jogo/public/assets/ui/limbo/ribbon_title.png), constata-se que o estilo real de `DiegeticUi` é **pedra/obsidiana escura chanfrada com relevo metálico e losangos `◆`** — coerente com *LIMBO*, porém pesado demais se esticado (`object-fit: fill`) em telas de leitura longa.

- **Aplicação na Nova Jornada & Prólogo:** Uso direto de **`HexActionBtn`** (*Atravessar o Portal* / *Continuar para o Portal*) e **`CornerBannerBtn`** (*Voltar*), aproveitando o respiro de palco.
- **Aplicação no Dicionário Abissal:** Em vez de esticar `ribbon_title.png` no topo (o que consumiria `46–68px` e distorceria o centro em `960px`), reproduzir exatamente a **gramática geométrica dessas peças** em **CSS/SVG nítido**:
  - Cantos secos ou micro-chanfrados (`0px–2px`), encerrando o estilo `border-radius: 5px` de UI web.
  - Divisórias **hairline em degradê** (`transparent -> rgba(207, 212, 214, 0.22) -> transparent`) em substituição a dezenas de caixas fechadas.
  - **Selo losango `◆` (preenchido) e `◇` (vazio)** como motivo gráfico transversal em capítulos, níveis do Altar, conquistas e pré-seleção de limiar.
  - Camada global de atmosfera ([LimboAtmosphere.tsx](file:///c:/Users/erick/Documents/antigravity/jogo/src/ui/components/LimboAtmosphere.tsx)) preservada sobre ambas sem interferir na nitidez do texto.

### 3.3 Tipografia e Escala de Leitura
Atualmente [tokens.css](file:///c:/Users/erick/Documents/antigravity/jogo/src/ui/styles/tokens.css#L41-L44) combina `Cinzel` com `Kreon`. Em textos curtos/densos (`0.68rem–0.78rem`), a *slab-serif* `Kreon` perde fluidez e destoa da gravidade clássica de `Cinzel`.

- **Display (`Cinzel`, `600 / 700`):** mantida estritamente para títulos principais, nomes de seção, cabeçalhos de Pranchas de Estudo e botões monumentais (`HexActionBtn`, `CornerBannerBtn`).
- **Corpo Literário (Prosa, Lore, Descrições de Ecos/Eventos/Regras):** migrar nestas duas telas de `Kreon` para uma **serifa editorial de alta legibilidade** (ex.: **`Crimson Pro`** ou **`Lora`**), elevando o corpo principal para `0.86rem–0.94rem` (`line-height: 1.52–1.6`) em leitura contínua e evitando blocos abaixo de `0.76rem` até em mobile.
- **Microdados Numéricos & Tabelas:** uso de fonte sans neutra limpa ou estilo tabular (`font-variant-numeric: tabular-nums`) para HP, AGI, custos em Ouro/Moedas, fórmulas de dano e números de `Seed`, evitando desalinhamento em colunas.

### 3.4 Temperamento de Movimento, Luz e Transições
- **Ritmo *LIMBO / INSIDE*:** transições curtas, silenciosas e **não bloqueantes (`180–260ms`)** em crossfade de opacidade/deslocamento mínimo ao abrir Nova Jornada, acessar Ajustes/Seed ou trocar entre Galeria e Prancha de Estudo.
- **Proibição de "UI arcade":** zero *bounce*, zero escala exagerada em cards, zero flashes coloridos.
- **Iluminação viva pontual:** apenas o **facho vertical de portal e névoa** no palco esquerdo da Nova Jornada mantém respiração orgânica muito lenta (`4–6s`), obrigatoriamente anulada sob `@media (prefers-reduced-motion: reduce)`.

### 3.5 Ergonomia Compartilhada em Paisagem Mobile (`@media (max-height: 520px)`)
- Ambas as telas assumem a realidade de dispositivos com boa largura (`~740–840px`) e altura severa (`~360px`) mantendo a **composição em 2 colunas lado a lado**:
  - **Dicionário:** trilho compacto (`~150px`) com colapso automático ao focar uma *Prancha de Estudo* (devolvendo quase `100%` de largura à ficha do espécime).
  - **Nova Jornada:** palco da Sombra fixo em `~34%` à esquerda; à direita, escolha de entrada visível sem scroll e rolagem interna restrita à área de *Pactos & Mutações* pós-vitória, com `HexActionBtn` sempre travado ao alcance do polegar direito.

---

## 4. Síntese das Referências Pesquisadas

| Referência | O que Adotamos | O que Rejeitamos |
|---|---|---|
| ***Playdead LIMBO / INSIDE*** | Facho de luz direcional, silhueta em contraluz, vazio silencioso, ausência de caixas pesadas | Ausência total de texto explicativo (incompatível com regras de deckbuilder) |
| ***Hollow Knight*** | Bestiário vivo que cresce com descobertas + destaque amplo por espécime | Fonte estilizada difícil em tabelas extensas |
| ***Darkest Dungeon*** | Sobriedade sombria e foco editorial clínico entre arte e nota tática | Peso ornamental gótico excessivo e bordas grossas em tudo |
| ***Hades*** | Desbloqueio visual pós-vitória do modificador de risco (*Pactos/Mutações*) e separação clara entre estudo e jogo | Paleta vibrante/saturada incompatível com o rigor monocromático |
| ***Slay the Spire*** | Conexão direta e honesta aos catálogos de cartas/efeitos do jogo | Aparência utilitária de listas padrão e muros de slots travados vazios |

---

## 5. Alternativas Globais Consideradas e Descartadas

1. **Padronizar 100% das duas telas no estilo `DiegeticUi` PNG pesado:** descartado porque banners `ribbon_title.png` (`min-height: 68px` / `46px`) e `object-fit: fill` comprometem leitura densa e deformam em cabeçalhos de `960px`.
2. **Estética geométrica brutalista 100% seca (`0px`, zero ativos pintados):** descartada por desligar as telas de menu do acabamento artesanal das peças de combate e mapa.
3. **Sinalização multicolorida por categoria (amarelo, azul, verde, roxo em badges e barras):** descartada em favor da disciplina `92/8`, preservando o peso simbólico do latão `#9e7d4a` (Chave/Altar) e carmim `#a34942` (Pactos/Perigo).

---

## 6. Priorização Integrada para Execução Futura

1. **P0 — Arquitetura & Remoção de Ruído Estrutural:**
   - Nova Jornada em *Split Stage* (ocultando Pactos/Mutações em `0` vitórias, Seed/fixos em popover, Ecos com efeito visível direto).
   - Dicionário em *Lâmina Dupla* (índice esquerdo de estudo + 2 Selos fixos *Altar/Conquistas* + fim das 3 barras empilhadas e do chrome de navegador).
2. **P1 — Materialidade, `DiegeticUi` & Descoberta:**
   - Pranchas de Estudo e Galerias sem caixas + Arquivo Crescente (`Restam N vestígios na névoa`) no Dicionário.
   - Palco `shadow.png` + facho vertical de portal + `HexActionBtn` / `CornerBannerBtn` na Nova Jornada, overwrite e `history-1.jpg`.
3. **P2 — Tipografia, Disciplina 92/8 & Polimento Mobile:**
   - Nova fonte literária de corpo + `tabular-nums`, limpeza de âmbar excessivo, ajuste de contraste mínimo e comportamento cirúrgico em `@media (max-height: 520px)`.
