// Whether she is off her deck, at the glider (Fighting 41): nobody is at the helm then, so her crew sails and fights her
// ship on as when she leaves it (the fleet's rules). Owner: Fighting.
const up = new WeakSet<object>(), away = new WeakSet<object>();
export const aloft = (empire: object): boolean => up.has(empire);
export function setAloft(empire: object, on: boolean): void {
  if (on) up.add(empire);
  else up.delete(empire);
}
/** (Fighting 44) Her eye is with something she flies, the glider, a rocket or the missile: her own ship's end does not darken it. */
export const eyeAway = (empire: object): boolean => away.has(empire);
export function setEyeAway(empire: object, on: boolean): void {
  if (on) away.add(empire);
  else away.delete(empire);
}
