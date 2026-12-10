# Horde Breaker roadmap

Horde Breaker is a voxel zombie shooter built as a loot stage-crawl.
It has 8 stages of 3 maps each (2 route maps plus a boss), 3 difficulty tiers, gear with rarity and sets, classes with skill trees, in-run skills and pets.

This roadmap is about where the game goes next.
The core loop stays the same: dense hordes, quick runs, and better loot.

## Phase 1: Every stage feels different (done)

Goal: no two stages play the same, and stage 8 is not the end of the game.

| Track | What ships |
|---|---|
| **Bosses** | 4 new original bosses, so each of the 8 stages has its own boss with its own attack patterns and phases. |
| **Endgame** | Rift mode unlocks after stage 8. It is an endless run of escalating floors with random modifiers, its own best-floor record, and better loot as it goes deeper. A daily seeded run uses the same map and modifiers for everyone that day. |
| **Systems and quality of life** | A settings panel with music and effects volume, screen shake, damage numbers, graphics quality and reduced motion. Achievements, about 30 of them, with small rewards. Fix the small memory creep between runs. Add a save version and migration. |

## Phase 2: Depth (now, playtest next)

- **Classes (done):** 2 new classes with 15-node skill trees: the Stormcaller (Static arcs, Thunderhead) and the Trapper (Hunter's mark, Snare Field), each with its own hero look. Class mastery tints: Ash, Gilded and Eclipse unlock at class level 10, 20 and 30 and are picked in the Class tab.
- **Monsters (done):** 4 new monster types that each need a different answer. The Warden (Switchyard) shields up to 6 zombies from behind the pack, so you push in and kill it. The Splitter (Scrap Cathedral) buds a copy when chipped by small hits, so heavy hits win. The Stalker (Fogbound Dock, Overgrown Rooftops) creeps in unseen and lunges after a short tell, so you keep moving. The Mender (Midnight Depot) tethers to the toughest zombie and heals it, so you go round and get to it.
- **Gear (done):** 2 new item sets, Greenhouse (Overgrown Rooftops) and Night Watch (Midnight Depot). A reforge rerolls one second stat of a piece, in the bag or worn. Item lock was already in; a full bag no longer sells a locked piece.
- **Pets (done):** pets level up to 10 from kills (+10% to their job a level) and carry one picked ability: Scavenger, Bodyguard (level 4) or Pack Howl (level 7).
- **Difficulty (done, needs a playtest):** monster health and damage now grow with stage level and tier (DIF in the game file). Depot is a real fight for mid gear; Fogbound Dock and Switchyard are still easy for a geared player.

## Phase 3: More world

- **Stages 9–12:** a new region with new themes, hazards and bosses, behind a Nightmare clear of stage 8.
- **Events:** random mid-run events, such as a supply drop defense, a survivor escort or a horde stampede.
- **Bestiary (done):** a Bestiary tab in the menu fills in as you kill each type: 22 monsters and the 8 bosses. An unmet one is a dark silhouette marked ???; a met one shows its kill count, how it fights and how to beat it, and the stages it lives in. Milestones at 10, 100 and 1000 kills (bosses and the Juggernaut at 1, 10 and 100 wins) pay a few coins, claimed in the tab. Each stage has a lore line, shown in the stage detail and in the Bestiary.

## Phase 4: Keep players coming back

- **Weekly challenges:** fixed modifiers and a small reward track.
- **Local leaderboards:** for Rift depth, daily score and fastest clears.
- **Cosmetics:** hero outfits, gun skins and kill effects, earned by playing and never bought.

## Phase 5: Polish and reach

- **Audio:** a music pass with a calm theme, a fight theme and a boss theme, plus layered sound effects.
- **Controls (done):** gamepad support (standard mapping): the left stick or D-pad moves, A jump, B dash, X swap, Y item, LB / RB active skills, RT class ability, LT or L3 run, R3 the Vanguard Frame, Back inventory, Start pause. In menus, cards and windows the stick moves a focus ring over the buttons and A presses, B goes back. A toast says when a controller connects. Remappable keys in Settings, under Controls (saved per player in save.set.keys, with Reset to default); the HUD key hints and the pause card follow the bindings.
- **Offline and install (done):** an installable PWA (manifest.webmanifest, icon-192.png, icon-512.png). sw.js caches the page, three.js and the Google Fonts after the first visit, so the game plays offline. The page is network first, so a deploy shows on the next online load; bump VER in sw.js when the icons, the manifest or a CDN version changes.
- **Accessibility:** colorblind-safe threat colors and larger text options.
- **Phones:** a real-device performance pass and a lower-end quality preset.

## Ongoing

- **Playtests:** a human playtest after every phase. Bot numbers alone do not set balance.
- **Bot tests:** every change keeps the stage-1 bot win rate and adds no console errors.
- **Single file:** the game stays one HTML file with no build step.
