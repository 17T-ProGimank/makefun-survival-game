# Emberwood — Survive the Hollow

[![make.fun bounty](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/17T-ProGimank/makefun-survival-game/rank.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/17T-ProGimank/makefun-survival-game/reward.svg)](https://make.fun/c/best-survival-game-20261130-2200)

An entry for the make.fun bounty [Make the best survival game](https://make.fun/c/best-survival-game-20261130-2200).
Play it with the referral link: https://make.fun/r/m4psg5rh (referral code `m4psg5rh`).

## The game

**Emberwood — Survive the Hollow** is a complete top-down survival game in
plain canvas 2D, no libraries and no network. You are Wren, a forager
stranded in an autumn forest that does not want you here.

- **Gather by day** — chop pines for wood, crack boulders for stone, pick
  berries and mushrooms, pull fiber from the ferns. Click a node (or press
  E nearby) to swing at it; a stone axe doubles your speed and yield.
- **Craft to answer the danger** — a campfire (light, warmth, safety), a
  lean-to (healing, halved wolf bites, rain cover), a stone axe, a torch,
  and cooked meals at the fireside. Five recipes, all clickable or on
  keys 1–5, with a full crafting book on C.
- **Day and night change what is safe** — a 150-second day: golden
  afternoon, orange dusk, then a dark night under the moon. At nightfall
  the gloomwolves come out of the treeline, and from night two their red-eyed
  alpha joins them. They will not cross firelight — but step out of it and
  they lunge. By day, thornboars paw the ground and charge anything that
  gets too close.
- **Hunger and health** — hunger drains all day; starve and your health
  follows. Eat berries (Q), cook meals at the fire, heal by the firelight
  or under your lean-to roof.
- **Weather and mood** — rain streaks, drifting fog, fireflies after dark,
  embers rising from the fire, and a sky that slides from gold to dusk to
  starlit blue.
- **A goal with a score** — survive the nights, gather, craft, face the
  pack down. Reach Day 5 to master the Hollow; your score counts days,
  crafts, gathers, meals, and wolves faced down.

## Controls

- **WASD / arrows** — move · **Click** — walk there, or gather a nearby node
- **E** — gather · **Q** — eat the best food on hand
- **1–5** — craft (or click the recipe) · **C** — crafting book
- **P / Esc** — pause · **M** — sound · **R** — play again after game over

## Play it

Serve `game/` with any static server (`node serve.ts`, then open
http://localhost:8080) and play in a desktop browser. No build step, no
network requests, no assets beyond the files in `game/`.

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json` with
`buildDossier` from `vendor/makefun-game.ts`:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are real renders of the game's own code, staged with
`?shot=day|night|craft|end` (see `shots.json`): a working camp in golden
afternoon, the pack circling the fire at night, the crafting book open,
and the game-over screen after four days in the Hollow.
