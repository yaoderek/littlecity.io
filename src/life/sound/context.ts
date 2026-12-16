// The town, the fires and the raids all make sound, and building an AudioContext
// costs tens of milliseconds inside the player's first tap. They share one, so
// that cost is paid once; it closes when the last of them lets go.
//
// The first AudioContext of a page costs far more: the browser starts its audio
// service and the sound device inside the constructor, holding the page still
// (Chromium on a Mac: 100–400 ms, about a second with other browsers sounding,
// and the frozen frame of 1.6–1.8 s found at a trader's deal and a raid's first
// click; platform order 02). So the sound system makes it as the page loads
// (`warmAudio`), before anyone plays, and the first tap only resumes it.
let ac: AudioContext | null = null;
let holders = 0;

export function holdAudio(): AudioContext {
  if (!ac || ac.state === 'closed') ac = new AudioContext();
  // Made before any gesture, the browser may have left it suspended: a holder means to sound.
  else if (ac.state === 'suspended') void ac.resume().catch(() => undefined);
  holders++;
  return ac;
}

/**
 * Makes the shared context now, while the page loads, so its cost is not paid inside a later frame of play.
 * Nobody holds it until `holdAudio`; it stays suspended where the browser wants a gesture first.
 */
export function warmAudio(): void {
  if (ac && ac.state !== 'closed') return;
  if (typeof AudioContext !== 'function') return;
  try {
    ac = new AudioContext();
  } catch {
    ac = null;
  }
}

/** (Platform 17) How long after the page's start the shared context is made (ms), then at the next idle moment. */
const WARM_AFTER_MS = 2500;
let warmDue = false;
/**
 * (Platform 17) `warmAudio` a little after the page's start, at an idle moment: making it was 120 to 300 ms of the
 * start's one long task (Chromium on a Mac), before anything was on screen. A tap before then makes it itself.
 */
export function warmAudioSoon(): void {
  if (warmDue || (ac && ac.state !== 'closed')) return;
  if (typeof setTimeout !== 'function') return warmAudio();
  warmDue = true;
  setTimeout(() => {
    const idle = (globalThis as { requestIdleCallback?: (fn: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    const warm = (): void => {
      warmDue = false;
      warmAudio();
    };
    if (idle) idle(warm, { timeout: 2000 });
    else warm();
  }, WARM_AFTER_MS);
}

export function releaseAudio(): void {
  if (holders === 0) return;
  holders--;
  if (holders === 0 && ac) {
    void ac.close();
    ac = null;
  }
}
