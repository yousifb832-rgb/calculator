# Graph Report - life-support  (2026-12-17)

## Corpus Check
- Corpus is ~22,804 words - fits in a single context window. You may not need a graph.

## Summary
- 227 nodes · 622 edges · 12 communities (10 shown, 2 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 33 edges (avg confidence: 0.83)
- Token cost: 298,237 input · 0 output

## Community Hubs (Navigation)
- 3D Machine Models
- Page Story and History
- Main App State
- Sound Engine
- ECG Heart Monitor
- Per-Frame Painting
- 3D World and Camera
- Build and Dependencies
- Startup and Navigation
- Roentgen Hand X-ray
- Life Expectancy Data
- Defibrillator Interaction

## God Nodes (most connected - your core abstractions)
1. `smooth()` - 24 edges
2. `v3()` - 20 edges
3. `lerp()` - 19 edges
4. `pacemaker()` - 19 edges
5. `World` - 19 edges
6. `defib()` - 18 edges
7. `ironLung()` - 18 edges
8. `Sound` - 18 edges
9. `cyl()` - 17 edges
10. `mesh()` - 17 edges

## Surprising Connections (you probably didn't know these)
- `paint()` --calls--> `lifeAt()`  [EXTRACTED]
  src/main.js → src/data.js
- `ease()` --calls--> `smooth()`  [EXTRACTED]
  src/world.js → src/devices/kit.js
- `boot()` --calls--> `World`  [EXTRACTED]
  src/main.js → src/world.js
- `defib()` --calls--> `cyl()`  [EXTRACTED]
  src/devices/defib.js → src/devices/kit.js
- `defib()` --calls--> `extrude()`  [EXTRACTED]
  src/devices/defib.js → src/devices/kit.js

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Eight machines that changed medicine, 1816-1977** — index_stethoscope, index_hypodermic_syringe, index_x_ray, index_iron_lung, index_artificial_kidney, index_defibrillator, index_pacemaker, index_mri_scanner [EXTRACTED 1.00]
- **Live heart monitor and hands-on defibrillator** — index_monitor_canvas, index_readouts, index_defib_charge_button, index_ventricular_fibrillation, index_defibrillator [INFERRED 0.85]
- **Live counters estimated from yearly world totals** — index_end_counters, index_hypodermic_syringe, index_x_ray, index_pacemaker, index_world_health_organization, index_unscear_2020_2021_report [INFERRED 0.85]
- **Provenance of the Hand mit Ringen X-ray print** — img_hand, img_hand_wilhelm_rontgen, img_hand_physik_institut_wurzburg, img_hand_prof_zehnder [INFERRED 0.75]

## Communities (12 total, 2 thin omitted)

### Community 0 - "3D Machine Models"
Cohesion: 0.25
Nodes (37): three, defib(), dialyzer(), BREATH_PERIOD, ironLung(), roundedRect(), clamp01(), cyl() (+29 more)

### Community 1 - "Page Story and History"
Cohesion: 0.06
Nodes (45): Back to the start button (#again), Ake Senning, Alexander Wood, app.js module script, Arne Larsson, Artificial kidney (1945), Charles Pravaz, Claude Beck (+37 more)

### Community 2 - "Main App State"
Cohesion: 0.08
Nodes (25): beats, defib, fitMega(), lastC, layout(), loader, mctx, mcv (+17 more)

### Community 4 - "ECG Heart Monitor"
Cohesion: 0.21
Nodes (6): g(), Monitor, pWave(), sinusShape(), spike(), wideShape()

### Community 5 - "Per-Frame Painting"
Cohesion: 0.24
Nodes (16): clamp01(), colorsAt(), drawMonitor(), frame(), hex(), lerp(), mix(), near() (+8 more)

### Community 7 - "Build and Dependencies"
Cohesion: 0.18
Nodes (11): devDependencies, esbuild@^0.25.0, lenis@1.3.30, three@0.187.0, name, private, scripts, build (+3 more)

### Community 8 - "Startup and Navigation"
Cohesion: 0.31
Nodes (9): boot(), buildMega(), buildRuler(), go(), loadHand(), setSound(), start(), staticPage() (+1 more)

### Community 9 - "Roentgen Hand X-ray"
Cohesion: 0.60
Nodes (5): Hand mit Ringen: historic X-ray print of a hand wearing a ring, Physik. Institut der Universitat Wurzburg (stamp), Prof. Zehnder, Freiburg i/B (owner's note on the print), Wilhelm Conrad Rontgen, X-ray radiography

### Community 10 - "Life Expectancy Data"
Cohesion: 0.33
Nodes (5): CHAPTERS, LIFE, LIFE_LATEST, lifeAt(), RATES

### Community 11 - "Defibrillator Interaction"
Cohesion: 0.50
Nodes (5): rhythmAt(), setUpDefib(), shockNow(), uOf(), updateDefib()

## Knowledge Gaps
- **19 isolated node(s):** `css/style.css stylesheet`, `css/static.css no-script fallback`, `Rene Laennec`, `Alexander Wood`, `Charles Pravaz` (+14 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 62 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Sound` connect `Sound Engine` to `Main App State`?**
  _High betweenness centrality (0.102) - this node is a cross-community bridge._
- **What connects `css/style.css stylesheet`, `css/static.css no-script fallback`, `Rene Laennec` to the rest of the system?**
  _19 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Page Story and History` be split into smaller, more focused modules?**
  _Cohesion score 0.06105457909343201 - nodes in this community are weakly interconnected._
- **Why does `three` connect `3D Machine Models` to `Main App State`, `Build and Dependencies`?**
  _High betweenness centrality (0.098) - this node is a cross-community bridge._
- **Should `Main App State` be split into smaller, more focused modules?**
  _Cohesion score 0.08 - nodes in this community are weakly interconnected._
- **Why does `World` connect `3D World and Camera` to `Startup and Navigation`, `3D Machine Models`, `Main App State`?**
  _High betweenness centrality (0.083) - this node is a cross-community bridge._