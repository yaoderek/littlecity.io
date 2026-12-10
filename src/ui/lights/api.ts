// The Empire the interface plays against (docs/lights/CONTRACTS.md, Stage 1). Owner: Interface.
//
// Every file of the interface and the shell imports the Empire from here and nowhere else. Until the Rules
// owner's `src/empire/lights-api.ts` is merged this is the contract's sketch with a small fake behind it
// (./testing/fake.ts); then this file becomes one line, `export * from '@/empire/lights-api'`.

export type { Empire, EmpireEvents, Gathering, Producer, Ripe, SpecialPiece, Want } from './testing/sketch';
export { createEmpire } from './testing/fake';
