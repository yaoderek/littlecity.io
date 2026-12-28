# Flight 01: real planes

You are Flight 01 in the studio that builds Little Empire, the Empire mode of Little City, directed by me for Derek, who playtests it. Read first: docs/studio/STUDIO.md, docs/studio/areas/fighting/orders/41-fly-something-early.md, 44-the-firecracker.md, src/life/lights/sea/glider/, src/life/lights/sea/missile/ (pilot.ts is the shared pilot), src/fly/ (the free camera flight, key F), src/life/lights/ruins and the shipyard (how a yard on plaza is built and opened: src/ui/lights/boatyard, src/ui/lights/shipyard.ts, src/empire/lights/sea/yard.ts), src/life/lights/wonders/falling (how towers break).

Rules of the house: Empire only, the Free game's behaviour and digest must not change; work on your own branch, base site/fix/next-orders, merge it in before each push, push only your branch, no attribution lines in commits. Checks only through tools/check.sh on GitHub, once per finished piece; locally only typecheck and the few tests of what you touched. Headless browser only through `tools/turn.sh gpu`, one at a time, never a visible window; no sleep loops; no several simulations at once: Derek plays on this Mac and it is short of memory. Player text in nine languages through *.lines.ts, with `tap.` versions for lines that name keys (run src/life/lights/tap-words.test.ts). Few tests: saves, gold, never-lost planes. Old saves always open and lose nothing. You decide the details; look at your own pictures at full size against the game's best models before showing me.

Derek's words: "I think we want to fundamentally rework flying. Let's add a new building called the runway, like a stretch of plaza, similar to how the shipyard is. You need a pretty large flat area. You build a runway and then you can build various planes. Gliders shouldn't be attached to a boat, I don't think that's the right mechanic. A new class of airplanes: maybe a glider, a biplane, a blimp. Blimps would have longer life; you should have a timer on all of them, how long you have left to fly. I don't like the current wind effect of gliders, it looks really bad, but maybe a sky type of mechanic where you go into a cloud and it boosts you up. Have a little flying tutorial the first time you fly. Overall flying is pretty fun, I like it a lot. Make it more obvious when you're getting shot at: target lines or laser lines that show when the cannons are about to shoot you in the air, just like you have on the ship. Just some basic planes, nothing crazy right now. I think we could remove flying mode because it's kind of bad, and replace it with real flying mode. The ship that could launch the airplane: aircraft carriers, yeah, you should do that. The plane crash could be better: explode into a fireball, which is good, but also break into pieces just like the tower; when shot in mid-air it could explode or break into pieces, the plane itself disintegrating."

The order, "Flight 01: real planes", in pieces, each pushed when right:
1. The runway: laid and opened the way the shipyard is (a long strip of plaza on flat land, plain about the size it needs, and the building bar shows her where it fits), with a hangar, a windsock, lamps along it by night. Its card builds the planes, in the shipyard card's own style and size.
2. Three planes, drawn in the game's inked, chunky hand: the glider (cheap, silent, nimble, short), the biplane (engine, fast, guns that fire ahead with a click and a few bombs), the blimp (slow, long in the air, carries many bombs, a big target). They take off from the runway with a real run-up and climb, and land there again; a plane stands on the strip when not flying. Same keys as the missile's pilot (WASD, click), which Derek loves: the missile and the firework rockets stay exactly as they are, launched from ships. Which key drops bombs on a plane with guns is yours; every action has a key.
3. A timer on all of them, as clear as the missile's: time left to fly. At zero the engine coughs and she glides down, she isn't simply taken away. Landing refills it. A plane lost comes back after a wait or for a modest price: propose.
4. Clouds lift: flying into one lifts her and gives back some time and speed, the cloud swelling round her as it does for the missile; it must be plain at a glance which clouds help. The pale curls of warm air are deleted, code and all.
5. The first flight teaches: a few short steps in the air (up, turn, a cloud, drop one on a raft, land), never again after, and it can be left at any time.
6. Being shot at: each gun that aims at her shows a line from its muzzle to where its shot will pass, thin and then bright in the last half second, in the same red language as the rings at sea; turning away in time must work. The missile, the glider and the rockets get it too if it suits them.
7. The end of a plane: hit in the air it comes apart by its own parts (wing, tail, propeller, canvas burning) and what is left falls with smoke; into ground, water or a wall: fireball and pieces that tumble, as the towers do. A light hit costs a piece, not the plane.
8. The free camera flight (F) leaves Empire once the runway works: F at the runway takes the plane. Say what else used it.
9. Last, the aircraft carrier: a large late ship from the shipyard with a flat deck, planes parked on it, launched and landed at sea wherever the fleet is. Look 08 (thimphu) draws new enemy ships at present: share their parts.
The glider leaves ships and the ship's shop: a player who has bought it keeps it and finds it on the runway; if she has no runway, tell her once, and give her the runway's price back or the runway cheap: propose. What a flight is for beyond bombs: from the air she sees far, so what she flies over is inked on the map (discovery gold still needs a ship). When it comes: glider within the first hour or so, biplane mid-game, blimp after, carrier late; fit prices to the economy as it stands and give me the table.
Performance is Derek's chief complaint today: nothing made at take-off or at a crash that could be made before, no frame over 33 ms, phones included.

