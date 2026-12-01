# Ashenvale — Five Biomes, One Last Ember: methodology

Round 4 of the make.fun survival-game bounty
(`best-survival-game-20261130-2200`). Ash is stranded in a haunted
hollow: gather by day, survive the nights, and light the Ember Beacon
before dawn of day 8. Everything below was measured from the shipped
code (`game/src/`) and verified by running it, not estimated.

## The model

### Time

- One in-game day is **144 in-game minutes** and lasts **150 real
  seconds** (`DAY_MINUTES = 144`, `DAY_REAL_SECONDS = 150`).
- The clock maps one in-game minute to 10 clock minutes starting at
  06:00, so a day maps exactly onto 24 clock hours: time 0 = 06:00,
  dusk starts at time 100 = 22:40, night starts at time 110 = 00:20.
- Verified against the screenshots: day shot time 38 → 12:20, night
  shot time 122 → 02:20, craft shot time 55 → 15:10, end shot time
  118 → 01:40.
- At dawn (`time` wraps) the day increments, the player heals +10,
  wisps vanish (counted as banished), and an unrepelled Hollow Stag
  withdraws to its lair. If day 8 begins with the beacon unlit, the
  game ends: "The seventh night passed and the beacon was never lit."

### Meters (all 0–100)

| Meter | Drain | Recovery / notes |
|---|---|---|
| Health | −2/s starving, −2.5/s parched, −2/s freezing; wolf bite −8, wisp touch −3, boar charge −10, bear charge −18, Stag charge −25 | +1.2/s while hunger, thirst and warmth are all above 50; +10 at each dawn; +0.8/s sheltering at night; bandage +15, salve +30 on craft, tea +10 |
| Hunger | −0.9/s | Meal +35, roast fish +30 (+5 health), jerky +18, berry +8, raw mushroom +6 (−2 health) |
| Thirst | −1.1/s (rain eases it by −0.5/s) | Drink at a pond (within 90 px) or anywhere with a waterskin (+40) |
| Warmth | Night/dusk −1.2/s; torch −0.5/s off the drain; cloak ×0.55; shelter within 120 px ×0.5; weather drain per the table below; Ember Charm ×0.7 on the weather part | +6/s near a lit campfire or lantern; +0.8/s on a clear day; frost salve +25, tea +15 on craft; warm wind event +10 |

### Gathering

- Swing (E or click) at a node within 70 px of the cursor: **+2** of
  its resource per swing; a stone axe adds **+1** (so +3); a stone
  knife adds **+1 more** on bush, herb and mushroom (so +4 with both).
  Node hit points: tree 3, rock 3, flint 2, bush/mushroom/herb/reed 1;
  ponds never run out. One swing removes one hp.
- A depleted rock also yields **+1 coal** (**+2 during an
  emberstorm**). A pond yields +1 fish with a fishing rod (+2 during
  a fish run); without a rod the swing is refused with a hint.
- A grown farm plot (60 s after placement) harvests for **+3 berries**
  and earns the Green Thumb honour.
- World (deterministic seed 2027): 130 trees, 40 rocks, 38 bushes,
  28 mushrooms, 26 herbs, 18 flint, 8 ponds, 34 reeds across a
  2800×1900 hollow, plus 650 grass tufts, 90 flowers, 40 fireflies and
  30 dirt patches.

### Crafting — 28 recipes

"Needs fire" = a lit campfire within 200 px. "Needs rack" = a drying
rack structure within 200 px. "Needs beacon" = a placed beacon
structure. Keys 1–9, 0 craft the recipes on the current book page
(10 per page, 3 pages); arrow keys turn the page. Hide comes from
repelled wolves (+1), dodged boars (+2), scared bears (+3) and a
repelled Stag (+5).

