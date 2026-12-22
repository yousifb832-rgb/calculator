# Graph Report - immortal-dust  (2026-12-22)

## Corpus Check
- 15 files · ~26,327 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 2 file(s) not represented in the graph (top: (none) 2)

## Summary
- 271 nodes · 650 edges · 18 communities (17 shown, 1 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 18 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `f3cd32fe`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- engine.js
- Fight
- createUI
- main.js
- boot
- build.mjs
- loop
- tribEvents
- breathed
- clouds.py
- boot
- fightEvents
- createAudio
- engine.js
- engine.test.mjs
- shop
- Breath
- sums

## God Nodes (most connected - your core abstractions)
1. `$` - 37 edges
2. `createUI()` - 26 edges
3. `fightEvents()` - 18 edges
4. `iso()` - 18 edges
5. `Fight` - 17 edges
6. `tribEvents()` - 16 edges
7. `loop()` - 16 edges
8. `boot()` - 14 edges
9. `shop()` - 12 edges
10. `Trib` - 11 edges

## Surprising Connections (you probably didn't know these)
- `ready()` --calls--> `need()`  [EXTRACTED]
  test/engine.test.mjs → src/engine.js
- `hunt()` --calls--> `spoils()`  [EXTRACTED]
  test/sim.mjs → src/engine.js
- `hunt()` --calls--> `tick()`  [EXTRACTED]
  test/sim.mjs → src/engine.js
- `shop()` --calls--> `brew()`  [EXTRACTED]
  test/sim.mjs → src/engine.js
- `shop()` --calls--> `canOpen()`  [EXTRACTED]
  test/sim.mjs → src/engine.js

## Import Cycles
- None detected.

## Communities (18 total, 1 thin omitted)

### Community 0 - "engine.js"
Cohesion: 0.07
Nodes (35): GOOD, PERFECT, AFFIXES, ELDER, EPITHETS, EVENTS, GRADES, HELP (+27 more)

### Community 1 - "Fight"
Cohesion: 0.12
Nodes (9): breathWin(), Fight, slack(), Trib, bossReady(), fighter(), power(), fightStep() (+1 more)

### Community 2 - "createUI"
Cohesion: 0.17
Nodes (20): clock(), fmt(), stageName(), affText(), createUI(), detail(), hud(), live() (+12 more)

### Community 3 - "main.js"
Cohesion: 0.07
Nodes (24): ACT, audio, breath, damp(), foe, frameGoal(), G, goal() (+16 more)

### Community 4 - "boot"
Cohesion: 0.44
Nodes (9): addChi(), atPeak(), away(), breath(), choose(), isFull(), need(), rates() (+1 more)

### Community 5 - "build.mjs"
Cohesion: 0.12
Nodes (15): devDependencies, esbuild@^0.25.0, name, private, scripts, build, sim, test (+7 more)

### Community 6 - "loop"
Cohesion: 0.27
Nodes (10): ease(), loop(), mix(), mix3(), nodeAt(), PAL, tint(), view() (+2 more)

### Community 7 - "tribEvents"
Cohesion: 0.31
Nodes (9): addDemon(), attempt(), chance(), clamp(), emit(), tribLost(), tribWon(), tribEvents() (+1 more)

### Community 8 - "breathed"
Cohesion: 0.22
Nodes (14): drain(), breathed(), calm(), chiCol(), flash(), guide(), news(), once() (+6 more)

### Community 9 - "clouds.py"
Cohesion: 0.33
Nodes (4): fox(), load(), tail(), yaw()

### Community 10 - "boot"
Cohesion: 0.25
Nodes (9): adopt(), after(), boot(), busy(), leave(), load(), returned(), save() (+1 more)

### Community 11 - "fightEvents"
Cohesion: 0.29
Nodes (8): zoneOpen(), cast(), down(), enter(), fightEvents(), fling(), swordCol(), up()

### Community 12 - "createAudio"
Cohesion: 0.40
Nodes (3): createAudio(), note(), SCALE

### Community 13 - "engine.js"
Cohesion: 0.12
Nodes (22): b64, BAG, BOSS_AT, brew(), bus, daoFor(), find(), LAST (+14 more)

### Community 14 - "engine.test.mjs"
Cohesion: 0.20
Nodes (10): canOpen(), cleanItem(), fresh(), fromCode(), goodItem(), num(), openNode(), revive() (+2 more)

### Community 15 - "shop"
Cohesion: 0.38
Nodes (7): arrayCost(), equip(), gain(), scrap(), scrapValue(), upArray(), shop()

### Community 17 - "sums"
Cohesion: 0.40
Nodes (6): mainStat(), relic(), rollItem(), spoils(), sums(), worth()

## Knowledge Gaps
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `$` connect `engine.js` to `createUI`, `main.js`, `loop`, `tribEvents`, `boot`, `engine.js`?**
  _High betweenness centrality (0.093) - this node is a cross-community bridge._
- **Are the 10 inferred relationships involving `createUI()` (e.g. with `hud()` and `live()`) actually correct?**
  _`createUI()` has 10 INFERRED edges - model-reasoned connections that need verification._
- **Should `engine.js` be split into smaller, more focused modules?**
  _Cohesion score 0.0743321718931475 - nodes in this community are weakly interconnected._
- **Why does `Fight` connect `Fight` to `engine.js`, `main.js`, `fightEvents`, `engine.test.mjs`?**
  _High betweenness centrality (0.073) - this node is a cross-community bridge._
- **Should `Fight` be split into smaller, more focused modules?**
  _Cohesion score 0.12307692307692308 - nodes in this community are weakly interconnected._
- **Why does `createUI()` connect `createUI` to `engine.js`, `main.js`, `boot`, `tribEvents`, `engine.js`, `shop`?**
  _High betweenness centrality (0.064) - this node is a cross-community bridge._
- **Should `main.js` be split into smaller, more focused modules?**
  _Cohesion score 0.0735632183908046 - nodes in this community are weakly interconnected._