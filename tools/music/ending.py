"""The ending's score (Look 12): "The Lamp Is Lit". The opening's own music, answered: every cue is hung on a name of the film's
clock (END: src/life/lights/films/ending/beats.ts), never on a second.

    python3 tools/music/ending.py score [part …]   plays it, part by part, into .context/orchestra.noindex/out
    python3 tools/music/ending.py mix              the hall, measured: ending-score.wav
    python3 tools/music/ending.py ship             ... as the page's file, and the beats it was made for (ending.made.json)
    python3 tools/music/ending.py check            what of the film has moved since

In the opening's night a lone string had the tune and the lamp went out on its Bb: it was never finished. Here the same string
begins it again in the same dark, and stops at the same note. The lamp takes, and all of them finish it, in the major, as the
light goes over the walls; it runs home with the ring; and on the beach the piano has it, as it did that first morning.
"""
import opening
from opening import *

MADE = os.path.join(ROOT, 'tools/music/ending.made.json')
B = json.loads(subprocess.run(['node', os.path.join(ROOT, 'tools/music/film-beats.mjs'), 'ending'], capture_output=True, text=True, check=True).stdout)
E = type('T', (), B['END'])
RING = 4.0
LONG = E.length + RING
#: The lamp has caught (its spark, and the flare: src/life/lights/lighthouses/towers.ts LIGHTING), and the ring over the outer wall.
CATCH, WALL = E.spark + .75, 15.4


def dark(st):
    """Nobody fires. The night's own string, and the tune as far as it ever came."""
    a, z = 1.2, E.spark
    for n, g in (('C2', .5), ('G2', .4)):
        play(st, 'cellos', 0, n, z - .1, loud=.1, to=.24, gain=g, attack=1.6, release=.9)
    play(st, 'basses', .1, 'C2', z - .2, loud=.12, to=.3, gain=.5, attack=1.6, release=.9)
    play(st, 'violins', 2.4, 'G5', z - 2.6, loud=.06, to=.18, gain=.16, attack=1.6, release=.8)
    choir(st, 2.2, ['C3', 'G3'], z - 2.4, 'oo', loud=.08, to=.24, gain=.4, attack=1.6, release=.9, hall=.9)
    q = (z - .5 - a) / 7.4
    line = [('C4', 0, .5), ('D4', .5, .5), ('G4', 1.0, 2.0), ('F4', 3.0, .5), ('Eb4', 3.5, .5), ('C4', 4.0, 1.7), ('D4', 5.7, .5), ('Bb4', 6.2, 1.5)]
    for n, t, d in line:
        play(st, 'violin', a + t * q, n, d * q + .08, loud=.3, to=.4 if d > 1 else .34, gain=1.15, attack=.1, release=.3 if n != 'Bb4' else 1.0, hall=.6)
    for t, n in ((a + q, 'C3'), (a + 4 * q, 'Ab2'), (a + 6.2 * q, 'Eb2')):
        play(st, 'harp', t, n, 3, loud=.4, gain=.5)
        hit(st, 'drum', t, loud=.24, gain=.5, take=6, hall=.5, long=.6)


def takes(st):
    """A breath of nothing; the spark; the lamp catches, and the chord turns to the major under it."""
    s, c, r = E.spark + .3, CATCH, E.ring
    play(st, 'harp', s, 'G5', 3, loud=.5, gain=.5)
    play(st, 'violin', s, 'G5', c - s + .1, loud=.12, to=.4, gain=.7, attack=.1, release=.3, hall=.8)
    for i, n in enumerate(('C3', 'G3', 'C4', 'E4', 'G4', 'C5', 'E5', 'G5')):
        play(st, 'harp', c + .05 * i, n, 3, loud=.5, gain=.42)
    hit(st, 'drum', c, loud=.5, rate=.75, gain=.9, take=2, hall=.5, long=.8)
    hit(st, 'gong', c, loud=.3, rate=.7, take=3, long=1.4, gain=.6)
    # They come in under the light, one desk after another, and lean into the ring.
    for n, who, t in (('C2', 'basses', c), ('C3', 'cellos', c), ('G3', 'cellos', c + .3), ('E4', 'violas', c + .6), ('G4', 'violins', c + .9), ('C5', 'violins', c + 1.2)):
        play(st, who, t, n, r - t - .05, loud=.2, to=.8, gain=.7, attack=.3, release=.06)
    for n in ('C3', 'G3', 'E4'):
        play(st, 'horns', c + .7, n, r - c - .78, loud=.1, to=.8, gain=.7, attack=.4, release=.05)
    choir(st, c + .5, ['C3', 'G3', 'E4', 'G4'], r - c - .55, 'ah', loud=.12, to=.7, gain=.7, attack=.6, release=.06)
    play(st, 'timpani-roll', r - 1.5, 'C3', 1.45, loud=.08, to=.75, gain=.9, release=.04)
    swell(st, r, 1.5, .9, 1)


