# Duskdelve

A 3D pixel dungeon crawler that runs in the browser. Pick a hero, take the lantern, go down.

Part of [Thira Games](https://thiraphat-ps-dev.github.io/thira-games/). In that repository this folder is the source, and `../index.html` is the build: after a change, run `npm run build` and copy `dist/index.html` over it.

- **Four heroes**: Bram the Warden (hammer), Wren the Thornshot (bow), Tallow the Emberwright (staff) and Pim the Cogwright (tin soldiers). Each has a basic attack, two skills and a dodge roll.
- **Three biomes, nine floors**, then endless deeper ones. Every floor is generated: fights, an elite room, a treasure room, a shop, a trial against the clock or a shrine with a blessing, and a boss on every third floor. Bosses change at half health and bring new moves.
- **Readable enemies**: each one winds up, strikes and dies in its own way.
- **Twelve weapon types**, three per hero, each with its own attack: maul, paired hatchets or pike; bow, crossbow or returning ringblade; staff, seeking wand or fire-breathing censer; wrench, lightning coil or a gun that fires clockwork mice. Chests offer the types you have not found yet first.
- **Skill paths**: two paths of five skills for each hero, with one point every two levels and free resets at camp.
- **Loot and builds**: five rarities, four gear slots, relic effects, and 18 talents with three ranks.
- **Plays well on phones**: touch controls, layouts for both orientations, and detail that steps down by itself on slow devices.
- **Tips on the first run**, each one shown until you have done it. Turn them back on under Options.
- **Keeps progress**: level, gear, gold and talents stay after a defeat (stored in the browser).
- **No asset files**: models are voxels built in code, textures are painted at load, sound and music are synthesised.

## Controls

| Action | Keyboard and mouse | Touch |
|---|---|---|
| Move | WASD or arrows | Left side of the screen |
| Attack | Left click, or J (aims by itself) | Big button (aims by itself) |
| Skills | Q or right click, E | Buttons |
| Dodge | Space or Shift | Button |
| Potion | R | Button |
| Buy, go deeper | F | Tap the prompt |
| Bag / Path skills / Pause | I or Tab / T / Esc | Top right |

## Develop

```bash
npm install
npm run dev      # http://localhost:5187
npm test
npm run build    # dist/index.html, one self-contained file
```

| Path | What is in it |
|---|---|
| `src/engine/` | Pixel renderer, voxel mesher, input, audio, random numbers |
| `src/game/content.ts` | Heroes, enemies, biomes, talents: most balance changes go here |
| `src/game/paths.ts` | The two skill paths of each hero and the rules for learning them |
| `src/game/weapons.ts` | Weapon types: speed, range and descriptions (the attacks are in `world.ts`) |
| `src/game/heroes.ts`, `src/game/heroes/` | The four heroes, drawn in fine voxels (`src/engine/carve.ts`) |
| `src/game/armoury.ts` | Weapon models |
| `src/game/foes/` | Enemy and boss models, one file per zone |
| `src/game/foe-motion.ts` | Each enemy's wind-up, strike and death |
| `src/game/props.ts` | Scenery, chests, pickups and other objects |
| `src/game/models.ts` | Rigs and the procedural animation |
| `src/game/dungeon.ts` | Floor generator and collision |
| `src/game/world.ts` | The simulation: combat, enemies, loot, rooms |
| `src/game/bosses.ts` | Boss patterns, written as generators |
| `src/ui/` | HUD and panels |
| `test/bot.js` | Bot that plays the dev build at high speed, for finding stuck floors and checking balance |
| `test/skill-check.js` | Plays one small scene per path skill, with and without it, and measures every weapon, and compares full runs |
| `test/balance.js` | Runs every weapon and path without god mode and compares how far each gets |
| `test/pose-sheet.js`, `test/scene.js`, `test/cover.js` | Contact sheets of every model, staged fights to look at, and the cover picture |
| `test/guide.js`, `test/loud.js` | A first run listing every tip, and the loudness of every sound |

### How the pixel look works

The scene is drawn at about 300 rows, outlined from its depth buffer, and scaled up by a whole number. The camera only stops on low-resolution pixel boundaries, and the leftover fraction is added back while scaling, so still things do not shimmer and movement stays smooth.

## License

MIT. Fonts: Pixelify Sans and Silkscreen, both SIL OFL 1.1.