| # | Recipe | Cost | Effect |
|---|---|---|---|
| 1 | Stone Axe | 3 wood + 2 stone + 1 fiber | +1 yield per swing |
| 2 | Stone Knife | 2 stone + 1 fiber | +1 on bush, herb, mushroom |
| 3 | Spear | 4 wood + 2 flint | A long hunting spear |
| 4 | Fishing Rod | 3 wood + 2 fiber | Fish at ponds |
| 5 | Torch | 2 wood + 1 fiber + 1 coal | Carried light; wolves keep away |
| 6 | Lantern | 3 wood + 1 flint + 1 coal | Lit light post at your feet |
| 7 | Campfire | 5 wood + 3 stone | Lit fire at your feet |
| 8 | Lean-to Shelter | 8 wood + 4 fiber | Shelter at your feet |
| 9 | Wooden Wall | 4 wood | +1 wall (place in build mode) |
| 10 | Farm Plot | 3 wood + 2 fiber | +1 farm plot (place in build mode) |
| 11 | Drying Rack | 4 wood + 2 fiber | +1 rack (place in build mode) |
| 12 | Watchtower | 10 wood + 6 stone | +1 tower (place in build mode) |
| 13 | Spike Trap | 4 wood + 2 stone | Spikes at your feet, 3 charges, 25 damage |
| 14 | Snare Trap | 3 fiber + 2 wood | Snare at your feet, 20 damage, consumed |
| 15 | Cooked Meal | 2 berry + 1 mushroom, needs fire | +1 meal |
| 16 | Roast Fish | 1 fish, needs fire | +1 cooked fish |
| 17 | Jerky | 1 meat, needs rack | +1 jerky |
| 18 | Berry Jam | 3 berry + 1 herb | +1 jam (counts as a meal) |
| 19 | Herbal Tea | 2 herb + 1 mushroom, needs fire | +15 warmth, +10 health now |
| 20 | Bandage | 2 fiber + 1 herb | Heals +15 now |
| 21 | Healing Salve | 2 herb + 1 mushroom | Heals +30 now |
| 22 | Ember Charm | 2 coal + 1 flint + 1 fiber | Warmth drain ×0.7 while held |
| 23 | Warm Cloak | 3 hide + 2 fiber | Warmth drain halved |
| 24 | Waterskin | 2 hide + 1 fiber | Drink anywhere (F) |
| 25 | Rope | 4 fiber | Cord for the beacon |
| 26 | Rescue Beacon | 8 wood + 4 stone + 2 rope + 1 flint, needs fire | Beacon structure at your feet (unlit) |
| 27 | Signal Flare | 1 wood + 1 coal + 1 fiber, needs beacon | Lights the beacon → victory |
| 28 | Frost Salve | 2 herb + 1 coal | Warmth +25 now |

### Building

- Build mode (B): keys 1–5 pick wall / farm plot / rack / tower /
  spikes; a click places the selected item on the 40 px grid at the
  mouse world position, if within 300 px of the player and not on a
  resource node or another structure. Consumes one inventory item.
- Farm plots grow in 60 s (harvest +3 berries). A watchtower within
  150 px of the player keeps wolves away. A drying rack within 200 px
  enables jerky.

### Creatures

| Creature | Behaviour | Numbers |
|---|---|---|
| Wolf | Orbits at ~140 px, telegraphs 0.5 s, lunges, bites | hp 25, speed 75, bite 8, cooldown 1.2 s; flees lit fire/torch within 90 px, and a watchtower within 150 px |
| Ash Alpha | A bigger wolf, first of each night from day 3 | hp 40, speed 95, red eyes, ash mane |
| Wisp | Drifts toward the player from night 2, flees light | Touch: −6 warmth, −3 health; banished by light at 420 px or at dawn |
| Boar | Wanders by day, telegraphs 0.6 s, charges a fixed aim point | hp 30, charge hit −10; a dodge (player 60 px past the aim point) earns +2 hide |
| Bear | Wanders from day 4, rears up 0.8 s, charges | hp 60, charge hit −18; 40 spike damage scares it off (+3 hide) |
| Hollow Stag (boss) | Wakes nights 6–7 at the Hollow Heart, hunts at speed 110, telegraphs 0.8 s, charges a fixed aim point | hp 120, charge hit −25; repelled by 3 spike hits or 60 trap damage (+5 hide, mission 6, Stag Slayer honour); withdraws at dawn if unrepelled |

