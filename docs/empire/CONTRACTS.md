# Empire: contracts between owners

The design is `docs/superpowers/specs/2026-12-09-little-empire-design.md`.
This file says who owns what and exactly where the owners meet. The types
are in `src/empire/api.ts` (frozen). Read both before writing anything.

## 1. Frozen files

| File | What it fixes |
|---|---|
| `src/empire/api.ts` | every type that crosses an owner's border |
| `src/empire/stage.ts` | `empireOf(stage)` and `attachEmpire(stage, empire)` |
| `src/empire/chart.ts` | only its three signatures (`makeChart`, `regionStart`, `regionNatural`); the body is Voyage's |

To change a frozen thing, write `docs/empire/requests/<owner>.md` (what, why,
who else it touches) and carry on behind a local cast. Adding an optional
field or a union member nobody else must handle is allowed without asking.

## 2. Owners, branches, files

Each owner works only in its own worktree,
`/Users/yaoderek/conductor/workspaces/littlecity/prague/.context/wt-empire-<owner>`,
on branch `empire/<owner>`, cut from `feat/empire`.

| Owner | Its own files | The only owner who may edit |
|---|---|---|
| ledger | `src/empire/{empire,state,tuning,census,appraise,purse,rank,requests,raids,codec,store,sim}.ts` and their tests | |
| session | `src/empire/session/**` | `src/app/main.ts`, `src/life/signals.ts`, `eslint.config.js`, `package.json` |
| town | `src/life/empire/**`, `src/parts/empire/**`, `src/style/empire.ts` | `src/life/raid/**`, `src/life/town/**`, `src/life/ships/**`, `src/life/mischief/**` |
| interface | `src/ui/empire/**` | every other file in `src/ui/` (except `fly.ts`), `src/app/analytics.ts` |
| jobs | `src/empire/jobs/**` (the frame, fishing, harvest) | `src/life/people/**`, `src/life/boats/**` |
| pieces | everything named cannon or flag: `src/gen/cannon/**`, `src/gen/flag/**`, their rules, parts, behaviours, `src/empire/jobs/cannon.ts` | `src/core/kinds.ts`, `src/core/vocab.ts`, `src/vocab/**`, `src/world/**`, `src/guide/**` |
| seaview | `src/render/sea/**` | everything else in `src/render/` |
| voyage | `src/empire/chart.ts`, `src/empire/ships.ts`, `src/empire/sea/**`, `src/ui/empire/sea/**`, `src/terrain/empire/**`, `src/empire/jobs/helm.ts` | `src/fly/**`, `src/ui/fly.ts`, `src/terrain/**` |

Rules for the shared tree:

- **Nobody edits `src/i18n/locales/*.json`.** Write every line the player
  can read in English through `t()` (`phrase()` in core code), and register
  data tables in `tools/translate/lines.ts` as the languages doc says. The
  orchestrator has every new line translated into all nine languages at each
  gate. (`tools/translate/lines.test.ts` will fail on your branch until
  then: leave it out of your runs.)
- **Blocked on a file that is somebody else's?** Make the smallest change
  that unblocks you, mark it `// EMPIRE-REQUEST(<you>): why`, and list it in
  `docs/empire/requests/<you>.md`. The orchestrator settles it at the merge.
- **Need another owner's real code?** `git merge empire/<owner>` into your
  branch (never rebase, never touch their worktree). Two things land early
  on purpose: `empire/ledger` (commit "Empire: the ledger's first cut") and
  `empire/session` (commit "Empire: the skeleton"). Until they do, code
  against `src/empire/api.ts` with a fake of your own in your tests.
- New life systems, rules, parts, generators and behaviours are found by
  file name (docs/swarm/CONTRACTS.md section 2). Every empire life system
  begins `const empire = empireOf(ctx.stage); if (!empire) return;` so Free
  build, scenarios and the gallery never run it.

## 3. Where owners meet

