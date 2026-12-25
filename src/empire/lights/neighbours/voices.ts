// How a town talks (Neighbours 10): one of six temperaments, picked by its name, so Haverstock always speaks alike, in every
// world and every save. Pure. Owner: Neighbours. The lines: src/life/lights/towns/voices/voices.lines.ts.

export const VOICES = ['gruff', 'chatty', 'nervous', 'proud', 'dry', 'sweet'] as const;
export type Voice = (typeof VOICES)[number];
/** What a town has words of its own for. */
export type Moment = 'wary' | 'neutral' | 'friendly' | 'wants' | 'terms' | 'redSails' | 'first' | 'again' | 'sorry' | 'thanks' | 'quits' | 'more';

export function voiceOf(name: string): Voice {
  let h = 2166136261;
  for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 16777619) >>> 0;
  return VOICES[(h >>> 8) % VOICES.length]!;
}

/** The key of what a town of this name says at this moment. */
export const voiceKey = (name: string, moment: Moment): `voices.${Voice}.${Moment}` => `voices.${voiceOf(name)}.${moment}`;
