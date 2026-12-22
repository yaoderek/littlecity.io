# Fighting 26: fights that never happen

Rules: `docs/studio/WAVE-2026-12-22.md`. Port 5426. Branch from `lights/main`.

Four reports, none explained yet. For each: reproduce it, find the root cause, say whether a player meets it in an
ordinary game or only in the prepared scene, fix the cause, and leave one test that fails without the fix. If a report
turns out not to be a bug, say so and show why; do not change behaviour to fit the report.

1. **Raids end the moment they begin.** In `?empire=new&ready=raid` the first raid begins and is over (`repelled: true`)
   in the same tick; `raid-red` showed no raid in 26 s. Seen on `5633da47` too. Start at `raid/raid.system.ts` and
   `raid/ledger.ts`. A raid must be seen coming, land, and be fought.
2. **The duel's sloop never fights.** In `ready=duel` and `duel-two` it ended about 93 columns off and did not fight in
   25 s. Start at `fighting/duel` and `fighting/foes/sloop`, `foes/helmsman.ts`.
3. **A trader stops partway to the first town** on seed 7 (noted by Platform 32).
4. **The first-sale moment can never fire** (noted by Platform 32). See `platform/orders/32-the-test-suite-cut-down.md`.

Then sail five minutes of an ordinary game by script and count what comes to fight her: a foe that is dealt but never
reaches her is the same bug.

Other sessions are at work on the serpent and the health bar (`fighting/bar`, `foes/serpent`), the lighthouses, the phone
layout and performance. Keep your changes small in files they share, and do not retune difficulty: Derek has just set it.
