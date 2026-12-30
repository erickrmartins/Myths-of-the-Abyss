# Redesign Visual — Tela Nova Jornada (`StartScreen` — Limiar da Travessia)

**Status:** Documento de descoberta e direção visual (sem alterações de código aplicadas)  
**Escopo:** Fluxo de Nova Jornada em [StartScreen.tsx](file:///c:/Users/erick/Documents/antigravity/jogo/src/ui/screens/StartScreen.tsx) (`confirmOverwrite`, `showRunSetup` / `run-setup-modal`, `showHistoryIntro` / `history-intro-overlay`)  
**Referência complementar:** [shared-visual-direction.md](file:///c:/Users/erick/Documents/antigravity/jogo/docs/visual-audit/shared-visual-direction.md)

---

## 1. Diagnóstico da Implementação Atual

Entre a capa atmosférica ([title_screen.jpg](file:///c:/Users/erick/Documents/antigravity/jogo/public/assets/ui/title_screen.jpg)) e o prólogo em quadrinhos ([history-1.jpg](file:///c:/Users/erick/Documents/antigravity/jogo/public/assets/ui/history-1.jpg)), o jogador passa hoje por uma quebra brusca de imersão:

- **Popup genérico de configurações (`run-setup-modal`, `StartScreen.tsx` `L443–803`):** Ao clicar em *Nova Jornada*, a tela cinematográfica desaparece sob um modal escuro centralizado de `620px` (`.panel`) com título técnico *"Modificadores e Mutações da Jornada"*.
- **Formulário web deslocado:** A **Seed** fica presa no canto superior direito num `<input type="number" placeholder="Aleatória">` em caixa retangular padrão.
- **Ambiguidade visual entre Modificador Inicial e Ecos de Abertura (`L156–173`, `L521–620`):** No código, `handleSelectOpeningBonus` e `handleToggleEcho` **são mutuamente exclusivos** (ativar um Eco desmarca `+75 Ouro` ou `+1 Agilidade`), mas a tela desenha os dois em **grupos empilhados separados**. Além disso, os botões dos Ecos exibem apenas o nome (*botões cegos*) — o efeito só aparece após clicar ou passar o mouse (`title={echo.description}`) numa caixa de resumo inferior (`opening-selection-summary`).
- **Exposição prematura de conteúdo Pós-Vitória (`L622–770`):** Mesmo com `runHistory.victories === 0`, quase `40%` da janela exibe a caixa *"Pactos Pós-Vitória & Mutações"* com 6+ botões desativados em `opacity: 0.52`, texto *"Requer 1 vitória"* e botão *"Ver regras →"* — poluindo a primeira experiência e eliminando o fator surpresa.
- **Bônus do Altar das Cinzas escondido como texto de rodapé (`L773–777`):** Os atributos permanentes aparecem numa frase fria (`Altar das Cinzas ativo: F+... · A+...` ou `padrão (1/1/1/1)`) espremida ao lado dos botões.
- **Desalinhamento nos elos anterior e posterior:** O aviso de sobrescrever save (`confirmOverwrite`, `L332–373`) é um card vermelho inline dentro da lista do menu, e o prólogo (`history-intro-overlay`, `L805–878`) exibe a arte sobre fundo `#000` com um `.btn-primary` HTML comum (*"Continuar para o Portal →"*).

---

## 2. Problemas Identificados (Priorizados)

| Severidade | Problema | Onde Ocorre | Impacto Visual / UX |
|---|---|---|---|
| **Alta** | Modal `.panel` de `620px` com aparência de diálogo de opções | `StartScreen.tsx` `L443–803` | Destrói a tensão atmosférica entre a capa e o prólogo |
| **Alta** | Exposição de Pactos e Mutações antes da 1ª vitória (`0` vitórias) | `StartScreen.tsx` `L622–770` | Sobrecarga visual, poluição de botões desativados e spoiler de progressão |
| **Alta** | Separação enganosa e botões cegos entre Modificadores e Ecos | `StartScreen.tsx` `L156–173`, `L521–620` | Faz o jogador achar que são 2 escolhas separadas e esconde o efeito dos Ecos |
| **Média** | `<input type="number">` de Seed em destaque de cabeçalho | `StartScreen.tsx` `L476–518` | Traz estética de formulário web para o centro da experiência |
| **Média** | Resumo estático dos bônus do Altar em texto técnico no rodapé | `StartScreen.tsx` `L773–777` | Perde a oportunidade de mostrar evolução física da Sombra no limiar |
| **Média** | Botão `.btn-primary` genérico no prólogo e alerta inline seco de overwrite | `StartScreen.tsx` `L332–373`, `L863–875` | Quebra continuidade estética com o restante do jogo (`DiegeticUi`) |

---

## 3. Decisões Tomadas na Entrevista e Alternativas Descartadas

### 3.1 Arquitetura Espacial — Cena de Limiar Integrada (Split Stage)
- **Decisão:** Abolir a caixa modal centralizada e transformar *Nova Jornada* numa **Cena de Limiar em tela cheia dividida (`Split Stage`)** — a antecâmara do portal. A capa (`title_screen.jpg`) dissolve para névoa escura ao fundo, abrindo um palco contemplativo à esquerda e uma coluna limpa de preparação à direita.
- **Descartadas:**
  - *Sobreposição flutuante pura sobre a capa sem transição:* limitava a composição do portal e misturava texto de escolhas sobre detalhes da serpente de `title_screen.jpg`.
  - *Popup compacto redesenhado em pedra:* ainda manteria a psicologia de "janela de configurações" por cima do menu.
  - *Wizard em 2 passos separados:* adicionaria cliques desnecessários em rejogadas rápidas.

### 3.2 Hierarquia de Escolhas — Foco Máximo na Ação (Entrada Direta)
- **Decisão:** **Entrada Direta**, destacando no máximo **2 grandes decisões visuais na coluna direita**, pré-selecionando **`Padrão`** para permitir embocar no portal com o menor atrito possível:
  - Tudo que é secundário ou técnico (**`Seed`** com padrão `"Aleatória"` + bônus fixos alternativos `+75 Ouro` e `+1 Agilidade`) recolhe-se num **Selo / Popover discreto de Ajustes** no canto/topo da coluna direita.
  - O foco imediato da Entrada fica claro (opção `Padrão` vs os **2 Ecos de Abertura** apresentados diretamente com nome e descrição aberta — sem hover ou clique cego).
- **Descartadas:**
  - *Exibir todas as 5 opções de entrada em estelas verticais grandes:* consumiria largura excessiva no mobile `760×360` e competiria com a clareza imediata.
  - *Manter dois blocos distintos para Dádivas e Ecos na tela principal:* perpetuava o erro cognitivo da exclusividade mútua.

### 3.3 Revelação Progressiva Pós-Vitória (Estilo *Hades*)
- **Decisão:** **Ocultação total na 1ª jornada (`victories === 0`) e revelação dramática após a 1ª vitória (`victories >= 1`).**
  - Antes da 1ª vitória, Pactos e Mutações **não existem na tela**. A coluna direita traz apenas a Escolha de Entrada, o selo discreto de Ajustes/Seed e o gatilho de partida.
  - Ao vencer pela primeira vez, **Pactos de Desafio & Mutações Abissais Duais** emergem na Cena de Limiar em **carmim contido (`#a34942`)** como o **2º grande bloco de decisão** à direita, recompensando o jogador com profundidade visual real.
- **Descartadas:**
  - *Manter bloco de Pactos visível mas desativado desde o início:* gera ruído e estraga a surpresa.
  - *Esconder Pactos também após desbloqueados dentro do popover:* esconderia uma mecânica central de rejogabilidade.

### 3.4 Palco Esquerdo, Ponte com `history-1.jpg` e `DiegeticUi`
- **Decisão:** Ao iniciar *Nova Jornada*, dissolver suavemente `title_screen.jpg` para névoa escura, posicionando no palco esquerdo a **silhueta viva de A Sombra (`shadow.png`) diante de um facho vertical pálido de portal** — antecipando diretamente a luz vertical do 1º quadro de [history-1.jpg](file:///c:/Users/erick/Documents/antigravity/jogo/public/assets/ui/history-1.jpg) — com a Chave em latão `#9e7d4a` e glifos sutis representando os bônus ativos do *Altar das Cinzas* na penumbra (substituindo a linha de rodapé `F+... · A+...`).
- **Peças pintadas (`DiegeticUi`):** Aplicar `HexActionBtn` (`end_turn_btn.png`) para **“Atravessar o Portal”** (e no prólogo para **“Continuar para o Portal”**), e `CornerBannerBtn` (`corner_ribbon_left.png`) para **“Voltar”**, além de estilizar a confirmação de overwrite no mesmo vocabulário de pedra chanfrada e carmim contido.
- **Descartadas:**
  - *Reenquadrar/dar zoom em `title_screen.jpg`:* manteria a serpente gigante como pano de fundo obrigatório mesmo quando o Mito sorteado não for Orochi.
  - *Palco esquerdo vazio sem A Sombra:* diminuiria a conexão emocional com o status do Altar e com o protagonista.

### 3.5 Ergonomia em Paisagem Mobile (`max-height: 520px`)
- **Decisão:** Preservar o Split Stage em 2 colunas também no celular em paisagem: palco esquerdo fixo em **`~34%` da largura** e coluna direita em `~66%`, com **rolagem interna isolada apenas na sub-área de Pactos & Mutações** (quando desbloqueados pós-vitória), mantendo o botão **`HexActionBtn` ("Atravessar o Portal") sempre visível e ancorado no canto inferior direito**.

---

## 4. Referências Pesquisadas e Princípios Aplicados

- ***Playdead LIMBO / INSIDE*:** Cenários de transição sem caixas opacas, guiados por facho de luz, silhueta em contraluz e respiração lenta de neblina (`LimboAtmosphere`).
- ***Hades* — Pátio e Pacto de Punição:** O sistema avançado de modificadores de desafio só se materializa no limiar depois da 1ª conclusão completa, mantendo a jornada inicial limpa e misteriosa.
- ***Inscryption* & *Slay the Spire*:** Opções de entrada claramente descritas no corpo da peça interativa sem forçar tooltips cegos.

---

## 5. Proposta Detalhada de Composição

### 5.1 Wireframe Estrutural (Desktop & Landscape Mobile)

```text
+----------------------------------------------------------------------------------+
| [ ◀ Voltar (CornerBannerBtn) ]                         [ ◇ Ajustes & Seed: Aleatória ] |
+-------------------------------+--------------------------------------------------+
|                               |  LIMIAR DO ABISMO                                |
|            │   │              |  Preparação antes de cruzar o portal             |
|            │░░░│              |  ----------------------------------------------  |
|            │░░░│              |  1. PRESSÁGIO DE ENTRADA (Escolha 1)             |
|         ┌──┴───┴──┐           |  [ ◆ Padrão — Travessia sem atalhos (Ativo) ]   |
|         │         │           |  [ ◇ Eco 1: Nome — Efeito direto legível ]       |
|         │  SOMBRA │           |  [ ◇ Eco 2: Nome — Efeito direto legível ]       |
|         │   (🔑)  │           |                                                  |
|         └─────────┘           |  2. JURAMENTOS (Visível apenas se Vitórias >= 1) |
|      ◆ F+1 · A+0 · I+1        |  (Em carmim #a34942; scroll interno no mobile)   |
|   (Glifos sutis do Altar)     |  [ Pactos de Desafio ]   [ Mutações (0/2) ]      |
|                               |                                                  |
|                               |                [  ATRAVESSAR O PORTAL (HexBtn) ] |
+-------------------------------+--------------------------------------------------+
```

### 5.2 Regras por Elemento

1. **Selo / Popover `Ajustes & Seed`:**
   - Rótulo discreto no canto superior direito mostrando o estado atual (`Seed: Aleatória` ou `Seed: #123456` e, se alterado, o bônus alternativo selecionado).
   - Ao clicar, abre lâmina leve/popover gravado em ardósia contendo:
     - O `<input type="number" placeholder="Aleatória">` para a `Seed` (estilizado sem brilho padrão de navegador).
     - Os modificadores fixos alternativos (`+75 Ouro`, `+1 Agilidade`) com indicação explícita de que substituem o Eco de Entrada caso escolhidos.
     - Botão rápido para restaurar `Padrão / Aleatória`.

2. **Bloco 1 — Presságio de Entrada:**
   - `Padrão` e os `2` Ecos de Abertura exibidos em **lâminas horizontais limpas sem bordas grossas arredondadas**, separadas por filetes hairline.
   - Seleção destacada por luz pálida (`#e4e7e8`), marcador `◆` e leve deslocamento lateral / halo, mostrando o texto do efeito **sempre visível** na própria lâmina (eliminando a caixa separada `opening-selection-summary`).

3. **Bloco 2 — Juramentos do Abismo (`runHistory.victories > 0` apenas):**
   - Totalmente ausente do DOM/visual enquanto `victories === 0`.
   - Quando desbloqueado, aparece logo abaixo com fio divisor em carmim contido (`rgba(163, 73, 66, 0.45)`), exibindo Pactos e Mutações Duais (máx. 2) com indicação de risco/bônus, mantendo links sutis se necessário sem quebrar o foco.

4. **Transições (`title_screen` -> `Nova Jornada` -> `history-1`):**
   - Entrada da Cena de Limiar com dissolução suave (`200–250ms`), respeitando `prefers-reduced-motion`.
   - Facho vertical de portal atrás de `shadow.png` com oscilação quase imperceptível de opacidade/neblina (`4–6s` via CSS transform/opacity GPU-friendly).
   - Confirmação de sobrescrita (`confirmOverwrite`) estilizada como diálogo/lâmina em pedra chanfrada com acento carmim apenas no botão destrutivo.
   - Tela de prólogo `history-1.jpg` mantendo `CornerBannerBtn` / `HexActionBtn` harmônico no rodapé em vez do botão retangular `.btn-primary`.

---

## 6. Orientações Específicas para Futura Implementação

1. **Integridade Lógica e Separação de Camadas (`AGENTS.md`):**
   - Preservar integralmente `handleSelectOpeningBonus`, `handleToggleEcho`, `togglePact`, `toggleMutation`, `rollOpeningEchoChoices(effectiveSeed, catalogs, 2)`, `customSeed: hasCustomSeed` e `enableMutationEvents`.
   - Manter zero imports diretos de `../../data` em `StartScreen.tsx` (lendo sempre via `catalogs`).
2. **Testes em `tests/core/uiIntegrity.test.ts`:**
   - Atenção crítica às linhas `470–497` e `540–546` de `uiIntegrity.test.ts`, que hoje verificam tokens literais em `StartScreen.tsx` (`opening-echoes-group`, `opening-selection-summary`, `run-setup-seed-input`, `placeholder="Aleatória"`, `history-intro-overlay`, `history-continue-btn`).
   - Ao eliminar a caixa redundante `opening-selection-summary`, **será necessário atualizar conscientemente a asserção correspondente em `uiIntegrity.test.ts`** (substituindo-a pela verificação da nova apresentação aberta dos Ecos/Selo de Ajustes) e manter `run-setup-seed-input` acessível no popover.
3. **Acessibilidade & Mobile PWA:**
   - O Popover de *Ajustes & Seed* e o diálogo de *Confirmar Sobrescrita* devem usar `ModalDialog` ou foco gerenciado com fechamento por `Escape`.
   - No `@media (max-height: 520px)`, garantir área tocável confortável (`>= 38px`) nos chips/lâminas sem deixar `HexActionBtn` sair do viewport de `360px`.
4. **Prioridade de Execução Sugerida:**
   - **P0:** Remover modal `.panel` genérico -> implementar Split Stage (palco `shadow.png` + facho à esquerda, entrada direta à direita), ocultar Pactos/Mutações quando `victories === 0`, integrar efeito aberto nos Ecos e recolher Seed/fixos no selo/popover.
   - **P1:** Aplicar `HexActionBtn` / `CornerBannerBtn` no CTA de partida e em `history-1.jpg`, substituir texto técnico de Altar por glifos discretos no palco esquerdo e refinar `confirmOverwrite`.
   - **P2:** Polir respiração do portal, crossfades (`180–260ms`) e calibração exata de `@media (max-height: 520px)`.
