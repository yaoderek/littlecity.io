# 06b4 the town scene true, and the Flag's last touches            (card, by eye)
Model: Fable   Branch: studio/home/06b4-the-town-scene-true   From: lights/main with 06b3 merged
Starts: after 06b3. Beside no other Home order. Browser: yes. About 50 turns: stop at 60, Result written.

## What the player gets
A town about to raise its Flag opens on the true next thing, and nothing else is on the screen while her
town gathers.

## Done when
Seen in the built game at 1440 × 900, pictures opened, in `.context/home-06b4/`. In this order.
1. **`ready=town` has its past behind it**: the scene does the first sale, the first chain and a wish
   through the rules, so no chapter 2 note replays and the card reads the true next thing from the first
   second; on seed 12 its orchard and field stand and the Flag is offered (`town.test.ts`). `town-7.png`,
   `town-12.png`, each at 2 s.
2. **The first minute's card** in `ready=first-sale` names one next thing, not "7 more people, and raise
   the flag". `first-sale-card.png`.
3. **The Flag's last touches**: a soft cream plate behind the name; the "Mend her" pill and the ripe
   bubbles gone from the tap that plants the Flag until the banner is up; the console readout in
   `flag.system.ts` removed. `flag-name-plate.png` on seeds 7 and 1.
4. `ready=chains` opens with its wishes in view. `chains-wishes.png`.
5. Targeted tests, `src/ui/lights/lights.e2e.test.ts` once, typecheck and eslint on your files, the Free
   build line unchanged.

## Yours to touch
`src/ui/lights/guide/**`, `src/ui/lights/{wanted,flag-moment,index,count}.ts` and their css,
`src/life/lights/flag.system.ts`, `src/life/lights/home/scenes/**` (not the sweep), the `town` and
`chains` scenes in `src/app/lights-ready.ts`.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/home.md` (top). The Results and Director's notes of 06b2
and 06b3.

## Not in this order
The moment's view (it stays). Rules. Goods at a glance (06c).

## Result   (the builder fills this in, then stops)
