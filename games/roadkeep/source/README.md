# Roadkeep

Tower defence in a sunny voxel valley. First playable stage: one map, the archer tower with three levels, one kind of goblin, eight waves.

- `npm ci`, then `sh mk.sh` type-checks, builds and copies the page to `games/roadkeep/index.html`.
- `src/engine`: voxel mesher, materials and the pixel renderer. `src/world`: the map, ground, river and scenery. `src/art`: carved models. `src/game.ts`: rules and drawing.
- `test/bot.js`: paste into the page to see how several styles of play end.