#: The tune as the light has it, whole and in the major: note, when and how long (in beats of the ring's own stretch).
WHOLE = (('C4', 0, .5), ('D4', .5, .5), ('G4', 1, 2.5), ('F4', 3.5, .5), ('E4', 4, 1), ('C4', 5, 2), ('D4', 7, 1), ('B4', 8, 1.5), ('C5', 9.5, 2.5))


def line_at(a, b):
    """The whole tune from a to b."""
    q = (b - a) / 12
    return [(n, a + t * q, d * q) for n, t, d in WHOLE], q


def ring(st):
    """One ring of light. The tune, all of it, by all of them: the G as it crosses the inner wall, the last C far out over the sea."""
    a, b = E.ring, E.ring + 9.4
    tune, q = line_at(a, b)
    for n, t, d in tune:
        m = midi(n)
        play(st, 'horns', t, m, d * .98, loud=.9, to=.85, gain=1.45, attack=.02, release=.2, part='tune')
        play(st, 'trumpets', t, m + 12, d * .98, loud=.6, to=.6, gain=.5, attack=.02, release=.2, part='tune')
        play(st, 'trombones', t, m - 12, d * .98, loud=.7, to=.65, gain=.65, release=.2, part='tune')
        play(st, 'violins', t, m + 12, d, loud=.9, to=.9, gain=1.0, attack=.04, release=.2, part='tune high')
        play(st, 'violas', t, m, d, loud=.85, gain=.65, attack=.04, release=.2, part='tune high')
    bars = [(0, 1, ('C2', 'G2', 'C3'), ('E3', 'G3', 'C4')), (1, 3.5, ('C2', 'G2', 'C3'), ('E3', 'G3', 'C4')), (3.5, 5, ('Bb1', 'F2', 'Bb2'), ('D3', 'F3', 'Bb3')), (5, 7, ('F2', 'C3', 'F3'), ('A3', 'C4', 'F4')),
            (7, 9.5, ('G2', 'D3', 'G3'), ('B3', 'D4', 'G4')), (9.5, 12, ('C2', 'G2', 'C3'), ('E3', 'G3', 'C4'))]
    for i, (u, v, low, high) in enumerate(bars):
        t, d = a + u * q, (v - u) * q
        if i != 1:
            blow(st, t, (1, 0, .6, .7, .7, .95)[i], low, high, d, crash=i in (0, 5), brass=i in (0, 5))
        choir(st, t, [midi(n) for n in low[1:] + high[:2]], d, 'ah', loud=.8, to=.8, gain=.75, each=4, attack=.06, release=.3)
        for n in low[:2]:
            play(st, 'cellos', t, midi(n) + 12, d, loud=.75, gain=.7, attack=.03, release=.2)
            play(st, 'basses', t, midi(n), d, loud=.7, gain=.5, attack=.03, release=.2)
        for n in high:
            play(st, 'violins-trem', t, midi(n) + 12, d, loud=.45, gain=.35, attack=.05, release=.2)
    # Over the outer wall: metal, and the harps after it.
    swell(st, WALL, .8, .7, 0)
    hit(st, 'cymbal', WALL, loud=.5, gain=.6, hall=.5, pan=.2)
    hit(st, 'drum-hard', WALL, loud=.7, rate=.8, gain=1.0, hall=.5)


