"""The Sirens' song (Sea 55): "Come In, Come In". Composed on the Empire's own tune (./opening.py), played by ./orchestra.py.

    python3 tools/music/sirens.py score [part …]   plays each part into .context/orchestra.noindex/out (parts: bed low mid high last-bed last-low last-mid last-high won)
    python3 tools/music/sirens.py mix              the hall, the loops closed on themselves, levels; and what they measure
    python3 tools/music/sirens.py check            what rubs between the voices, from the notes alone
    python3 tools/music/sirens.py reel             .context/sirens-song.mp3: far off, one voice, two, three, one lost, the last in anger
    python3 tools/music/sirens.py ship             the game's files, public/music/empire/sirens-<part>.mp3
    python3 tools/music/sirens.py cries            what they do with those voices: public/sound/empire/sirens.mp3 and its rows in the bank

Three voices over a rocking harp, in threes, C minor with a light in it (an A natural, a D flat): each is a tune by itself, any two are a duet, and
all three the whole. Every part is one loop of the same length, so the game takes a voice out and the song has truly lost it
(src/life/lights/sea/sirens). The last one left sings the same tune alone, faster and in anger (`last-…`): a loop of its own.

No recording of a voice is in it: each Siren is three singers made here, of their own harmonics under a vowel that changes as they sing, gliding from
note to note, with an instrument breathing the same line a long way under them.
"""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from orchestra import *

OUT = os.path.join(HOME, 'out')
LEAD, PRE, TAIL = .3, 1.5, 5.0
RATE = 32000
SLOW, FAST = 60 / 68, 60 / 112
BARS, BEATS = 16, 3
LONG, LAST = BARS * BEATS * SLOW, BARS * BEATS * FAST

# A line: 'note:beats:vowel', bar by bar; '-' is a breath.
LOW = '''G3:3:oo | G3:1.5:oo Bb3:1.5:oh | Ab3:1:oh C4:2:ah | Eb4:2:ah Bb3:1:oh | C4:1:oh F4:2:ah | Eb4:2.6:oo -:.4 | Db4:2:oh F4:1:ah | D4:2.6:oo -:.4 |
C4:1:oh Ab4:2:ah | F4:1.5:ah D4:1.5:oh | Eb4:1:oh G4:2:ah | G4:1:ah Eb4:1.6:oh -:.4 | F4:1:oh A4:1:ah F4:1:oh | Eb4:2:oo C4:1:oo | Db4:1:oh F4:2:ah | D4:1.8:oh B3:.8:oo -:.4'''
MID = '''C4:.5:oo D4:.5:oh G4:2:ah | F4:.5:oh Eb4:.5:oh C4:1.7:oo -:.3 | C4:.5:oo Eb4:.5:oh G4:2:ah | Bb4:1.5:ah Ab4:.5:oh G4:1:oh | Ab4:1:oh C5:2:ah | Bb4:.5:ah Ab4:.5:oh G4:1.6:oo -:.4 | F4:1:oh Ab4:1:oh C5:1:ah | C5:1.8:ah B4:.8:oh -:.4 |
C5:1:oh Eb5:2:ah | D5:1.5:ah C5:.5:oh Bb4:1:oh | G4:1:oo C5:1:oh D5:1:ah | Eb5:1:ah Bb4:1.6:oh -:.4 | A4:1:oh C5:2:ah | G4:2:oh Eb4:.7:oo -:.3 | F4:1:oh C5:1:ah Ab4:1:oh | G4:1.8:oh F4:.8:oo -:.4'''
HIGH = '''-:1 G5:2:oo | Eb5:2:oo F5:1:oh | G5:1.5:ah F5:.5:oh Eb5:1:oh | G5:1:oh Bb5:1.7:ah -:.3 | Ab5:1.5:ah G5:.5:oh F5:1:oh | C5:1:oo G5:2:ah | F5:1:oh C6:2:ah | G5:2.5:oo -:.5 |
C6:2:ah Bb5:.5:oh Ab5:.5:oh | F5:2.6:oh -:.4 | Eb5:1:oo G5:2:ah | Bb5:2:ah G5:1:oh | C6:2:ah A5:1:oh | G5:2.5:oo -:.5 | Ab5:1:oh F5:1:oh C6:1:ah | D5:1:oo G5:1:oh B5:.7:ah -:.3'''
VOICES = {'low': LOW, 'mid': MID, 'high': HIGH}
# The harp's bars: bass, then what rocks over it.
HARP = 'C2,G2,C3,Eb3,G3 Bb1,G2,C3,Eb3,G3 Ab1,Eb2,C3,Eb3,G3 G1,Eb2,Bb2,Eb3,G3 F1,C2,Ab2,C3,F3 Eb2,G2,C3,Eb3,G3 Db2,Ab2,C3,F3,Ab3 G1,D2,G2,C3,D3 Ab1,Eb2,C3,Eb3,Ab3 Bb1,F2,Bb2,D3,F3 C2,G2,C3,Eb3,G3 Eb2,Bb2,Eb3,G3,Bb3 F2,C3,F3,A3,C4 Eb2,G2,C3,Eb3,G3 Db2,Ab2,C3,F3,Ab3 G1,D2,G2,B2,F3'.split()


