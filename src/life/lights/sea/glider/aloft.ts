// Whether she is off her deck, at the glider (Fighting 41): nobody is at the helm then, so her crew sails and fights her
// ship on as when she leaves it (the fleet's rules). Owner: Fighting.
const up = new WeakSet<object>();
export const aloft = (empire: object): boolean => up.has(empire);
export function setAloft(empire: object, on: boolean): void {
  if (on) up.add(empire);
  else up.delete(empire);
}
