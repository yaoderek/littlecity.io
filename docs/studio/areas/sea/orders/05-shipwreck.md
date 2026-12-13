# 05 shipwreck: the small voyage home                                            (core)
Model: Fable   Branch: studio/sea/05-shipwreck   From: lights/main once 04 has merged
Starts: after 04 (it uses the acts). May run beside 06. Browser: yes.

## What the player gets
Push too far into the dark and she founders, and that is a story the player steers: the crew take to the
dinghy and row for the nearest light with a hand lantern. The hull waits where she sank with everything
aboard; any boat can raise her and tow her home.

## Done when
The shell passes `wrecks: true`. Seen in the built game, pictures in `.context/sea-05/`:
- **She founders.** At 8 columns past her lamp's end a sea comes over the bow, she heels, the mast goes,
  she settles to the gunwales: about four seconds, in view, no cut and no black. The crew are seen into the
  dinghy she has carried on deck since she was mended. New scene `ready=founder` (the first boat two
  columns short of it, bow outward: three seconds of W does it): `05-going.png`.
- **The dinghy is the player's at once.** The view eases to it and W, A and D steer it. A hand lantern: a
  small warm ring. The nearest light's glow stands on the horizon (order 03's shapes) so there is a thing
  to steer for, and she runs faster toward it (02's rule). She cannot sink and cannot stick. `05-dinghy.png`.
- **Home.** At a lit pier or lit beach the crew step ashore and a settler comes down with a lantern. One
  line, once in a save: "She lies where she sank. Any boat can raise her." The map shows her hull with its
  own mark. `05-ashore.png`.
- **The hull.** Where she sank: her mast top and pennant above the water, gulls on it. In reach she wears
  the ring and "Raise her · 40 gold" (a quarter of her kind's price; with gold short the word says so and
  she waits for good). Raised, she comes up awash and follows in tow. At the home pier or a yard's quay she
  is hauled alongside and is afloat again, kit and hold whole, when the tow arrives: no wait.
  New scene `ready=raise` (the dinghy lying beside the sunk hull, 300 gold): `05-hull.png`, `05-tow.png`.
- **Never without a boat.** With no other craft afloat the dinghy lies at the home pier with the wheel
  bubble. A ship from a shipyard founders and is raised the same way.
- A test that opens `ready=founder` as the shell does and plays it through: founder, dinghy, home, back
  out, raise, tow, afloat with her kit. A rules test that nothing in the save is lost at any step. Lines
  in nine languages; "dinghy", "founder" and "raise" added to the glossary. Free build's digest unchanged.
- At the helm while she founders, `__lc.costs()`: no frame over 16 ms.

## Yours to touch
`src/life/lights/sea/**` (a new `wreck/` folder and `raise.act.ts`), the dinghy and sunk hull in
`src/parts/lights/finds.ts` or a new part beside it, the map mark in `src/ui/lights/finds.ts`, the shell's
one option (`wrecks: true`) where the voyage is started, Sea's scenes as in order 04, the language files
and the glossary for the new lines.

## Read
`docs/studio/areas/sea.md` (top). Order 02's Result (the foundering rules as built). Order 04's Result
(how an act file is written).

## Not in this order
Anything that wrecks her other than the dark (the squall is 07; guns are Fighting's). Crew lost or hurt:
nobody is. A rescue by another ship sailing itself. Sound.

## Result   (the builder fills this in, then stops)
