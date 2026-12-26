"""The Empire's orchestra: sampled instruments, a choir made here, a hall. Notes in, sound out.

The instruments are Versilian Studios' VSCO 2 Community Edition and VCSL (Sam Gossner and others; CC0 1.0;
https://github.com/sgossner/VSCO-2-CE, https://github.com/sgossner/VCSL). `python3 tools/music/orchestra.py --fetch`
gets those that are used into .context/orchestra.noindex/s (900 MB, not kept in the repository; `.noindex`: Spotlight leaves it alone). The choir is no recording:
twenty voices each made of its own harmonics under a vowel's formants. The hall is made here too.

Every sample's own pitch is measured once (the library's file names count octaves in three ways) and kept in
.context/orchestra.noindex/pitch.json.
"""
import json, os, re, subprocess, sys, urllib.parse, warnings

# (One thread: the Mac is shared.)
for _k in ('OPENBLAS_NUM_THREADS', 'OMP_NUM_THREADS', 'VECLIB_MAXIMUM_THREADS'):
    os.environ.setdefault(_k, '1')
from concurrent.futures import ThreadPoolExecutor
import numpy as np
import scipy.io.wavfile as wavfile
import scipy.signal as sg
from scipy.ndimage import map_coordinates

warnings.filterwarnings('ignore')
SR = 44100
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
HOME = os.path.join(ROOT, '.context', 'orchestra.noindex')
TAU = 2 * np.pi
lin = lambda db: 10 ** (db / 20)
STEP = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)


def midi(s):
    """'Eb4' -> 63."""
    m = re.match(r'([A-G])([#b]?)(-?\d)$', s)
    return 12 * (int(m[3]) + 1) + STEP[m[1]] + (m[2] == '#') - (m[2] == 'b')


# name: folder, which files, (lowest, highest) it is to be played at, players, seconds a bow or breath takes to speak
KIT = {
    'cellos': ('Strings__Cello_Section__susvib', '', 1, .10), 'violas': ('Strings__Viola_Section__susvib', '', 1, .09), 'violins': ('Strings__Violin_Section__susVib', '', 1, .08),
    'cellos-short': ('Strings__Cello_Section__spic', '', 1, 0), 'violas-short': ('Strings__Viola_Section__spic', '', 1, 0), 'violins-short': ('Strings__Violin_Section__Spic', '', 1, 0),
    'cellos-trem': ('Strings__Cello_Section__trem', '', 1, .05), 'violas-trem': ('Strings__Viola_Section__trem', '', 1, .05), 'violins-trem': ('Strings__Violin_Section__Trem', '', 1, .05),
    'violin': ('Strings__Solo_Violin__Arco_Vib', '', 1, .07), 'basses': ('Strings__Solo_Contrabass__SusVib', '', 3, .09), 'basses-short': ('Strings__Solo_Contrabass__Spic', '', 3, 0),
    'horns': ('Brass__F_Horn__sus', '', 4, .03), 'horn': ('Brass__F_Horn__sus', '', 1, .03), 'horns-short': ('Brass__F_Horn__stac', '', 4, 0),
    'trombones': ('Brass__Tenor_Trombone__sus', '', 3, .02), 'trombones-short': ('Brass__Tenor_Trombone__stac', '', 3, 0),
    'tuba': ('Brass__Tuba__sus', '', 1, .02), 'trumpets': ('Brass__Trumpet__sus', '', 3, .02), 'harp': ('Strings__Harp', '', 1, 0),
    'flute': ('Woodwinds__Flute__susvib', '', 1, .05), 'oboe': ('Woodwinds__Oboe__Vib', '', 1, .04), 'timpani': ('Percussion__Timpani', 'Hit', 1, 0), 'timpani-roll': ('Percussion__Timpani__Rolls', '', 1, 0),
}
UNPITCHED = {
    'drum': ('Membranophones__Struck_Membranophones__Bass_Drum_2', r'hit'), 'drum-hard': ('Membranophones__Struck_Membranophones__Bass_Drum_1', r'v[57]'), 'drum-roll': ('Membranophones__Struck_Membranophones__Bass_Drum_2', r'roll_(ff|mp)\.'),
    'taiko': ('VSCO_1_Percussion__drums__other__ethnic__giant__mallet', r'_(f|ff|mf)_'), 'gong': ('Idiophones__Struck_Idiophones__Gong_1', r'gong_(f|fff|mf|p)\.'),
    'rub': ('Membranophones__Struck_Membranophones__Bass_Drum_2', r'rub'),
    'iron': ('Idiophones__Struck_Idiophones__Brake_Drum', r'Hammer_v[23]'),
    'cymbal-roll': ('VSCO_1_Percussion__varMetal__Cymbals__susp', r'roll(2_cresc|3_ff|4_fff_long)'), 'cymbal': ('VSCO_1_Percussion__varMetal__Cymbals__susp', r'hit_(softmall_ff|metal_2_f+)\.'),
}