### 3.1 Ledger → everybody: the `Empire`

`src/empire/empire.ts` exports:

```ts
export function newEmpireState(seed: number, now: number, id: string): EmpireState; // Landing rank, design 6.4
export function createEmpire(opts: { state: EmpireState; chart: Chart }): Empire;
```

`Empire` (api.ts) is the `EmpireStage` the town and the interface use, plus
`tick`, `see`, `bank`, `focus`, `snapshot` for the session. It is pure: no
clock, DOM or storage. Also from the ledger: `src/empire/store.ts`
`openEmpireStore(): Promise<EmpireStore>`; `src/empire/codec.ts`
`saveWorld(world): SavedWorld` and `loadWorld(saved): World`;
`src/empire/census.ts` `stockOf(piece): StockId | null` and
`census(world): StockCount`; `src/empire/tuning.ts`, every number of the
design in one place (others import numbers from it, never copy them).

The ledger gets a region's natural stock from `regionNatural(chart, id)`.

### 3.2 Session → everybody: the running empire

`src/empire/session/index.ts` exports `createEmpireSession(host)`, called by
`main.ts` when the mode is Empire. It returns:

```ts
export interface EmpireSession {
  readonly empire: Empire;
  /** Moves the focus to another region now. False while empire.mayLeave() is false. */
  focus(id: RegionId): boolean;
  /** Sea position ⇄ render space (columns from the focus region's corner). */
  toRender(p: SeaPos): [x: number, z: number];
  toSea(x: number, z: number): SeaPos;
  /** Any region as it now stands: the player's, or as the chart makes it. Plans are null until worked out. */
  region(id: RegionId): { world: World; terrain: Terrain; plans: { shape: ShapePlan; dressing: DressingPlan } | null };
  /** Runs once a frame before life: `dt` the town's clamped step, `real` wall seconds. Returns the unsubscribe. */
  onFrame(fn: (dt: number, real: number) => void): () => void;
  /** The builder's camera is the player's again, or held by somebody (a job, the helm, a glide). */
  holdCamera(by: string | null): void;
  save(): void;
}
```

The session also:

- attaches the empire to the view's stage (`attachEmpire`), and hands it to
  the interface as `InterfaceHost.empire?: EmpireStage` and
  `InterfaceHost.session?: EmpireSession` (the interface owner adds the two
  optional fields; absent in Free build);
- starts the town's clock from `state.calendar` and keeps the calendar;
- calls `empire.see()` after the focus region opens, after every edit and at
  every dressing; `empire.tick()` every frame; `bank()` and the store on
  every change (500 ms later) and when the page hides;
- clears the game's undo history on the empire's `history` event;
- opens `view.sea` when the view has one, feeds it `setRegions` (plans
  worked out one region a frame, nearest first) and `setInked`, and moves the
  focus when the camera's target, the eye or the helm crosses a channel;
- exposes `window.__lc.empire` (the `Empire`) and `window.__lc.session`.

Addresses (all behind the mode; Free build never reads them):

| Address | Does |
|---|---|
| `?empire=1` | opens the saved empire, or starts one |
| `?empire=new&seed=7` | a fresh empire from that seed, kept in memory only (tests, pictures) |
| `&rank=3&coins=5000&stock=99&play=3600` | with `empire=new`: starts at that rank with its gifts landed, that many coins, that many of every stock, that much play time behind it |
| `&raid=now` | with `empire=new`: a raid is due at once |

### 3.3 Interface ↔ gate

Every edit of the player's hand already runs inside `collector.hand()` in
`src/ui/interface.ts`. In Empire the interface first calls
`empire.gate.allows(edits)`, applies the edits it returns, and on a refusal
shows it on the tray (design 6.1): no message box. Tray buttons show
`gate.left(stockOf(piece))`; a button is on the tray only when
`gate.known(stock)`; the price tag uses `gate.price` and `gate.buy`. The
Mischief drawer becomes Powers from `gate.power(id)`, and each use calls
`gate.spend(id)` first.

