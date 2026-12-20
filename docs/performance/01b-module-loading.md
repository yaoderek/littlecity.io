# 1B · Load Empire content in batches

**Problem:** Empire awaited every rules, drawing and translation file individually. A bundler split intended to protect Free Build created hundreds of requests in Empire.

**Change:** `src/empire/lights/shared/rule-batch.ts`, `src/life/show-batch.ts` and `src/i18n/line-batch.ts` collect each registry with eager globs inside a lazy entry. The registries still discover files by name. `vite.config.ts` groups small shared modules by their importing entries. The playtest panel import moves behind two animation callbacks. This scheduling does not guarantee the loader is already gone.

**Result:** The first local survey run counted 591 JavaScript resources on the original build. Registry batching alone brought this to 71, still above the 50-request threshold. Grouping shared modules brought the first smoke run to 46. These are resource entries started before loader dismissal, including cached entries; they are not all network transfers.

**Verification:** `npm test -- src/i18n/content.test.ts src/empire/lights/shared/content.test.ts` exercises content discovery. `node tools/startup.mjs` checks the production graph and exercises both Empire routes. The comparison uses the same production build settings for the game entries on each revision, with the new grouping applied only to the candidate.

**Remaining cost:** Most game logic is still needed to construct a valid Empire. The 1 MB compressed budget is separate from the request budget. Hosted cache headers require a hosting change; local Vite cache behavior is not evidence for those headers.