def read(file):
    sr, x = wavfile.read(file)
    if x.dtype.kind == 'i':
        x = x.astype(np.float32) / np.iinfo(x.dtype).max
    x = x.astype(np.float32)
    if x.ndim == 1:
        x = np.stack([x, x], 1)
    x = x[:, :2]
    if sr != SR:
        g = np.gcd(sr, SR)
        x = sg.resample_poly(x, SR // g, sr // g, axis=0).astype(np.float32)
    return x


def pitch_of(x, near):
    """Its pitch (MIDI, a fraction): the best of the named note in any octave, by how much of the sound its harmonics hold."""
    m = x.mean(1)
    e = np.abs(sg.fftconvolve(m ** 2, np.ones(4410) / 4410, 'same'))
    a = int(np.argmax(e))
    seg = m[max(0, a - 4000):a + 48000]
    seg = seg * np.hanning(len(seg))
    n = 1 << 18
    S = np.abs(np.fft.rfft(seg, n))
    f = lambda q: S[np.minimum(np.rint(q).astype(int), len(S) - 1)]
    best = (-1, near)
    for octave in range(-2, 4):
        for cents in np.arange(-70, 71, 2):
            p = near + 12 * octave + cents / 100
            h = hz(p) * np.arange(1, 13)
            if h[0] < 25 or h[0] > 2400:
                continue
            on, off = f(h * n / SR), f((h - h[0] / 2) * n / SR)
            s = float(np.sum((on - 1.0 * off) / np.arange(1, 13) ** .3))
            if s > best[0]:
                best = (s, p)
    return best[1]


#: The five drums as they were tuned (the lowest strong partial of their hits and rolls, measured).
TIMPANI = {1: 41.5, 2: 46.7, 3: 49.5, 4: 52.0, 5: 54.6}
_pitch, _bank, _raw = None, {}, {}


def bank(name):
    """[(pitch, loudness 0..1 among its fellows, file)] of an instrument."""
    global _pitch
    cache = os.path.join(HOME, 'pitch.json')
    if _pitch is None:
        _pitch = json.load(open(cache)) if os.path.exists(cache) else {}
    if name in _bank:
        return _bank[name]
    d = KIT[name][0]
    out, new = [], False
    for f in sorted(os.listdir(os.path.join(HOME, 's', d))):
        if KIT[name][1] not in f or not f.endswith('.wav'):
            continue
        key = f'{d}/{f}'
        if key not in _pitch:
            t = re.search(r'Timpani(\d)', f)
            m = re.search(r'_([A-G]#?\d)_', f)
            x = read(os.path.join(HOME, 's', key))
            if t:
                near = TIMPANI[int(t[1])]
            else:
                near = pitch_of(x, midi(m[1]))
            k = np.sort(np.abs(x).max(1))[int(len(x) * .98)]
            _pitch[key] = [float(near), float(k)]
            new = True
        layer = re.search(r'_v(\d)', f)
        soft = int(layer[1]) if layer else 1 if '_p.' in f else 3 if '_f.' in f else 2
        out.append((_pitch[key][0], soft, key))
    # (Two takes of one note an octave apart: the lower is the note, the upper its first harmonic.)
    called = lambda key: re.search(r'_([A-G]#?\d)_', key + '_')
    for i, (p, soft, key) in enumerate(out):
        if called(key):
            low = min(q for q, _, k in out if called(k)[1] == called(key)[1])
            if 11 < p - low < 13:
                out[i] = (p - 12, soft, key)
    if new:
        json.dump(_pitch, open(cache, 'w'), indent=0)
    _bank[name] = out
    return out


def raw(key):
    """
    A sample at one level (its loudness is the player's to say), from where it speaks: a bow's slow start is cut to a
    fifteenth of a second, or every long note of the strings would come up to half a second late.
    """
    if key not in _raw:
        x = read(os.path.join(HOME, 's', key))
        a = np.abs(x).max(1)
        x = x[max(0, int(np.argmax(a > a.max() * .02)) - 60):]
        e = np.sqrt(np.maximum(0, sg.fftconvolve((x ** 2).sum(1), np.ones(882) / 882, 'same')))
        if re.search(r'spic|stac|Spic|Harp|Timpani\d_Hit', key):
            _raw[key] = x * np.float32(.2 / (e.max() + 1e-9))
        else:
            m = float(np.median(e[int(.3 * SR):int(1.6 * SR)]))
            spoken = int(np.argmax(e > .65 * m))
            _raw[key] = x[max(0, spoken - int(.065 * SR)):] * np.float32(.14 / (m + 1e-9))
    return _raw[key]


def speed(x, rate):
    n = int((len(x) - 4) / rate)
    at = np.arange(n) * rate
    return np.stack([map_coordinates(x[:, c], [at], order=3, mode='constant', prefilter=False) for c in (0, 1)], 1)


class Stage:
    """Where everybody sits. Three hands of sound: dry, and what is sent to the hall."""

    def __init__(self, seconds, seed=11):
        self.n = int(seconds * SR)
        self.dry = np.zeros((self.n, 2), np.float32)
        self.hall = np.zeros((self.n, 2), np.float32)
        self.parts = {}
        self.rng = np.random.default_rng(seed)
        self.part = None

    def put(self, x, at, gain=1.0, pan=0.0, hall=0.35, part='all'):
        i = int(round(at * SR))
        if i < 0:
            x, i = x[-i:], 0
        x = x[:max(0, self.n - i)]
        if not len(x):
            return
        th = (pan + 1) * np.pi / 4
        g = np.array([np.cos(th), np.sin(th)], np.float32) * np.float32(gain * 1.414)
        y = x * g
        self.dry[i:i + len(y)] += y * np.float32(1 - .4 * hall)
        self.hall[i:i + len(y)] += y * np.float32(hall)
        k = self.parts.setdefault(part, np.zeros(self.n // 441 + 2))
        e = np.add.reduceat((y ** 2).sum(1), np.arange(0, len(y), 441))
        k[i // 441:i // 441 + len(e)] += e[:len(k) - i // 441]


def choose(name, m, loud, n, rng):
    """The n samples to play a note with: the layer for how loud, the nearest in pitch."""
    b = bank(name)
    layers = sorted({s for _, s, _ in b})
    want = layers[min(len(layers) - 1, int(loud * len(layers)))]
    c = sorted(b, key=lambda s: abs(s[0] - m) + 3.2 * abs(s[1] - want) + rng.uniform(0, .6))
    return [c[i % min(len(c), max(2, n))] for i in range(n)]


SEAT = {'cellos': .32, 'violas': .12, 'violins': -.38, 'basses': .45, 'horns': -.22, 'horn': -.2, 'trombones': .3, 'tuba': .36, 'trumpets': .12, 'violin': -.08, 'flute': -.06, 'oboe': .06, 'harp': -.34, 'timpani': .05, 'timpani-roll': .05}
HALL = {'violin': .5, 'horn': .6, 'horns': .5, 'trombones': .42, 'tuba': .4, 'trumpets': .45, 'flute': .55, 'oboe': .5, 'harp': .5, 'timpani': .4, 'timpani-roll': .45, 'basses': .28, 'cellos': .36, 'violas': .4, 'violins': .45}


def play(st, name, at, note, length, loud=.6, to=None, gain=1.0, attack=None, release=.28, bend=None, hall=None, pan=None, part=None):
    """One note. `loud` 0..1 (which recording, how strong); `to`: how loud it has become at its end; `bend`: [(second, semitones)]."""
    m = midi(note) if isinstance(note, str) else note
    base = name.split('-')[0]
    _, _, players, speak = KIT[name]
    short = name.endswith('-short') or base in ('harp', 'timpani')
    attack = speak if attack is None else attack
    rng = st.rng
    end = loud if to is None else to
    top = max(loud, end)
    got = choose(name, m, top, players, rng)
    for i, (p, _, key) in enumerate(got):
        x = raw(key)
        tune = (0 if players == 1 else rng.uniform(-.07, .07))
        rate = 2 ** ((m - p + tune) / 12)
        late = 0 if players == 1 else abs(rng.normal(0, .009))
        need = int((length + release + .05) * SR)
        if bend:
            tt = np.arange(need) / SR
            r = rate * 2 ** (np.interp(tt, [b[0] for b in bend], [b[1] for b in bend]) / 12)
            pos = np.cumsum(r)
            pos = pos[pos < len(x) - 4]
            y = np.stack([map_coordinates(x[:, c], [pos], order=3, mode='constant', prefilter=False) for c in (0, 1)], 1)
        else:
            y = speed(x[:int(need * rate) + 8], rate)
            if not short and len(y) < need - 200:
                # (A note longer than the recording: its own middle again, blended in.)
                body = len(y)
                a, f = int(body * .35), int(.35 * SR)
                loop = y[a:int(body * .9)]
                w = np.sin(np.linspace(0, np.pi / 2, f))[:, None]
                y = y[:int(body * .9)]
                while len(y) < need and len(loop) > 2 * f:
                    j = y[-f:] * w[::-1] + loop[:f] * w
                    y = np.concatenate([y[:-f], j, loop[f:]])
        y = y[:need].copy()
        t = np.arange(len(y)) / SR
        if short:
            env = np.full(len(y), .25 + .75 * loud)
            if length < 90 and base in ('harp',):
                env *= np.where(t > length, np.exp(-(t - length) / .35), 1)
        else:
            u = np.clip(t / max(length, .01), 0, 1)
            env = (.12 + .88 * (loud + (end - loud) * u) ** 1.35)
            env *= np.clip(t / max(attack, .03), 0, 1) ** .8
        if not short:
            env *= np.where(t > length, np.cos(np.clip((t - length) / release, 0, 1) * np.pi / 2) ** 2, 1)
        fade = min(300, len(y))
        env[-fade:] *= np.linspace(1, 0, fade)
        y *= env[:, None].astype(np.float32)
        if not short and abs(end - loud) > .15:
            # What grows louder grows brighter.
            soft = sg.sosfilt(sg.butter(1, 900, 'lp', fs=SR, output='sos'), y, axis=0).astype(np.float32)
            k = np.clip((loud + (end - loud) * np.clip(t / max(length, .01), 0, 1)) / max(top, .01), 0, 1)[:, None].astype(np.float32)
            y = soft * (1 - k) + y * k
        seat = SEAT.get(base, 0) if pan is None else pan
        spread = 0 if players == 1 else (i - (players - 1) / 2) * .12
        st.put(y, at + late, gain / players ** .6, seat + spread, HALL.get(base, .4) if hall is None else hall, part or name)


def hit(st, name, at, loud=1.0, rate=1.0, gain=1.0, pan=0.0, hall=.35, take=None, long=None, align=None, part=None):
    """A drum, a gong, a cymbal. `align` 'peak': its loudest moment is at `at` (a roll that arrives)."""
    d, rx = UNPITCHED[name]
    fs = sorted(f for f in os.listdir(os.path.join(HOME, 's', d)) if re.search(rx, f))
    f = fs[(int(st.rng.integers(len(fs))) if take is None else take) % len(fs)]
    key = f'{d}/{f}'
    if key not in _raw:
        x = read(os.path.join(HOME, 's', key))
        a = np.abs(x).max(1)
        x = x[max(0, int(np.argmax(a > a.max() * (.02 if align else .06))) - 40):]
        _raw[key] = x * ((1.7 if name.startswith('cymbal') else .7) / a.max())
    x = _raw[key]
    y = speed(x, rate) if rate != 1 else x.copy()
    if align == 'peak':
        e = sg.fftconvolve((y ** 2).sum(1), np.ones(2205), 'same')
        k = int(np.argmax(e))
        lead = min(k, int((long or 2) * SR))
        y = y[k - lead:].copy()
        r = np.linspace(0, 1, lead) ** 1.6
        y[:lead] *= r[:, None].astype(np.float32)
        at -= lead / SR
        t = np.arange(len(y) - lead) / SR
        y[lead:] *= np.exp(-t / .5)[:, None].astype(np.float32)
    elif long:
        t = np.arange(len(y)) / SR
        y *= np.where(t > long, np.exp(-(t - long) / .4), 1)[:, None].astype(np.float32)
    st.put(y, at, gain * loud, pan, hall, part or name)


# ── the choir ─────────────────────────────────────────────────────────────────────────────────────
VOWEL = {  # formants: Hz, dB, width (men; women's a sixth higher)
    'ah': [(660, 0, 90), (1080, -5, 100), (2450, -20, 130), (2950, -22, 150), (3500, -30, 200)],
    'oh': [(430, 0, 70), (820, -9, 90), (2400, -26, 130), (2850, -26, 150), (3400, -34, 200)],
    'oo': [(330, 0, 60), (640, -16, 80), (2300, -34, 130), (2800, -34, 150), (3300, -40, 200)],
}


def choir(st, at, notes, length, vowel='ah', loud=.6, to=None, gain=1.0, each=4, attack=.18, release=.5, slide=0.0, hall=.7, part='choir'):
    """`notes` sung by `each` voices apiece. `slide`: semitones they have moved by the end."""
    rng = st.rng
    n = int((length + release) * SR)
    t = np.arange(n) / SR
    end = loud if to is None else to
    for note in notes:
        m = midi(note) if isinstance(note, str) else note
        for v in range(each):
            high = m >= 60
            lag = abs(rng.normal(0, .035))
            # Each its own wander, vibrato that comes in late, and scoop up to the note.
            w = np.interp(t, np.arange(0, length + release + .4, .19), rng.normal(0, .07, int((length + release + .4) / .19) + 1)[:len(np.arange(0, length + release + .4, .19))])
            vib = rng.uniform(.12, .3) * np.clip((t - .25) / .7, 0, 1) * np.sin(TAU * rng.uniform(4.7, 6.0) * t + rng.uniform(0, TAU))
            p = m + rng.normal(0, .06) + w + vib - .5 * np.exp(-t / .06) + slide * np.clip(t / length, 0, 1) ** 1.5
            f = hz(p)
            ph = TAU * np.cumsum(f) / SR
            up = 1.17 if high else 1.0
            size = rng.uniform(.95, 1.05)
            f0 = hz(m)
            L = np.clip(loud + (end - loud) * np.clip(t / length, 0, 1), 0, 1)
            y = np.zeros(n, np.float32)
            for h in range(1, int(min(48, 5200 / f0)) + 1):
                q = h * f0
                a = sum(lin(db) / (1 + ((q - F * up * size) / (B * 1.3)) ** 2) for F, db, B in VOWEL[vowel])
                a = (a + .012) * h ** -.55
                if a < 1e-4:
                    continue
                y += (a * np.sin(ph * h + rng.uniform(0, TAU)) * L ** (1 + .035 * h)).astype(np.float32)
            air = rng.normal(0, 1, n).astype(np.float32)
            air = sg.sosfilt(sg.butter(2, [900, 4200], 'bp', fs=SR, output='sos'), air) * .012 * L
            env = np.clip(t / (attack * rng.uniform(.8, 1.3)), 0, 1) ** 1.3 * np.where(t > length, np.cos(np.clip((t - length) / release, 0, 1) * np.pi / 2) ** 2, 1)
            y = y / (np.sqrt(np.mean((y[n // 4:] / np.maximum(L[n // 4:], .05)) ** 2)) + 1e-9) * .1 + air
            y = (y * env).astype(np.float32)
            st.put(np.stack([y, y], 1), at + lag, gain * .62 / each ** .5, rng.uniform(-.75, .75), hall, part)


def piano(st, notes, start, end, pedals):
    """The game's own piano (tools/music/piano.mjs). `notes`: (which, when, how hard 0..1[, held]); `pedals`: when it is changed."""
    job = dict(start=start, seconds=end - start, notes=[dict(t=t - start + .02, len=(held or [.5])[0], m=midi(n) if isinstance(n, str) else n, v=int(30 + 75 * v)) for n, t, v, *held in notes],
               pedal=[dict(t=max(0, p - start + k), on=on) for p in [start] + pedals for k, on in ((0, False), (.09, True))])
    f = os.path.join(HOME, 'out', 'piano.json')
    json.dump(job, open(f, 'w'))
    subprocess.run(['node', os.path.join(ROOT, 'tools/music/opening-piano.mjs'), f, f.replace('.json', '.wav')], check=True)
    x = read(f.replace('.json', '.wav'))
    st.put(x, start - .02, .62, 0, .3, 'piano')


# ── the hall ──────────────────────────────────────────────────────────────────────────────────────
def hall_ir(rt=2.6, pre=.024, seed=5):
    """A big wooden hall: a few first echoes, then a tail whose top goes sooner than its bottom."""
    rng = np.random.default_rng(seed)
    n = int(rt * 1.35 * SR)
    t = np.arange(n) / SR
    out = np.zeros((n, 2), np.float32)
    for c in (0, 1):
        x = rng.normal(0, 1, n)
        y = np.zeros(n)
        for lo, hi, k in ((40, 160, 1.05), (160, 500, 1.1), (500, 1500, 1.0), (1500, 4000, .72), (4000, 9000, .42)):
            y += sg.sosfilt(sg.butter(2, [lo, hi], 'bp', fs=SR, output='sos'), x) * np.exp(-6.9 * t / (rt * k)) * (1 if hi < 4100 else .55) * (.62 if lo < 100 else 1)
        y *= np.clip(t / .035, 0, 1) ** .8
        for _ in range(9):
            d = int(rng.uniform(.008, .075) * SR)
            y[d] += rng.choice([-1, 1]) * 4.5 * np.exp(-d / SR / .05)
        out[:, c] = y
    out = np.concatenate([np.zeros((int(pre * SR), 2), np.float32), out])
    return out / np.sqrt((out ** 2).sum(0).mean())


def halled(st, wet=.9, rt=2.6):
    ir = hall_ir(rt)
    # (Each side hears a little of the other's sending.)
    a = st.hall @ np.array([[.8, .2], [.2, .8]], np.float32)
    w = np.stack([sg.fftconvolve(a[:, c], ir[:, c])[:st.n] for c in (0, 1)], 1)
    return st.dry + w.astype(np.float32) * wet


# ── finishing ─────────────────────────────────────────────────────────────────────────────────────
def eq(x, *bands):
    """('lp'|'hp', Hz) or ('peak'|'low'|'high', Hz, dB[, q])."""
    for b in bands:
        if b[0] in ('lp', 'hp'):
            x = sg.sosfilt(sg.butter(2, b[1], b[0], fs=SR, output='sos'), x, axis=0)
            continue
        kind, f, gain = b[:3]
        q = b[3] if len(b) > 3 else .707
        A, w = 10 ** (gain / 40), TAU * f / SR
        c, al = np.cos(w), np.sin(w) / (2 * q)
        if kind == 'peak':
            B, a = [1 + al * A, -2 * c, 1 - al * A], [1 + al / A, -2 * c, 1 - al / A]
        else:
            s, k = 2 * np.sqrt(A) * al, (1 if kind == 'high' else -1)
            B = [A * (A + 1 + k * (A - 1) * c + s), -2 * k * A * (A - 1 + k * (A + 1) * c), A * (A + 1 + k * (A - 1) * c - s)]
            a = [A + 1 - k * (A - 1) * c + s, 2 * k * (A - 1 - k * (A + 1) * c), A + 1 - k * (A - 1) * c - s]
        x = sg.lfilter(np.array(B) / a[0], np.array(a) / a[0], x, axis=0)
    return x.astype(np.float32)


def limit(x, ceiling=-1.5, look=.004, release=.16):
    """Nothing over the ceiling: turned down just before it would be, and slowly up again."""
    from scipy.ndimage import maximum_filter1d, uniform_filter1d
    c = lin(ceiling)
    n = int(look * SR)
    over = maximum_filter1d(np.maximum(1, np.abs(x).max(1) / c), 2 * n + 1)
    d = np.log(over)
    step = 64
    e = np.maximum.reduceat(d, np.arange(0, len(d), step))
    k = np.exp(-step / (release * SR))
    for i in range(1, len(e)):
        e[i] = max(e[i], e[i - 1] * k)
    g = np.maximum(np.interp(np.arange(len(d)), np.arange(len(e)) * step, e), d)
    g = uniform_filter1d(g, n)
    y = x * np.exp(-np.maximum(g, 0))[:, None]
    return np.clip(y, -c, c).astype(np.float32)


def write(file, x):
    os.makedirs(os.path.dirname(file), exist_ok=True)
    d = np.random.default_rng(1).uniform(-.5, .5, x.shape) / 32768
    wavfile.write(file, SR, np.clip((x + d) * 32767, -32768, 32767).astype(np.int16))


def loudness(file):
    s = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    s = s[s.rindex('Summary:'):]
    return dict(lufs=float(re.search(r'I:\s+(-?[\d.]+) LUFS', s)[1]), range=float(re.search(r'LRA:\s+(-?[\d.]+)', s)[1]), peak=float(re.search(r'Peak:\s+(-?[\d.]+)', s)[1]))


def mp3(wav, out, quality=3, rate=SR):
    os.makedirs(os.path.dirname(out), exist_ok=True)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-map_metadata', '-1', '-c:a', 'libmp3lame', '-q:a', str(quality), '-ar', str(rate), out], check=True)


def fetch():
    want = [(k[0], k[1], 'VSCO-2-CE') for k in KIT.values()] + [(d, rx, 'VCSL' if d[:4] in ('Memb', 'Idio') else 'VSCO-2-CE') for d, rx in UNPITCHED.values()]
    jobs = {}
    for repo in ('VSCO-2-CE', 'VCSL'):
        tree = json.loads(subprocess.run(['curl', '-sf', f'https://api.github.com/repos/sgossner/{repo}/git/trees/master?recursive=1'], capture_output=True, check=True).stdout)['tree']
        for t in tree:
            d, _, f = t['path'].rpartition('/')
            d = d.replace('/', '__').replace(' ', '_')
            if f.endswith('.wav') and any(d == w and r == repo and re.search(rx, f) for w, rx, r in want):
                jobs[f'{d}/{f}'] = f'https://raw.githubusercontent.com/sgossner/{repo}/master/' + urllib.parse.quote(t['path'])
    def one(j):
        out = os.path.join(HOME, 's', j[0])
        if not os.path.exists(out):
            os.makedirs(os.path.dirname(out), exist_ok=True)
            subprocess.run(['curl', '-sf', '--retry', '3', '-o', out + '.part', j[1]], check=True)
            os.replace(out + '.part', out)
    with ThreadPoolExecutor(4) as p:
        list(p.map(one, jobs.items()))
    print(len(jobs), 'recordings')


if __name__ == '__main__' and '--fetch' in sys.argv:
    fetch()