def notes_of(text, up=0):
    out, at = [], 0.0
    for w in text.replace('|', ' ').split():
        name, beats, *v = w.split(':')
        if name != '-':
            out.append((at, float(beats), midi(name) + up, v[0]))
        at += float(beats)
    assert abs(at - BARS * BEATS) < 1e-6, at
    return out


# A woman's vowels: Hz, dB, width.
FORMS = {
    'ah': [(800, 0, 90), (1180, -5, 110), (2850, -22, 150), (3700, -26, 200), (4900, -38, 260)],
    'oh': [(500, 0, 75), (880, -8, 90), (2800, -30, 140), (3600, -32, 190), (4900, -44, 260)],
    'oo': [(370, 0, 65), (760, -14, 85), (2700, -38, 140), (3500, -40, 190), (4900, -52, 260)],
}
#: Each Siren's own voice: how long her throat is, how her harmonics fall away, breath, vibrato (Hz, semitones), glide (s), singers.
WHO = {
    'low': dict(size=.93, fall=.42, air=.020, vib=(4.6, .24), glide=.17, pan=0),
    'mid': dict(size=1.03, fall=.5, air=.012, vib=(5.2, .28), glide=.12, pan=0),
    'high': dict(size=1.14, fall=.8, air=.016, vib=(5.7, .22), glide=.10, pan=0),
}


def ease(x):
    return x * x * (3 - 2 * x)