First send me: a sheet with the runway and the three planes, day and night, beside the shipyard and a frigate; then go on with 1 to 3 and push as soon as one can take off, fly and land. A prepared scene for each piece (ready=runway, plane-biplane and so on).

## Result

### Pieces 1 to 3: the runway, the three planes, the clock (Flight 01, 2026-12-27)

- **Runway.** In Buildings once her first ship is launched; 900 gold, each further one half as dear again. 3 x 12 squares, any of the
  four ways (R). Counted before its rules were written: 60 landings of each start shape 15, 7, 3, 2 and 1 with 0, 80, 160 and 260
  squares of town packed round the fire; 25 landings of shapes 15 and 1 with up to 200 single squares strewn within 16 columns; the
  scenes golden-town and town-siege on four seeds each; the old save `before-ridges`. It fits on every one (fewest places: 14, a start
  of shape 1, 2 or 3 with 260 squares built). So it is not shortened, and the ground is not smoothed.
- **Card.** The shipyard's tiles. Build once, then Fly (F while the card is open). A plane away says the seconds left, "Now" for gold.
- **Flying.** WASD or the mouse as the missile. Click: a bomb; the biplane's click is her guns (held). Space: a bomb, on all three.
  Shift: the biplane's push. Low over the strip she lands by herself. Escape: called home.
- **Never lost** (proposal, in the code):

| Plane | Gold | Blocks | In the air | Bombs | Hits | Fetched | Built anew | At once |
|---|---|---|---|---|---|---|---|---|
| Glider | 600 | 12 | 45 s | 3 | 2 | 12 s | 45 s | 30 |
| Biplane | 9,000 | 180 | 75 s | 4, guns | 3 | 15 s | 90 s | 450 |
| Blimp | 28,000 | 520 | 150 s | 12 | 6 | 20 s | 150 s | 1,400 |

- **Fixed on the way:** any building laid whole over a tree was refused with "No Blocks left" (`ledger.ts` `allows`).
- **Scenes:** `runway`, `plane-glider`, `plane-biplane`, `plane-blimp`.

### Pieces 4 to 8: clouds, the first flight, the guns' lines, her end, F (Flight 01, 2026-12-27)

- **The glider has left the ship and the Shop.** One bought there stands on the runway. No runway yet: she is told once and given one to
  lay for nothing. The warm air, its folder (`sea/glider/`) and its scenes are deleted; the bombs' reckoning moved to `sky/bombs.ts`.
- **Clouds.** The gold-bellied ones lift her: up about 5, some speed, and 12 / 15 / 25 s back (glider, biplane, blimp), to one and a half
  times a full clock at most. One is spent for 22 s and grows back in 5. One always stands off the strip's end.
- **The first flight** teaches in five steps, each done by doing it: climb, turn, cloud, bomb the raft, land. Skip (X, or the button)
  or landing ends it for good.
- **The guns' lines.** Red, from the muzzle through where the shot passes her, for 1.35 s; thin, then broad and beating in the last half
  second; five at most. It is laid when the gun aims, so a turn after that is a miss.
- **Not for the missile and the rockets:** they are to stay as they are, and are past a gun before 1.35 s are up.
- **Her end.** A light hit tears a piece off. The last brings her down spinning, with smoke and flame, her own parts flying off; ground,
  water or wall: a fireball. The eye draws back, and stops before a wall.
- **F** at the town flies the plane chosen, or opens the runway's card if she has none; no runway: nothing. The menu's Fly does the
  same, and is there only with a runway. The free camera flight was also used by the Free game (keeps it), the top bar and a
  phone's corner (gone from Empire), the scene `fly-clouds` and the picture tools (through `ui.fly`, still work). At the helm F is as it was.
- **Map.** The runway is on it with its name, and a pin points home in flight. What she flies over is opened as it is by sailing, 44
  columns round, half the missile's; an area's gold still needs a ship.
