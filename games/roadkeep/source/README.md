# Roadkeep

Classic tower defence in a bright voxel land: four towers that split into two branches, a road full of raiders, three bosses, nine stages in three places, three difficulties and an endless mode.

- `npm ci`, then `sh mk.sh` type-checks, builds and copies the page to `games/roadkeep/index.html`.
- `src/engine`: voxel mesher, materials, instanced crowds and the pixel renderer. `src/art`: carved models. `src/world`: stages, places, roads, ground and scenery.
- `src/data.ts`: towers and raiders in numbers. `src/game.ts`: rules and drawing. `src/main.ts`: menus and saves. `src/sound.ts`: music and sounds.
- `test/bot.js`: paste into the page. `bot(stage, style, hard, endless)` plays one game, `bot.all()` every stage, `bot.can(stage, hard)` tries plans until one wins.
