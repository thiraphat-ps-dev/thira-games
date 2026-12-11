# Horde Breaker roadmap

Horde Breaker is a voxel zombie shooter built as a survival run with loot.
You pick one of 8 maps and survive an endless horde on an open field that never ends. 20:00 wins; a boss comes every 5 minutes, and after the win you can keep going in overtime for a record.
Each map opens by surviving 10:00 on the one before; Hard and Nightmare open on a map by winning the tier below there. Gear with rarity and sets, classes with skill trees, in-run skills, pets and the Vanguard Frame carry over from the stage-crawl days.

This roadmap is about where the game goes next.
The core loop: a horde that keeps growing, level-ups every half minute early on, and better loot from bosses and from the clock.

## Survival remodel (done, needs a playtest)

- **Maps:** the 8 stages became 8 maps with the same themes, props, traps, monsters, bosses and lore. The world is streamed in 600-wide chunks around the hero from the run seed, so it has no edge; every third row and column of chunks is a street.
- **Horde:** zombies climb out just off screen, half of them ahead of the hero. The awake count grows to the horde size cap in the first 7 minutes; health and damage grow with the clock and compound in overtime. Each map's special monsters join one by one; brutes, boomers and the juggernaut join late. A swarm on every minute without a boss: a closing ring, a stampede, or an elite pack.
- **Bosses:** 5:00 a Horde Champion, 10:00 the map's own boss, 15:00 a guest boss from the next map, 20:00 the map's boss at full strength. Each drops a chest. Beating the 20:00 boss opens the win card: keep going (overtime, the map's boss every 5 minutes) or leave.
- **Removed:** route maps, rooms, gates, warps, kill quotas, the 3-map expedition and the guide arrow. The Rift is gone too: overtime is the endless mode now.
- **Daily run:** a seeded survival run (the day's map, tier and two modifiers), scored by time survived and kills.
- **Vanguard Frame:** drops at 3:00 and 14:00, and with every boss on maps 2, 4, 6 and 8.

## Bigger horde (done, needs a playtest)

- **More of them:** past 4:00 the awake cap grows with the clock (up to 45% more by 17:00, held lower on phones and low quality), and part of the top-up climbs out of the ground inside the view instead of at the edge.
- **Eight new monsters**, each map with its own three to six (they join from 2:30, one every 70 seconds; after 11:00 any of them can turn up anywhere):
  Ghoul hound (packs, outruns a walking hero, pounces), Torchbearer (fire trail, a ring of fire on death), Powder keg (kill it in a crowd: a marked blast that chains to other kegs),
  Rammer (long marked lane charge that throws zombies aside and knocks the hero back), Hookman (marked hook lane that drags the hero in; dash or jump through it),
  Wraith (through walls, marked blinks), Houndmaster (whistles hound packs in from the edge), Ironclad (shrugs off small hits; the plate cracks at half health).
- **Events:** each minute between bosses has its own: ring, hound packs, mini-boss (a champion Rammer Chief, Iron Warlord or Pack Leader with a health bar and the elite drops), stampede, wall of the dead (with kegs), elite pack, ghost tide, powder ring, iron phalanx, rammer herd, walls from both sides. From 5:30 a smaller one every half minute (flank, ambush from the ground, hounds ahead). A banner and a red glow on the side they come from warn first.
- **Blood Moon:** 7:30, 12:30, 17:30 and every 5 minutes in overtime: one minute of a 30% bigger, faster horde under a red sky.
- **Payoffs:** clearing an event's crowd, a keg chain of three or more and surviving a Blood Moon each pay a ring of gems and some coins.

## Phase 1: Every stage feels different (done)

Goal: no two stages play the same, and stage 8 is not the end of the game.

| Track | What ships |
|---|---|
| **Bosses** | 4 new original bosses, so each of the 8 stages has its own boss with its own attack patterns and phases. |
| **Endgame** | (Replaced by overtime in the survival remodel.) Rift mode unlocks after stage 8. It is an endless run of escalating floors with random modifiers, its own best-floor record, and better loot as it goes deeper. A daily seeded run uses the same map and modifiers for everyone that day. |
| **Systems and quality of life** | A settings panel with music and effects volume, screen shake, damage numbers, graphics quality and reduced motion. Achievements, about 30 of them, with small rewards. Fix the small memory creep between runs. Add a save version and migration. |

## Phase 2: Depth (now, playtest next)

- **Skill paths (done, needs a playtest):** 42 new level-up skills in 7 paths, each a small tree: a root skill that takes a slot, nodes that need the root and take no slot, and a legendary capstone offered at 5 path points, level 15 and 5:00. Older skills count toward their path (Hot Rounds for Fire, Cold Snap for Water, Twin Shot for Arsenal and so on).
  - Fire: Ember Rounds, Combustion, Spreading Blaze, Napalm, Fireball; capstone Meteor Storm.
  - Water: Tide Rounds (soak and slow), Frost Nova, Ice Lance, Shatter Point, Deep Chill; capstone Tidal Wave.
  - Wind: Gale Rounds, Tailwind, Gust Ring, Cyclone Shot, Piercing Gust; capstone Twin Tornado.
  - Earth: Stone Rounds, Shrapnel, Quake, Rolling Boulder, Stoneskin; capstone Fault Line.
  - Volt: Volt Rounds, Static Field, Overload; capstone Thunder Lord. Toxic: Venom Rounds (stacking poison), Plague Bloom, Corrode; capstone Pandemic.
  - Arsenal (bullet mods, guns only): Gunsmith, Spread Shot, Big Bullets, Extra Rounds, Bouncing Rounds, Rear Guard, Seeker Rounds, Splitter, Orbit Rounds; capstone Bullet Hell.
  - Fusions: two element paths at 4+ points with a capstone between them fuse: Firestorm (Fire + Wind), Conductive (Water + Volt), Magma (Earth + Fire), Blizzard (Water + Wind).
  - Bullets take the colour and look of the element roots held, in turn, so a mixed build shows every colour; the level-up card shows the path colour, its points and the capstone it leads to.
- **Classes (done):** 2 new classes with 15-node skill trees: the Stormcaller (Static arcs, Thunderhead) and the Trapper (Hunter's mark, Snare Field), each with its own hero look. Class mastery tints: Ash, Gilded and Eclipse unlock at class level 10, 20 and 30 and are picked in the Class tab.
- **Monsters (done):** 4 new monster types that each need a different answer. The Warden (Switchyard) shields up to 6 zombies from behind the pack, so you push in and kill it. The Splitter (Scrap Cathedral) buds a copy when chipped by small hits, so heavy hits win. The Stalker (Fogbound Dock, Overgrown Rooftops) creeps in unseen and lunges after a short tell, so you keep moving. The Mender (Midnight Depot) tethers to the toughest zombie and heals it, so you go round and get to it.
- **Gear (done):** 2 new item sets, Greenhouse (Overgrown Rooftops) and Night Watch (Midnight Depot). A reforge rerolls one second stat of a piece, in the bag or worn. Item lock was already in; a full bag no longer sells a locked piece.
- **Pets (done):** pets level up to 10 from kills (+10% to their job a level) and carry one picked ability: Scavenger, Bodyguard (level 4) or Pack Howl (level 7).
- **Difficulty (done, needs a playtest):** monster health and damage now grow with stage level and tier (DIF in the game file). Depot is a real fight for mid gear; Fogbound Dock and Switchyard are still easy for a geared player.

## Phase 3: More world

- **Stages 9–12:** a new region with new themes, hazards and bosses, behind a Nightmare clear of stage 8.
- **Events:** random mid-run events, such as a supply drop defense or a survivor escort (the stampede is in, as a minute swarm).
- **Bestiary (done):** a Bestiary tab in the menu fills in as you kill each type: 22 monsters and the 8 bosses. An unmet one is a dark silhouette marked ???; a met one shows its kill count, how it fights and how to beat it, and the stages it lives in. Milestones at 10, 100 and 1000 kills (bosses and the Juggernaut at 1, 10 and 100 wins) pay a few coins, claimed in the tab. Each stage has a lore line, shown in the stage detail and in the Bestiary.

## Phase 4: Keep players coming back

- **Weekly challenges:** fixed modifiers and a small reward track.
- **Local leaderboards:** for best time per map and tier, daily score and overtime records.
- **Cosmetics:** hero outfits, gun skins and kill effects, earned by playing and never bought.

## Phase 5: Polish and reach

- **Audio:** a music pass with a calm theme, a fight theme and a boss theme, plus layered sound effects.
- **Controls (done):** gamepad support (standard mapping): the left stick or D-pad moves, A jump, B dash, X swap, Y item, LB / RB active skills, RT class ability, LT or L3 run, R3 the Vanguard Frame, Back inventory, Start pause. In menus, cards and windows the stick moves a focus ring over the buttons and A presses, B goes back. A toast says when a controller connects. Remappable keys in Settings, under Controls (saved per player in save.set.keys, with Reset to default); the HUD key hints and the pause card follow the bindings.
- **Offline and install (done):** an installable PWA (manifest.webmanifest, icon-192.png, icon-512.png). sw.js caches the page, three.js and the Google Fonts after the first visit, so the game plays offline. The page is network first, so a deploy shows on the next online load; bump VER in sw.js when the icons, the manifest or a CDN version changes.
- **Accessibility:** colorblind-safe threat colors and larger text options.
- **Phones:** a real-device performance pass and a lower-end quality preset.

## Ongoing

- **Playtests:** a human playtest after every phase. Bot numbers alone do not set balance.
- **Bot tests:** every change keeps the map-1 bot survival time (a non-dodging bot falls between 6 and 15 minutes) and adds no console errors.
- **Single file:** the game stays one HTML file with no build step.
