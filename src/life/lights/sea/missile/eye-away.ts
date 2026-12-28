// Whether her eye is with something she flies, a plane, a rocket or the missile (Fighting 44): her own ship's end does not darken
// it, and no film takes the view from her. Owner: Fighting.
const away = new WeakSet<object>();
export const eyeAway = (empire: object): boolean => away.has(empire);
export function setEyeAway(empire: object, on: boolean): void {
  if (on) away.add(empire);
  else away.delete(empire);
}
