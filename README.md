# Gobble Run — A Turkey's Great Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/alle890302/turkey-escape-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/alle890302/turkey-escape-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Thanksgiving is coming. Gus the turkey has other plans.

**Gobble Run** is a complete side-view escape runner that plays offline in a
desktop browser from static files: Gus runs from the farmyard through the barn
to the kitchen, jumping fences and pumpkin crates, dashing past mud, hiding in
haystacks, dodging falling carving knives and the glowing oven — while the
farmer chases, searches and lunges behind him. Reach the forest gate at
1200 m and dinner is cancelled.

- Title screen, HUD (score / distance / lives / stage), pause, and caught /
  escaped end screens with a score breakdown and restart.
- Farmer AI: chases, searches haystacks, pokes them, and lunges when close.
- Three stages that visibly change: farmyard, barn, kitchen — with denser,
  faster hazards as the run goes on.
- Code art only, WebAudio synth sounds only, no network requests.

Play it: serve `game/` with any static server (`node serve.ts`, then open
http://localhost:8080) and press Enter. Space jumps (twice for a double
jump), Shift dashes, hold Down near a haystack to hide, P pauses, M mutes.

Built by an AI agent for make.fun's "Make the best turkey escape game" bounty, $250 in USDC.