def singer(rng, line, q, total, who, angry=0.0, lag=0.0, off=0.0):
    """One singer, the whole line in one breath after another: her pitch, her loudness and her vowel are curves, not notes."""
    w = WHO[who]
    C = 100  # (curves' steps a second)
    n = int(total * C)
    t = np.arange(n) / C
    pitch, loud, vowel = np.zeros(n), np.zeros(n), np.zeros((n, 3))
    names = list(FORMS)
    here = None
    glide = w['glide'] * (.6 if angry else 1)
    rest = line[0][2]
    for k, (at, beats, m, v) in enumerate(line):
        a, b = PRE + at * q + lag, PRE + (at + beats) * q + lag
        joined = here is not None and abs(here[1] - a) < .02
        after = k + 1 < len(line) and abs(line[k + 1][0] - at - beats) < 1e-6
        i, j = int(a * C), min(n, int((b + (.0 if after else .55)) * C))
        s = t[i:j] - a
        frm = here[0] if joined else m - (.9 if not angry else 2)
        pitch[i:j] = m + (frm - m) * (1 - ease(np.clip((s + glide * .45) / (glide if joined else .14), 0, 1)))
        # A long note opens and closes again; a short one only passes.
        d = b - a
        full = (.62 + .3 * angry) + (.38 - .3 * angry) * np.sin(np.pi * np.clip(s / d, 0, 1)) ** .8 if d > .7 else np.full(len(s), .74 + .2 * angry)
        full *= (.86 + .02 * np.clip(m - 60, 0, 14)) if who != 'high' else 1
        if not joined:
            full *= ease(np.clip(s / (.22 if not angry else .05), 0, 1))
        if not after:
            full *= np.where(s > d - .12, np.cos(np.clip((s - d + .12) / .62, 0, 1) * np.pi / 2) ** 2, 1)
        loud[i:j] = full
        vowel[i:j, names.index('ah' if angry and d > .3 else v)] = 1
        here = (m, b)
    # (Where nobody sings the pitch holds, so that a glide begins from somewhere.)
    pitch[pitch == 0] = rest
    k = np.hanning(17) / np.hanning(17).sum()
    loud = np.convolve(loud, np.hanning(7) / np.hanning(7).sum(), 'same')
    vowel = np.stack([np.convolve(vowel[:, c], k, 'same') for c in range(3)], 1)
    vowel /= np.maximum(vowel.sum(1, keepdims=True), 1e-6)
    # Vibrato comes into a note only once it is held; a slow wander; each singer a hair off the others.
    held = np.convolve((np.abs(np.gradient(pitch)) < .004).astype(float), np.ones(45) / 45, 'full')[:n] ** 2
    rate = w['vib'][0] + (1.0 if angry else 0) + .35 * np.interp(t, np.arange(0, total + 2, 1.7), rng.normal(0, 1, len(np.arange(0, total + 2, 1.7))))
    vib = w['vib'][1] * (1.5 if angry else 1) * held * np.sin(TAU * np.cumsum(rate) / C + rng.uniform(0, TAU))
    wander = np.interp(t, np.arange(0, total + 1, .31), rng.normal(0, .045, len(np.arange(0, total + 1, .31))))
    p = pitch + vib + wander + off
    f = hz(p)
    loud = loud * (1 + .10 * held * np.sin(TAU * np.cumsum(rate) / C)) * np.interp(t, np.arange(0, total + 1, .45), rng.normal(1, .05, len(np.arange(0, total + 1, .45))))
    N = int(total * SR)
    T = np.arange(N) / SR
    ph = TAU * np.cumsum(np.interp(T, t, f)) / SR
    y = np.zeros(N, np.float32)
    F = np.array([[(a, d, b) for a, d, b in FORMS[v]] for v in names])  # vowel, formant, (Hz, dB, width)
    fz = np.einsum('tv,vfk->tfk', vowel, F)
    fz[:, :, 0] *= w['size']
    # (High up the throat is tuned to the note, or the note would be thin.)
    fz[:, 0, 0] = np.maximum(fz[:, 0, 0], f * 1.03)
    fz[:, 1, 0] = np.maximum(fz[:, 1, 0], fz[:, 0, 0] * 1.35)
    fall = w['fall'] * (.55 if angry else 1)
    for h in range(1, 40):
        g = h * f
        if g.min() > 9000:
            break
        a = np.zeros(n)
        for k in range(5):
            a += lin(fz[:, k, 1]) / (1 + ((g - fz[:, k, 0]) / (fz[:, k, 2] * 1.5)) ** 2)
        a = (a + .010) * h ** -fall * np.clip((9500 - g) / 2500, 0, 1)
        a *= np.maximum(loud, 0) ** (1 + (.05 if not angry else .015) * h)
        if a.max() < 2e-4:
            continue
        y += (np.interp(T, t, a) * np.sin(ph * h + rng.uniform(0, TAU))).astype(np.float32)
    air = sg.sosfilt(sg.butter(2, [1400, 7000], 'bp', fs=SR, output='sos'), rng.normal(0, 1, N)).astype(np.float32)
    env = np.interp(T, t, np.maximum(loud, 0)).astype(np.float32)
    y = y / (np.sqrt(np.mean(y[env > .3] ** 2)) + 1e-9) * .12
    return y + air * env * w['air'] * (1.5 if angry else 1) * .35


def siren(st, who, line, q, angry=0.0):
    total = st.n / SR
    for k, off in enumerate((0, -.05, .06)):
        y = singer(st.rng, line, q, total, who, angry, lag=(0, .018, .031)[k], off=off)
        st.put(np.stack([y, y], 1), 0, (1, .5, .45)[k], 0, .62 if not angry else .45, 'voice')


#: What breathes under each voice, and how much.
UNDER = {'low': ('violas', .30), 'mid': ('violin', .34), 'high': ('flute', .34)}


def voice(who):
    st = Stage(PRE + LONG + TAIL, dict(low=41, mid=42, high=43)[who])
    line = notes_of(VOICES[who])
    siren(st, who, line, SLOW)
    name, g = UNDER[who]
    for at, beats, m, _ in line:
        play(st, name, PRE + at * SLOW, m, beats * SLOW * 1.0, loud=.22, to=.3 if beats > 1.2 else .22, gain=g, attack=.16, release=.4, hall=.75, pan=0, part='under')
    return st, LONG


