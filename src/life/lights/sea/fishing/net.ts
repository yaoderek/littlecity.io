// Has she a fishing net? (Life 01) The net is bought and fitted at the ship's equipment shop (Sea 29): until that shop
// answers, every craft has one, so the fishing spots can be fished now. The shop answers with `answerHasNet` (its
// own rule, given once as the Empire boots); `null` gives the question back to this default.
//
// `ship`: the ship at the helm (her id), or null for the first boat (or the dinghy).

let answer: ((ship: number | null) => boolean) | null = null;

export function hasNet(ship: number | null): boolean {
  return answer ? answer(ship) : true;
}

export function answerHasNet(fn: ((ship: number | null) => boolean) | null): void {
  answer = fn;
}