def home(st):
    """Over the chart with it, light after light: the strings run, the harp has each lamp, and the horns call and are answered."""
    a, z = E.ring + 9.2, E.home
    # What it runs on: C, F, A minor, G, and G again that will not wait.
    roots = [(48, (0, 7, 12, 16, 12, 7)), (53, (0, 7, 12, 16, 12, 7)), (45, (0, 7, 12, 15, 12, 7)), (55, (0, 7, 12, 16, 12, 7)), (55, (0, 7, 10, 14, 10, 7))]
    step = (z - a) / len(roots)
    for i, (root, tune) in enumerate(roots):
        t0, t1 = a + i * step, a + (i + 1) * step
        ts = pulses(t0, t1, .19)
        for k, t in enumerate(ts):
            v = .34 + .08 * i + .1 * (k % 3 == 0)
            play(st, 'violas-short', t, root + tune[k % 6], .3, loud=v, gain=.75)
            play(st, 'violins-short', t, root + 12 + tune[k % 6], .3, loud=v, gain=.65)
            if k % 3 == 0:
                play(st, 'cellos-short', t, root - 12, .3, loud=v, gain=.8)
                hit(st, 'taiko', t, loud=.12 + .06 * i, rate=1.0, gain=.7, hall=.45, pan=(-.3, .3)[k % 2])
        low = (root - 12, root - 5)
        for n in low:
            play(st, 'cellos', t0, n, step, loud=.4 + .07 * i, to=.5 + .07 * i, gain=.6, attack=.12, release=.25)
        play(st, 'basses', t0, root - 24 if root > 47 else root - 12, step, loud=.4 + .06 * i, gain=.55, attack=.08, release=.25)
        play(st, 'timpani', t0, 'C3' if root in (48, 45) else 'F3' if root == 53 else 'G2', 2, loud=.35 + .08 * i, gain=1.0)
        choir(st, t0, [root + d for d in (tune[1], tune[2], tune[3])], step, 'ah', loud=.25 + .08 * i, to=.35 + .08 * i, gain=.6, each=4, attack=.25, release=.35, hall=.8)
        # A lamp is lit out there, and another.
        for k, u in enumerate((.12, .42, .7)):
            for j in range(3):
                play(st, 'harp', t0 + u * step + .05 * j, root + 24 + tune[1 + (k + j) % 3], 2.4, loud=.45, gain=.42)
    # The horns: the tune's first three notes, a call; then its last four, up to the B, and it is not let down till she is home.
    s = step
    for n, t, d in (('C4', a + .1, .32), ('D4', a + .1 + .5 * s / 2.6, .32), ('G4', a + .5 * s, 1.35 * s), ('F4', a + 1.9 * s, .3 * s), ('E4', a + 2.2 * s, .75 * s), ('C4', a + 3 * s, .5 * s), ('D4', a + 3.5 * s, .5 * s), ('B4', a + 4 * s, s * .98)):
        play(st, 'horns', t, n, d, loud=.62, to=.8, gain=1.25, attack=.03, release=.2, part='tune')
        play(st, 'violins', t, midi(n) + 12, d, loud=.6, to=.8, gain=.75, attack=.06, release=.2, part='tune high')
    chord(st, 'trombones', a + 4 * s, ('G2', 'D3', 'F3'), s * .97, loud=.35, to=.8, gain=.65)
    play(st, 'timpani-roll', z - 1.8, 'G2', 1.75, loud=.1, to=.7, gain=.9, release=.05)
    swell(st, z, 1.6, .9, 1)


def beach(st):
    """It reaches her own windows: one chord, wide, let ring out over the water. Then the morning, and the piano, as it was."""
    h = E.home
    blow(st, h, .8, ('C2', 'G2', 'C3'), ('E3', 'G3', 'C4'), 2.2, crash=True)
    choir(st, h, ['C3', 'G3', 'E4', 'G4', 'C5'], 3.4, 'ah', loud=.8, to=.12, gain=.8, attack=.05, release=1.6, hall=.9)
    for n in ('C5', 'E5', 'G5'):
        play(st, 'violins', h, n, 4.2, loud=.75, to=.08, gain=.55, attack=.05, release=1.6)
    for n in ('C3', 'G3', 'E4'):
        play(st, 'horns', h, n, 3.2, loud=.7, to=.08, gain=.75, attack=.04, release=1.2)
    for i, n in enumerate(('C3', 'G3', 'C4', 'E4', 'G4', 'C5', 'E5', 'G5', 'C6')):
        play(st, 'harp', h + .06 * i, n, 4, loud=.5, gain=.4)
    # The piano, slowly: the tune once through and finished as the eye has come round to the light.
    q = .62
    a = E.length - 9.6
    b, c = a + 4 * q, a + 7.4 * q
    d = c + 2.4 * q
    keys = [('C4', a - 1.9 * q, .4), ('D4', a - .95 * q, .42), ('G4', a, .56), ('F4', b - 1.55 * q, .42), ('E4', b - .8 * q, .44), ('C4', b, .5), ('D4', c - 1.0 * q, .46), ('B4', c, .54), ('C5', d, .58)]
    low_ = [('C3', a, .4), ('G3', a + .7 * q, .3), ('E4', a + 1.4 * q, .27), ('F2', b, .4), ('C3', b + .7 * q, .3), ('A3', b + 1.4 * q, .3), ('G2', c, .42), ('F3', c + .7 * q, .3), ('D4', c + 1.4 * q, .28),
            ('C2', d, .46), ('G2', d + .02, .36), ('E3', d + .7 * q, .32), ('G3', d + 1.4 * q, .3), ('D4', d + 2.2 * q, .27), ('E4', d + 3.0 * q, .28), ('G4', d + 4.2 * q, .22)]
    piano(st, keys + low_, a - 2 * q, E.length + RING, [a, b, c, d])
    for i, (t, e, low, high) in enumerate([(a - .8, b, ('C3', 'G3'), ('E4', 'G4')), (b, c, ('F2', 'C3'), ('A3', 'C4', 'E4')), (c, d, ('G2', 'D3'), ('B3', 'F4', 'G4')), (d, E.length + 1.4, ('C2', 'G2', 'C3'), ('G3', 'E4', 'C5'))]):
        last = i == 3
        for n in low + high:
            who = 'cellos' if n in low else 'violas' if midi(n) < 64 else 'violins'
            play(st, who, t, n, e - t, loud=.13 + .03 * i, to=.05 if last else .22, gain=.5, attack=.9 if i == 0 else .25, release=1.8 if last else .4)
    for n in ('E3', 'G3', 'C4'):
        play(st, 'horns', d, n, 1.8, loud=.2, to=.05, gain=.42, attack=.3, release=1.1)
    play(st, 'violin', c, 'B4', d - c + .04, loud=.26, gain=.75, attack=.16, release=.16, hall=.7)
    play(st, 'violin', d, 'C5', 2.4, loud=.3, to=.06, gain=.8, attack=.12, release=1.0, hall=.7)
    choir(st, d, ['C4', 'E4', 'G4'], 2.2, 'oo', loud=.2, to=.05, gain=.32, attack=.6, release=1.2, hall=.9)


