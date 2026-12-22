// Wreckers' Rock with their ship beaten: `?empire=new&ready=light-duel-won` (./light-duel.scene.ts says both).
import { defineScene } from '@/app/ready/scene';
import { setUp } from './light-duel.scene';

/** The won scene: their ship struck in the lee, the boat lying off the tower. */
export default defineScene({
  id: 'light-duel-won',
  name: "Wreckers' Rock, their ship beaten",
  sees: "Wreckers' Rock (number 4) with their sloop beaten, struck in the lee to be taken; the false light is out and their huts stand empty. The first boat lies off the tower: \"Light it\". Lit, their hoard of 1,500 gold comes down from the huts in chests to her deck.",
  from: 'trader',
  make: (kit) => setUp(kit, true)?.look ?? kit.look,
});
