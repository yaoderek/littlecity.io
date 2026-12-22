import { afterEach, describe, expect, it, vi } from 'vitest';
import { holdAudio, releaseAudio, warmAudio, warmAudioAside } from './context';

let made = 0;
let closed = 0;
let resumed = 0;
class Fake {
  state = 'running';
  constructor() {
    made++;
  }
  resume() {
    resumed++;
    this.state = 'running';
    return Promise.resolve();
  }
  close() {
    closed++;
    this.state = 'closed';
    return Promise.resolve();
  }
}

afterEach(() => {
  // Let go of anything a test left held, so the module state starts clean.
  releaseAudio();
  releaseAudio();
  releaseAudio();
  vi.unstubAllGlobals();
  made = 0;
  closed = 0;
  resumed = 0;
});

describe('shared audio context', () => {
  it('three holders share one context', () => {
    vi.stubGlobal('AudioContext', Fake);
    const a = holdAudio();
    expect(holdAudio()).toBe(a);
    expect(holdAudio()).toBe(a);
    expect(made).toBe(1);
  });

  it('closes only when the last holder lets go', () => {
    vi.stubGlobal('AudioContext', Fake);
    holdAudio();
    holdAudio();
    releaseAudio();
    expect(closed).toBe(0);
    releaseAudio();
    expect(closed).toBe(1);
  });

  it('a fresh context after every holder released it', () => {
    vi.stubGlobal('AudioContext', Fake);
    const first = holdAudio();
    releaseAudio();
    const second = holdAudio();
    expect(made).toBe(2);
    expect(second).not.toBe(first);
    expect(second.state).not.toBe('closed');
  });

  it('a context warmed as the page loads is the one the first holder gets, resumed', () => {
    class Suspended extends Fake {
      override state = 'suspended';
    }
    vi.stubGlobal('AudioContext', Suspended);
    warmAudio();
    warmAudio();
    expect(made).toBe(1);
    const a = holdAudio();
    expect(made).toBe(1);
    expect(resumed).toBe(1);
    expect(a.state).toBe('running');
    releaseAudio();
    expect(closed).toBe(1);
  });

  describe('warmed aside, under the loader', () => {
    /** Contexts made, by what they were asked for; the silent one takes the usual output when `go` is called. */
    const withSinks = () => {
      const log: string[] = [];
      let go = (_ok: boolean): void => {};
      class Sinks extends Fake {
        constructor(private readonly o?: { sinkId: { type: string } }) {
          super();
          log.push(o ? 'silent' : 'real');
        }
        setSinkId(id: string) {
          log.push(`output ${JSON.stringify(id)}`);
          return new Promise<void>((yes, no) => (go = (ok) => (ok ? yes() : no(new Error('no output')))));
        }
        override close() {
          log.push(this.o ? 'silent closed' : 'real closed');
          return super.close();
        }
      }
      vi.stubGlobal('AudioContext', Sinks);
      return { log, go: (ok = true) => go(ok) };
    };

    it('the real one is made only once the silent one has the output, and is what the first holder gets', async () => {
      const { log, go } = withSinks();
      const done = warmAudioAside();
      expect(log).toEqual(['silent', 'output ""']);
      go();
      await done;
      expect(log).toEqual(['silent', 'output ""', 'real', 'silent closed']);
      holdAudio();
      expect(log.filter((x) => x === 'real')).toHaveLength(1);
    });

    it('a tap while it is warming makes the one context, and no other is made after', async () => {
      const { log, go } = withSinks();
      const done = warmAudioAside();
      const a = holdAudio();
      go();
      await done;
      expect(holdAudio()).toBe(a);
      expect(log.filter((x) => x === 'real')).toHaveLength(1);
    });

    it('with no output to be had, the first holder makes it as before', async () => {
      const { log, go } = withSinks();
      const done = warmAudioAside();
      go(false);
      await done;
      expect(log).toEqual(['silent', 'output ""', 'silent closed']);
      holdAudio();
      expect(log.filter((x) => x === 'real')).toHaveLength(1);
    });

    it('where a context cannot be given an output, the shared one is made at once', async () => {
      vi.stubGlobal('AudioContext', Fake);
      await warmAudioAside();
      expect(made).toBe(1);
      holdAudio();
      expect(made).toBe(1);
    });
  });
});
