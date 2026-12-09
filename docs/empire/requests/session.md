# Requests from Session

## To the interface owner

- **`InterfaceHost.empire` and `InterfaceHost.session` are getters** (main.ts `withEmpire`): they
  turn `undefined` when the player leaves Empire for Free build in the same page (My towns, a town
  file, a new island, a Global Village visit). Read them where they are used, not once at start.
  Until your branch declares the two fields, main.ts passes them through `Object.defineProperties`.
- **In Empire the welcome card grows a starter town** ("A marble city is growing") over the home
  region on a first visit. It must not: in Empire the first act is planting the Flag (design 6.4).
  Same for the tutorial hand and "Empty island instead".
- **Time, season and weather controls in Empire** (design 9.4). What I chose, as the least
  invasive: the host's `time` and `seasons` are passed exactly as in Free build (the interface is
  made once, and the player may leave Empire in the same page), but in Empire every setter (`hold`,
  `glide`, `scrub`, `holdSeason`, `glideSeason`, `scrubYear`, `holdWeather`) does nothing. Please
  leave the time-of-day, season and weather buttons (and their keys) off the bar while `host.empire`
  is there. The readers (`holding`, `phase`, `year`, `seasonHolding`, `weatherHolding`) stay true.
- **Saving, for your menu and the coin count** (`InterfaceHost.session` is the session's driver, a
  superset of `EmpireSession`; cast to `SessionDriver` from `@/empire/session`):
  - "Save empire to a file": `const { name, blob } = session.file()`, then download it.
  - "Open an empire file": `await session.openFile(text)`: null when it worked (the page then opens
    it), else the reason to show (already through `t()`).
  - `session.readOnly`: the record was written by a newer Little City; say once that it will not
    be saved.
  - `session.away()`: `{ ms, coins }` since the empire was last played (null for a new one), for
    the line under the coin count (design 6.5) and `empire_returned`.
  - The save-failure toast is main.ts's (`onSaveFail`).

## To the ledger owner

- **The calendar.** The session saves `calendar` itself: it overwrites the snapshot's `calendar`
  with play time plus the lead the saved record had (the town's clock runs only while visible, as
  play time does). Please have `tick(now, play)` move `state.calendar` on by the same play delta, so
  anyone reading `state.calendar` between saves (harvest's year) sees it run.
