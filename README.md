# Emberwood — Survive the Hollow

[![make.fun bounty](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/17T-ProGimank/makefun-survival-game/rank.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/17T-ProGimank/makefun-survival-game/reward.svg)](https://make.fun/c/best-survival-game-20261130-2200)

An entry for the make.fun bounty [Make the best survival game](https://make.fun/bounty/best-survival-game-20261130-2200).
Play it with the referral link: https://make.fun/r/m4psg5rh (referral code `m4psg5rh`).

## The game

You are Wren, a forager in the Hollow. Gather wood, stone and food by
day, build a campfire before dark, and keep the gloomwolves out of the
firelight. Survive to the dawn of Day 5 to become Master of the Hollow.

What is new in round 2:

- **Missions** — three named goals with a live HUD panel: kindle the
  first fire, raise a roof, outlast the first night (25 score each).
- **Herb resource** — a sixth gatherable node, picked for the new
  **healing salve** recipe (+30 health at once).
- **Spike trap** — a seventh recipe: wooden spikes at your feet that deal
  25 damage to any wolf that steps on them (3 charges, then they break).
- **Wisps** — a third creature. Pale night spirits drift toward you from
  night 2 onward, flee torch and campfire light, and vanish at dawn.
- **Victory screen** — surviving five dawns now ends the game with a
  proper win and the full stats box.
- **Denser world** — 120 trees, 38 rocks, 36 bushes, 26 mushrooms,
  30 ferns, 24 herbs, 650 grass tufts, 90 flowers and 40 fireflies across
  a 2600x1800 Hollow, with a bigger player, bigger creatures, and a
  brighter night (the night overlay is rgba(11,16,38,0.80), so the world
  still reads after dark).

See [METHODOLOGY.md](METHODOLOGY.md) for the model: day length, hunger
math, the score formula with a worked example, wolf/wisp/spike numbers,
spawn rules and shot staging.

## Controls

- **WASD / arrows** — move
- **Click** — walk to a spot / gather a nearby node
- **E** — gather (swing the axe at the nearest node)
- **Q** — eat the best food you carry
- **1–7** — craft (campfire, lean-to, stone axe, torch, cooked meal,
  spike trap, healing salve)
- **C** — open / close the crafting book
- **P / Esc** — pause
- **M** — mute / unmute
- **R** — wander again after game over or victory
- **Enter / click** — begin from the title screen

## Play it

```sh
node serve.ts
```

Then open http://127.0.0.1:8080/ in a browser. No build step, no
dependencies — plain static files under `game/`, Node 22 standard
library only.

## Hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` into the output directory
and writes `dossier.json` (see `shots.json` for the four staged shots):

1. `1-day.jpg` — `?shot=day`
2. `2-night.jpg` — `?shot=night`
3. `3-craft.jpg` — `?shot=craft`
4. `4-end.jpg` — `?shot=end`
