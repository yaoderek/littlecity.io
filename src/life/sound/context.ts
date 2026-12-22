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

/**
 * (Platform 33) The shared context made under the loader, its cost paid off the page's thread (the Empire's start asks it).
 * What is dear in the first context of a page is the wait for the browser's sound service and the device, inside the
 * constructor (120 to 570 ms in one frame, 2.5 s after the page opened). A context with no output needs neither and is
 * made at once; asked for the usual output, it has the browser fetch both without the page waiting. Then the shared one
 * is made in about a millisecond, and the silent one let go. Where a context cannot be given an output (Safari, Firefox,
 * Chromium before 110) the shared one is made here and now, still under the loader.
 */
export async function warmAudioAside(): Promise<void> {
  if ((ac && ac.state !== 'closed') || typeof AudioContext !== 'function') return;
  if (!('setSinkId' in AudioContext.prototype)) return warmAudio();
  let silent: Sinkable | null = null;
  try {
    silent = new (AudioContext as unknown as new (o: { sinkId: { type: 'none' } }) => Sinkable)({ sinkId: { type: 'none' } });
    await silent.setSinkId('');
    // (A tap meanwhile has made it itself: then nothing is made here.)
    warmAudio();
  } catch {
    // No output, or none allowed: it is made when it is first wanted (warmAudioSoon, holdAudio).
  }
  void silent?.close().catch(() => undefined);
}
type Sinkable = AudioContext & { setSinkId(id: string): Promise<void> };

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
