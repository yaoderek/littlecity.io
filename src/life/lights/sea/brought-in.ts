// (Sea 16b) "Is the wreck being brought in to her pier": her pier stands, she is not mended, and she does not
// lie at it yet (towed round, or about to be). Set in one place only: the sea's frame (./start.ts), cleared
// in its dispose. The guide's mend note reads it (src/ui/lights/guide/boat.ts): "She lies at your pier" is
// said only once she does. Owner: Sea.

let on = false;

/** Her pier stands and she is on her way to it, not lying there yet. */
export function bringingIn(): boolean {
  return on;
}

/** The sea's one call (./start.ts), each frame. */
export function setBringingIn(v: boolean): void {
  on = v;
}
