import * as THREE from 'three';

/**
 * (Platform 31) A scene whose own matrix never moves (nothing in the view moves an Object3D: things move by their
 * slots, src/render/slots.ts). three then no longer works out every child's world matrix again on every render call
 * (thousands of pools, shown or veiled, in each pass), only those that ask.
 */
export function stillScene(): THREE.Scene {
  const s = new THREE.Scene();
  s.matrixAutoUpdate = false;
  return s;
}
