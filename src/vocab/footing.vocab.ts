// Over steps in the ground (src/life/people/footing.ts): the poses of somebody hopping a step and climbing
// a ladder, so the people sheet can show them.

import '@/core/vocab';

declare module '@/core/vocab' {
  interface ActorVocab {
    'figure/leap': true;
    'figure/climb': true;
  }
}
