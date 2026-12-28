# Deeproot

An underground sandbox that runs in the browser. Dig, craft, build a lit home, and wake the root that sleeps in the middle of the world.

Part of [Thira Games](https://thiraphat-ps-dev.github.io/thira-games/). In that repository this folder is the source, and `../index.html` is the build: after a change, run `npm run build` and copy `dist/index.html` over it.

- **A new 300 x 300 world every time**, with seven regions of rock, ruins with chests, lakes and lava.
- **Dig and place every block.** Walls facing you are cut low, so the room behind them stays in view.
- **The rock rings** when something is buried near by, and the sparks lean towards it: eight kinds of geode that light a room, and the bones of four old beasts to stand up again.
- **Every country digs differently**: roofs fall, moss leaks gas that burns, sand runs, ice shatters along, violet slate throws splinters and basalt seeps lava.
- **Five stations** to craft picks, swords, bows, mail, furniture, doors, lamps and storage.
- **Light matters**: torches and lamps throw real shadows through a light map that is spread again as you dig.
- **Twelve creatures and six guardians**, each with its own warning before it strikes.
- **Every creature has a trick to find**: a charge that ends in a wall, a bolt struck back, a burrow stopped by a plank floor. Caught out, it sees stars and every blow counts for more. The notebook keeps what you learn.
- **Nine wonders**, one in each country, asleep until you bring them what they want. Dig out a nest and it tells you where the nearest one stands. Awake, each gives a small lasting gift and a place to travel to.
- **Dash, then strike**: swords turn right round, spears reach twice as far, bows loose five and staffs throw a ring.
- **Nests** send out more of them until you dig them out, and then that part of the dark stays quiet for good.
- **Four people may move in** if you build them a proper room. Furnish it and they put things by for you, talk about what you have been up to, and a rest there sends you off quicker.
- **Fishing in lakes and lava**: six fish, each at home in its own region. Reel while they rest, give line while they pull.
- **A cooking pot** turns the catch into six meals that make you dig, hit, walk or heal better for a few minutes.
- **Waystones** carry you between far corners and the Great Root.
- **A character panel** in the bag: put gear on and take it off in four places, and see yourself wearing it.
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
| Fish | Click to cast, click when it dips, hold to reel | Right stick, the same way |
| Bag, gear and making / Map | Tab or C / M | Top right |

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
| `src/art/creatures.ts`, `miner.ts`, `gear.ts`, `larder.ts`, `root.ts` | Creatures and bosses, the miner, items and icons, rods, fish and meals, the Great Root |
| `src/art/under.ts` | Geodes, bones and the skeletons they make |
| `src/engine/` | Pixel renderer, voxel mesher, lamp light, materials, rigs |
| `test/sheet.html`, `test/regions.html` | Model and region viewers, served by `npm run dev` |
| `test/rock.js` | Puts what is buried on show, or digs up to it |
| `test/stress.js` | A restless random player for finding crashes |

Open the page with `#dev` to get `window.DR`, a handle on the running game.

## License

MIT