Night spawns: 2 + day wolves each nightfall (the first an alpha from
day 3), 1 wisp from night 2 (2 from day 4); 2 boars wander by day; at
most one bear from day 4. Traps: spikes 25 damage (3 charges), snare
20 damage. Spawning is guarded by a day-phase stamp
(`day*10 + night?1:0`) so a staged screenshot never respawns.

### Weather and events

- Weather rolls every 20–45 s: clear 55, rain 20, fog 5, ashfall 12
  (day 3+), blizzard 8 (day 5+), emberstorm 6 (day 4+).
- Warmth drain per second from weather (spec totals): clear 0, rain
  0.8, fog 0.2, ashfall 1.0, blizzard 2.5, emberstorm 0.5. The totals
  are the sum of the base drain in `world.js` (night/dusk 1.2/s,
  blizzard +1.1/s, rain +0.5/s, torch −0.5/s, cloak ×0.55, shelter
  ×0.5) and a top-up in `weather.js` (rain +0.3, fog +0.2, ashfall
  +1.0, blizzard +1.4, emberstorm +0.5, scaled by cloak ×0.55,
  shelter ×0.5 and charm ×0.7) applied only where `world.js` drains
  — never on top of the +6/s near-fire gain or the +0.8/s clear-day
  gain, so warmth is never drained twice. Verified: blizzard night
  drains 3.7/s total (warmth 100 → 63.0 in 10 s); rain day drains
  0.8/s (100 → 92.0 in 10 s).
- A random world event fires every 35–60 s, never twice in a row:

| # | Event | Effect |
|---|---|---|
| 1 | Wolf-pack surge | 2 extra wolves spawn |
| 2 | Fish run | Ponds yield ×2 for 30 s |
| 3 | Berry bloom | 6 bushes regrow (via `AV_growWorld`, which also regrows 5 herbs) |
| 4 | Herb bloom | 5 herbs regrow |
| 5 | Ashfall | Weather turns to ashfall for 25 s (day 3+) |
| 6 | Cold snap | Blizzard for 20 s (day 4+) |
| 7 | Ember shower | 4 flint regrow |
| 8 | Mushroom bloom | 6 mushrooms regrow |
| 9 | Warm wind | Warmth +10, weather clears |
| 10 | Deer herd | +2 meat |

### Missions (+25 score each) and honours

1. First Fire — craft a campfire. 2. Roof Over Your Head — build the
   lean-to. 3. Fed and Watered — reach day 2 above 60 hunger & thirst.
   4. Angler of the Hollow — catch 3 fish. 5. Wall the Camp — place 4
   walls. 6. Stag's Bane — repel the Hollow Stag. 7. Light the Beacon
   — light the rescue beacon.

12 honours: First Blood (repel a wolf), Trapper (a trap catches
something), Green Thumb (harvest a grown farm plot), Angler's Luck
(catch a fish during a fish run), Night Owl (survive night 3), Bear
Scare (scare a bear), Five Biomes (visit all 5 biomes), Master Crafter
(craft 15 different recipes), Full Belly (all meters above 80 at
once), Storm Rider (survive a blizzard), Stag Slayer (repel the
Stag), Beacon Keeper (victory).

### Score

```
score = 100*day + 10*gathered + 25*crafted + 15*mealsCooked
      + 20*fishCaught + 30*wolvesRepelled + 15*boarsDodged
      + 20*wispsBanished + 40*bearsScared + 25*missionsDone
      + (victory ? 500 : 0)
```

