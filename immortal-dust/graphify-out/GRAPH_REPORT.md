# Graph Report - immortal-dust  (2026-12-22)

## Corpus Check
- 15 files · ~26,293 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 2 file(s) not represented in the graph (top: (none) 2)

## Summary
- 271 nodes · 649 edges · 16 communities (15 shown, 1 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 18 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `0466707c`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- engine.js
- engine.test.mjs
- createUI
- main.js
- boot
- build.mjs
- loop
- tribEvents
- boot
- clouds.py
- tryBreak
- fightEvents
- createAudio
- engine.js
- Fight
- hex

## God Nodes (most connected - your core abstractions)
1. `$` - 37 edges
2. `createUI()` - 26 edges
3. `fightEvents()` - 18 edges
4. `iso()` - 18 edges
5. `Fight` - 17 edges
6. `loop()` - 16 edges
7. `tribEvents()` - 16 edges
8. `boot()` - 13 edges
9. `shop()` - 12 edges
10. `Trib` - 11 edges

## Surprising Connections (you probably didn't know these)
- `hunt()` --calls--> `Fight`  [EXTRACTED]
  test/sim.mjs → src/battle.js
- `ready()` --calls--> `need()`  [EXTRACTED]
  test/engine.test.mjs → src/engine.js
- `hunt()` --calls--> `spoils()`  [EXTRACTED]
  test/sim.mjs → src/engine.js
- `hunt()` --calls--> `tick()`  [EXTRACTED]
  test/sim.mjs → src/engine.js
- `shop()` --calls--> `isFull()`  [EXTRACTED]
  test/sim.mjs → src/engine.js

## Import Cycles
- None detected.

## Communities (16 total, 1 thin omitted)

### Community 0 - "engine.js"
Cohesion: 0.08
Nodes (30): AFFIXES, ELDER, EPITHETS, EVENTS, GRADES, HELP, NODES, PATHS (+22 more)

### Community 1 - "engine.test.mjs"
Cohesion: 0.10
Nodes (13): Breath, breathWin(), GOOD, PERFECT, slack(), Trib, REALMS, ZONES (+5 more)

### Community 2 - "createUI"
Cohesion: 0.18
Nodes (18): clock(), fmt(), affText(), createUI(), detail(), live(), nodes(), render() (+10 more)

### Community 3 - "main.js"
Cohesion: 0.07
Nodes (24): ACT, audio, breath, damp(), foe, frameGoal(), G, goal() (+16 more)

### Community 4 - "boot"
Cohesion: 0.23
Nodes (17): addChi(), atPeak(), away(), breath(), choose(), drain(), fromCode(), isFull() (+9 more)

### Community 5 - "build.mjs"
Cohesion: 0.12
Nodes (15): devDependencies, esbuild@^0.25.0, name, private, scripts, build, sim, test (+7 more)

### Community 6 - "loop"
Cohesion: 0.31
Nodes (10): ease(), loop(), mix(), mix3(), nodeAt(), resize(), returned(), save() (+2 more)

### Community 7 - "tribEvents"
Cohesion: 0.29
Nodes (10): addDemon(), emit(), tribLost(), tribWon(), calm(), down(), flash(), shake() (+2 more)

### Community 8 - "boot"
Cohesion: 0.38
Nodes (7): breathed(), chiCol(), guide(), once(), pick(), spark(), tell()

### Community 9 - "clouds.py"
Cohesion: 0.33
Nodes (4): fox(), load(), tail(), yaw()

### Community 10 - "tryBreak"
Cohesion: 0.22
Nodes (9): attempt(), zoneOpen(), adopt(), busy(), enter(), sound(), startTrib(), tryBreak() (+1 more)

### Community 11 - "fightEvents"
Cohesion: 0.28
Nodes (9): bossReady(), after(), cast(), fightEvents(), fightStep(), fling(), leave(), swordCol() (+1 more)

### Community 12 - "createAudio"
Cohesion: 0.40
Nodes (3): createAudio(), note(), SCALE

### Community 13 - "engine.js"
Cohesion: 0.08
Nodes (42): arrayCost(), b64, BAG, BOSS_AT, brew(), bus, canOpen(), chance() (+34 more)

### Community 15 - "hex"
Cohesion: 0.50
Nodes (3): PAL, createScene(), hex()

## Knowledge Gaps
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `$` connect `engine.js` to `engine.test.mjs`, `createUI`, `main.js`, `boot`, `loop`, `tryBreak`, `engine.js`?**
  _High betweenness centrality (0.092) - this node is a cross-community bridge._
- **Are the 10 inferred relationships involving `createUI()` (e.g. with `hud()` and `live()`) actually correct?**
  _`createUI()` has 10 INFERRED edges - model-reasoned connections that need verification._
- **Should `engine.js` be split into smaller, more focused modules?**
  _Cohesion score 0.07936507936507936 - nodes in this community are weakly interconnected._
- **Why does `Fight` connect `Fight` to `engine.js`, `engine.test.mjs`, `main.js`, `tryBreak`, `fightEvents`?**
  _High betweenness centrality (0.073) - this node is a cross-community bridge._
- **Should `engine.test.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.10114942528735632 - nodes in this community are weakly interconnected._
- **Why does `createUI()` connect `createUI` to `engine.js`, `main.js`, `boot`, `engine.js`?**
  _High betweenness centrality (0.064) - this node is a cross-community bridge._
- **Should `main.js` be split into smaller, more focused modules?**
  _Cohesion score 0.0735632183908046 - nodes in this community are weakly interconnected._