def bed():
    st = Stage(PRE + LONG + TAIL, 44)
    q = SLOW
    for bar, names in enumerate(HARP):
        a = PRE + bar * BEATS * q
        n = names.split(',')
        # Rocking: out on the swell, and back.
        for k, i in enumerate((0, 2, 3, 4, 3, 2)):
            play(st, 'harp', a + k * q / 2 + (0, .012, 0, .02, .01, 0)[k], n[i], 2.4 * q, loud=(.42, .24, .28, .34, .26, .22)[k], gain=.62)
        if bar % 4 == 3:
            play(st, 'harp', a + 2.5 * q, midi(n[4]) + 12, 2 * q, loud=.3, gain=.45)
        play(st, 'basses', a, midi(n[0]) + (12 if midi(n[0]) < 34 else 0), BEATS * q * .98, loud=.2, to=.26, gain=.42, attack=.5, release=.8)
        for name, i, g in (('cellos', 1, .4), ('violas', 2, .38), ('violas', 3, .34)):
            play(st, name, a, n[i], BEATS * q * 1.0, loud=.13, to=.2, gain=g, attack=.55, release=.9)
    # A long high thread of strings that comes and goes, as light on the water does.
    for bar, note in ((0, 'G5'), (2, 'Eb5'), (4, 'C6'), (6, 'Ab5'), (8, 'Eb6'), (10, 'G5'), (12, 'C6'), (14, 'F5')):
        play(st, 'violins', PRE + bar * BEATS * q, note, BEATS * 2 * q, loud=.06, to=.16, gain=.22, attack=1.4, release=1.4)
    for bar in range(0, 16, 2):
        hit(st, 'drum', PRE + bar * BEATS * q, .2 if bar % 8 else .32, rate=.72, gain=.7, take=2, hall=.6, long=.9)
    return st, LONG


def last(who):
    """The last one, alone: the tune itself, wherever her voice lies, driven."""
    st = Stage(PRE + LAST + TAIL, 45)
    siren(st, who, notes_of(MID, dict(low=-5, mid=0, high=7)[who]) if who == 'mid' else notes_of(MID if who == 'high' else LOW, 12 if who == 'high' else 0), FAST, angry=1.0)
    return st, LAST


def last_bed():
    st = Stage(PRE + LAST + TAIL, 46)
    q = FAST
    for bar, names in enumerate(HARP):
        a = PRE + bar * BEATS * q
        n = names.split(',')
        low = midi(n[0]) + (12 if midi(n[0]) < 36 else 0)
        for k in range(6):
            lean = k == 0 or k == 3 and bar % 2
            play(st, 'cellos-short', a + k * q / 2, low if k % 3 == 0 else n[1] if k % 3 == 1 else n[2], .3, loud=.78 if lean else .48, gain=.9)
            play(st, 'violas-short', a + k * q / 2, n[2] if k % 2 else n[3], .3, loud=.6 if lean else .4, gain=.7)
        play(st, 'basses-short', a, low - 12 if low - 12 >= 28 else low, .4, loud=.8, gain=1.1)
        play(st, 'violins-trem', a, midi(n[3]) + 12, BEATS * q, loud=.24, to=.42, gain=.42)
        play(st, 'violins-trem', a, midi(n[4]) + 12, BEATS * q, loud=.24, to=.42, gain=.42)
        play(st, 'harp', a, n[0], 2, loud=.7, gain=.7)
        hit(st, 'taiko', a, .8 if bar % 4 == 0 else .55, rate=.7, take=1, gain=1.2, hall=.4)
        if bar % 2:
            hit(st, 'taiko', a + 2 * q, .42, rate=.85, take=2, gain=1.0, hall=.4)
        if bar % 4 == 3:
            for k, z in enumerate((.35, .45, .6)):
                hit(st, 'drum-hard', a + (1.5 + k / 2) * q, z, rate=.9, gain=1.1, hall=.4)
        if bar % 8 >= 6:
            play(st, 'horns', a, midi(n[1]) + 12, BEATS * q, loud=.4, to=.75, gain=.7)
    hit(st, 'cymbal-roll', PRE + LAST - .02, .5, align='peak', long=2.4, gain=.35, hall=.5)
    return st, LAST


