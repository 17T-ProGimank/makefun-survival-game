# Emberwood — Survive the Hollow: methodology

A deterministic, seeded survival game. No randomness outside the seeded
RNG (mulberry32, `ewMulberry32`); the same seed always replays the same
world, so every number below is reproducible from the source in `game/`.

## Clock and day length

- One day is `EW_DAY_LENGTH = 150` real seconds. The clock starts at
  08:00 (`EW_DAY_START_HOUR`) and runs 24 in-game hours per day, so
  `clock = 08:00 + time / 150 * 24h`.
- Daylight ends at `EW_DAY_END = 85`s (clock 21:36); the dusk warning
  fires at 85 − 12 = 73s (clock 19:41). Night proper runs to
  `EW_DUSK_END = 105`s (clock 00:48), then the next dawn.
- Worked clocks at staging: `?shot=day` at time 38 → 14:04;
  `?shot=craft` at 55 → 16:48; `?shot=night` at 122 → 03:31;
  `?shot=end` at 118 → 02:52. The shipped screenshots read a few
  in-game minutes later, because the world keeps stepping live during
  the settle steps and the capture (day ~14:21, night ~03:50, craft
  16:57); the end shot shows no clock — its game-over screen reads
  12:22 elapsed instead.

## Hunger and health

- Hunger drains at `EW_HUNGER_DRAIN = 0.34`/s from a 100-point bar:
  100 / 0.34 ≈ 294s, about two full days with no food. A berry (+12) buys
  ~35s, a cooked meal (+45) buys ~132s.
- At 0 hunger the player starves at `EW_HUNGER_EMPTY_DAMAGE = 2.5`
  health/s — 40s from full health to death. Death by starvation reads
  "You starved in the Hollow."
- Healing only happens while hunger > 25: +1.2 health/s near a campfire,
  +2.2/s inside a lean-to. Food: berry +12 hunger, mushroom +8 hunger
  +2 health, cooked meal +45 hunger +10 health, healing salve +30 health.
- Wolf bites: 9 damage (14 for the alpha), 1.1s cooldown between bites,
  halved inside a lean-to's 130px radius. Boar charge: 8. Wisp touch: 6,
  1.2s per-wisp cooldown.

## Score

`score = (day − 1) * 100 + gathered * 2 + craftedCount * 25
+ wolvesRepelled * 15 + mealsCooked * 10 + missionsDone * 25
+ wispsBanished * 10`

Worked example — the `?shot=end` frame (Day 4, 87 gathered, 12 crafted,
3 wolves repelled, 4 meals cooked, 3 of 3 missions done, 2 wisps
banished): 3*100 + 87*2 + 12*25 + 3*15 + 4*10 + 3*25 + 2*10
= 300 + 174 + 300 + 45 + 40 + 75 + 20 = **954**, which is the score the
game-over screen shows. (The staged `craftedCount` is 9, but staging
the camp really crafts campfire, lean-to and spikes, adding 3 more;
the night mission completes too, because the staged day is 4.)

## Wolves, wisps, spikes

- Night wolves spawn at dusk end, 700–900px from the player, at the
  treeline. Night 1: 3 wolves. Night 2 and later: 3 wolves + 1 alpha
  (1.25x scale, darker, red glowing eyes, faster at 88px/s vs 74).
- Wolves stalk, then orbit at ~300px (`EW_WOLF_FIRE_DISTANCE`) and never
  enter campfire light (alpha holds at 235px). They lunge only when the
  player is outside firelight and within 260px: 0.45s wind-up, then a
  fast dash. At dawn the pack is counted repelled and removed.
- Wisps appear from night 2: 2 per night, spawned 500–700px away, drifting
  toward the player at 55px/s (70px/s from night 3). They flee campfire
  light (260px) and torch light (200px) and vanish at dawn, counted
  banished.
- A wolf has 40 HP (alpha 60). A spike trap deals 25 damage per step-on
  and loses one of its 3 charges; at 0 charges it breaks. Two spike hits
  kill a normal wolf (40 − 25 − 25 < 0); an alpha needs three.
- Thornboars roam by day; within 190px one paws the ground for 0.5s
  (red "!"), then charges at 330px/s for up to 0.9s. Dodging a charge
  counts `boarsDodged`.

## Gathering and crafting

- Node HP: tree 3, rock 3, bush 2, mushroom/fern/herb 1. One swing
  removes 1 HP (2 with the stone axe). Yields per felled node, normal /
  with axe: tree 2/3 wood, rock 2/3 stone, bush 3/4 fiber (bushes also
  drop berries), mushroom 2/3, fern 2/3 fiber, herb 2/3.
- Recipes (keys 1–7): campfire 5 wood + 3 stone; lean-to 8 wood + 4
  fiber; stone axe 2 wood + 2 stone; torch 1 wood + 1 fiber; cooked meal
  2 berry + 1 mushroom (needs a campfire within 320px); spike trap
  4 wood + 2 stone; healing salve 2 herb + 1 berry.
- Missions (25 score each): kindle the first fire, raise a roof, outlast
  the first night. Survive to the dawn of Day 5 to win.

## World generation and shots

- World 2600x1800, seed 1337 for the staged shots. `ewGrowWorld`
  places 120 trees, 38 rocks, 36 bushes, 26 mushrooms, 30 ferns, 24
  herbs (kept 500px clear of camp centre and clear of the pond at
  0.24W, 0.72H, rx 210, ry 130), plus 650 grass tufts, 30 dirt patches,
  90 flowers, 40 fireflies and 2 thornboars.
- Day rollover regrows 60% of felled nodes and re-rolls the weather
  (clear 62% / rain 20% / fog 18%, timer 25–60s).
- Shots are staged by real play, never by faking state: `shots.js`
  resets to seed 1337, stocks the inventory, crafts the camp with
  `ewCraft`, places creatures with the real spawners, then settles the
  world with `ewStepWorld` (40/45/30 steps) so flames, glows and poses
  are live. `?shot=day` (Day 1, time 38, campfire lit, boar telegraphing),
  `?shot=night` (Day 2, time 122, 3 wolves + alpha + 2 wisps circling the
  fire), `?shot=craft` (time 55, crafting book open), `?shot=end` (Day 4,
  time 118, game over, score 954).