PARTS = dict(dark=dark, takes=takes, ring=ring, home=home, beach=beach)
BALANCE = dict(dark=1.5, takes=0, ring=0, home=3, beach=0)
LEAD = dict(dark='violin', ring='tune', home='tune', beach='piano')


def score(which):
    for name in which or PARTS:
        st = Stage(LONG, seed=41 + list(PARTS).index(name))
        PARTS[name](st)
        np.savez(os.path.join(OUT, f'ending-{name}.npz'), dry=st.dry.astype(np.float16), hall=st.hall.astype(np.float16))
        p = sorted(((10 * np.log10(v.sum() + 1e-12), k) for k, v in st.parts.items()), reverse=True)
        zero = 10 * np.log10(st.parts[LEAD[name]].sum()) if name in LEAD else p[0][0]
        print(name, ' '.join(f'{k}:{v - zero:+.0f}' for v, k in p))


def mix():
    st = Stage(LONG)
    for name in PARTS:
        z = np.load(os.path.join(OUT, f'ending-{name}.npz'))
        st.dry += z['dry'].astype(np.float32) * np.float32(lin(BALANCE[name]))
        st.hall += z['hall'].astype(np.float32) * np.float32(lin(BALANCE[name]))
    m = eq(halled(st, wet=.9, rt=3.0), ('hp', 28), ('low', 90, 1.0), ('peak', 300, -1.5, .8), ('peak', 2200, 1.5, .9), ('high', 5000, 2.5))
    m *= lin(-17.0) / np.sqrt(np.mean(m[int(E.ring * SR):int(E.home * SR)] ** 2))
    t = np.arange(len(m)) / SR
    # (The piano is alone at the end: brought up to where the strings before the lamp were.)
    m *= lin(np.interp(t, [E.length - 11.5, E.length - 10], [0, 5]))[:, None].astype(np.float32)
    m = limit(m * np.interp(t, [0, .3, LONG - 2.2, LONG], [0, 1, 1, 0])[:, None].astype(np.float32), -3)
    f = os.path.join(OUT, 'ending-score.wav')
    write(f, m)
    print('score', loudness(f))
    for k, a, b in (('dark', 1, E.spark), ('takes', CATCH, E.ring), ('ring', E.ring, WALL), ('sea', WALL, E.ring + 9), ('home', E.ring + 9, E.home), ('chord', E.home, E.home + 2), ('beach', E.length - 10, E.length)):
        print(f'{k:>7} {level(m, a, b):6.1f}')


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    how = sys.argv[1] if len(sys.argv) > 1 else 'score'
    if how == 'score':
        score(sys.argv[2:])
    elif how == 'mix':
        mix()
    elif how == 'ship':
        mp3(os.path.join(OUT, 'ending-score.wav'), os.path.join(ROOT, 'public/music/empire/ending.mp3'), 4)
        json.dump(B, open(MADE, 'w'), indent=1)
    elif how == 'check':
        was = json.load(open(MADE))
        moved = [f'END.{k}: {was["END"].get(k)} -> {v}' for k, v in B['END'].items() if was['END'].get(k) != v]
        print('\n'.join(moved) or 'the score fits the film')