### 3.4 Town ↔ empire

Life systems under `src/life/empire/` read `empireOf(ctx.stage)`. They draw
and make tappable: purses (`purses()`, `collect()`), hands-wanted signs
(`earners()` unstaffed), request residents (`requests()`), the gift ship
(`rank` event, then `giftLanded`), sacks (`raid.take`, `raid.recovered`,
`raid.lost`), the tax collector. Tapping things in the town: the town owner
exports `src/life/empire/taps.ts` `tapAt(stage, ray): boolean`, which the
interface calls before its own handling of a click with no tool held.

The raid system (`src/life/raid/`) in Empire: never starts by its own timer;
starts when `raid.due()` and its own rules allow, with `raid.begun()`'s
terms (hull, warning, limit); looters call `raid.take()`; it reports
`recovered`, `lost`, `ended`. The shipyard chain in Empire builds only what
`keel(yard)` says, at its `progress`, and ends with `launched()` instead of
sailing the ship off the map. Market talk calls `sale(key)`.

### 3.5 Jobs

`src/empire/jobs/frame.ts` exports
`createJobFrame(host: { view: TownView; session: EmpireSession; parent: HTMLElement }): JobFrame`
with `register(job)`, `start(id, target): boolean`, `readonly active: JobId | null`.
The frame owns the eye (`view.setEyeCamera`), hides the tray (the interface
gives it `InterfaceHost.session.holdCamera` and a `hud.hide(on)`), shows
Leave, and builds `JobInput` from keys, mouse and touch. Fishing and harvest
are the jobs owner's; `cannon.ts` is the pieces owner's and `helm.ts` the
voyage owner's, each a `Job` registered with the same frame. The jobs owner
also draws the hand button over a resident whose errand has a job, and
starts the job from it.

### 3.6 The sea in the view

`TownView.sea?: SeaView` (api.ts), implemented in `src/render/sea/`.
Everything the view is told is in render space. The view decides each other
region's detail within the budgets of design 9.5. Until `open()` is called
the view is byte for byte today's. The seaview owner also provides
`tools/` pictures of a hand-made sea (`npm run shots -- 'empire/**'` with
scenarios that call `view.sea` through a `sea` field the owner adds to the
scenario definition).

### 3.7 Voyage

`makeChart`, `regionStart`, `regionNatural` (pure). `src/empire/sea/`:
the player's ships as `Vessel`s each frame (`session.onFrame`), the helm
(a `Job`), landfall, planting the Flag (the gate asks the empire, which
knows `flagshipHere` from `see()`), inking, trading ships' voyages (the
sums are `src/empire/ships.ts`, pure, ticked by the ledger through
`createEmpire`'s `tick`: export `advanceShips(state, chart, now)` for it),
floating things, the wheel and Land buttons (`src/ui/empire/sea/`), fly
mode's box in Empire.

## 4. Conventions

- Clock time is ms (`Date.now()`), read only by the session and passed in.
  Play time and the calendar are seconds. All chance is `rand(seed, …)`.
- A cell key, a column index and a heading mean what they mean in
  `@/core/grid` and `CameraPose.yaw`. Sea positions are columns; a region's
  corner is `(gx * 48, gz * 48)`.
- Channels: columns with `x < 3`, `x > 44`, `z < 3` or `z > 44` of a region.
- Nothing in Empire writes `little-city.town.*`, `little-city.towns.v1`,
  `lc:almanac.built`, or opens the `little-city` database for upgrade.
- Cannon and Flag are `empireOnly` kinds: never on Free build's tray, never
  given to `encodeTown`.
- Analytics: `track('empire_…')` as listed in design section 12; add the
  event to the list at the top of `src/app/analytics.ts` (interface owner
  keeps that list; others call `track`).
