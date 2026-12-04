# Local outlined-campus loading experiment

These changes were developed in an isolated copy of desktop beta 6869c7a, then saved on the loading-qol branch at the user’s request. Main and the live deployment remain unchanged.

## Behavior
- Start at Scott Hall. Before play, construct the scenery intersecting the user-drawn campus core, with an 8m selection buffer, plus the immediate safety ring. The approximate traced outline is used internally for loading only and is not displayed on the map. Buildings/source coordinates are unchanged.
- Keep only the 125m nearby ring attached for initial graphics preparation; prioritize a forward cone out to 250m during play and retire distant rendering beyond 360m. Previously prepared core scenery remains CPU-cached.
- After entering play, construct remaining scenery in bounded background batches, prioritized by view and distance. Background objects stay detached so they do not all draw or compile. Pause/menu stops background work. One indivisible factory can exceed the budget, and caching the rest increases memory; this is still a local experiment.
- Navigation, stairs, terrain support and collision plans remain global so openings/elevations do not depend on drawing readiness.
- Box/polygon/road recipes, terrain tiles, tree detail and material textures prepare by spatial demand. Some custom geometry, campus layout and decorative planning still happen upfront. This is not complete world streaming.
- Preserve geometry/material quality. Local trial uses sky environment reflections and omits the expensive initial Scott scene-reflection capture.
- Construction uses small scheduled batches, but one recipe can still exceed the nominal frame budget. Movement waits if immediate nearby scenery has not finished.
- Welcome-screen timing and a small local-only scenery counter make the experiment inspectable. Timing measures application initialization; it excludes initial module download/parsing before main.js runs.

## Run
Use npm run dev -- --port 5175 --strictPort, then open http://127.0.0.1:5175/?lighting=daylight for a consistent local visual review. No mobile changes are included.

## Checks
The integrated suite passed 197 tests. Targeted streaming, deferred geometry, foliage resource reuse and lazy material tests pass; production build passes with the existing large bundle warning. Actual browser review covered Scott arrival and movement/turn-triggered scenery creation. A final distant-destination review is recorded below when complete.

## Limits
The historical desktop beta remains in ../rutgers-simulator-release and on GitHub main / Netlify. No measured comparison against that unchanged release has been made in this experiment; do not advertise a percentage speedup. This local desktop trial does not establish mobile compatibility.

## Prior Scott-ring browser observations (superseded startup selection)
- Scott entrance, paving, nearby landscaping rendered; walking/turning caused the created counter to grow.
- Map teleport prepared Alexander Library behind the black overlay before arrival; map closed, destination appeared, and biking/turning remained usable. No new console errors after the empty roof-geometry guard fix (the earlier failed-load error remains in the browser log history).
- Latest initial snapshot built 801/11,037 batches and 38,247/294,127 geometry recipes; after movement and distant teleport 1,608 batches / 69,908 recipes had been built. Counts are implementation units, not building counts or equivalent work percentages.
- First draft app initialization took 57.4s; revised draft took 115.0s, including 34.7s upfront planning, 25.5s nearby preparation, about 52.8s shader warmup and 2s first frame. These are single runs of different drafts in the same active browser environment, not controlled comparative benchmarks. We have not established a startup speedup over the desktop beta. Shader/graphics startup remains a major unresolved bottleneck.
- Final build passed and 13 focused checks passed after the final scheduling change. The prior full integrated run passed 197 tests.

## Outlined-area revision
The user red outline was traced from the supplied screenshot map rectangle into the existing campus coordinate system. It is an approximate loading boundary, not surveyed geography. It includes Scott/Yard, Old Queens, Mall, Academic/Honors and Student Center/Gym; Alexander Library and outer neighborhood are outside. Full scenery-batch bounds intersect the buffered polygon, so edge batches can extend beyond the line.

12 focused region/streaming checks passed, including distant-core CPU preparation without attaching far meshes, outside work deferred until background is enabled, and cached return travel. Production build passed.

Actual outlined-area review: application reported ready in 61.0s with 3,585 startup batches prepared. During subsequent exploration near Hillel, the counter reached 5,415/11,037 batches and 228,545/294,127 geometry recipes, confirming additional construction after entry. Screenshot showed active gameplay along College Avenue; no console errors were reported. The user was already exploring, so their session was left uninterrupted. Single-run timing is not a controlled speed comparison.

### Loading screen polish — December 3
- Bar width, percentage label and accessible value now share one rounded-down percentage, with no CSS animation lag.
- Expanded from 3 to 12 Rutgers facts, rotating every seven seconds from a randomized starting fact. Each links to its matching official Rutgers source.
- Verified in the running browser: visible 75% label and exactly 75% rendered fill; fact rotation and changing source links observed. Production build passes (existing large-bundle advisory remains).
- Local experiment only; no Git commits or deployment.

### Review-ready quality-of-life changes
- Laptop keys is the default navigation mode; mouse and drag remain selectable.
- Removed the reference boundary from the map and fit its panel to geographic proportions with a small margin. Destination selection, three map tests, representative aspect ratios and production build verified.
- The commit message describes the intended loading improvement; a controlled startup speed comparison is still outstanding.
