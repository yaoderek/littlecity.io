// Wreckers' Rock with their ship beaten: `?empire=new&ready=wreckers-rock-won` (./wreckers-rock.scene.ts says both).
import { defineScene } from '@/app/ready/scene';
import { setUp } from './wreckers-rock.scene';

/** The won scene: their ship struck in the lee, the boat lying off the tower with the gold for it. */
export default defineScene({
  id: 'wreckers-rock-won',
  name: "Wreckers' Rock, their ship beaten",
  sees: "Wreckers' Rock (number 4) with their sloop beaten, struck in the lee to be taken; the false light is out and their huts stand empty. The first boat lies off the tower with 2,000 gold: \"Relight Wreckers' Rock · 1,200 gold\". Relit, their hoard of 1,500 gold comes down from the huts in chests to her deck.",
  from: 'trader',
  make: (kit) => setUp(kit, true)?.look ?? kit.look,
});
