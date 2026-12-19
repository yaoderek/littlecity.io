# Little City · Startup iterations

This is the index of the measure → profile → fix loop: one line per round. Each round's problem, decisions, trade-offs and benchmarks are in its own file under [slices/](slices/).

## Rounds

1. [Round 1 · Wait for the geography worker](slices/startup-r1-geography-wait.md) (`2c80b6e`, kept). The page no longer abandons the chart-geography worker after 4 s and redoes the geography on the main thread. The world stage after the worker drops from about 6 s to 2 s on the VM.

The loop stopped after round 1. On this VM the remaining gap is software-rendering cost (SwiftShader), which a real GPU does not pay. See the [README](README.md) and the [plan status](PLAN.md#status-19-december-2026).

## Overall results

The table gives `action` medians in ms. Seed 7, 1280 × 793, `opening=0`.

- **Machine:** Linux VM, no GPU, `gpu` = SwiftShader.
- **Runs:** RUNS=2, or RUNS=1 at `CPU=4`.
- **Comparability:** these numbers are not comparable with the reference-machine numbers in the README.

| Path | Loop start (`f72a319`) | Now (`2c80b6e`) |
|---|---|---|
| Survey, cold | 144,429 | 149,822 |
| Home, cold | 183,915 | 166,996 |
| Survey, cold, `CPU=4` | 240,312 | 235,362 |
| Home, cold, `CPU=4` | 306,171 | 264,666 |
| Loader gap, worst median | 120,071 | 108,877 |
| Startup JS requests | 46 | 46 |
