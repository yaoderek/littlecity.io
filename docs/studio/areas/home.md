# Home

Landfall, the fire, settlers, jobs by hand, work and chains, happiness, the town's days and nights. The
second area to open. This top section is what every Home agent reads; keep it under 60 lines.

## Direction (Derek's words; newest first)

- 2026-12-13, the campaign's opening: "Welcome to Empire mode… you start on a boat and maybe it's stormy
  and lightning and your boat crash-lands onto this island." Then "you have some blocks… a couple people…
  I actually don't even need to introduce gold first": blocks first, "then once you start making [things]
  you can start making money, and introducing new concepts."
- 2026-12-13, the early game: "You realise if I do the combinations I can make the different buildings…
  you'll read the almanac to think of new things to build, and in turn that'll create new resources: for
  example building orchards will give you apples, or something you can trade with the traders, or it'll
  increase your happiness." "Right now there's not enough productive buildings, to be honest."
- 2026-12-13, new islands: "You start building bridges across the water to move people over, because if
  you built a house on the other island, people only start from your initial settlement: they have to be
  able to walk over, or you have to boat them over to your new settlement."
- 2026-12-13, the mini-games: "The fishing and the felling are kind of ass to play right now. I would not
  be opposed to just deleting these from the game. First-person tree felling is so [bad], first-person
  fishing is kind of mid… third person everything is better." Director's call: both are removed in the
  core; whether a fishing job returns in the town's view is the lead's to decide.
- 2026-12-13: on the early game he will give "vague directions… here's how things should kind of work,
  here's a couple examples", and "there needs to be a lot of things like this". None given yet for Home
  beyond what is below: ask him for a paragraph, or draft one from this and show him.
- 2026-12-11, after a fresh start: "I don't even understand how to start playing the game, it's not
  intuitive… even I know there's a progression but it's confusing and hard to understand." The guide came
  from this.
- 2026-12-09: "Placing down a house immediately sets it to night time, which is wrong. You should have
  day-night cycles plus seasonal cycles that just go through, plus random weather."
- 2026-12-09: "It's low-key annoying to watch the coin pop up all the time for the windmills. That should
  just be passive income. You should only see the coin pop up on one-time things that don't always happen."
- 2026-12-09: bubbles one size, one colour, their own pop. People must never pass through the ground.
- 2026-12-09, the loop he called good: start on a small patch with a handful of blocks; discovery is
  progress; people move in and the town earns by itself; "a little too many blocks to start. You should
  really have to try to progress"; plain collect-and-build is "mad boring", he wants little things to do by
  hand; no "billion timers like Hay Day"; the goal is "this thriving, thriving city, almost like Factorio.
  Factorio without the factories."

The previous director's reading: what he wants from Home is a town that is visibly alive and at work, where
his own hands matter early and the town takes over later, and where there is always one clear next thing.

## The core (a proposal for the Survey to test and rewrite)

The first evening, landfall to the flag, played by someone who has never seen the game, with the guide,
with no dead minute and no moment of "what now?". Then the same test for the town at work (chapter 5): the
player can see where goods come from and go, and what one more building would change. To settle in the core:

- The guide followed end to end by the builder in a browser, and its quiet stretches at dusk and the first night filled.
- The opening as Derek described it (a storm, the wreck), and ideas taught one at a time: blocks, then gold.
- First-person felling and fishing removed. Jobs by hand are played in the town's view or not at all.
- More productive buildings, each making a good that is carried, traded or enjoyed (orchard and apples).
- Layout that matters: the first play-through found that it does not, and that one free green solves happiness.
- What there is to buy and want after the flag.

## Slots (for the core to define)

- **A job by hand**: started from someone doing that work; short; pays at once; never needed.
- **A visitor or event in the town**: arrives, is seen, offers something, leaves. The trader is the model.
- **A work chain**: a producer, what it needs carried to it, what it makes.
- **A quiet moment**: something the town does at a time of day that pays nothing and is worth watching.

## What exists

- `src/life/lights/`: `landfall`, `settlers`, `doorlight`, `flag`, `mood`, `ripe` (bubbles), `gold`,
  `discovery` systems; `work/` (carrying, handcarts, the woodcutter), `shore/`, `pieces/`.
- Rules: blocks, gold per second, happiness, discovery, chains, staff, the sky, time away
  (`src/empire/lights/{blocks,gold,happiness,discover,chains,staff,sky,away}.ts`).
- The guide: `src/ui/lights/guide/` (steps as data, one note and one pointer at a time).
- Scenes: `ready=night`, `town`, `flag`, `away`, `chains`, `works`.
- Ideas already written and ranked: `docs/lights/discovery-a.md` (14 proposals; built: Build up the fire,
  Hands wanted, Big days pay, Keep the fire in, Swelling bubbles, Show them once. Not built: Sacks at the
  door, The tide gives back, The morning boat, Timber!, The net).

## Known faults

- Planting the Flag on the guide's marked square failed once in `ready=town`; cause unknown.
- Most guide steps after the first were never seen in a browser. No guided run has reached the flag.
- Chapter 5 has never been played in sequence by anyone.
- Words on the town with no paper behind them; Esc closing a card also throws the view home.

## Share of the campaign

About three hours of play: the first evening, then the town at work alongside the near sea.

---

## Log

- 2026-12-13: brief written from the first build's notes. No survey yet.