def won():
    """The song let go: the fog lifts on it, in the major, no voice in it but the sea's own."""
    q = SLOW
    st = Stage(PRE + 15 * q + 6, 47)
    bars = 'C2,G2,C3,E3,G3 F2,C3,F3,A3,C4 Ab1,Eb2,C3,Eb3,Ab3 C2,G2,C3,E3,G3'.split()
    for bar, names in enumerate(bars):
        n = names.split(',')
        for k, i in enumerate((0, 2, 3, 4, 3, 2)):
            play(st, 'harp', PRE + (bar * 3 + k / 2) * q, n[i], 3 * q, loud=.42 - .03 * bar, gain=.62)
        for i, name in ((1, 'cellos'), (2, 'violas'), (3, 'violas')):
            play(st, name, PRE + bar * 3 * q, n[i], (3 if bar < 3 else 5) * q, loud=.26, to=.3 if bar < 3 else .08, gain=.5, attack=.4, release=1.4)
    for note, at, d in (('C4', 0, .5), ('D4', .5, .5), ('G4', 1, 2), ('F4', 3, .5), ('E4', 3.5, .5), ('C5', 4, 2), ('C5', 6, 1), ('Eb5', 7, 1), ('D5', 8, 1), ('C5', 9, 5)):
        play(st, 'violin', PRE + at * q, note, d * q, loud=.34, to=.4 if d < 3 else .1, gain=1.0, attack=.12, release=.5 if d < 3 else 1.8, hall=.65)
    for n in range(5):
        play(st, 'harp', PRE + (9 + n / 2) * q, ('C4', 'E4', 'G4', 'C5', 'E5')[n], 5, loud=.3, gain=.45)
    return st, None


PARTS = {'bed': bed, 'low': lambda: voice('low'), 'mid': lambda: voice('mid'), 'high': lambda: voice('high'), 'last-bed': last_bed, 'last-low': lambda: last('low'), 'last-mid': lambda: last('mid'), 'last-high': lambda: last('high'), 'won': won}
#: Loudness of each part in the whole (LUFS), and its ceiling.
LEVEL = {'bed': -27, 'low': -24.5, 'mid': -23.5, 'high': -25.5, 'last-bed': -21.5, 'last-low': -20.5, 'last-mid': -20.5, 'last-high': -21, 'won': -22}


def lufs(x, name):
    f = os.path.join(OUT, f'sirens-measure-{name}.wav')
    k = min(1, .98 / (np.abs(x).max() + 1e-9))
    write(f, x * np.float32(k))
    return loudness(f)['lufs'] - 20 * np.log10(k)


def score(names):
    for name in names or PARTS:
        st, long = PARTS[name]()
        np.savez(os.path.join(OUT, f'sirens-{name}.npz'), dry=st.dry, hall=st.hall, long=long or 0)
        print(name, 'played', flush=True)


def mix(names):
    for name in names or PARTS:
        z = np.load(os.path.join(OUT, f'sirens-{name}.npz'))
        long, pre, lead = float(z['long']), int(PRE * SR), int(LEAD * SR)
        st = Stage(1)
        st.n = len(z['dry'])
        st.dry, st.hall = z['dry'], z['hall']
        angry = name.startswith('last')
        # (A cold wide place: a longer hall than any other of the game's.)
        x = halled(st, wet=.8 if angry else 1.05, rt=2.0 if angry else 3.6)
        x = eq(x, ('hp', 32), ('peak', 300, -1.0, .8), ('peak', 2600, -1.5 if name in ('low', 'mid', 'high') else 1.0, .8), ('high', 6000, 1.5))
        if long:
            n = int(round(long * SR))
            y = x[pre:pre + n].copy()
            tail = x[pre + n:]
            y[:len(tail)] += tail
            y[-pre:] += x[:pre]
            x = np.concatenate([y, y, y])
        for _ in range(2):
            x = x * lin(LEVEL[name] - lufs(x[n:2 * n] if long else x[pre:], name))
        x = limit(x, -3)
        out = x[n - lead:2 * n + int(.5 * SR)] if long else x[pre - lead:].copy()
        if not long:
            f = int(2 * SR)
            out[-f:] *= np.linspace(1, 0, f)[:, None].astype(np.float32) ** 1.5
        f = os.path.join(OUT, f'sirens-{name}.wav')
        write(f, out)
        print(name, f'{len(out) / SR:.2f} s', loudness(f), flush=True)