- **Phones.** One round bomb button with the number left; the clock and the lesson's line fit at 844 x 390.
- **Frames** (1440 x 900, headless, no other browser of ours running unless said; `slow-frames.mjs plane`, new): median 17 ms. Blimp
  flight: none over 33 (it was 83). Biplane: one of 50 in 2,317. Blimp shot down: four runs, worst 33, 33, 50, 67, and another browser
  was running. Phone size (blimp, night): one of 117 as she left the ground, not explained. The small burst's shaders for the town
  are now built ahead, not on her return.
- **Scenes:** `plane-glider` (the first flight), `plane-guns` (three grey frigates), `runway`, `plane-biplane`, `plane-blimp`.
- **Not ours:** `sea/race/long.test.ts` ("sailed roughly") fails on this Mac at 400805d2f too, and passes on GitHub.

### Piece 9: the aircraft carrier (Flight 01, 2026-12-28)

- **The ship.** Look 08's drawing (`src/parts/actors/ships/carrier/`), hers at 0.8 of it: 18.4 long, 4.4 wide, the ironclad about 13. From
  the shipyard, last of its ships; her own picture in the shop. She goes down the ways as the ironclad does, with steam and no salute.
- **Price** (proposal, in the code):

| Ship | Unlock | Build | Blocks | Hull | Guns | Speed |
|---|---|---|---|---|---|---|
| Ironclad (as it was) | 60,000 | 20,000 | 1,200 | 30 | 16 | 2.2 |
| Aircraft carrier | 90,000 | 30,000 | 1,600 | 36 | 2 | 2.1 |

- **Flying from her.** At her helm a button for each plane she has: J glider, K biplane, L blimp, with the seconds of its return as a ring.
  The planes stand on the deck, the blimp at the mast. The eye goes over from the helm to the plane, never by way of the town. Low
  over the deck lands; Escape, or the end of the flight, is her helm again. She glides to a stop meanwhile. Planes are still built at
  the runway. Her first flight's lesson is only given at the runway.
- **She is lost while a plane is up:** nothing to land on, so the plane comes down as anywhere else, and is fetched or built anew.
- **On the slip** she is longer than it: ships at anchor in her way move off while she is built and launched.
- **Jobs.** `frame.swap` (one job straight to another) and a job's `then` (where it goes back to) are new, for any job.
- **The smoke** of a plane hit or falling is the blasts' billows, in the small blast's own room (`trailPuff`), so nothing is made for it.
- **The phone's slow frame at take-off** (117 ms): the view's change to the plane and the first far thing made for it (a longship, 16 ms)
  fell in one frame. Things made in turn on a phone (`life/lights/late.ts`, Platform's) now wait 0.9 s after the view comes to an eye.
- **Agreed with Look 10:** her size (0.8 of the drawing), a level deck, the parking places; the lift is drawn only.
- **Fixed on the way:** the last ship, sunk at the helm, lay afloat while the view went dark; now it goes down in its three seconds, any kind.
- **Scenes:** `carrier-deck`, `carrier-building`, `carrier-sinks`.
- **Approved by the director (2026-12-28), merged for v186:** the ship as drawn, and the prices as proposed.
- **How long she sinks** is her own: `down: 6` in `boats/carrier.ts` (left out: 3 s, as every ship), read by `downOf(kind)` in
  `duel.rules.ts`; every share, the fade and the loss follow it. Keep it under `DUEL.kept` (8). The sinking itself is Look 10's to draw.

#### Timings and suspects, for Platform 36

Headless on the Mac with other browsers running, so read them as rough, not as a phone's own.

| Seen | Worst frame | What is known |
|---|---|---|
| Phone, take-off, before | 117 ms | the change of view and the first far thing made (a longship, 16 ms of it) fell in one frame |
| Phone, take-off, now (blimp, 3 runs) | 100, 50, 50 ms | our own work round that frame was 15-21 ms; the rest is not explained |
| Phone, 4-5 s into the flight | 33-67 ms | the reef's look being made, 30-44 ms by itself: `reef.show.ts`. Not touched |
| Desktop slowed 4 times, about 7 s after a crash | 133 ms | mostly the interface coming back; suspect: `finds.ts` pins measure themselves (`sizeOf`). One run |
| Look 10's, slowed 4 times, a few seconds after a blast | 130 ms | seen once by them; none came from the blast in my one run, which does not rule it out |

- `src/life/lights/late.ts` is Platform's and was changed here: `SETTLES = 900` ms, no far thing made on a phone in the first moment
  after the view comes to an eye. It moves that work later, it does not make it smaller.
- Worth trying first: make the reef's look in parts or before the flight; measure the take-off again with nothing else running.
