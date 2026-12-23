// A prepared scene found by file name (dev only). Owner: Platform.
//
// A file `<name>.scene.ts` anywhere under src/life/lights/** or src/app/ready/** that `export default`s
// `defineScene({...})` is a prepared scene: `?empire=new&ready=<id>` opens it, `?empire=scenes` lists it.
// Nobody edits a list: src/app/lights-ready.ts finds it (loaded only for those two addresses, so Free build
// never loads a scene file).
//
// A scene starts from one of the scenes already listed (`from`: 'night' for the first night, 'town' for a
// chapter 2 town, 'voyage' for chapter 3 with the boat mended at her berth, …) and then sets up its own thing
// the honest way, on the Stage (src/app/lights-ready.ts: the rules' real calls; what is written straight into
// the save is said where it is written). It returns where the camera looks.
//
// A scene file is shell code by its name: it may import what src/app may (eslint.config.js).

import type { Empire } from '@/empire/lights-api';
import type { TownView } from '@/render/api';
import type { Ready, SceneId, Stage } from '../lights-ready';

/** What a scene's `make` is handed. */
export interface SceneKit {
  /** The throwaway empire being made, after `from` has made its scene. */
  st: Stage;
  /** The record's state (`state.voyage` is where the boat lies, …). */
  state: Record<string, unknown>;
  seed: number;
  /** Where the camera looks after `from`. */
  look: Ready['look'];
}

/** The debug handle (`window.__lc`) as a scene's `up` sees it, once the page is up. */
export interface SceneHandle {
  sea: { takeHelm(): boolean; boat(): { x: number; z: number } | null } | null;
  /** (Absent in the tests of scenes that only take the helm.) */
  view?: TownView;
  /** The rules, as the page has them. */
  lights?: Empire | null;
}

export interface FoundSceneDef {
  /** The address's name: `?empire=new&ready=<id>`. Unique among all scenes. */
  id: string;
  /** The list's title. */
  name: string;
  /** What is seen in the first ten seconds (one line, the list's). */
  sees: string;
  /** The listed scene this one starts from. */
  from: SceneId;
  /** Sets up the scene's own thing; returns where the camera looks (the `look` handed in, if unchanged). */
  make(kit: SceneKit): Ready['look'];
  /** Done once in the page, once the camera is on the thing (take the helm, …). */
  up?(lc: SceneHandle): void;
}

export interface FoundScene extends FoundSceneDef {
  readonly $type: 'scene';
}

export function defineScene(s: FoundSceneDef): FoundScene {
  if (!/^[a-z][a-z0-9-]*$/.test(s.id)) throw new Error(`defineScene: '${s.id}' is not a scene name (a-z, 0-9, -)`);
  return Object.freeze({ ...s, $type: 'scene' as const });
}

export function isFoundScene(x: unknown): x is FoundScene {
  return typeof x === 'object' && x !== null && (x as { $type?: unknown }).$type === 'scene';
}
