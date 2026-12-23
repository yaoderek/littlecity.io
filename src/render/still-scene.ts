import * as THREE from 'three';

/**
 * (Platform 31) A scene whose own matrix never moves (nothing in the view moves an Object3D: things move by their
 * slots, src/render/slots.ts), nor any child's: every mesh put in one stands at the world's own origin. three then neither
 * works out the children's world matrices on every render call nor (Platform 33) walks all of them to ask.
 */
export function stillScene(): THREE.Scene {
  const s = new THREE.Scene();
  s.matrixAutoUpdate = false;
  s.matrixWorldAutoUpdate = false;
  return s;
}
