# Lantern Reef Mailplane

[![make.fun](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/c/best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/dekakz/lantern-reef-mailplane/rank.svg)](https://make.fun/c/best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/dekakz/lantern-reef-mailplane/reward.svg)](https://make.fun/c/best-flight-game-20261220-1200)

**Thread burning rings between lighthouses, drop the mail on reef strips, and land before the fuel dies.**

A complete dusk flight game in the browser: you fly the Kestrel-Lantern Mk II mailplane along a
38-mile crescent of 12 named islands, through 12 burning hoops strung between 8 lighthouses,
delivering mail sacks to lit harbour circles and landing on 8 coral reef strips.

## The sortie

- **12 missions, three kinds**: thread a burning ring (graded dead-centre to scraped-through),
  drop a mail sack on a lit circle (low and slow wins), and land on a reef strip
  (under 85 kt, gentle sink, on the centreline — graded out of 100, refuel on touchdown).
- **Flight that punishes greed**: throttle and turn discipline, a real stall with buffet and a
  warning horn, fuel that burns faster at full throttle, and damage that follows hard arrivals.
- **A place, not a backdrop**: Ember Cay to Last Light, harbour towns with lit windows, a volcano
  climb at Cinder Crown, marsh, spires and flats — through dusk, lantern hour, a squall line with
  rain and gusts, and first dawn.
- **Instruments that look flown**: big ALTITUDE / SPEED / HEADING readouts, a compass tape,
  target guidance, fuel / damage / throttle bars, and a live route map of the reef chain.
- **Scored debrief**: every mission graded, final score, fuel and damage accounted, and a title
  earned — from "the sea keeps some letters" to Keeper of the Last Light.

## Controls

- Mouse or A/D — bank and turn · Arrow keys — climb / dive
- W/S or mouse wheel — throttle · SPACE or click — drop mail sack
- G gear · F flaps · P pause · R restart · Enter to start

## Run it

Static files, no build step, no network: serve `game/` with any static server, or

```sh
node serve.ts        # then open http://localhost:8080
```

Hand-in (writes `game/`, `screenshots/` and `dossier.json` to the output directory):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Structure

One clear job per file under `game/src/`: `world.js` (islands, lighthouses, rings, weather),
`missions.js` (the 12-sortie mail run and its grading), `plane.js` (throttle, stall, fuel,
damage), `render.js` (chase view, burning rings, the mailplane), `hud.js` (instruments, title,
debrief), `input.js` (keyboard and mouse), `audio.js` (engine, chimes and harbour bell, all
synthesised), `main.js` (game loop and mission state). Screenshots are deterministic renders via
`?shot=cover|drop|landing|debrief` (see `shots.json`).

Entered in the make.fun [best flight game bounty](https://make.fun/c/best-flight-game-20261220-1200).
MIT licensed — see `LICENSE`.
