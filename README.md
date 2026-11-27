# gobble-getaway

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/shreykul/gobble-getaway/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/shreykul/gobble-getaway/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**Gobble Getaway** is a Thanksgiving turkey escape game for the desktop browser. Tom the turkey
outruns Farmer Hollis from the farmyard, through the big red barn, past the roaring kitchen ovens
and out the back door to the woods. Jump hay bales and fences, duck pitchforks and hanging pans,
dodge thrown carving knives (a red line warns low or high), time the ovens between blasts, hide in
haystacks while the farmer searches with his lantern, and dash on golden corn. Three tail feathers,
a farmer who closes in on every hit, and an escape bonus for making it to the trees.

Plain static files under `game/` (HTML5 canvas and ES modules, no library, no network); every
sound is synthesized with the Web Audio API.

| Control | Keys / mouse |
| --- | --- |
| Jump, flap in the air | Space, W, ↑, left click (hold for higher) |
| Duck, hide in a haystack | ↓, S, right click |
| Dash | Shift, D |
| Brake | ←, A |
| Pause / sound | P / M |

## Run it

```sh
node tools/serve.ts        # then open http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # the hand-in: game, screenshots, dossier
```

Screenshot scenes are real renders of the game's code: `?shot=title`, `?shot=barn`,
`?shot=kitchen`, `?shot=caught`, `?shot=escaped` (see `shots.json`).

---

<sub>Entered on [make.fun](https://make.fun/?ref=prscdben&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
