# Pendências de Arte — Myths of the Abyss

Este documento rastreia o status das artes dedicadas do projeto.

## 1. Carta Temporária de Combate — ✅ Implementado
- **`temp_loki_illusion` ("Ilusão")** — `src/data/cards.ts` (`TEMP_COMBAT_CARDS`):
  - Implementada em `./assets/cards/temp_loki_illusion.jpg`.

## 2. Cartas de Custo X (Novas) — ✅ Implementado
- Todas as 6 cartas de Custo X possuem ilustração `.jpg` dedicada em `./assets/cards/*.jpg`:
  - `daedalus_gear_surge` (*Sobrecarga de Bronze*)
  - `orochi_eightfold_lash` (*Corte das Oito Marés*)
  - `odyssey_scylla_vortex` (*Turbilhão de Caríbdis*)
  - `volsung_hoard_tempest` (*Fúria de Gram*)
  - `ragnarok_fates_unleashed` (*Chama do Crepúsculo*)
  - `typhon_abyssal_cataclysm` (*Erupção Titânica*)

## 3. Relíquias (`public/assets/relics/*.png`) — ✅ Implementado
- Todas as 30 Relíquias em `src/data/relics.ts` (`RELIC_VISUALS`) possuem medalhões PNG transparentes (`128×128`) em `./assets/relics/*.png`.

## 4. Eventos (`public/assets/events/*.jpg`) — ✅ Implementado
- Todos os 19 Eventos possuem ilustração `.jpg` dedicada (`512×512`) em `./assets/events/*.jpg`.

## 5. Artefatos Divinos (`public/assets/items/*.svg`) — Pendente
- Todos os 16 Artefatos Divinos em `src/data/divineElements.ts` (`DIVINE_ELEMENTS`) ainda usam ícones e camadas SVG simples (`iconPath` e `itemSpriteLayerPath`), aguardando arte pintada final (tanto para o ícone de seleção quanto para as camadas sobrepostas na Sombra).
