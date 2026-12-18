# Little City: faster loading on Macs, iPhones and Android phones

**First priority: let players move the camera or place a house while the rest of the archipelago loads.** Preserve the hand-drawn outlines, colors and detail on the island the player is looking at. Start by reducing the work that blocks input, then tune rendering quality where measurements show it helps.

## Baseline: seed 7

[Open the development build in survey mode](https://yaoderek.github.io/littlecity-dev/?empire=new&survey=1&seed=7&v=80). The playtest covered flight, landing, building a Long house, mending the boat, placing a market stall and planting an orchard.

Headless Chrome on an Apple M4 Max used WebGL 2 through Metal at 1280 × 793. Times below run from navigation to the first WebGL draw call and to the game's loader reporting completion. Neither event proves that input is responsive.

- **Empty browser cache:** first draw at 3.32 s; loader done at 3.72 s. Longest main-thread task: 570 ms.
- **Repeat visit:** first draw at 1.55 s; loader done at 1.99 s. The three longest tasks lasted 459, 575 and 377 ms, totaling 1.41 s.
- **Repeat visit with 4× CPU throttling:** first draw at 4.67 s; loader done at 6.22 s. Longest task: 1,957 ms.

The cold run recorded 591 JavaScript resources, 590 of which finished loading before the first draw. JavaScript accounted for about 2.19 MB transferred and 5.50 MB decoded. On the repeat visit, the browser reported zero JavaScript transfer bytes, yet startup still took nearly two seconds.

The CPU profile showed work in terrain and mesh generation, district initialization, streaming, WebGL program checks (`getProgramInfoLog`) and buffer uploads (`bufferSubData`). Measure these stages separately before deciding which to move or defer.

These are individual development-build runs. CPU throttling is a stress test, not a phone benchmark. Headless Chrome reported display synchronization warnings, so verify frame pacing on physical devices. Benchmark the normal Empire opening separately because it follows a different startup path.

## Proposed targets

Use a consistent good network connection for initial cold-load comparisons. Measure slower connections separately.

- **MacBook and desktop:** show the world within 1 s, accept input within 2 s and sustain 60 FPS.
- **Recent iPhone and flagship Android:** show the world within 1.5 s, accept input within 3 s and aim for sustained 60 FPS.
- **Older iPhone and mid-range Android:** show the world within 2 s, accept input within 4 s and sustain 30 FPS.

Count the world as visible when recognizable terrain appears. Count it as playable when the player can steer in survey mode or place a valid house in build mode and see the result. Track both milestones so a faster loading screen cannot hide delayed controls.

## Milestone 1: shorten startup

- [ ] Add `performance.mark()` and `performance.measure()` around module loading, world generation, mesh construction, shader setup, buffer uploads, first visible terrain and first successful input. Capture main-thread tasks over 50 ms where supported.
- [ ] Compare the development and production module graphs. Look for optional features imported at startup through shared modules or preload links. Investigate raids, rare events, advanced ship behavior, cinematics and developer tools first.
- [ ] Group small modules that always load together. Dynamically import optional systems before their first use. Check the network trace to confirm they actually left the startup path.
- [ ] Try fewer than 50 critical JavaScript requests and under 1 MB of initial compressed JavaScript as experimental budgets. Keep changes that improve time to interaction. Use long-lived caching for content-hashed assets where hosting allows it.
- [ ] Split large initialization loops into small jobs that yield to input and rendering. During gameplay, start with a 2–4 ms background-work budget per frame and reduce it when frames run late.

**Check:** Compare cold and cached loads. Find the three longest tasks again and confirm they shrank without creating a new freeze on the first camera movement or building placement.

## Milestone 2: stream the archipelago

### Load in player-visible order

1. **Survey view:** draw the ocean, island silhouettes, major landmarks and basic lighting. Enable flight controls as soon as the overview is usable.
2. **Home island:** prioritize terrain, placement rules, the campfire, boat, building tools and initial missions. In normal Empire mode, start here rather than waiting for a detailed overview.
3. **Nearby islands:** add buildings, vegetation, ships, residents and wildlife in the direction of travel. Reprioritize queued jobs when the camera turns or the player goes home.
4. **Distant islands:** retain simplified outlines and colors. Refine them as their projected size increases. Keep the previous mesh visible until its replacement is ready.

### Move generation off the main thread

- [ ] Inspect the existing world-map worker and reuse its infrastructure where practical. Profile terrain, mesh, vegetation and navigation generation as candidates for worker jobs.
- [ ] Transfer typed-array buffers between workers and the renderer. Keep DOM input and WebGL uploads on the main thread initially. Discard stale results when the player changes worlds.
- [ ] Start with one worker on constrained phones, two on faster phones and three or four on powerful laptops. Adjust concurrency using measured latency, memory and sustained performance.
- [ ] Make generation deterministic per seed and region so the order in which workers finish cannot change the world.

### Scale island detail by screen size

- **Current island:** full terrain, interactive buildings, residents, vegetation and detailed shorelines.
- **Nearby:** simplified buildings, fewer decorations and lower animation frequency.
- **Distant:** combined terrain and roof shapes, prominent landmarks and no individual residents drawn.
- **Horizon:** silhouette and color only. Use different thresholds for entering and leaving each level to prevent flicker.

**Check:** Fly quickly toward a distant island, reverse course, return home and immediately place a house. Watch for missing terrain, sudden pauses, visible jumps in detail or incorrect placement.

## Milestone 3: tune WebGL and mobile quality

- [ ] Compile essential shaders first and reuse programs. When supported, use `KHR_parallel_shader_compile` to check completion before querying program status or logs. Defer rare variants.
- [ ] Spread geometry uploads across frames. Reuse buffers, rebuild only changed regions and batch compatible geometry by island. Test instancing for repeated vegetation and rocks.
- [ ] Keep text and controls sharp while adjusting the 3D canvas resolution. At 390 × 844 CSS pixels, reducing the internal pixel ratio from 3 to 1.5 cuts the rendered pixel count from 2.96 million to 0.74 million, a 75% reduction.
- [ ] Use sustained frame times to select a quality profile. Reduce resolution when pixel rendering is expensive; reduce generation or simulation work when the main thread is busy. Lower quality gradually and require a longer stable period before raising it again.

Suggested starting profiles:

- **Ultra:** near-native resolution, extended detail distance and full animation on capable laptops.
- **High:** internal pixel ratio capped at 1.5, detailed nearby buildings and simplified distant water effects.
- **Balanced:** cap at 1.25, fewer decorations and earlier transitions to simplified islands.
- **Performance:** cap at 1.0, simpler lighting and water, fewer particles and a 30 FPS target.

**Check:** Test on real phones for 15–30 minutes. Compare frame times at the beginning and end, inspect fine outlines and check touch response after switching apps and returning.

## Milestone 4: improve repeat visits and large empires

- [ ] Benchmark reading deterministic terrain, navigation data and simplified meshes from IndexedDB against regenerating them. Cache only data that is faster to restore. Key entries by seed, region, generator version and relevant settings.
- [ ] Keep replaceable cache entries separate from player saves. Limit cache size, evict unused regions and regenerate safely if storage is unavailable or cleared.
- [ ] Simulate the active island in detail. Update nearby islands less often and use elapsed-time calculations for distant production where the rules allow it. Preserve income, inventory and mission outcomes across camera changes.

**Check:** Reload a populated save with and without the generated cache. Compare buildings, resources and mission progress. Repeat a fixed period of production with the camera at home and away.

## Device and regression checklist

Test an M1 MacBook Air and a recent Mac in Safari and Chrome, an integrated-graphics laptop, an iPhone 13 and a recent iPhone Pro in Safari, and mid-range and flagship Android phones in Chrome.

- [ ] Run at least five cold and five cached starts per device and mode. Record the browser, build, viewport, network conditions, median and slowest result. Keep seed 7 and a populated late-game save as repeatable cases.
- [ ] Measure first visible world, first responsive action, worst startup task, JavaScript transfers, memory where available, and median and 95th-percentile frame times. A 60 FPS frame has 16.7 ms; a 30 FPS frame has 33.3 ms.
- [ ] Repeat the flight-to-home transition, continuous zooming, rapid construction, orchard planting, background/resume and sustained play. Record stalls, unexpected reloads and visual regressions.
- [ ] Compare each milestone with the same baseline before taking on the next optimization. Prioritize the change that most improves the first responsive action on the slowest supported phone.
