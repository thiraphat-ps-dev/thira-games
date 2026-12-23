# Deeproot

An underground sandbox that runs in the browser. Dig, craft, build a lit home, and wake the root that sleeps in the middle of the world.

Part of [Thira Games](https://thiraphat-ps-dev.github.io/thira-games/). In that repository this folder is the source, and `../index.html` is the build: after a change, run `npm run build` and copy `dist/index.html` over it.

- **A new 300 x 300 world every time**, with seven regions of rock, ruins with chests, lakes and lava.
- **Dig and place every block.** Walls facing you are cut low, so the room behind them stays in view.
- **Four stations** to craft picks, swords, bows, mail, furniture, doors, lamps and storage.
- **Light matters**: torches and lamps throw real shadows through a light map that is spread again as you dig.
- **Nine creatures and three guardians**, each with its own warning before it strikes.
- **Farming, a bed to wake in, a map, and autosave** in the browser.
- **Plays on phones** with two sticks, in both orientations.
- **No asset files**: models are voxels carved in code, sound and music are synthesised. Two web fonts are the only thing it downloads.

## Controls

| Action | Keyboard and mouse | Touch |
|---|---|---|
| Walk | WASD or arrows | Left stick |
| Dig, swing, place | Left mouse | Right stick |
| Open or use | Right mouse or E | Open |
| Dash | Space | Dash |
| Eat or drink | Q | Heart at the top |
| Bag and making / Map | Tab / M | Top right |

## Develop

```bash
npm install
npm run dev      # http://localhost:5187
npm run build    # dist/index.html, one self-contained file
```

| Path | What is in it |
|---|---|
| `src/game.js` | The rules: world, items, recipes, creatures, bosses, sound, menus. Plain JavaScript |
| `src/stage.ts` | Everything drawn in 3D: the game hands it a plan of the world and who is where |
| `src/art/terrain.ts` | Walls, floors, ore and banks, meshed in chunks |
| `src/art/things.ts` | Plants, stations and furniture |
| `src/art/creatures.ts`, `miner.ts`, `gear.ts`, `root.ts` | Creatures and bosses, the miner, items and icons, the Great Root |
| `src/engine/` | Pixel renderer, voxel mesher, lamp light, materials, rigs |
| `test/sheet.html`, `test/regions.html` | Model and region viewers, served by `npm run dev` |
| `test/stress.js` | A restless random player for finding crashes |

Open the page with `#dev` to get `window.DR`, a handle on the running game.

## License

MIT
