// `?empire=new&ready=missile-flight` (Fighting 36): the missile just launched, the hands on it already.
import { defineScene, type SceneHandle } from '@/app/ready/scene';
import { submersibleOffIron } from './missile.scene';

/** A click at the helm, as the player's, once the view has come down to her. */
const fire = (lc: SceneHandle, tries = 60): void => {
  const layer = document.querySelector<HTMLElement>('[data-ui="job-layer"]');
  const { jobs } = lc as unknown as { jobs?: { frame?: { gliding: boolean; active: string | null } } };
  if (layer && jobs?.frame?.active === 'helm' && !jobs.frame.gliding) {
    const at = { bubbles: true, pointerId: 1, pointerType: 'mouse', button: 0, clientX: innerWidth / 2, clientY: innerHeight / 2 };
    layer.dispatchEvent(new PointerEvent('pointerdown', at));
    layer.dispatchEvent(new PointerEvent('pointerup', at));
  } else if (tries > 0) window.setTimeout(() => fire(lc, tries - 1), 150);
};

export default defineScene({
  id: 'missile-flight',
  name: 'The submarine’s missile, just launched',
  sees: 'The missile bursts out of the water off the Iron City and is yours to fly at once.',
  from: 'voyage',
  make: (kit) => submersibleOffIron(kit, 'missile-flight', 150, 204)?.look ?? kit.look,
  up(lc) {
    lc.sea?.takeHelm();
    fire(lc);
  },
});
