# Plant Pets

A free game on FreeGameStore, a sister to Pets. Published only through the FreeGameStore MCP (`update_files`), never by git push. Free and MIT-licensed. Platform rules: https://freegamestore.online/skills.md

## Where things are (web/src)
- `game/species.ts`: the plants, their varieties and every care number. `game/guides.ts`: the care guide. `game/stages.ts`: the diary. Facts were checked against the Royal Horticultural Society.
- `game/sim.ts`: how a plant lives. No drawing and no buttons. One game day is four minutes, and real days pass while the game is closed.
- `game/stage.ts`: joins the simulation, the canvas and touches. `plants.ts`, `pots.ts`, `room.ts` and `props.ts` draw. `games.ts` holds the little games.
- `game/copy.ts` and `offline.ts`: one save per home screen icon (`/plant/N/`), and offline play.
- `App.tsx` and `ui/`: the screens. Nothing scrolls from 320x568 up, apart from the inside of a sheet.
- `scripts/draw-icons.mjs` and `make-icons.mjs` make the icons at every build.

## Changing it
- To tune a plant, change `species.ts` and run `pnpm test`: the tests grow every plant for 60 days, neglect it and bring it back.
- Saves start at version 1. Fill in new fields in `load()` so that old plants live on.
- Fonts stay Manrope and Fraunces, or the publishing check fails.

## Styling
- Tailwind 4 on tokens: `bg-panel`, `bg-paper`, `text-ink`, `text-muted`, `border-line`, `text-accent`, `text-danger`.
- `index.css` holds tokens and base rules only. No inline `style` unless it is worked out at runtime; comment it `dynamic`.
- Don't use `--surface`, `--border`, `--glass`, `--dock` or `--error`. `pnpm build` runs `scripts/check-styling.mjs`.
