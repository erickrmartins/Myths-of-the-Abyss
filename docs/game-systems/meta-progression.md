# Sistema de Moedas e Bônus Permanentes (Meta-Progression)

## 1. Pesquisa de Referência e Equilíbrio

A economia e a loja permanente foram projetadas a partir da análise de:

- ***Vampire Survivors* — Sistema de PowerUps:** compra de melhorias permanentes em níveis discretos, custos progressivos entre patamares, transparência total e reembolso gratuito para incentivar experimentação sem punir escolhas iniciais ([Vampire Survivors Wiki](https://vampire.survivors.wiki), [PowerUp Calculator](https://github.com/benediktwerner/vampire-survivors-power-up-calculator)). Note-se que a partir do patch v0.7.2, o jogo passou a evitar penalidades punitivas por ordem de compra e adicionou alternância individual de bônus ativos.
- ***Hades* — Espelho da Noite + Pacto de Castigo:** uso de moeda persistente para amortecer o início de novas tentativas, equilibrada por modificadores opcionais de desafio para veteranos ([Mirror of Night Wiki](https://hades.fandom.com/wiki/Mirror_of_Night)).
- **Consenso de Design em Roguelites (`r/gamedesign`, `r/roguelites`):** progressão numérica nunca deve funcionar como "imposto artificial" que torna impossível vencer sem grindar; o jogo base (`1/1/1/1`) precisa continuar vencível com habilidade, enquanto melhorias graduais suavizam a curva inicial de aprendizado.

---

## 2. Moeda Permanente: Moedas Abissais

- **Nome na UI:** **Moedas Abissais** (exibida como saldo permanente no menu principal, loja permanente e resumo pós-partida).
- **Separação de domínio:** durante a partida, o jogador continua usando **Ouro** (`character.gold`) nas Lojas dos mitos (`ShopScreen`). Ao encerrar a partida (`VICTORY` ou `DEFEAT`), o desempenho acumulado gera **Moedas Abissais** (`abyssalCoins`), que nunca desaparecem ao morrer.

### 2.1. Fontes e Fórmulas de Obtenção

Para impedir *exploits* (ex.: estender turnos indefinidamente ou reiniciar antes de morrer para farmar o mesmo combate), as Moedas Abissais da jornada são calculadas **somente sobre marcos únicos concluídos** e entregues **uma única vez** ao atingir `VICTORY` ou `DEFEAT` (travados por `runToken` idempotente).

| Atividade Concluída na Jornada | Moedas Base | Observação Anti-Exploit |
|---|---:|---|
| Combate Básico vencido (`basicWins`) | `+4` por vitória | Contabiliza apenas nós vencidos. |
| Guardião Elite abatido (`eliteWins`) | `+10` por abate | Maior risco/recompensa do ato. |
| Chefe de Mito Menor (`MINOR`, Ato 1) | `+20` por chefe | Creditado uma vez por chefe vencido. |
| Chefe de Mito Épico (`EPIC`, Ato 2) | `+35` por chefe | Escala com dificuldade do Ato 2. |
| Chefe de Mito Apocalíptico (`APOCALYPTIC`, Ato 3) | `+60` por chefe | Reflete desafio final (`Loki`/`Tífon`). |
| Evento narrativo resolvido | `+2` por evento | Limitado naturalmente pela topologia do mapa (`10` hexágonos/mito). |
| Vitória completa da campanha (3 mitos) | `+40` bônus | Recompensa conclusão sem inflar derrotas parciais. |
| Bônus de Pactos Pós-Vitória (`challengePactIds`) | `+15%` por pacto (teto `+60%`) | Apenas em campanhas com risco aumentado ativo. |
| Bônus de Mutações Abissais (`mutationIds`) | `+10%` por mutação (teto `+20%`) | Recompensa risco sistêmico adicional. |

**Fórmula fechada:**
$$\text{Base} = 4 \cdot \text{basicWins} + 10 \cdot \text{eliteWins} + \sum_{c \in \text{bosses}} \text{BonusChefe}(c) + 2 \cdot \text{eventsResolved} + (\text{victory} ? 40 : 0)$$
$$\text{MultiplicadorRisco} = 1 + \min(0.60,\ 0.15 \cdot \text{pactCount}) + \min(0.20,\ 0.10 \cdot \text{mutationCount})$$
$$\text{MoedasJornada} = \text{Math.round}(\text{Base} \times \text{MultiplicadorRisco})$$

*(Além disso, desbloquear qualquer uma das 50 Conquistas concede sua recompensa única imediatamente ao saldo permanente — somando exatamente **`6.400` moedas** ao concluir todas as 50).*

---

## 3. Atributos Melhoráveis, Custos e Limites

Auditoria confirmou exatamente **4 atributos reais** em `src/core/types/stats.ts` (`StatKey`): `strength`, `agility`, `intellect`, `constitution`. Nenhum atributo fictício foi criado.

Cada atributo possui **máximo de 3 níveis** (`12` melhorias no total):

| Atributo (`StatKey`) | Nível I (`0` vitórias) | Custo I | Nível II (`>= 1` vitória) | Custo II | Nível III (`>= 5` vitórias) | Custo III | Máx. Bônus | Custo Total |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **Agilidade (`agility`)** | `+1 Agilidade` | `100` | `+1 Agilidade` | `500` | `+1 Agilidade` | `1.000` | `+3` | `1.600` |
| **Força (`strength`)** | `+1 Força` | `100` | `+1 Força` | `500` | `+1 Força` | `1.000` | `+3` | `1.600` |
| **Intelecto (`intellect`)** | `+1 Intelecto` | `100` | `+1 Intelecto` | `500` | `+1 Intelecto` | `1.000` | `+3` | `1.600` |
| **Constituição (`constitution`)** | `+1 Constituição (+10 HP Máx.)` | `100` | `+1 Constituição (+10 HP Máx.)` | `500` | `+1 Constituição (+10 HP Máx.)` | `1.000` | `+3 (+30 HP)` | `1.600` |

### Condições de Desbloqueio e Justificativa de Balanceamento (`§7.1` e `§7.2`)
1. **Padronização `100 / 500 / 1.000` (`6.400` total):** todos os `4` atributos custam exatamente `100` (Nível I), `500` (Nível II) e `1.000` (Nível III), totalizando `1.600` por atributo e **`6.400` Moedas Abissais** para maximizar toda a loja — valor idêntico ao total distribuído ao completar todas as `50` conquistas.
2. **Travamento progressivo por vitórias (`requiredVictories`):**
   - **Nível I (`100`):** livre (`0` vitórias requeridas), auxiliando o jogador já nas primeiras tentativas.
   - **Nível II (`500`):** exige ter vencido a campanha pelo menos **1 vez** (`victories >= 1`), garantindo domínio básico antes do salto de poder intermediário.
   - **Nível III (`1.000`):** exige **5 vitórias** completas (`victories >= 5`), reservando o teto máximo (`+3` em todos os atributos) para veteranos e desafios de Pactos/Mutações.
3. **Viabilidade sem bônus e controle de dificuldade:**
   - Os atributos-base de `A Sombra` (`src/data/races.ts`: `1/1/1/1`, `10 HP`) permanecem inalterados no código e no catálogo; os bônus atuam apenas como modificadores permanentes (`metaStatBonuses`) aplicados na criação da jornada.
   - Simulação headless no motor real (`120` seeds em heurística simples) confirmou que mesmo no máximo (`+3/+3/+3/+3`, `40 HP`), estratégias descuidadas continuam sendo derrotadas nos Atos 2/3 (`avgBosses = 1.15`, `0%` vitória sem decisões táticas), preservando relevância de Chefes (`144–390 HP`) e escolhas de cartas/Elementos Divinos.
   - Seguindo o padrão moderno de *Vampire Survivors*, o jogador pode **ativar/desativar individualmente** qualquer atributo comprado ou **reembolsar 100%** das melhorias na loja caso deseje jogar runs puristas `1/1/1/1` ou redistribuir moedas.

---

## 4. Ritmo Econômico Estimado

- **1–2 primeiras derrotas (Ato 1):** `~14–28` moedas de combate + `75–110` moedas de conquistas iniciais (`O Chamado da Chave`, `Primeira Faísca`, `Retorno à Soleira`) = suficiente para adquirir a primeira melhoria de Nível I (`100` moedas) logo no início da progressão.
- **Derrota no Ato 2 (~8 básicos, 2 elites, 1 Chefe Menor, 2 eventos):** `~76` moedas base por jornada.
- **Vitória completa (~12 básicos, 3 elites, 3 chefes, 3 eventos, vitória):** `~239` moedas base (até `~335–430` com Pactos e Mutações).
- **Loja completa (`6.400` moedas total):** completar todas as **50 conquistas** concede exatamente **`6.400` Moedas Abissais (`100%` da loja)**; as moedas obtidas diretamente dentro das partidas funcionam como complemento orgânico para antecipar patamares sem exigir *grind* repetitivo.

---

## 5. Regras de Compra, Persistência e Extensibilidade

1. **Validação estrita:** toda compra valida `level < 3`, `totalVictories >= tier.requiredVictories` (`0` / `1` / `5`) e `abyssalCoins >= cost`, deduz o custo imediatamente e persiste de forma atômica em `localStorage`. Saldos negativos ou níveis fora de `[0, 3]` são rejeitados e sanitizados na carga.
2. **Persistência integrada:** armazenada no bloco `meta` dentro de `shadow_myths_history_v1` (`HISTORY_SCHEMA_VERSION = 3`), mantendo retrocompatibilidade integral com saves `v1` e `v2`.
3. **Extensibilidade planejada (`§7.3`):** `MetaUpgradeCategory` já suporta `'ATTRIBUTES' | 'COSMETICS' | 'ECONOMY' | 'CATALOG_UNLOCKS'`, e `MetaProgressionState` aceita categorias futuras de catálogo/desbloqueio sem quebrar schema, com a UI inicial focada em `'ATTRIBUTES'`.
4. **Interface prevista:**
   - **Loja Permanente (`MetaShopModal` / guia na Tela Inicial):** saldo atual de Moedas Abissais, 4 cartões de atributo com indicadores de nível (`3` selos), custo do próximo nível, estado maximizado, alternância `Ativo/Pausado` para bônus já comprados e botão de reembolso completo (`100%`).
   - **Resumo Pós-Partida (`EndRunScreen`):** exibe moedas ganhas na partida (quebra por combates/chefes/eventos), moedas de conquistas desbloqueadas na jornada, saldo total acumulado e progresso de conquistas.
