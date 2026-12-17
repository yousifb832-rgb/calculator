# Graph Report - one-light-day  (2026-12-17)

## Corpus Check
- Corpus is ~12,381 words - fits in a single context window. You may not need a graph.

## Summary
- 185 nodes · 341 edges · 10 communities (9 shown, 1 thin omitted)
- Extraction: 90% EXTRACTED · 10% INFERRED · 0% AMBIGUOUS · INFERRED: 34 edges (avg confidence: 0.8)
- Token cost: 163,153 input · 0 output

## Community Hubs (Navigation)
- 3D Solar System Scene
- Page Layout and Credits
- Main App State
- Journey Chapters and Voyager
- Build and Dependencies
- Light-Time Clock and Message
- Startup and Layout
- Scroll and Frame Loop
- Sound Engine
- Asset Loading

## God Nodes (most connected - your core abstractions)
1. `World` - 22 edges
2. `boot()` - 17 edges
3. `One Light-Day page` - 15 edges
4. `Sound` - 11 edges
5. `v3()` - 11 edges
6. `paint()` - 9 edges
7. `data-phrase live distance titles` - 9 edges
8. `Sources credits footer` - 9 edges
9. `ease()` - 7 edges
10. `lenis` - 6 edges

## Surprising Connections (you probably didn't know these)
- `Light-time clock and km readout` --shares_data_with--> `clockEl`  [INFERRED]
  index.html → src/main.js
- `Distance-from-Earth ruler nav` --shares_data_with--> `buildRuler()`  [INFERRED]
  index.html → src/main.js
- `Arrivals board (#board)` --shares_data_with--> `showBoard()`  [INFERRED]
  index.html → src/main.js
- `Message transmit form (#send)` --shares_data_with--> `setUpMessage()`  [INFERRED]
  index.html → src/main.js
- `Freesound CC0 sounds` --shares_data_with--> `Sound`  [INFERRED]
  index.html → src/sound.js

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Outward scroll journey from Earth to Voyager 1** — index_hero_earth, index_panel_moon, index_panel_sun, index_panel_mars, index_panel_jupiter, index_panel_saturn, index_panel_neptune, index_quiet_interlude, index_panel_heliopause, index_panel_voyager1, index_panel_lookback, index_finale_message [EXTRACTED 1.00]
- **Live light-time and distance readout** — index_light_time_clock, index_distance_ruler, index_data_phrase_titles, index_nasa_jpl_horizons [INFERRED 0.85]
- **Transmit-a-message flow** — index_finale_message, index_send_form, index_arrivals_board, index_nasa_jpl_horizons [INFERRED 0.85]

## Communities (10 total, 1 thin omitted)

### Community 0 - "3D Solar System Scene"
Cohesion: 0.12
Nodes (16): Voyager 1 3D model (Sketchfab, CC BY 4.0), blank(), clamp01(), glowTexture(), K, lerp(), ORIGIN, PLANETS (+8 more)

### Community 1 - "Page Layout and Credits"
Cohesion: 0.09
Nodes (30): Archivo typeface, Arrivals board (#board), Back to Earth button (#home), Sources credits footer, data-lock regions, Distance-from-Earth ruler nav, Finale: Send something after it, Freesound CC0 sounds (+22 more)

### Community 2 - "Main App State"
Cohesion: 0.09
Nodes (22): clamp01(), CRITICAL, CUTOFF, fillEl, FMT, kmEl, LAZY, megas (+14 more)

### Community 3 - "Journey Chapters and Voyager"
Cohesion: 0.11
Nodes (13): Gold-plated record, NASA/JPL Horizons distances, Heliopause panel: about 17 hours, Jupiter panel: about 40 minutes, Mars panel: several minutes, Moon panel: about 1.3 seconds, Neptune panel: about 4 hours, Saturn panel: about 75 minutes (+5 more)

### Community 4 - "Build and Dependencies"
Cohesion: 0.12
Nodes (13): devDependencies, esbuild@^0.25.0, three@0.187.0, name, private, scripts, build, data (+5 more)

### Community 5 - "Light-Time Clock and Message"
Cohesion: 0.15
Nodes (15): arrivals(), fillText(), setUpMessage(), showBoard(), tick(), when(), AU_KM, C_KM_S (+7 more)

### Community 6 - "Startup and Layout"
Cohesion: 0.20
Nodes (10): arrangePanels(), boot(), buildMega(), buildRuler(), fitMega(), go(), layout(), showLoadError() (+2 more)

### Community 7 - "Scroll and Frame Loop"
Cohesion: 0.31
Nodes (10): cutoffAt(), frame(), lerp(), lightTime(), listen(), mixHex(), paint(), sOf() (+2 more)

### Community 9 - "Asset Loading"
Cohesion: 0.33
Nodes (6): fetchBytes(), load(), loadAll(), pool(), start(), toTexture()

## Ambiguous Edges - Review These
- `Loader dialog` → `data-lock regions`  [AMBIGUOUS]
  index.html · relation: conceptually_related_to

## Knowledge Gaps
- **7 isolated node(s):** `Moon panel: about 1.3 seconds`, `Sun panel: about 8 minutes`, `Mars panel: several minutes`, `Heliopause panel: about 17 hours`, `Look back panel` (+2 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 53 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `World` connect `3D Solar System Scene` to `Page Layout and Credits`, `Main App State`, `Startup and Layout`?**
  _High betweenness centrality (0.170) - this node is a cross-community bridge._
- **What connects `Moon panel: about 1.3 seconds`, `Sun panel: about 8 minutes`, `Mars panel: several minutes` to the rest of the system?**
  _7 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `3D Solar System Scene` be split into smaller, more focused modules?**
  _Cohesion score 0.12436974789915967 - nodes in this community are weakly interconnected._
- **Why does `One Light-Day page` connect `Page Layout and Credits` to `Main App State`, `Startup and Layout`?**
  _High betweenness centrality (0.132) - this node is a cross-community bridge._
- **Should `Page Layout and Credits` be split into smaller, more focused modules?**
  _Cohesion score 0.09274193548387097 - nodes in this community are weakly interconnected._
- **Why does `three` connect `Build and Dependencies` to `3D Solar System Scene`, `Page Layout and Credits`, `Main App State`?**
  _High betweenness centrality (0.122) - this node is a cross-community bridge._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `Loader dialog` and `data-lock regions`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._