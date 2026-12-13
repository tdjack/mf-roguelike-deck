# mf-roguelike-deck

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/tdjack/mf-roguelike-deck/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/tdjack/mf-roguelike-deck/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Emberdeep Delve** — an original roguelike deckbuilder game. Wren, the Lantern-Keeper, descends into the Sunken Library to shelve the last unwritten story. Build a deck from 12 original cards, read each enemy's intent before it strikes, and choose your road room by room through a branching map: battles, an event, an elite, a rest site, and the boss — The Unwritten. A run ends when the boss falls or Wren does.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. Or open `game/index.html` directly — the game is plain static files with no network requests and no build step.

## How it plays

- **Deck, hand, energy:** start each turn with 3 energy and a 5-card hand drawn from your deck; the discard reshuffles when the draw pile runs out.
- **Enemies with intents:** every foe shows its next move — Attack, Block, debuff, or Summon — before it acts, so you can plan around it.
- **Statuses:** Weak (deal 25% less) and Frail (take 50% more) swing fights both ways.
- **Map of rooms:** five tiers — battles, a dusty-tome event, an elite (the Silent Librarian), a rest site (heal or upgrade a card), and the boss. Pick 1 of 3 cards after each battle.
- **Controls:** click a card (or press 1-5) to play it, click an enemy to target it, End Turn (or Space/E) when your energy is spent.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the kit's `buildDossier`.
- `game/` — the playable game: `index.html` plus one clear job per file under `src/` (randomness, cards, enemies, map, combat, rendering, sound, screenshot states, input, bootstrap).
- `screenshots/` — four real renders of the game's own code in a browser.
- `vendor/makefun-game.ts` — the kit's library, copied unchanged.

---

<sub>Entered on [make.fun](https://make.fun/?ref=tdjack&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
