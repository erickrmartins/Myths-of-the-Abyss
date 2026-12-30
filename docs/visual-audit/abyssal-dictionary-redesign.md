# Redesign Visual — Dicionário do Abismo (`AbyssalDictionaryModal`)

**Status:** Documento de descoberta e direção visual (sem alterações de código aplicadas)  
**Escopo:** [AbyssalDictionaryModal.tsx](file:///c:/Users/erick/Documents/antigravity/jogo/src/ui/components/AbyssalDictionaryModal.tsx), [AbyssalDictionaryModal.module.css](file:///c:/Users/erick/Documents/antigravity/jogo/src/ui/components/AbyssalDictionaryModal.module.css) e painéis integrados ([CodexModal.tsx](file:///c:/Users/erick/Documents/antigravity/jogo/src/ui/components/CodexModal.tsx), [AchievementsModal.tsx](file:///c:/Users/erick/Documents/antigravity/jogo/src/ui/components/AchievementsModal.tsx), [MetaShopModal.tsx](file:///c:/Users/erick/Documents/antigravity/jogo/src/ui/components/MetaShopModal.tsx))  
**Referência complementar:** [shared-visual-direction.md](file:///c:/Users/erick/Documents/antigravity/jogo/docs/visual-audit/shared-visual-direction.md)

---

## 1. Diagnóstico da Implementação Atual

Na implementação atual, o **Dicionário do Abismo** funciona tecnicamente bem como agregador de conteúdo, mas falha visualmente em transmitir a sensação de um **arquivo pertencente ao universo de *Myths of the Abyss***:

- **Estrutura de "painel web / Notion em Dark Mode":** O componente abre dentro de `ModalDialog` (`maxWidth: 960`) usando caixas `--panel-frame` com cantos arredondados (`4px–5px`), bordas fechadas `1px solid rgba(207, 212, 214, ...)` e grades uniformes `repeat(auto-fill, ...)` em todas as seções.
- **Empilhamento excessivo de barras no topo:** Antes de o jogador alcançar qualquer informação útil, o topo empilha até **4 camadas horizontais**:
  1. Cabeçalho (`headerRow`) com `BookCodexIcon`, subtítulo e botões utilitários (`←`, `→`, `★ Favoritos`, `Fechar`).
  2. Linha de pesquisa (`searchWrap`) com chips `Recentes`.
  3. Barra `navBar` com **8 seções principais**, quebrando em **2 linhas** em larguras médias e no landscape mobile ([final_step_28.png](file:///C:/Users/erick/.gemini/antigravity/brain/2b710804-6ea3-4d1a-bd17-3033758db2b5/browser_evidence/b5fc731a-06da-4b24-9e13-ee344cb70036/final_step_28.png)).
  4. Sub-barra interna em *Códice Abissal* (`CodexPanel`) com mais **6 sub-abas** (*Mitos*, *Bestiário Vivo*, *Eventos*, *Arquivo da Sombra*, *Atributos & Status*, *Crônica de Jornadas*) e, dentro de *Arquivo*, uma **3ª linha de filtros**.
- **Desperdício de altura em paisagem mobile (`max-height: 520px`):** Mais de `55%` da altura visível é consumida por cabeçalhos e abas aninhadas antes da primeira linha de leitura.
- **Miniaturização de ativos fortes:** Ilustrações inteiras de inimigos (`384×384` / `512×512`) aparecem reduzidas a `44×44` px (`CodexModal.tsx`), e artes de eventos (`.jpg`) ficam cortadas em quadrados de `54×54` px dentro de cards densos.
- **Muros de `"???"` repetitivos:** Em saves iniciais ou intermediários, dezenas de espaços vazios em *Bestiário*, *Eventos* e *Arquivo* exibem `opacity: 0.32`, `"???"` e frases repetidas (*"Carta ainda não descoberta"*, *"Enfrente esta criatura..."*). Além disso, *Mitos* não visitados revelam descrição e nome do Chefe antes mesmo do primeiro portal.
- **Ruído tipográfico e vazamento cromático:** Uso extensivo de `Kreon` em `0.68rem–0.78rem`, cinzas com contraste baixo (`#5d6366`, `#6c7377`, `#7c8386`), e excesso de âmbar (`#9e7d4a`) em fundos de abas, tabelas, scrollbars, destaque de artigos e todos os cards de conquistas obtidas.

---

## 2. Problemas Identificados (Priorizados)

| Severidade | Problema | Onde Ocorre | Impacto Visual / UX |
|---|---|---|---|
| **Alta** | Empilhamento de 3–4 faixas horizontais de navegação | `AbyssalDictionaryModal.tsx` + `CodexModal.tsx` | Sufoca a área de leitura em landscape (`760×360`) e fragmenta onde cada tema mora |
| **Alta** | Estética genérica de caixas CSS fechadas (`border-radius: 4–5px`) | `.articleCard`, `CodexPanel`, `AchievementsPanel`, `MetaShopPanel` | Quebra a imersão; parece documentação técnica em tema escuro, não um registro do Abismo |
| **Alta** | "Browser Chrome" (`←`/`→`, `Recentes`, `★ Favoritos`, `☆ Salvar`) | `AbyssalDictionaryModal.tsx` (`L321–456`, `L604–617`) | Cria clima de wiki/navegador, aumenta poluição no topo e ocupa área de leitura |
| **Média** | Muro de placeholders `"???"` + spoilers de Mitos não visitados | `CodexModal.tsx` (`L418–1048`) | Transforma a tela inicial do arquivo numa planilha vazia e reduz o mistério |
| **Média** | Miniaturização de sprites (`44px`) e artes de eventos (`54px`) | `CodexModal.tsx` (`L624`, `L755`) | Impede o jogador de apreciar a direção artística de silhuetas e cenários |
| **Média** | Duplicação de tópicos entre *Como Jogar*, *Sistema de Combate* e *Atributos & Status* | `SECTION_META` vs `CodexPanel` | O jogador encontra regras em dois lugares diferentes com visual diferente |
| **Média** | Vazamento de âmbar (`#9e7d4a`) + corpo em `Kreon` pequeno (`~11px`) | `AbyssalDictionaryModal`, `AchievementsModal`, `tokens.css` | Dilui a força simbólica da Chave Ancestral e cansa a vista em leitura densa |

---

## 3. Decisões Tomadas na Entrevista e Alternativas Descartadas

### 3.1 Metáfora Visual e Arquitetura Macro
- **Decisão:** **Arquivo em Lâmina Dupla (Hybrid Diegetic)** em ardósia e carvão, com **índice vertical fino à esquerda** e **página única ampla à direita**, marcado por chanfros secos e traços sutis de latão.
- **Descartadas:**
  - *Tomo / Pergaminho medieval tradicional (`map_parchment.png` em tudo):* descartado por aproximar o jogo de RPG de fantasia genérico e brigar com o minimalismo sombrio de *LIMBO*.
  - *Espaço monolítico abstrato sem referência física:* descartado pelo risco de perder clareza estrutural diante da grande quantidade de dados (6 Mitos, 36 inimigos, 70 cartas, 50 conquistas).
  - *Manter modal popup flutuante atual refinado:* descartado por não resolver a sensação de "janela de sistema web".

### 3.2 Hierarquia do Índice Esquerdo e Separação de Propósito
- **Decisão:** **Separação entre Estudo e Progresso.** O trilho vertical esquerdo dedica-se exclusivamente ao **Arquivo de Conhecimento** (*Regras & Combate*, *Códice de Descobertas*, *Glossário*, *Mitologia*), removendo as sub-abas aninhadas de dentro da área de leitura. Já **Altar das Cinzas** e **Conquistas** saem da lista de leitura e passam a ser **2 Selos fixos de destaque na moldura superior/lateral** (exibindo saldo `◆` e contagem `X/50`).
- **Descartadas:**
  - *Árvore com 4 capítulos incluindo Altar/Conquistas dentro da mesma lista:* descartado porque mistura leitura contemplativa com loja interativa e metas.
  - *Manter 8 entradas atuais + filtros horizontais internos:* descartado por perpetuar a dupla fileira de abas na página direita.

### 3.3 Apresentação do Conteúdo na Lâmina Direita
- **Decisão:** **Modo Híbrido.**
  - *Coleções ilustradas (`Bestiário`, `Mitos`, `Eventos`, `Arquivo`):* exibem **Galeria Editorial sem caixas** (filetes hairline, fundos limpos, silhuetas/artes ampliadas) que, ao clique, abre uma **Prancha de Estudo completa na mesma lâmina** (sem criar 3ª coluna).
  - *Guias de texto (`Como Jogar`, `Sistema de Combate`, `Progressão & Economia`, `Mitologia`):* fluxos de leitura contínua por capítulo selecionado no trilho ou no topo limpo do capítulo, **sem cards acordeão empilhados**.
  - *Glossário:* **léxico tipográfico em colunas** com filetes horizontais sutis, abandonando os 30 retângulos atuais.
- **Descartadas:**
  - *3 colunas simultâneas (Índice + Lista + Prancha):* inviável em `760×360` mobile (reduziria cada coluna a `~210px`).
  - *Grade compacta permanente:* sacrificava o destaque de chefes, eventos e ilustrações.

### 3.4 Controles Auxiliares e Estados Desconhecidos
- **Decisão sobre controles:** **Busca compacta integrada + `← Voltar` contextual.** Remover definitivamente botões globais `←`/`→`, barra de `Recentes` e o sistema `★ Favoritos` / `☆ Salvar`. A busca ocupa campo discreto integrado (sem faixa própria de altura inteira); o `← Voltar` só aparece quando o jogador entra numa *Prancha de Estudo* ou salta via link cruzado.
- **Decisão sobre não descobertos:** **Arquivo Crescente + Rastros na Névoa (estilo *Hollow Knight*).** Mostrar apenas itens já descobertos em destaque na galeria, com um marcador silencioso ao pé de cada Mito/seção informando quantos vestígios restam (ex.: `◈ 2 criaturas e 1 evento ainda ocultos na névoa de Izumo`). Mitos ainda não visitados ficam velados por névoa até a 1ª entrada pelo portal.
- **Descartadas:**
  - *Muro completo de slots `"???"` (estilo Slay the Spire):* visualmente pobre em saves novos.
  - *Silhuetas puras anônimas de tudo sem legenda:* arriscaria entregar o contorno visual de chefes (como as oito cabeças de Orochi ou asas de Tífon) antes da hora e poluiria a grade com 35 formas escuras.

### 3.5 Adaptação em Paisagem Mobile (`max-height: 520px`)
- **Decisão:** **Preservar as 2 colunas em paisagem com compactação cirúrgica.** O trilho esquerdo retrai para largura enxuta (`~148–160px`) mantendo navegação direta a 1 toque entre capítulos durante a partida; ao abrir uma **Prancha de Estudo**, o trilho recolhe automaticamente (ou via alternador compacto) para entregar toda a largura da lâmina à ilustração e aos dados táticos, retornando com o `← Voltar` contextual.

---

## 4. Referências Pesquisadas e Princípios Aplicados

- ***Hollow Knight* — Diário do Caçador:** Arquivo vivo que valoriza apenas o que foi encontrado em campo, usando silhueta ampla e notas de observação em vez de tabelas vazias com cadeados.
- ***Darkest Dungeon* — Lívido & Anatômico:** Separação nítida entre cabeçalho, ilustração de espécime e anotações táticas sem bordas arredondadas modernas.
- ***Hades* — Códice do Submundo:** Navegação lateral calma em duas lâminas (índice à esquerda, estudo completo à direita), integrando mito, combate e progressão numa única peça respeitosa à leitura.
- ***Slay the Spire* — Compendium Vivo:** Leitura direta dos catálogos reais do jogo (`GameCatalogs`) para garantir zero divergência matemática nas cartas, status e chefes.
- ***LIMBO / INSIDE*:** Contraste silencioso de ardósia, carvão e luz pálida com disciplina rigorosa de ornamentos.

---

## 5. Proposta Detalhada de Composição

### 5.1 Wireframe Estrutural (Desktop `960px+` e Paisagem Mobile)

```text
+-----------------------------------------------------------------------------------+
| ◆ DICIONÁRIO DO ABISMO    [ Lupa: Buscar no Abismo... ]   [◆ Altar 35] [◇ 1/50]  [×] |
+--------------------+--------------------------------------------------------------+
| ARQUIVO DE ESTUDO  |  (Modo A: Galeria Editorial ou Texto Contínuo do Capítulo)   |
|                    |                                                              |
| ▸ GUIA & REGRAS    |  MELHOR VISÃO DE LEITURA EM LARGURA ÚNICA OU DUAS COLUNAS   |
|   Como Jogar       |  ----------------------------------------------------------  |
|   Sistema Combate  |  [ Sprite 76px ]  MINOTAURO DE DÉDALO  —  Chefe Abissal     |
|   Economia & Ouro  |                   HP 110 · AGI 2   ◆ Fúria do Labirinto      |
|                    |  ----------------------------------------------------------  |
| ▸ CÓDICE VIVO      |  [ Sprite 76px ]  AUTÔMATO DE BRONZE —  Guardião Elite      |
|   Mitos (1/6)      |                   HP 56  · AGI 1   ...                       |
|   Bestiário (1/36) |                                                              |
|   Eventos (0/19)   |  ─── ◈ Restam 4 criaturas na névoa de Labirinto de Dédalo    |
|   Arquivo (4/70)   |                                                              |
|   Crônica (3)      |  (Ao clicar em qualquer item -> abre Prancha de Estudo        |
|                    |   com [ ← Voltar ], arte ampla à esquerda e ficha à direita) |
| ▸ SABEDORIA        |                                                              |
|   Glossário (30)   |                                                              |
|   Mitologia        |                                                              |
+--------------------+--------------------------------------------------------------+
```

### 5.2 Regras por Zona da Interface

1. **Faixa Superior Unificada (Altura enxuta, linha única):**
   - Título à esquerda em `Cinzel` (`1.02rem–1.14rem`), precedido pelo motivo `◆` ou `BookCodexIcon` reduzido — **sem usar `ribbon_title.png` nem subtítulo explicativo redundante**.
   - Campo de busca inline discreto com linha inferior gravada (em vez de caixa fechada alta).
   - **2 Selos Fixos de Progresso/Ação** à direita antes de `Fechar`:
     - **Selo Altar (`◆ N`)**: único ponto quente em latão (`#9e7d4a`) da barra, abrindo `MetaShopPanel` na lâmina direita.
     - **Selo Conquistas (`X/50`)**: selo em luz pálida / bronze discreto abrindo `AchievementsPanel` na lâmina direita.
   - Botão `Fechar` limpo com borda chanfrada fina.

2. **Trilho Esquerdo (`~196px` desktop / `~150px` mobile):**
   - Agrupa o estudo em 3 blocos separados por filetes horizontais em degradê (`Guia & Regras`, `Códice Vivo`, `Sabedoria`), com totalizadores discretos (`1/36`) alinhados à direita em `tabular-nums`.
   - Fundir *Atributos & Status* (`CodexModal.tsx`) dentro de **Sistema de Combate**, eliminando a duplicação atual entre os dois módulos.
   - Item ativo recebe apenas marcador **`◆`** + texto em luz pálida `#e4e7e8` + barra vertical fina à esquerda (`2px` em névoa clara, não fundo âmbar preenchido).

3. **Prancha de Estudo (Detalhe de Bestiário / Mito / Evento / Carta / Relíquia):**
   - Barra contextual discreta no topo: **`← Voltar para [Seção]`** + badge de categoria (ex.: `Mito I — Menor` / `Chefe Abissal`).
   - Layout interno em 2 zonas:
     - **Esquerda (`35%`):** Imagem real sem miniaturização (`128–168px` para sprites `384×384` / `512×512`, `16:9` aberto para `EventArtwork` e banners de Mitos, ou render `CardView` completo para Cartas), apoiada sobre halo sutil radial escuro — **sem caixa de borda dura ao redor**.
     - **Direita (`65%`):** Nome em `Cinzel`, atributos em `tabular-nums`, citação de lore em itálico da serifa literária, box de passiva do Chefe com filete esquerdo e `◆` (sem fundo marrom), táticas sugeridas e ciclo de intenções após 1ª derrota.

4. **Conquistas e Altar das Cinzas (Abertos pelos 2 Selos):**
   - **Conquistas (`50`):** Manter filtros essenciais em linha compacta discreta (Estado + Categoria), trocar os 50 blocos com gradiente âmbar por **linhas/placas em ardósia neutra**: conquistas obtidas destacam-se por **texto claro `#e4e7e8` + selo `◆` em latão**; bloqueadas mantêm contraste legível sem poluir a grade; secretas preservam sigilo sombrio sem repetição ruidosa.
   - **Altar das Cinzas (`MetaShopPanel`):** Layout limpo em 2×2 sobre pedra escura chanfrada, reservando o latão `#9e7d4a` para os losangos de nível (`◆ ◆ ◇`), custo em moedas e botão de aprimoramento habilitado.

---

## 6. Orientações Específicas para Futura Implementação

1. **Preservação de Arquitetura e Dados (`AGENTS.md` & `uiIntegrity.test.ts`):**
   - Toda leitura continua vinda de `GameCatalogs`, `RunHistoryState`, `MetaProgressionState` e `searchAbyssalDictionary`. Nenhuma lógica de regra entra na camada UI.
   - Manter estrita ausência das palavras proibidas validadas por `tests/core/uiIntegrity.test.ts` (`Grimório`, `Bloqueio`, `Bloqueado`). Usar *Arquivo*, *Tratado*, *Defesa* e *Selado / Indisponível*.
2. **Contratos de Acessibilidade e Testes:**
   - Preservar `ModalDialog` (`role="dialog"`, focus trap, `Escape`), porém na Prancha de Estudo considerar suporte também a tecla `Backspace`/`Alt+Left` ou `← Voltar` focado para retornar à galeria sem fechar o Dicionário inteiro abruptamente quando em sub-visão.
   - Manter `data-testid="abyssal-dictionary-modal"`, `data-testid="dictionary-search-input"`, `data-testid="close-dictionary-btn"`, e atualizar/mapear `dict-tab-*` e `achievements-panel` / `meta-shop-panel` conforme os novos selos e trilho esquerdo.
3. **Limpeza de Código Morto Associada na Implementação:**
   - Remover estado de `navStack` avançado (`canGoForward`, `recentHistoryLabels`, `BOOKMARKS_STORAGE_KEY`, `toggleBookmark`, `☆ Salvar`), substituindo por um estado enxuto de vista ativa (`activeChapter`, `focusedEntryId`, `previousReturnTarget`) para o `← Voltar` contextual.
   - Consolidar `CodexModal.tsx` (`SYSTEMS`) dentro de `COMBAT_SYSTEM` / `CombatSystemPanel` evitando duas fontes de explicação de Atributos & Status.
4. **Prioridade de Execução Sugerida:**
   - **P0 (Impacto Estrutural):** Nova moldura Lâmina Dupla + barra única com busca e 2 Selos (*Altar* / *Conquistas*) + remoção de `←/→`, `Recentes`, `Favoritos` e dupla barra de abas.
   - **P1 (Experiência Editorial & Descoberta):** Galeria sem caixas + Prancha de Estudo com `← Voltar` + Arquivo Crescente (`Restam X vestígios`) + textos contínuos + Glossário em colunas.
   - **P2 (Refino Tipográfico, Cromático e Mobile):** Aplicação da serifa literária de corpo, eliminação de âmbar excessivo e recolhimento automático do trilho na Prancha em `@media (max-height: 520px)`.
