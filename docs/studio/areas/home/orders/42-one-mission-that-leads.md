# Home 42: one mission that leads, and the frame round the picture

Derek, 2026-12-27: "maybe you have a currently selected mission... make it obvious what the reward of such a mission is, maybe a question mark or some special item... an idea of what to do and where to do it"; "make the icons in the top right layout feel more intuitive, right now they look haphazard and svg-drawn".

Agreed: she picks one mission, it shows its reward first, then one pin to where she goes next; the Almanac only teaches how to build.

## The missions
- One list in town and at the helm (`src/life/lights/frame/mission-card.ts`): each row leads with its reward (gold, an item's picture, or "?").
- The picked one is saved (`missions.rules.ts`), stands large: what to do now, where, how far, step of how many. The rest fold under it. Nothing picked: no pin.
- One pin, the picked one's current step, on the water, both maps and in town. A cargo's pin is the merchant, then the port. Never the middle of a storm or whirlpool.
- Only what her ships can do. Done: struck through, the reward flies from the row. Ended otherwise: why, in a few words.

## The frame
One column at the top right, 264 px, the same in town and at the helm: what she has; places to go (Book, Fleet, Map, Home); Missions. Undo, redo and turn stand on the building bar. The menu is alone at the top left and takes flying and "north up". Pictures: `node tools/ui-icons/icons.mjs`, painted by the ships' painter into `public/ui`.
On a phone at the helm the chart keeps its corner, two pictures under it, the mission one line beside the ×.

## Cargo pay
By the minutes there (one way, and one to load) times a rate for its water: 130, 180, 360, 600, 1,200 gold a minute; a quarter more within 75 to 150 columns of a fort that still fights.
