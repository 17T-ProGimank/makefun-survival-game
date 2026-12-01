# Cinderhollow — Seven Days to the Beacon: methodology

Round 3 of the make.fun survival-game bounty
(`best-survival-game-20261130-2200`). Wren is stranded in a haunted
hollow: gather by day, survive the nights, and light the rescue beacon
before the seventh dawn passes. Everything below was measured from the
shipped code (`game/src/`) and verified by running it, not estimated.

## The model

### Time

- One in-game day is **144 in-game minutes** and lasts **150 real
  seconds** (`CH_DAY_MINUTES = 144`, `CH_DAY_REAL_SECONDS = 150`).
- The clock maps one in-game minute to 10 clock minutes starting at
  06:00, so a day maps exactly onto 24 clock hours: time 0 = 06:00,
  dusk starts at time 100 = 22:40, night starts at time 110 = 00:20.
- Verified against the screenshots: day shot time 38 → 12:20, night
  shot time 122 → 02:20, craft shot time 55 → 15:10, end shot time
  118 → 01:40.
- At dawn (`time` wraps) the day increments, the player heals +10,
  and wisps vanish. If day 8 begins with the beacon unlit, the game
  ends: "The seventh night passed and the beacon was never lit."

### Meters (all 0–100)

| Meter | Drain | Recovery / notes |
|---|---|---|
| Health | −2/s starving, −2.5/s parched, −2/s freezing; wolf bite −8, wisp touch −3, boar charge −10, bear charge −18 | +1.2/s while hunger, thirst and warmth are all above 50; +10 at each dawn; +0.8/s sheltering at night; bandage +15, salve +30 on craft |
| Hunger | −0.9/s | Meal +35, roast fish +30 (+5 health), berry +8, raw mushroom +6 (−2 health) |
| Thirst | −1.1/s (rain eases it by −0.5/s) | Drink at a pond (within 90 px) or anywhere with a waterskin |
| Warmth | Night/dusk −1.2/s; torch 0.5/s; cloak ×0.55; shelter within 120 px ×0.5; blizzard +1.1/s; rain +0.5/s | +6/s near a lit campfire or lantern; +0.8/s on a clear day |

### Gathering

- Swing (E or click) at a node within 70 px: **+2** of its resource
  per swing; a stone axe adds **+1** (so +3). Node hit points: tree 3,
  rock 3, flint 2, bush/mushroom/herb/reed 1; ponds never run out.
- A depleted rock also yields **+1 coal**. A pond yields +1 fish with
  a fishing rod (+2 during a fish run).
- World (deterministic seed): 130 trees, 40 rocks, 38 bushes,
  28 mushrooms, 26 herbs, 18 flint, 8 ponds, 34 reeds across a
  2800×1900 hollow, plus 650 grass tufts, 90 flowers, 40 fireflies and
  30 dirt patches.

### Crafting — 17 recipes

| # | Recipe | Cost | Effect |
|---|---|---|---|
| 1 | Campfire | 5 wood + 3 stone | Lit fire: warmth, light, cooking |
| 2 | Lean-to Shelter | 8 wood + 4 fiber | Halves night-cold drain within 120 px, slow healing |
| 3 | Stone Axe | 3 wood + 2 stone + 1 fiber | +1 yield per swing |
| 4 | Torch | 2 wood + 1 fiber + 1 coal | Carried light; wisps flee, wolves keep away |
| 5 | Fishing Rod | 3 wood + 2 fiber | Fish at ponds |
| 6 | Cooked Meal | 2 berry + 1 mushroom, needs fire | +1 meal |
| 7 | Roast Fish | 1 fish, needs fire | +1 cooked fish |
| 8 | Waterskin | 2 hide + 1 fiber | Drink anywhere (F) |
| 9 | Warm Cloak | 3 hide + 2 fiber | Warmth drain halved |
| 0 | Bandage | 2 fiber + 1 herb | Heals +15 on craft |
| — | Healing Salve | 2 herb + 1 mushroom | Heals +30 on craft |
| — | Snare Trap | 3 fiber + 2 wood | 20 damage to a wolf/boar that steps on it |
| — | Spike Trap | 4 wood + 2 stone | 3 charges, 25 damage per step-on |
| — | Lantern | 3 wood + 1 flint + 1 coal | Light post + carried glow |
| — | Rope | 4 fiber | Cord for the beacon |
| — | Rescue Beacon | 8 wood + 4 stone + 2 rope + 1 flint | Needs a lit campfire within 200 px |
| — | Signal Flare | 1 wood + 1 coal + 1 fiber | Lights the beacon → rescue, victory |

"Needs fire" means a lit campfire within 200 px. Hide comes from
repelled wolves (+1), dodged boars (+2) and scared bears (+3). Meat
is not used by any recipe.

### Creatures

