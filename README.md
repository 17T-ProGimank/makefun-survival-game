# Ashenvale — Five Biomes, One Last Ember

[![make.fun bounty](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![make.fun rank](https://make.fun/badge/best-survival-game-20261130-2200/17T-ProGimank/makefun-survival-game/rank.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![make.fun reward](https://make.fun/badge/best-survival-game-20261130-2200/17T-ProGimank/makefun-survival-game/reward.svg)](https://make.fun/c/best-survival-game-20261130-2200)

[Bounty: Make the best survival game](https://make.fun/bounty/best-survival-game-20261130-2200) · [make.fun](https://make.fun/r/m4psg5rh) (referral code `m4psg5rh`)

Ash is stranded in Ashenvale, a haunted hollow of five biomes — Pinewood,
Frost Ridge, the Mire, Ember Flats, and the Hollow Heart. Survive 7 days:
gather wood, stone, fiber, berries, herbs and fish by day; keep the meters
(health, hunger, thirst, warmth) alive through wolf-haunted nights; and
light the Ember Beacon before dawn of day 8, while the Hollow Stag — a
great beast with ember antlers — hunts on nights 6 and 7.

## Features

- **5 biomes** on a 2800×1900 deterministic world (seed 2027): Pinewood,
  Frost Ridge, Mire, Ember Flats, Hollow Heart — each with its own
  resources, ground, and dangers.
- **28 recipes** in a paged craft book: tools (axe, knife, spear, rod),
  light (torch, lantern), shelter (campfire, lean-to), snap-grid building
  (walls, farm plots, drying racks, watchtowers), traps (spikes, snares),
  food (meals, roast fish, jerky, jam, tea), medicine (bandage, salves),
  and the rescue beacon + signal flare endgame.
- **Creatures**: wolves and the Ash Alpha, wisps, boars, a bear from day 4,
  and the **Hollow Stag boss** (120 hp) on nights 6–7 — telegraphs, charges,
  and repelled by spikes or 60 damage.
- **Weather** (clear, rain, fog, ashfall, blizzard, emberstorm) with real
  warmth-drain consequences, and **10 random world events** (fish runs,
  blooms, cold snaps, deer herds…).
- **7 missions** (+25 score each) and **12 honours** — First Blood, Trapper,
  Green Thumb, Night Owl, Bear Scare, Five Biomes, Master Crafter, Storm
  Rider, Stag Slayer, Beacon Keeper, and more.
- Tiny WebAudio bleeps (M to mute), toasts, floating pickups, firelight,
  and a day/night cycle with a real clock (06:00 day 1 → dawn of day 8).

## Controls

| Key | Action |
|---|---|
| WASD / arrows | Move |
| Click | Move to cursor + swing at cursor |
| E | Gather / swing |
| Q | Eat the best food on hand |
| F | Drink (at a pond, or with a waterskin) |
| C | Craft book (keys 1–9, 0 craft; ← → turn pages) |
| B | Build mode (keys 1–5 pick wall / farm plot / rack / tower / spikes; click to place) |
| P | Pause |
| M | Mute |
| R | (reserved) |

## Play

```sh
node serve.ts
```

Then open http://127.0.0.1:8080 in a browser. No build step, no network,
no third-party code — plain classic scripts, Node 22 standard library only
for the tooling.

## How it was built

See [METHODOLOGY.md](METHODOLOGY.md) for the measured numbers: day length,
meter drains, gather yields, all 28 recipes with costs, the creature table,
weather table, all 10 events, 7 missions, 12 honours, and the score formula
with a worked example that matches the victory screenshot exactly.