Worked example — the end screenshot (day 7, victory): 100×7 = 700,
10×120 gathered = 1200, 25×16 crafted = 400, 15×9 meals = 135,
20×6 fish = 120, 30×5 wolves = 150, 15×3 boars = 45, 20×4 wisps = 80,
40×1 bear = 40, 25×7 missions = 175, +500 victory = **3545**,
exactly the score the victory screen shows. The other screenshots
check out the same way: day shot 300 + 50 + 75 + 50 = 475; night shot
600 + 80 + 100 + 60 + 75 = 915; craft shot 400 + 60 + 150 + 50 = 660.
(Those are the staged values: stepping the day or craft shot once
would also complete 'Fed and Watered' for +25, since both stage with
full meters on day 3+/4 — the screenshots are the unstepped values.)

## Verification performed

- `node --check` clean on all 16 game source files.
- Node integration test (all game logic + render files concatenated,
  canvas and audio stubbed): **60 checks, 0 failed** — every shot
  stages and steps without error and renders with a stub canvas; the
  staged scores are 475 / 915 / 660 / 3545 as above; all 28 recipes
  craft (flare refuses without a beacon, meal refuses without fire);
  axe yields +3 wood, knife +1 on bush (+4 with axe), a depleted rock
  yields +1 coal, a pond yields +1 fish (+2 during a fish run);
  walls place on the 40 px grid and a farm plot grows in 60 s and
  harvests +3 berries; the boss is repelled by spikes (mission 6
  completes); all 7 missions complete; night 3 spawns 5 wolves with
  an alpha first and a torch repels them; blizzard night drains 3.7/s
  and rain day 0.8/s; day 8 without a beacon ends the game; the
  staged night shot does not respawn wolves (spawn stamp guard).
- Screenshots are real renders of the game's own code: served locally
  (`node serve.ts`), captured with headless Chromium at 1280×720
  (`--virtual-time-budget=5000`), staged deterministically from seed
  2027 (`?shot=day|night|craft|end`), cropped to the canvas and
  converted to JPEG quality 88.
  1-day.jpg (114,826 B) day 3, Pinewood camp and a boar;
  2-night.jpg (88,822 B) night 6, the Hollow Stag and the pack in the
  firelight; 3-craft.jpg (148,551 B) the craft book, page 1 of 3;
  4-end.jpg (82,946 B) the day-7 victory screen, total 3545. All four
  are 1280×720 and under 256 KiB.
- `main.ts` run twice into separate output directories: outputs are
  byte-identical (`diff -r` clean); dossier.json is 707,937 bytes,
  under the 1.5 MiB cap.
- Fixes made during integration, all verified by re-running the tests
  and re-shooting: bear spike damage now accumulates per trap step,
  not per frame (a per-frame counter scared bears in two frames);
  the 'fed' mission name was shortened so it fits the HUD mission
  panel (the long name came from config.js, so missions.js now
  overwrites display names for all seven missions); the test's
  blizzard-drain check suppresses night spawns via the spawn stamp,
  after the first version let wolves kill the test player mid-check.

## What is new in round 4 (vs round 3 "Cinderhollow")

- 5 biomes with distinct ground, resources and dangers (was one
  hollow with a single ground palette).
- 28 recipes (was 17): stone knife, spear, wooden wall, farm plot,
  drying rack, watchtower, berry jam, herbal tea, Ember Charm, frost
  salve, and the full build-mode placement set.
- Snap-grid building (B mode, 40 px grid, 300 px range, blocked on
  nodes/structures) with growing farm plots and a watchtower that
  keeps wolves away.
- The Hollow Stag boss (was no boss): 120 hp, hunts nights 6–7,
  telegraphs and charges, repelled by spikes or 60 damage.
- 12 honours (was none) and 7 missions (was 5): Wall the Camp and
  Stag's Bane are new.
- 6 weather types (was 5 — emberstorm is new, coal-rich) and 10
  world events (was 6 — ember shower, mushroom bloom, warm wind and
  deer herd are new).
- HUD overhaul: the craft book is a paged 3-page overlay with
  craftable highlighting, and the mission panel lists all 7 missions.