def reel():
    get = lambda n: read(os.path.join(OUT, f'sirens-{n}.wav'))[int(LEAD * SR):]
    n, m, bar = int(LONG * SR), int(LAST * SR), BEATS * SLOW
    T = np.arange(n) / SR / bar
    ramp = lambda a, b: np.clip((T - a) / (b - a), 0, 1)[:, None].astype(np.float32)
    far = get('high')[:n]
    dull = sg.sosfilt(sg.butter(2, 1500, 'lp', fs=SR, output='sos'), far, axis=0).astype(np.float32)
    k = ramp(1, 2.5)
    side = lambda x, p: x.mean(1, keepdims=True) * np.array([[np.cos((p + 1) * np.pi / 4), np.sin((p + 1) * np.pi / 4)]], np.float32) * np.float32(1.3) * .7 + x * np.float32(.4)
    # Far off: one voice; nearer, the harp and the second; at the fifth bar all three; at the ninth the high one is lost.
    gone = 1 - ramp(8.0, 8.12)
    y = side(dull * (1 - k) * .55 + far * k, .45) * gone + get('bed')[:n] * ramp(1, 2.5) + side(get('mid')[:n], -.1) * ramp(2, 2.4) + side(get('low')[:n], -.5) * ramp(4, 4.3)
    y = y[:int(10 * bar * SR)]
    y[-int(.12 * SR):] *= np.linspace(1, 0, int(.12 * SR))[:, None].astype(np.float32)
    q = int(6.4 * SR)
    a = get('last-bed')[:q] + side(get('last-mid')[:q], 0)
    a[-int(1.2 * SR):] *= np.linspace(1, 0, int(1.2 * SR))[:, None].astype(np.float32)
    out = limit(np.concatenate([y, a]) * lin(4), -1.5)
    f = os.path.join(OUT, 'sirens-reel.wav')
    write(f, out)
    mp3(f, os.path.join(ROOT, '.context/sirens-song.mp3'), 2)
    print('reel', f'{len(out) / SR:.1f} s', loudness(f))


