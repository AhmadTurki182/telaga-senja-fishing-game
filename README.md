# 🎣 Telaga Senja — Make the best fishing game

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/AhmadTurki182/telaga-senja-fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/AhmadTurki182/telaga-senja-fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

**Telaga Senja** (Dusk Lake) is a complete, original fishing game that plays
offline in a desktop browser from its own static files — an entry for the
[make.fun "Make the best fishing game" bounty](https://make.fun/bounty/best-fishing-game-20261213-1200).

## How to play

One fishing day runs from 16:00 to 20:00 as the sky turns from afternoon gold
to dusk to night. Fish feed at different times: the golden **Arwana Senja**
only shows at dusk, the **Lele** only at night.

- **Click the water** to cast — aim where a fish swims.
- **Click again (or Space)** the moment the bobber dips and `!` appears, to set the hook.
- **Hold click / Space to reel**, release to let the line rest. Keep the
  tension in the green zone: too much snaps the line, too slack and the fish
  slips off.
- **1 / 2 / 3** change fishing spot (Dermaga, Batu Karang, Rawa Teratai).
- **B** opens the tackle shop: a longer rod, a stronger line, golden bait and
  a faster reel, all bought with the coins your catches earn.
- The catch log on the right records every fish and what the day was worth.
  Catch 8 fish or earn 150 coins to call the day a success.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network request: `game/index.html` and its ES modules only.

## Layout

- `game/` — the playable game (canvas, no libraries)
- `game/src/world.js` — the rules: cast, bite, fight, catch, shop, day
- `game/src/fish.js` — the lake's species and how they swim and feed
- `game/src/render.js` — sky, water, dock, angler, line and HUD
- `game/src/shots.js` — the staged screenshot scenes (`?shot=start|play|end`)
- `screenshots/` — real renders of the game's own code
- `main.ts` — hands `game/` and `screenshots/` in with a dossier
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see [LICENSE](LICENSE).