| Creature | Behaviour | Numbers |
|---|---|---|
| Wolf | Orbits at ~140 px, telegraphs 0.5 s, lunges, bites | hp 25, speed 75, bite 8, cooldown 1.2 s; flees lit fire/torch within 90 px |
| Ash Alpha | A bigger wolf, first of each night from day 3 | hp 40, speed 95, red eyes, ash mane |
| Wisp | Drifts toward the player from night 2, flees light | Touch: −6 warmth, −3 health; banished at dawn |
| Boar | Grazes by day, telegraphs, charges a fixed aim point | hp 30, charge hit −10; a dodge (60 px past the aim point) earns +2 hide |
| Bear | Wanders from day 4, rears up, charges; keeps away from torch + lantern + fire together | hp 60, charge hit −18; 40 damage from spikes scares it off (+3 hide) |

Night spawns: 2 + day wolves each nightfall (the first an alpha from
day 3), a wisp from night 2; 2 boars wander by day; at most one bear
from day 4. Traps: spikes 25 damage (3 charges), snare 20 damage.

### Weather and events

- Weather rolls every 20–45 s: clear 55, rain 20, fog 5, ashfall 12
  (day 3+), blizzard 8 (day 5+). Warmth drain per second: clear 0,
  rain 0.8, ashfall 1.0, blizzard 2.5, fog 0.2.
- A random world event fires every 35–60 s, never twice in a row:
  wolf-pack surge, fish run (ponds yield ×2 for 30 s), berry bloom
  (6 bushes regrow), ashfall (weather turns to ash for 25 s), herb
  bloom (5 herbs regrow), cold snap (blizzard for 20 s, day 4+).

### Missions (+25 score each)

1. First Fire — craft a campfire. 2. Roof Over Your Head — build the
   lean-to. 3. Fed and Watered — reach day 2 with hunger and thirst
   above 60. 4. Angler of the Hollow — catch 3 fish. 5. Light the
   Beacon — light the rescue beacon.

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
40×1 bear = 40, 25×5 missions = 125, +500 victory = **3495**,
exactly the score the victory screen shows. The other screenshots
check out the same way: day shot 300 + 50 + 75 = 425; night shot
500 + 75 + 75 = 650; craft shot 400 + 50 + 75 = 525.

## Verification performed

- `node --check` clean on all 14 game source files.
- Node integration test (all game logic files concatenated, audio
  stubbed): all checks passed — every shot stages and steps without
  error; the day shot is byte-identical across two runs; all 17
  recipes craft and the flare lights the beacon (victory); axe yields
  +3 wood, a depleted rock yields +1 coal, a pond yields +1 fish
  (+2 during a fish run); shelter slows night warmth drain (68.0 vs
  74.0 after 10 s); day 8 without a beacon ends the game; missions
  1–3 complete; wolves spawn at night (5 on night 3) and a torch
  repels one; the score formula spot-checks (590 for the stated
  inputs).
- Screenshots are real renders of the game's own code: served locally
  (`node serve.ts`), captured with headless Chromium at 1280×720
  (`--virtual-time-budget=5000`), staged deterministically from seed
  2026 (`?shot=day|night|craft|end`), converted to JPEG quality 88.
  1-day.jpg (85,080 B) day 3, camp and boar; 2-night.jpg (76,061 B)
  night 5, the Ash Alpha and the pack in the firelight; 3-craft.jpg
  (82,661 B) the full 17-recipe crafting book; 4-end.jpg (59,746 B)
  the day-7 victory screen. All four are 1280×720 and under 256 KiB.
- `main.ts` run twice into separate output directories: outputs are
  byte-identical (`diff -r` clean); dossier 517,207 bytes, under the
  1.5 MiB cap.
- Fixes made during integration, all verified by re-running the tests
  and re-shooting: axe/fish-run/coal gathering rules wired into the
  gather path; shelter night effect added to the world step; the
  victory screen now takes precedence over game-over (the first end
  shot wrongly showed "Wren did not survive"); the crafting book now
  lists all 17 recipes (it previously cut off at 12 and showed
  "[null]" for book-only recipes); the night overlay was lightened
  from 0.72 to 0.58 and the firelight radii widened so the wolf pack
  reads at night; mission 3 now requires reaching day 2 fed and
  watered instead of completing instantly at spawn.

## What is new in round 3 (vs round 2 "Emberwood")

- 7-day arc with a rescue-beacon endgame (was 5 days, survive only).
- Thirst and warmth meters alongside health and hunger.
- 17 recipes (was 7): fishing rod + fishing, waterskin, warm cloak,
  bandage, snare trap, lantern, rope, rescue beacon, signal flare.
- 5 creature variants (was 3): wolves plus the Ash Alpha, wisps,
  boars, and a bear from day 4.
- Weather (clear, rain, ashfall, blizzard, fog) and timed random
  world events (pack surges, fish runs, blooms, cold snaps).
- 5 missions (was 3), a denser world, and a rewritten, brighter
  night so the threat stays visible.