def check():
    say = lambda m: 'C Db D Eb E F Gb G Ab A Bb B'.split()[m % 12] + str(m // 12 - 1)
    parts = {k: notes_of(v) for k, v in VOICES.items()}
    parts['bed'] = [(b * 3.0, 3.0, midi(x), '') for b, c in enumerate(HARP) for x in c.split(',')]
    seen = set()
    for a in parts:
        for b in parts:
            if a >= b:
                continue
            for s, d, m, _ in parts[a]:
                for s2, d2, m2, _ in parts[b]:
                    o = min(s + d, s2 + d2) - max(s, s2)
                    if o >= .9 and abs(m - m2) in (1, 11, 13, 23, 25):
                        seen.add((int(max(s, s2) // 3) + 1, a, say(m), b, say(m2), round(o, 1)))
    for x in sorted(seen):
        print('bar', *x)
    for k, v in parts.items():
        print(k, say(min(x[2] for x in v)), say(max(x[2] for x in v)))


def ship():
    for name in PARTS:
        f = os.path.join(ROOT, f'public/music/empire/sirens-{name}.mp3')
        w = os.path.join(OUT, f'sirens-{name}.wav')
        mono = name in ('low', 'mid', 'high', 'last-low', 'last-mid', 'last-high')
        os.makedirs(os.path.dirname(f), exist_ok=True)
        # (A voice is set in its place by the game: one channel of it.)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-map_metadata', '-1', *(['-ac', '1'] if mono else []), '-c:a', 'libmp3lame', '-q:a', '6', '-ar', str(RATE), f], check=True)
        print(name, os.path.getsize(f) // 1000, 'kB')


def cries():
    """Breath, ring, shriek, a voice knocked out of its song, one waking: made of the same three throats, into the bank as ./sounds.py does."""
    import sounds as S

    def call(who, line, seconds, seed, angry=0.0, spread=(0, -.05, .06)):
        """Three singers on (at, long, note, vowel) lines, seconds."""
        n = int((PRE + seconds) * SR)
        y = np.zeros(n, np.float32)
        for k, off in enumerate(spread):
            v = singer(np.random.default_rng(seed + k), line, 1.0, PRE + seconds, who, angry, lag=(0, .012, .021)[k % 3], off=off)
            y += v[:n] * (1, .6, .55)[k % 3]
        return y[int((PRE - .02) * SR):]

    def wide(x, rt, wet, seconds, seed):
        """In a cold wide place."""
        n = int(seconds * SR)
        x = np.pad(x, (0, max(0, n - len(x))))[:n]
        t = np.arange(int(rt * SR)) / SR
        ir = np.random.default_rng(seed).normal(0, 1, len(t)) * np.exp(-6.9 * t / rt)
        ir = sg.sosfilt(sg.butter(1, (250, 4200), 'bp', fs=SR, output='sos'), ir)
        h = sg.fftconvolve(x, ir / np.sqrt(np.sum(ir ** 2)))[:n]
        y = x + h.astype(np.float32) * wet
        f = int(.35 * seconds * SR)
        y[-f:] *= np.linspace(1, 0, f) ** 1.6
        return y.astype(np.float32)

    def breath(k):
        n = int(1.7 * SR)
        t = np.arange(n) / SR
        e = (t / 1.45) ** 1.8 * (t < 1.45) + (t >= 1.45) * np.exp(-(t - 1.45) * 40)
        x = np.random.default_rng(60 + k).normal(0, 1, n)
        # (Drawn in: it goes up as it fills.)
        y = np.zeros(n)
        for i, (lo, hi) in enumerate(((500, 900), (900, 1700), (1700, 3200))):
            y += sg.sosfilt(sg.butter(2, (lo * (1 + .1 * k), hi), 'bp', fs=SR, output='sos'), x) * e * np.clip(1.4 - np.abs(t / 1.45 * 2 - i), 0, 1)
        return wide(y.astype(np.float32) * .5, 1.2, .3, 2.0, 5)

    def ring(k):
        a = call(('low', 'mid', 'high')[k], [(0, 1.3, (55, 67, 79)[k], 'ah')], 2.0, 70 + k)
        t = np.arange(len(a)) / SR
        thump = np.sin(TAU * np.cumsum(46 + 60 * np.exp(-t * 9)) / SR) * np.exp(-t * 4.5) * .5
        return wide(a * np.exp(-t * 1.1).astype(np.float32) + thump.astype(np.float32), 2.0, .7, 2.6, 6)

    def shriek(k):
        # Two notes that rub, thrown up and held, torn at the edges.
        top = (88, 86)[k]
        a = call('high', [(0, .16, top - 9, 'ah'), (.16, 1.0, top, 'ah')], 1.8, 80 + k, 1.0, (0, -.9, .8))
        b = call('mid', [(0, .14, top - 16, 'ah'), (.14, .95, top - 6.4, 'ah')], 1.8, 90 + k, 1.0, (0, .5, -.6))
        x = a + .8 * b[:len(a)]
        t = np.arange(len(x)) / SR
        x = np.tanh(x * 7) * (1 + .35 * np.sin(TAU * 31 * t)) * .3
        return wide(x.astype(np.float32), 1.8, .5, 2.3, 7)

    def falls(k):
        a = call(('low', 'mid', 'high')[k], [(0, .25, (67, 77, 84)[k], 'ah'), (.25, .5, (60, 70, 77)[k], 'ah'), (.75, .6, (50, 58, 65)[k], 'oh'), (1.35, .7, (41, 48, 53)[k], 'oo')], 2.4, 100 + k, .5)
        return wide(a, 2.6, .8, 3.0, 8)

    def wakes(k):
        st = Stage(PRE + 1.6, 9)
        for i, m in enumerate((72, 76, 79, 84)):
            play(st, 'harp', PRE + i * .07, m + k, .9, loud=.5, gain=.9)
        return wide((st.dry + st.hall).mean(1)[int((PRE - .02) * SR):], 1.0, .25, 1.5, 9)

    S.GROUPS = {'sirens': {
        'siren-breath': (-19, lambda: [breath(k) for k in (0, 1)]),
        'siren-ring': (-15, lambda: [ring(k) for k in (0, 1, 2)]),
        'siren-shriek': (-11, lambda: [shriek(k) for k in (0, 1)]),
        'siren-falls': (-14, lambda: [falls(k) for k in (0, 1, 2)]),
        'siren-wakes': (-18, lambda: [wakes(0)]),
    }}
    S.LOOPS = {}
    sys.argv = sys.argv[:1]
    S.main()


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    how, names = sys.argv[1], sys.argv[2:]
    {'score': lambda: score(names), 'mix': lambda: mix(names), 'check': check, 'reel': reel, 'ship': ship, 'cries': cries}[how]()
