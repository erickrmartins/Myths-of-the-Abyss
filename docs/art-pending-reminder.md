# Pendências de Arte — Myths of the Abyss

Este documento lista os elementos visuais que ainda utilizam ilustrações temporárias, placeholders ou arte procedural SVG e aguardam artes finais dedicadas.

## 1. Carta Temporária de Combate
- **`temp_loki_illusion` ("Ilusão")** — `src/data/cards.ts` (`TEMP_COMBAT_CARDS`):
  - Atualmente utiliza silhueta SVG procedural em `CardArtwork.tsx` (`artworkPath` ausente).
  - Necessita de ilustração dedicada `./assets/cards/temp_loki_illusion.jpg`.

## 2. Cartas de Custo X (Novas)
- As 6 novas cartas de Custo X utilizam motivo procedural SVG em `CardArtwork.tsx` até receberem ilustrações `.jpg`:
  - `daedalus_gear_surge` (*Sobrecarga de Bronze*)
  - `orochi_eightfold_lash` (*Véu das Oito Marés* / *Corte das Oito Marés*)
  - `odyssey_scylla_vortex` (*Turbilhão de Caríbdis*)
  - `volsung_hoard_tempest` (*Fúria de Gram*)
  - `ragnarok_fates_unleashed` (*Chama do Crepúsculo*)
  - `typhon_abyssal_cataclysm` (*Erupção Titânica*)

## 3. Relíquias (`public/assets/relics/*.svg`)
- Todas as 30 relíquias em `src/data/relics.ts` (`RELIC_VISUALS`) ainda usam ícones SVG geométricos simples em vez de sprites/ilustrações finais.

## 4. Artefatos Divinos (`public/assets/items/*.svg`)
- Todos os 16 Artefatos Divinos em `src/data/divineElements.ts` (`DIVINE_ELEMENTS`) ainda usam ícones/camadas SVG simples (`iconPath` e `itemSpriteLayerPath`), aguardando arte pintada final (tanto para o ícone de seleção quanto para as camadas sobrepostas na Sombra).
