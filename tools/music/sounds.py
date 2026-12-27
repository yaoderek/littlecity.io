"""The Empire's big sounds (Look 06, part 2), each built in layers: the crack, the body, the weight under it, the sky's answer, what falls after.

    python3 tools/music/sounds.py              every group: public/sound/empire/<group>.mp3 and its rows in src/life/lights/sound/bank.ts
    python3 tools/music/sounds.py missile …    only these groups (every other file, and its rows, stay as they are)
    python3 tools/music/sounds.py --check …    makes nothing for the page: measures, and draws each group's spectrogram into .context

Recordings: Joseph Sardin, BigSoundBank (CC0 1.0, https://bigsoundbank.com/licenses.html), by number (0831 fireworks, 1806/1807/1808/1023
explosions, 3113-3116 and 3179 thunder, 1022 falling stone, 2750/0706 wood and axe, 1590 mallet, 1588/1410/1411 small wooden knocks, 2216/0362 paper, 0378 a
lock, 1305 spade, 2516 cart, 0359/0619 chain, 0236/0237/0812 cheering, 0704 rooster, 0282 hens, 2343/2345/2347 sheep, 0284/0286 horse, 0916 dog,
1764 owl, 0819 frog, 2969/1906/1470/0100/1445/2857 the loops, 0306/0302/0305/0539 creaking, 1519/1521/1529-1531 water, 0698 and
0266 surf), NOAA's humpback (public domain), and VCSL's drums, gong and brake drum (CC0 1.0). Noise and falling tones are made here.
`node tools/empire-sound.mjs --fetch` and `python3 tools/music/orchestra.py --fetch` bring them. The Empire's other sounds: tools/empire-sound.mjs.
"""
import json, os, re, subprocess, sys
from storm import *

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PAGE = os.path.join(ROOT, 'public/sound/empire')
BANK = os.path.join(ROOT, 'src/life/lights/sound/bank.ts')
WORK = os.path.join(ROOT, '.context/orchestra.noindex/out')
GAP = .12
LEAD, AFTER = .3, .1  # (a loop's file goes round a little at both ends: ./empire-sound.mjs)

mono = lambda x: x.mean(1) if x.ndim == 2 else x
secs = lambda x: len(x) / SR


# ── the workbench ────────────────────────────────────────────────────────────────────────────────

def cut(name, a, length, rate=1.0, hp=None, lp=None, fade=(.003, .3), level=1.0):
    """A piece of a recording at an even level (its loudest twentieth of a second)."""
    return even(mono(rec(name, a, length, rate, hp=hp, lp=lp, fade=fade))) * level


def loudest(x):
    n = int(.05 * SR)
    c = np.cumsum(np.concatenate([[0], np.asarray(x, np.float64) ** 2]))
    return float(np.sqrt((c[n:] - c[:-n]).max() / n)) if len(x) > n else float(np.sqrt(np.mean(x ** 2)))


def even(x):
    return np.asarray(x, np.float32) / (loudest(x) + 1e-9) * .25


def drive(x, k):
    """Pushed, as a great noise pushes air (and a microphone): denser, never harder than 1."""
    return (np.tanh(np.asarray(x) * k) / np.tanh(k)).astype(np.float32)


def body(x, db=7, lo=170, hi=1500):
    """The middle brought forward: what a laptop's or a phone's speaker has of a great noise."""
    return x + sg.sosfilt(sg.butter(1, (lo, hi), 'bp', fs=SR, output='sos'), x).astype(np.float32) * (10 ** (db / 20) - 1)


def lay(*layers, seconds=None):
    """Layers [sound, at, gain] summed."""
    n = int(max(len(x) + a * SR for x, a, _ in layers)) + 1 if seconds is None else int(seconds * SR)
    out = np.zeros(n, np.float32)
    for x, a, g in layers:
        i = int(a * SR)
        x = mono(x)[:max(0, n - i)]
        out[i:i + len(x)] += x * g
    return out


def die(seconds, tau, attack=.001):
    t = np.arange(int(seconds * SR)) / SR
    return (np.minimum(1, t / attack) * np.exp(-t / tau)).astype(np.float32)


def burst(seconds, tau, top, floor, seed, slope=-.3, fall=.12, attack=.0015):
    """Noise that breaks out bright and closes down: its top falls from `top` to `floor` (Hz) with `fall`."""
    n = int(seconds * SR)
    x = mono(noise(seconds, 25, 16000, seed, slope))[:n]
    B, H = 1024, 512
    w = np.hanning(B + 1)[:B]
    f = np.fft.rfftfreq(B, 1 / SR)
    out = np.zeros(n + B)
    x = np.concatenate([np.zeros(H), x, np.zeros(B)])
    for i in range(0, n, H):
        c = floor + (top - floor) * np.exp(-(i / SR) / fall)
        seg = np.fft.irfft(np.fft.rfft(x[i:i + B] * w) / (1 + (f / c) ** 4), B)
        out[max(0, i - H):i - H + B if i >= H else B - H] += seg if i >= H else seg[H - i:] if i else seg[H:]
    return even(out[:n] * die(seconds, tau, attack))


def outside(x, wet, seconds, seed, top=1500, first=.16):
    """The open air's answer: no room, but the sea, the cliffs and the clouds, later and darker the farther."""
    r = np.random.default_rng(seed)
    n = int(seconds * SR)
    ir = np.zeros(n)
    for k in range(9):  # (Each a slope somewhere: a smear of echoes, not one)
        at = first * (1.45 ** k) * (1 + .2 * r.random())
        w = .05 + .16 * k
        m = int(w * SR)
        i = int(at * SR)
        if i + 10 >= n:
            break
        p = r.normal(0, 1, m) * np.hanning(m) * .8 ** k / np.sqrt(m)
        p = sg.sosfilt(sg.butter(2, max(140, top * .72 ** k), 'lp', fs=SR, output='sos'), p)
        ir[i:i + m] += p[:n - i][:m] if i + m > n else p
    t = np.arange(n) / SR
    roll = r.normal(0, 1, n) * np.minimum(1, t / .3) * np.exp(-t / (seconds * .3)) / np.sqrt(n) * .8
    ir += sg.sosfilt(sg.butter(2, 260, 'lp', fs=SR, output='sos'), roll)
    ir *= np.minimum(1, (n - np.arange(n)) / (.25 * n))
    y = sg.fftconvolve(np.concatenate([x, np.zeros(n)]), ir)[:len(x) + n]
    y = y / (loudest(y) + 1e-9) * loudest(x) * wet
    y[:len(x)] += x
    return y.astype(np.float32)


def crackle(n, seconds, tau, seed, lo=.0, small=(.5, 1.4), lp=7000):
    """What falls after: pops of the fireworks and stones, thick at first and thinning."""
    r = np.random.default_rng(seed)
    pops = (6.74, 23.73, 50.22, 85.56, 100.98, 135.26, 141.45, 75.67)
    out = []
    for k in range(n):
        a = lo + min(seconds - .2, r.exponential(tau))
        out.append((cut('0831', pops[k % len(pops)] - .004, .16, r.uniform(*small), hp=250, lp=lp, fade=(.001, .1)), a, .5 * r.uniform(.15, 1) * np.exp(-(a - lo) / (tau * 1.6))))
    return lay(*out)


def slide(seconds, seed, shape, rate=(.55, 1.1), n=9, lp=5200):
    """Stone in quantity: the same fall of it again and again, each a piece from elsewhere at its own pace, `n` a second. `shape`: how
    much comes down when [(second, share), …]."""
    r = np.random.default_rng(seed)
    out = []
    for i in range(int(seconds * n)):
        t = (i + r.random()) / n
        share = np.interp(t, [p[0] for p in shape], [p[1] for p in shape])
        if share < .03:
            continue
        x = even(drive(cut('1022', float(r.choice((1.7, 2.6, 3.4, 5.2, 11.7, 13.2, 16.6, 18.6, 19.6))) + .4 * r.random(), .8, r.uniform(*rate), hp=70, lp=lp, fade=(.03, .5)), 3))
        out.append((x, t, share * r.uniform(.4, 1)))
    return even(lay(*out))


def close(x, seconds, out=None):
    """Cut to length, dying away at its end."""
    n = int(seconds * SR)
    x = np.array(x[:n], np.float32)
    m = min(len(x), int((out or seconds * .45) * SR))
    k = (np.cos(np.linspace(0, np.pi / 2, m)) ** 1.5).astype(np.float32)
    x[-m:] *= k if x.ndim == 1 else k[:, None]
    return x


def sub(f0, f1, seconds, k=1.6):
    """The weight: a falling tone, pushed so that a small speaker has its overtones."""
    return even(drive(mono(thump(f0, f1, seconds)), k))


def struck(name, take, rate=1.0, seconds=2.0, lp=None):
    """A drum, a gong or iron of the orchestra's."""
    st = Stage(seconds + 1, seed=take + 3)
    hit(st, name, .5, 1.0, rate, 1.0, 0, 0, take)
    x = mono(st.dry)
    i = int(np.argmax(np.abs(x) > np.abs(x).max() * .05))
    return even(shaped(x[max(0, i - 40):][:int(seconds * SR)][:, None].repeat(2, 1), lp=lp, fade=(.0005, seconds * .4)).mean(1))


# ── the sounds: group → name → (level in dB of its loudest twentieth of a second, [a take, …]) ───────

POPS = (108.02, 75.67, 44.94, 54.43, 141.45, 72.66, 60.98, 97.55, 99.67)


def bang(k, size=1.0, seconds=2.8, crack=1.0, tail=.32, thunder=.16):
    """Powder going off, near: `size` the piece's (1 a ship's long gun)."""
    p = POPS[k % len(POPS)] - .003
    r = 1 / size
    x = lay(
        (cut('0831', p, .5, .95 * r, hp=500, fade=(.0005, .3)), 0, .75 * crack),
        (burst(.16, .02, 11000, 2500, 40 + k, .1, .02, .0004), 0, .75 * crack),
        (cut('0831', p, .9, .42 * r, lp=2400, fade=(.001, .6)), .002, 1.0),
        (cut('1806', 0, .69, (.62 + .05 * (k % 3)) * r, lp=3000, fade=(.002, .3)), .001, 1.0),
        (burst(.9 * size, .13 * size, 4200, 180, 60 + k, -.5, .07 * size), .003, 1.15),
        (sub(98 * r, 34 * r ** .5, .95 * size), .002, 1.05))
    x = drive(body(x), 1.6)
    x = outside(x, tail, seconds, 80 + k)
    t = ((1.35, '3113'), (1.75, '3113'), (2.1, '3113'), (1.4, '3114'), (2.4, '3114'))[k % 5]
    return close(lay((x, 0, 1), (cut(t[1], t[0], 2.4, .85, lp=500, fade=(.25, 1.6)), .12, thunder)), seconds, seconds * .6)


def far(k, seconds=3.4):
    """The same over a long way of water: no crack, a bump and a long roll."""
    x = lay((cut('1023', 0, 2.6, (.9, .74, 1.05, .82)[k], lp=700, fade=(.03, 1.4)), 0, .7),
            (sub(72, 34, .8, 1.2), .01, .55), (burst(1.4, .4, 900, 160, 160 + k, -.4, .3, .03), .004, .8))
    x = outside(x, 1.1, seconds, 170 + k, 700, .2)
    return close(shaped(x[:, None].repeat(2, 1), lp=900).mean(1), seconds, seconds * .7)


def mortar(k, seconds=3.0):
    """A fat hollow thud, the tube ringing a little, and the shell going up."""
    x = drive(body(lay((cut('0831', POPS[(k + 3) % 9] - .003, .8, .3, lp=1300, fade=(.001, .5)), 0, .9), (sub(74, 29, 1.2), 0, 1.35),
                  (burst(.7, .12, 3400, 260, 200 + k, -.3, .07), .002, 1.5), (struck('drum-hard', k, .8, 1.4), 0, .5)), 6), 1.5)
    t = np.arange(int(1.1 * SR)) / SR
    up = burst(1.1, 9, 2600, 700, 210 + k, .2, .35, .1) * np.sin(np.pi * np.minimum(1, t / 1.1)) ** 2
    return close(lay((outside(x, .3, seconds, 215 + k), 0, 1), (up, .12, .11)), seconds, seconds * .6)


def past(k, seconds=.85, top=1700, at=.4, deep=.45):
    """Iron going by: air torn, its pitch dropping as it passes."""
    n = int(seconds * SR)
    t = np.arange(n) / SR
    u = (t - at) / .055
    near = 1 / (1 + u * u * .22)
    x = mono(noise(seconds, 60, 14000, 300 + k, .1))[:n]
    B, out = 2048, np.zeros(n + 2048)
    w = np.hanning(B + 1)[:B]
    f = np.fft.rfftfreq(B, 1 / SR)
    x = np.concatenate([x, np.zeros(B)])
    for i in range(0, n, B // 4):
        c = top * (1 + (deep - 1) / (1 + np.exp(-((i + B / 2) / SR - at) / .03))) * (1 + .07 * np.sin(i * .0031 + k))
        out[i:i + B] += np.fft.irfft(np.fft.rfft(x[i:i + B] * w) * (np.exp(-(np.log2(np.maximum(f, 20) / c) / .42) ** 2) + .25 * np.exp(-(np.log2(np.maximum(f, 20) / (c * .3)) / .7) ** 2)), B)
    flutter = 1 + .35 * np.sin(TAU * (34 + 5 * k) * t) * near
    return close(even(out[:n] * near ** 1.5 * flutter), seconds, .2)


def splinters(k, n=5, seed=0):
    r = np.random.default_rng(400 + k + seed)
    src = ((18.72, 1.0), (11.45, .9), (18.95, .8))
    return lay(*[(cut('0706', (14.4, 2.6, 13.0)[int(r.integers(3))], .4, r.uniform(.8, 1.5), hp=300, lp=6500, fade=(.001, .25)), .05 + r.exponential(.22), r.uniform(.12, .4)) for _ in range(n)],
               (cut('2750', *src[k % 3], .95, hp=350, lp=7000, fade=(.05, .6)), .02, .16))


def knock(a, d, rate, tau, lp):
    """Planks struck: only the blow of it, not the clatter that goes on."""
    x = cut('2750', a, d, rate, hp=110, lp=lp, fade=(.001, .2))
    return even(x * die(secs(x) + .01, tau)[:len(x)])


def wood(k, size=1.0, seconds=1.5):
    """A ball through planks: the smack, the hull's hollow body, splinters coming down."""
    a, d = ((18.72, 1.0), (11.45, .9), (18.95, .8))[k % 3]
    x = lay((burst(.12, .018, 8000, 1500, 420 + k, 0, .02, .0005), 0, .7), (knock(a, d, (.72, .64, .58, .8, .52)[k % 5] / size, .13 * size, 4200), 0, 1.2),
            (cut('0706', (14.4, 2.6, 13.0)[k % 3], .5, .55 / size, lp=2400, fade=(.001, .3)), 0, .8), (sub(128 / size, 48 / size, .4 * size), 0, .85),
            (cut('0831', POPS[k] - .003, .4, .5 / size, lp=1600, fade=(.001, .3)), 0, .5))
    return close(lay((drive(x, 1.8), 0, 1), (splinters(k), 0, .7)), seconds, .7)


def stone(k, seconds=2.0):
    """A ball on a wall: the crack, the block's dull ring, chips and grit running down."""
    a, d = ((16.55, 1.3), (11.7, .95), (13.2, .8), (3.4, 1.2))[k]
    x = lay((burst(.2, .022, 10000, 2200, 440 + k, .1, .025, .0004), 0, .9), (cut('0831', POPS[(k + 5) % 9] - .003, .4, .6, lp=3200, fade=(.0008, .3)), 0, .8),
            (cut('1022', a, d, .62, lp=3400, fade=(.002, .5)), .004, .9), (sub(112, 44, .42), 0, .9))
    grit = lay(*[(cut('1022', b, .5, q, hp=700, lp=8000, fade=(.01, .35)), .16 + .23 * i, .3 * .72 ** i) for i, (b, q) in enumerate(((a + .1, 1.5), (11.9, 1.8), (13.4, 1.6), (17.0, 2.0)))])
    return close(outside(lay((drive(x, 1.8), 0, 1), (grit, 0, .8)), .16, 1.2, 450 + k), seconds, .9)


def water(k, size=1.0, seconds=2.8):
    """A ball into the sea: the slap, the hole it makes, the column falling back."""
    s, a, d = (('1519', .1, 1.9), ('1521', .06, 2.2), ('1530', .08, 1.5), ('1531', 0, 1.3))[k % 4]
    s2, a2, d2 = (('1521', .06, 2.2), ('1519', .1, 1.9), ('1521', .3, 1.9), ('1519', .3, 1.6))[k % 4]
    fall = burst(1.7 * size, .5 * size, 5200, 1500, 470 + k, .0, .6, .35)
    x = lay((burst(.14, .02, 7000, 1200, 480 + k, -.1, .02, .0008), 0, .5), (cut(s, a, d, .85 / size, lp=6500, fade=(.002, .8)), 0, .9), (cut(s2, a2, d2, .52 / size, lp=2600, fade=(.004, .9)), .015, .8),
            (sub(92 / size, 33 / size ** .5, .6 * size), .004, .85), (fall, .32 * size, .22), (cut('1529', .03, 1.2, 1.15, hp=400, lp=7000, fade=(.05, .6)), .75 * size, .22))
    return close(drive(x, 1.5), seconds, seconds * .5)


def explode(k, size=1.0, seconds=4.2, debris=1.0):
    """A shell or a bomb going off near: a crack, a ball of fire that shoves, the sky's answer, bits coming down."""
    p = POPS[(k * 2 + 1) % 9] - .003
    x = lay((burst(.3, .03, 13000, 2600, 500 + k, .15, .03, .0004), 0, 1.0), (cut('0831', p, .6, .7, hp=250, fade=(.0005, .4)), 0, .8), (cut('0831', p, 1.1, .28 / size, lp=1900, fade=(.001, .8)), .004, 1.1),
            (cut('1023', 0, 1.6, .7 / size, lp=2600, fade=(.002, 1)), .002, .8), (burst(1.7 * size, .3 * size, 5200, 150, 510 + k, -.55, .16 * size), .005, 1.4), (sub(82 / size, 27, 1.5 * size), .003, 1.3))
    x = outside(drive(body(x, 8), 2.0), .4, seconds, 520 + k, 1800)
    fire = burst(2.2 * size, .7 * size, 900, 240, 530 + k, -.6, .8, .12)
    return close(lay((x, 0, 1), (fire, .1, .3), (crackle(int(26 * debris), 2.6, .55, 540 + k, .3), 0, .5 * debris), (cut('1022', (1.7, 18.6, 3.4)[k % 3], 2.6, .95, hp=200, lp=5000, fade=(.3, 1.2)), .55, .16 * debris)), seconds, seconds * .55)


def her_hit(k, seconds=2.4):
    """Her own ship struck, from aboard: it is under her feet. The blow, the whole hull answering, a groan, bits on the deck."""
    a, d = ((18.72, 1.0), (11.45, .9), (18.95, .8))[k]
    x = drive(body(lay((wood(k, 1.15, 1.6), 0, 1.0), (sub(76, 30, .9), 0, 1.35), (struck('drum', k, .7, 1.4), 0, .7), (knock(a, d, .4, .24, 1300), .004, .9)), 5), 1.7)
    groan = cut('0306', (.3, 2.6, 4.6)[k], 1.3, (.5, .56, .46)[k], hp=60, lp=1500, fade=(.15, .8))
    return close(lay((x, 0, 1), (groan, .3, .42), (splinters(k, 7, 9), .12, .5)), seconds, 1.1)


def ship_break(k, seconds=4.6):
    """A ship giving up: her back breaks in three or four cracks, a mast comes down, the sea comes in."""
    r = np.random.default_rng(560 + k)
    at, t = [], 0.0
    for i in range(5):
        at.append(t)
        t += (.34, .16, .5, .27, .4)[(i + k) % 5] * r.uniform(.8, 1.2)
    cracks = [(wood((k + i) % 5, (1.35, 1.0, 1.55, 1.1, 1.3)[i], 1.5), a, (.95, .55, 1.0, .5, .8)[i]) for i, a in enumerate(at)]
    creak = cut('0306', (1.2, .3, 2.6)[k], 2.2, (.42, .36, .4)[k], hp=55, lp=1700, fade=(.1, 1.2))
    door = cut('0539', (.5, 3.0, 6.0)[k], 2.0, .5, hp=60, lp=1600, fade=(.2, 1.2))
    return close(outside(lay(*cracks, (creak, .15, .6), (door, .7, .32), (water(k, 1.5, 3.2), at[3] + .1, .75)), .2, 1.6, 570 + k), seconds, 1.9)


def sinking(k, seconds=6.4):
    """She goes under: water pouring in, timbers calling, the last air coming up."""
    r = np.random.default_rng(580 + k)
    swell = lambda x: x * (1 + .5 * np.sin(np.arange(len(x)) / SR * TAU * .43 + k)).astype(np.float32)
    pour = cut('0698', (30.0, 62.0)[k], 5.5, .55, hp=60, lp=1500, fade=(.6, 3.5))
    groans = [(cut('0306', a, 1.6, q, hp=45, lp=1000, fade=(.3, 1.2)), t, g) for a, q, t, g in (((1.2, .34, .2, .5), (4.6, .3, 2.2, .42)) if k == 0 else ((2.6, .3, .1, .5), (.3, .36, 1.9, .45)))]
    whale = cut('whale', (41.85, 25.75)[k], 1.6, .33, hp=45, lp=420, fade=(.6, 2))
    air = [(cut('1529', .03, .5, r.uniform(.35, .7), lp=1400, fade=(.02, .4)), 1.4 + 3.4 * r.random(), r.uniform(.1, .28)) for _ in range(9)]
    return close(lay((cut('1521', .06, 2.4, .42, lp=1300, fade=(.12, 2.6)), 0, .9), (swell(pour), 0, .6), *groans, (whale, 1.1, .22), *air, (sub(60, 26, 2, 1.2), .05, .4)), seconds, 3.2)


def crumble(k, seconds=5.0):
    """Masonry coming down, near: it slides, it lands, it goes on running."""
    run = slide(4.4, 600 + k, ([(0, .1), (.5, .8), (1.3, 1), (2.4, .4), (4.4, 0)], [(0, .5), (.4, 1), (1.0, .5), (1.7, .9), (4.4, 0)], [(0, .1), (1.0, .7), (1.8, 1), (2.6, .5), (4.4, 0)])[k])
    big = [(stone((k + i) % 4, 1.8), t, g) for i, (t, g) in enumerate((((.35, .4), (.8, .7), (1.35, .55)), ((.2, .7), (.55, .4), (1.7, .6)), ((.6, .4), (1.15, .5), (1.8, .75)))[k])]
    under = drive(lay((sub(58, 28, 1.8, 2), big[1][1], .8), (burst(3.6, 1.1, 420, 130, 610 + k, -.5, 1, .3), 0, .9)), 1.5)
    return close(outside(lay((run, 0, 1.1), (under, 0, .75), *big), .25, 1.8, 620 + k), seconds, 2.2)


# The missile.

def ignite(k, seconds=3.4):
    """Out of the tube and out of the sea: a cough under water, the water bursting, the motor catching with a crack and tearing away."""
    under = lay((sub(58, 30, .7), 0, 1), (cut('1521', .06, 1.4, .4, lp=500, fade=(.02, .6)), 0, .7))
    out = lay((water(k, 1.35, 2.8), 0, .9), (cut('1519', .1, 1.9, .62, lp=5000, fade=(.002, 1.4)), .02, .6))
    n = int(3.0 * SR)
    t = np.arange(n) / SR
    roar = tear(3.0, 620 + k)[:n] * (np.minimum(1, t / .03) * np.exp(-np.maximum(0, t - .35) / .85)).astype(np.float32)
    x = lay((under, 0, .7), (bang(k + 2, 1.25, 2.2, 1.0, .2, 0), .14, 1.0), (out, .12, .6), (roar, .15, 1.0))
    return close(outside(drive(body(x, 5), 1.8), .28, 2.4, 630 + k), seconds, 1.8)


def tear(seconds, seed, crisp=1.0):
    """A rocket motor: the low thunder of it, and the crackle over that (its pressure rises in a snap and sinks slowly: that is what
    makes the sound tear). Goes round without a seam: noise made of whole waves."""
    n = int(round(seconds * SR))
    r = np.random.default_rng(seed)
    f = np.fft.rfftfreq(n, 1 / SR)
    def ring(lo, hi, slope):
        X = np.fft.rfft(r.normal(0, 1, n)) / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 3) * (np.maximum(f, 20) / 200) ** slope
        y = np.fft.irfft(X, n)
        return y / np.sqrt(np.mean(y * y))
    low, mid = ring(28, 260, -.45), ring(150, 3200, -.5)
    # The crackle: snaps thrown at random, each a jump and a slow sinking, their size uneven.
    k = int(seconds * 520)
    snaps = np.zeros(n)
    np.add.at(snaps, r.integers(0, n, k), r.pareto(2.6, k) + .15)
    tail = np.exp(-np.arange(n) / SR / .0026) - .32 * np.exp(-np.arange(n) / SR / .008)
    snap = np.fft.irfft(np.fft.rfft(snaps) * np.fft.rfft(tail), n)
    snap = np.fft.irfft(np.fft.rfft(snap) / (1 + (140 / np.maximum(f, 1)) ** 2) / (1 + (f / 6500) ** 4), n)
    snap /= np.sqrt(np.mean(snap ** 2))
    slow = ring(1.2, 11, 0)  # (It is never steady)
    x = (low * .85 + mid * .5 + snap * .55 * crisp) * np.exp(.16 * slow)
    return even(np.tanh(x * .42))


def sonic(k, seconds=2.2):
    """Through the wall: two cracks a hair apart, as it is, then the thump that hits the chest, and it rolls away behind."""
    p = POPS[(k + 4) % 9] - .003
    one = lay((burst(.12, .012, 15000, 3500, 640 + k, .2, .015, .0003), 0, 1.3), (cut('0831', p, .5, .8, hp=200, fade=(.0004, .35)), 0, .9))
    x = drive(body(lay((one, 0, 1), (one, .034 + .006 * k, .8), (sub(118, 30, 1.0), .002, 1.35), (burst(.8, .15, 3000, 130, 650 + k, -.6, .08), .006, 1.0), (cut('1806', 0, .69, .5, lp=2200, fade=(.001, .3)), .002, .9)), 7), 2.0)
    return close(outside(x, .42, seconds, 660 + k, 1300, .12), seconds, 1.3)


def great(k, seconds=7.0):
    """The hit. The flash's crack; the ground jumps; the ball of fire shoves the air away; its wave comes past the eye a moment later; the
    mountain of it goes up, roaring; stones and burning things come down; it rolls round the sky. In stereo, and it is the loudest thing there is."""
    p = POPS[(k * 3 + 1) % 9] - .003
    first = drive(body(lay((burst(.5, .045, 15000, 3000, 700 + k, .15, .05, .0003), 0, 1.4), (cut('0831', p, .7, .5, fade=(.0005, .5)), 0, 1.0), (cut('0831', p, 1.2, .2, lp=1800, fade=(.001, 1)), .002, 1.1),
                      (cut('1806', 0, .69, .42, lp=2500, fade=(.001, .4)), .001, 1.0), (sub(74, 24, 2.4, 2.4), .002, 1.15), (burst(2.2, .42, 6500, 140, 710 + k, -.4, .26), .004, 2.0)), 10), 2.6)
    at = (.46, .52, .41)[k]
    wave = drive(body(lay((burst(1.8, .34, 3600, 110, 720 + k, -.65, .2, .02), 0, 1.4), (sub(56, 22, 2.0, 2.4), .015, .95), (cut('1023', 0, 1.6, .45, lp=1500, fade=(.004, 1.4)), .01, 1.0)), 7), 2.2)
    sides = []
    for s in (0, 1):
        q = 730 + k * 10 + s
        n = int(6.5 * SR)
        t = np.arange(n) / SR
        rising = tear(6.5, q, .35) * (np.minimum(1, t / .5) * np.exp(-np.maximum(0, t - .7) / 1.5)).astype(np.float32)
        rising = shaped(rising[:, None].repeat(2, 1), lp=850).mean(1)
        roll = even(drive(cut(('3116', '3114', '3115')[k], (.4, 1.15, .9)[k] + .35 * s, 6.0, .62, lp=420, fade=(.4, 5)), 7))
        bits = lay((crackle(46, 4.4, 1.2, q + 1, .9), 0, .5), *[(stone((k + i + s) % 4, 1.8), 1.3 + .55 * i + .2 * s, .28 * .8 ** i) for i in range(4)], (slide(4.2, q + 4, [(0, 0), (.6, .5), (1.3, 1), (4.2, 0)]), .9, .7))
        dust = burst(5, 1.5, 4200, 1600, q + 2, .1, 2, .9)
        x = lay((first, .0004 * s, 1.0), (wave, at + .011 * s, .8), (rising, .12, .95), (roll, .5, .45), (bits, 0, .5), (dust, .9, .07))
        sides.append(close(outside(x, .3, 3.2, q + 3, 1700, .3), seconds, 4.2))
    return np.stack(sides, 1)


def tick(k, seconds=.35):
    """The fuel's last seconds: iron on iron, small and dry."""
    return close(lay((struck('iron', k, 1.3, .35), 0, 1), (sub(190, 120, .1), 0, .4)), seconds, .25)


# The firework rocket (Fighting 41): small and crisp, a toy beside the missile.

def fuse(k, seconds=1.5):
    """It spits: a bright hiss that is never even, and a few specks flying off."""
    n = int(seconds * SR)
    r = np.random.default_rng(800 + k)
    x = mono(noise(seconds, 1800, 9500, 801 + k, .1))[:n]
    uneven = np.interp(np.arange(n), np.linspace(0, n, 70), r.uniform(.25, 1, 70) ** 1.6)
    grow = np.minimum(1, np.arange(n) / (.12 * SR)) * np.linspace(.7, 1, n)
    return close(lay((even(x * uneven * grow), 0, 1), (crackle(16, seconds, .7, 805 + k, .1, (1.4, 2.2), 9000), 0, .7)), seconds, .25)


def whistle(k, seconds=1.7):
    """Up: the puff that lifts it, then its whistle climbing and thinning, a wobble in it."""
    n = int(seconds * SR)
    t = np.arange(n) / SR
    hz = (1500 + 260 * k) * (1 + 1.05 * (1 - np.exp(-t / .55))) * (1 + .018 * np.sin(2 * np.pi * (11 + k) * t))
    p = 2 * np.pi * np.cumsum(hz) / SR
    tone = (np.sin(p) + .22 * np.sin(2 * p + .4) + .07 * np.sin(3 * p)) * np.minimum(1, t / .09) * np.exp(-np.maximum(0, t - .5) / .5)
    air = mono(noise(seconds, 900, 7000, 820 + k))[:n] * np.exp(-t / .55)
    return close(outside(lay((burst(.5, .12, 5200, 700, 823 + k, -.2, .1, .008), 0, 1.0), (even(air), 0, .55), (even(tone), .05, .5)), .16, 1.2, 826 + k, 3200, .1), seconds, .8)


def shell(k, seconds=2.4):
    """It opens: one clean crack, a round thump small enough for a toy, and the sky giving it back."""
    p = POPS[(k * 2 + 1) % 9] - .003
    x = drive(body(lay((burst(.2, .02, 14000, 3000, 840 + k, .2, .02, .0004), 0, 1.0), (cut('0831', p, .8, 1.0, hp=160, fade=(.0005, .5)), 0, 1.1), (sub(150, 62, .5), .002, .75)), 4), 1.6)
    return close(outside(x, .34, seconds, 845 + k, 2200, .15), seconds, 1.5)


def fizz(k, seconds=1.7):
    """The crackle after: a hundred little snaps, thick in the middle."""
    r = np.random.default_rng(860 + k)
    out = []
    for i in range(95):
        a = float(np.clip(r.normal(.55, .32), 0, seconds - .12))
        q = burst(.05, float(r.uniform(.004, .011)), 11000, 4200, 870 + 100 * k + i, .4, .01, .0003)
        out.append((q, a, float(r.uniform(.15, 1)) ** 1.5))
    return close(outside(lay(*out, (crackle(26, seconds, .5, 865 + k, .1, (1.2, 2.0), 10000), 0, .8)), .2, 1.2, 866 + k, 3600, .12), seconds, .5)


# What is tall coming down.

def gives(k, seconds=4.4):
    """A tower's foot goes: a crack like a gun, stone grinding on stone, the whole of it groaning as it leans."""
    grind = [(cut('1022', a, 1.6, q, lp=1300, fade=(.25, 1)), t, g) for a, q, t, g in (((5.2, .3, .25, .7), (1.7, .34, 1.4, .8)) if k == 0 else ((18.6, .3, .2, .7), (3.4, .33, 1.3, .8)))]
    groan = lay((cut('0306', (1.2, 2.6)[k], 2.0, .2, hp=35, lp=420, fade=(.7, 3)), .2, .6), (cut('whale', (13.95, 28.55)[k], 1.2, .24, hp=35, lp=300, fade=(1, 2)), .5, .4))
    return close(outside(lay((slide(3.6, 740 + k, [(0, .15), (.8, .3), (2.2, .8), (3.6, .9)], (.35, .8)), .4, .5), (stone(k, 2.0), 0, 1.2), (bang(k + 5, 1.2, 1.6, .7, .2, 0), .01, .6), *grind, (groan, 0, .6), (cut('3179', .35, 5, .7, lp=150, fade=(1, 3)), .1, .5)), .3, 2, 750 + k), seconds, 1.6)


def lands(k, seconds=3.2):
    """A piece the size of a house comes to the ground."""
    x = drive(body(lay((stone(k, 1.8), .0, .8), (sub(66, 25, 1.5, 2.2), 0, 1.1), (burst(1.2, .2, 2600, 120, 760 + k, -.6, .12, .004), .004, 1.2), (cut('1023', 0, 1.6, .55, lp=1600, fade=(.003, 1.2)), 0, .8), (struck('drum-hard', k + 1, .6, 1.6), 0, .5)), 6), 1.9)
    return close(outside(lay((x, 0, 1), (slide(2.2, 780 + k, [(0, 1), (.5, .8), (2.2, 0)]), .06, .6)), .3, 2.2, 770 + k), seconds, 1.7)


# Raiders.

def brass(notes, seconds, seed, push=2.2, lp=2600):
    """Ox horns: horns, trombones and a tuba in one breath, blown too hard. `notes`: [name, at, length, bend]."""
    st = Stage(seconds + 1, seed=seed)
    for note, at, length, bend in notes:
        m = midi(note)
        for name, up, g, late in (('trombones', 0, 1, 0), ('horns', 0, .9, .02), ('tuba', 0 if m < 48 else -12, .8, .01)):
            play(st, name, at + late, m + up, length, .95, 1.0, g, .12, .5, bend, 0, 0)
    x = mono(st.dry)[:int(seconds * SR)]
    return even(drive(even(shaped(x[:, None].repeat(2, 1), hp=55, lp=lp, fade=(.02, .4)).mean(1)) * 3, push))


def war_horn(k, seconds=5.2):
    """Over the water, before they are seen: one long low call that climbs and strains, and another answering it."""
    a = (('C2', .05, 1.5, [(0, -3), (.25, 0), (1.5, .2)]), ('G2', 1.6, 2.0, [(0, -5), (.18, 0), (1.5, 0), (2.4, -1.2)]))
    b = (('C2', .05, 2.9, [(0, -4), (.4, 0), (2.4, 0), (3.2, -2)]), ('D#2', 1.3, 1.9, [(0, -3), (.3, 0), (2.2, -1)]))
    c = (('A#1', .05, 1.2, [(0, -3), (.25, 0)]), ('F2', 1.25, .7, [(0, -4), (.12, 0)]), ('G2', 1.95, 1.7, [(0, -2), (.12, 0), (2, -1.5)]))
    x = brass((a, b, c)[k], 4.4, 800 + k)
    return close(outside(x, .55, seconds, 803 + k, 1100, .28), seconds, 2)


def war_horn_away(k, seconds=5.0):
    """Called off: it falls."""
    x = brass(((('G2', .05, 1.1, [(0, -2), (.2, 0)]), ('D#2', 1.15, .8, [(0, 2), (.15, 0)]), ('C2', 1.95, 2.0, [(0, 2), (.2, 0), (2.4, -3)])), (('G2', .05, 1.4, [(0, -2), (.2, 0), (1.5, -.5)]), ('C2', 1.5, 2.3, [(0, 5), (.3, 0), (2.6, -3)])))[k], 4.4, 810 + k)
    return close(outside(x, .5, seconds, 813 + k, 1000, .28), seconds, 2)


def war_drum(k, seconds=2.6):
    """A drum as wide as a man, on a ship's deck."""
    x = lay((struck('taiko', k, .72, 2.0), 0, 1), (struck('drum-hard', k * 2 + 1, .8, 2.0), .003, 1), (sub(78, 38, .9), 0, .7), (knock(18.72, 1.0, .6, .05, 2600), 0, .35))
    return close(outside(drive(body(x, 5), 1.6), .4, seconds, 820 + k, 900), seconds, 1.6)


def landing(k, seconds=3.4):
    """A longship run up the beach: the keel in the gravel, her planks jarring, men over the side."""
    gravel = slide(1.7, 830 + k, [(0, .4), (.25, 1), (.9, .8), (1.7, 0)], (1.3, 2.4), 22, 7500)
    feet = [(cut(('1529', '1530', '1531')[(i + k) % 3], (.03, .08, 0)[(i + k) % 3], .7, .75 + .09 * ((i * 5 + k) % 5), hp=180, lp=5000, fade=(.004, .5)), .75 + .21 * i + .06 * ((i * 7 + k) % 3), .34) for i in range(8)]
    return close(outside(lay((wood(k, 1.4, 1.5), .08, .9), (gravel, 0, .75), (sub(70, 34, .8), .06, .7), (cut('0306', (.3, 2.6, 4.6)[k], 1.4, .62, hp=80, lp=1800, fade=(.05, .8)), .1, .4), (water(k, .9, 2.0), .05, .4), *feet), .14, 1.2, 835 + k), seconds, 1.4)


def arms(k, seconds=2.2):
    """Axes on shield rims, out of time with each other."""
    r = np.random.default_rng(840 + k)
    out = []
    for i in range(12):
        a = .16 * i + .05 * r.random()
        out += [(knock(*((18.72, 1.0), (11.45, .9), (18.95, .8))[i % 3], r.uniform(.8, 1.15), .045, 3800), a, r.uniform(.4, .9)), (struck('iron', int(r.integers(6)), r.uniform(1.0, 1.5), .25, 6500), a + .004, r.uniform(.05, .2))]
    return close(outside(lay(*out), .16, .8, 845 + k), seconds, .5)


def ting(x):
    """A coin's first tick bent under, so that what rings is as loud as what clicks."""
    return even(np.tanh(x * 3))


def loot(k, seconds=1.9):
    """Her gold going: a chest's lid, and all of it sliding into a sack."""
    r = np.random.default_rng(850 + k)
    coins = [(ting(cut('0193', a, .5, r.uniform(.72, .95), hp=900, lp=5500, fade=(.003, .35))), .16 + .085 * i + .04 * r.random(), r.uniform(.25, .8) * (1 - i / 16)) for i, a in enumerate(r.choice((12.1, 16.38, 18.6, 22.85, 24.54), 13))]
    return close(lay((knock(11.45, .9, .8, .07, 3000), 0, .8), (cut('0539', (.5, 3.0, 6.0)[k], .4, 1.1, hp=150, lp=3000, fade=(.05, .2)), 0, .25), *coins, (sub(120, 60, .25), .3, .5)), seconds, .7)


def oars(k, seconds=1.7):
    """One pull at the oars."""
    return close(cut('1514', (8.0, 21.5, 40.0)[k], 1.7, .85, hp=60, lp=4500, fade=(.12, .7)), seconds, .7)


def alarm(k, seconds=6.2):
    """The town's bell, rung by somebody frightened."""
    r = np.random.default_rng(860 + k)
    t, out = 0.0, []
    for i in range(13):
        out.append((cut('0830', (9.3, 49.8, 19.96)[i % 3], 2.0, 1.22, hp=250, lp=3800, fade=(.002, 1.5)), t, r.uniform(.7, 1)))
        t += (.31, .38)[i % 2] + .03 * r.random()
    return close(outside(lay(*out), .25, 2, 865 + k, 2400), seconds, 1.7)


def iron_gun(k, seconds=3.4):
    """The Iron City's: a gun as long as a house, in an iron casemate that rings with it."""
    ring = lay((struck('iron', k, .3, 1.8, 2600), 0, 1), (struck('gong', k, .5, 2.6, 700), 0, .8))
    return close(outside(lay((bang(k + 1, 1.7, seconds, .9, .3, .2), 0, 1), (ring, .008, .26), (sub(60, 24, 1.8, 2.2), .004, .6)), .3, 2, 870 + k), seconds, 2)


# The great beasts.

def growl(x, hz, deep, seed):
    """A throat: the sound beaten at `hz`, unevenly."""
    n = len(x)
    r = np.random.default_rng(seed)
    f = np.interp(np.arange(n) / SR, np.arange(0, n / SR + 1, .12), hz * (1 + .16 * r.normal(0, 1, len(np.arange(0, n / SR + 1, .12)))))
    p = np.cumsum(f) / SR % 1
    w = np.hanning(int(.007 * SR))  # (Each beat opens in a few thousandths: a step would click.)
    return (x * (1 - deep + deep * 1.8 * sg.fftconvolve(np.exp(-p * 3.2), w / w.sum(), 'same'))).astype(np.float32)


def throat(k, seconds, rate, seed, hz=27, lp=1500):
    """A voice too big for anything that lives: a whale's, a drumskin rubbed, a low horn bent, all through one throat."""
    a, d = ((25.75, 1.6), (41.85, 1.9), (10.95, 1.05), (32.85, 1.1), (28.55, 1.3))[k % 5]
    rub = even(struck('rub', k, rate * 1.25, seconds, lp))
    m = 34 + (k * 5) % 7
    horn = brass((('C2', .1, seconds * .6, [(0, m - 41), (seconds * .3, m - 36), (seconds * .75, m - 44)]),), seconds, seed, 3, 900)
    x = lay((cut('whale', a, d, rate, hp=45, lp=lp, fade=(.18, d * .5)), 0, 1.0), (cut('whale', a, d, rate * .74, hp=38, lp=lp * .7, fade=(.25, d * .6)), .03, .7), (rub, .05, .7), (horn, .05, .38))
    return even(drive(body(growl(even(x) * 2.4, hz, .6, seed), 9, 160, 900), 1.7))


def surge(k, size, seconds):
    """The sea thrown open by something coming up through it."""
    return close(lay((water(k, size, seconds), .1, 1), (cut('1521', .06, 2.2, .42, lp=1800, fade=(.12, 2.4)), 0, .8), (burst(seconds, seconds * .35, 4200, 900, 900 + k, -.1, 1.6, .5), .1, .5), (sub(52, 25, 2.2, 2), .05, .8)), seconds, seconds * .5)


def kraken_up(k, s=5.2):
    return close(outside(lay((surge(k, 2.0, 4.6), 0, 1), (throat(k + 1, 3.6, .34, 910 + k), .7, .75)), .3, 2, 912 + k), s, 2.2)


def kraken_call(k, s=6.2):
    return close(outside(throat(k, 5.0, (.36, .31, .27)[k], 920 + k, 24), .5, 3, 923 + k, 900, .25), s, 2.8)


def kraken_warn(k, s=2.8):
    x = lay((cut('0306', (1.0, 2.8, 4.7)[k], .6, (.32, .28, .3)[k], hp=45, lp=900, fade=(.5, .4)), 0, .8), (throat(k + 2, 2.4, .42, 930 + k, 31, 1000), 0, .9))
    n = len(x)
    return close(x * np.linspace(.25, 1, n).astype(np.float32), s, .5)


def kraken_blow(k, s=3.6):
    return close(outside(drive(lay((water(k + 1, 1.7, 3.2), 0, 1), (bang(k, 1.5, 1.6, .5, .1, 0), 0, .6), (sub(70, 25, 1.4, 2), 0, 1.1), (struck('drum', k, .6, 1.6), 0, .6)), 1.6), .25, 1.6, 940 + k), s, 1.8)


def serpent_up(k, s=4.4):
    return close(outside(lay((surge(k + 1, 1.5, 3.8), 0, .9), (hiss(k, 2.4), .5, .35), (throat(k + 2, 2.6, .55, 950 + k, 38, 2400), .6, .7)), .25, 1.6, 952 + k), s, 1.8)


def hiss(k, seconds):
    """Its breath, between its teeth."""
    t = np.arange(int(seconds * SR)) / SR
    x = mono(noise(seconds, 900, 6500, 960 + k, .1))[:len(t)]
    return even(growl(x, 46, .35, 961 + k) * np.sin(np.pi * np.minimum(1, t / seconds)) ** 1.4)


def serpent_call(k, s=4.8):
    return close(outside(lay((throat(k + 2, 3.8, (.6, .54, .66)[k], 970 + k, 36, 2600), 0, 1), (hiss(k + 2, 2.6), .2, .16)), .5, 2.4, 973 + k, 1500, .22), s, 2)


def serpent_warn(k, s=1.35):
    x = lay((hiss(k + 5, 1.6), 0, .8), (throat(k + 3, 1.4, .8, 980 + k, 44, 2200), 0, .5))
    n = int(s * SR)
    return close(x[:n] * (np.linspace(.1, 1, n) ** 1.3).astype(np.float32), s, .06)


def serpent_strike(k, s=2.8):
    return close(outside(drive(lay((knock(18.72, 1.0, .5, .05, 5000), 0, .7), (water(k, 1.2, 2.4), 0, 1), (throat(k + 2, 1.2, .9, 990 + k, 48, 3000), 0, .8), (sub(92, 32, .9, 2), 0, .9)), 1.7), .22, 1.2, 993 + k), s, 1.3)


def serpent_dive(k, s=4.0):
    return close(lay((water(k + 2, 1.6, 3.2), 0, .7), (cut('1519', .1, 1.8, .44, lp=1300, fade=(.1, 2)), .1, 1), (cut('0698', 30 + 20 * k, 3, .6, lp=900, fade=(.4, 2)), .3, .4), (throat(k + 1, 2.4, .4, 996 + k, 26, 500), .3, .4)), s, 2.2)


# ── a town and its yards, close by ────────────────────────────────────────────────────────────────

def cuts(name, places, want=None, **k):
    """Takes of one recording: [(from, seconds, rate)]."""
    return [cut(name, a, d, r, **k) for a, d, r in places]


def ready(x, before=.004):
    """From where it speaks: a click answers the finger at once."""
    return x[max(0, int(np.argmax(np.abs(x) > np.abs(x).max() * .12)) - int(before * SR)):]


def mallet(k, rate, tau, lp):
    """A wooden mallet on its block, only the blow of it."""
    x = ready(cut('1590', (0, .3, .62)[k % 3], .22, rate, hp=70, lp=lp, fade=(.001, .1)))
    return even(x * die(secs(x) + .01, tau)[:len(x)])


def set_down(k, seconds=.5):
    """A block on a block: a dull wooden knock, a little grit under it."""
    return lay((mallet(k, (.42, .37, .46, .34)[k], .07, 1700), 0, 1), (sub((150, 135, 160, 124)[k], 82, .16), 0, .45), (ready(cut('1022', (1.68, 6.18, 13.18, 10.1)[k], .22, 1.25, hp=300, lp=4200, fade=(.002, .12))), .012, .38), seconds=seconds)


def lifted(k, seconds=.45):
    return lay((cut('1022', (4.63, 3.08)[k], .2, 1.5, hp=500, lp=5000, fade=(.05, .1)), 0, .5), (mallet(k, .6, .04, 1800), .1, .6), seconds=seconds)


def raised(k, seconds=2.4):
    """It stands: the last three knocks, and it takes its own weight."""
    return lay(*[(set_down((k + i) % 4), i * .17, (.6, .75, 1)[i]) for i in range(3)], (cut('1022', (16.5, 8.2)[k], .7, .75, lp=2600, fade=(.05, .4)), .5, .35), (cut('0306', (.3, 2.6)[k], 1.2, .6, hp=80, lp=1500, fade=(.15, .6)), .55, .35), seconds=seconds)


def felled(k, seconds=4.2):
    """The last of the wood gives, the crown comes down through the air, the ground."""
    return lay((cut('0306', (.3, 4.6)[k], 1.3, .5, lp=1500, fade=(.1, .4)), 0, .7), (cut('2750', 16.2, 3.4, (.95, .85)[k], hp=60, lp=5000, fade=(.7, 1.0)), .5, 1.0), seconds=seconds)


def capstan(k, seconds=3.4):
    """The anchor's chain: the wooden pawl of the capstan falling notch by notch, its timbers taking the strain, the links only just."""
    n = (9, 8)[k]
    notch = [(mallet(i + k, (.5, .46, .54, .48)[i % 4], .05, 2200), .08 + 2.5 * (i / n) ** (1.12, .92)[k], (.8, 1, .7)[i % 3]) for i in range(n)]
    links = [(cut('0619', b, .9, .3, hp=300, lp=2600, fade=(.1, .5)), t, .1) for b, t in (((1.6, .05), (3.0, 1.5)), ((7.3, .1), (8.6, 1.3)))[k]]
    return lay(*notch, (cut('0306', (2.6, 4.6)[k], 1.5, .55, hp=70, lp=1500, fade=(.3, .8)), .3, .45), *links, seconds=seconds)


def cheer(k, seconds=3.4):
    """Her people, glad: thirty or so out of doors, a third slower than they were, so grown men and women."""
    x = cut(('0237', '0236', '0237')[k], (0, .05, .4)[k], 3.2, (.86, .84, .8)[k], hp=180, lp=3600, fade=(.12, 1.2))
    y = cut('0812', (1.0, 3.5, 5.0)[k], 3.0, .92, hp=200, lp=4200, fade=(.4, 1.4))
    return lay((x, 0, 1), (y, .15, .5), seconds=seconds)


GROUPS = {
    'work': {
        'set': (-26, lambda: [set_down(k) for k in range(4)]),
        'lift': (-31, lambda: [lifted(k) for k in range(2)]),
        'raise': (-23, lambda: [raised(k) for k in range(2)]),
        'chop': (-22, lambda: cuts('0706', [(2.58, .5, .85), (5.08, .45, .8), (7.78, .45, .88), (10.38, .45, .82)], lp=3800, fade=(.002, .25))),
        'tree': (-19, lambda: [felled(k) for k in range(2)]),
        'dig': (-29, lambda: cuts('1305', [(3.4, .5, .85), (16.25, .5, .85), (20.0, .5, .9)], hp=120, lp=4200, fade=(.01, .2))),
        'cart': (-31, lambda: cuts('2516', [(2.7, 2.2, .8), (16.75, 2.2, .75)], hp=90, lp=1900, fade=(.3, .7))),
    },
    # Her crews and her people, at home or at sea.
    'crew': {
        'chain': (-25, lambda: [capstan(k) for k in range(2)]),
        'cheer': (-22, lambda: [cheer(k) for k in range(3)]),
        'lock': (-26, lambda: cuts('0378', [(10.7, 1.3, .85), (16.2, 1.1, .9)], hp=90, lp=4200, fade=(.01, .3))),
    },
    # What a hand does to a card, a list, a button.
    'hand': {
        'tap': (-33, lambda: [ready(cut('1588', 0, .14, r, lp=2400, fade=(.001, .08))) for r in (.62, .68, .57)]),
        'page': (-31, lambda: cuts('2216', [(.25, .5, .9), (.25, .5, 1.0)], hp=250, lp=5200, fade=(.03, .2)) + cuts('0362', [(.55, .6, .95)], hp=250, lp=5200, fade=(.03, .2))),
        'shut': (-29, lambda: cuts('1410', [(.36, .3, .9)], lp=2600, fade=(.004, .15)) + cuts('1411', [(.12, .4, .9)], lp=2600, fade=(.01, .15))),
        'no': (-29, lambda: [lay((mallet(k, .3, .09, 700), 0, 1), (mallet(k + 1, .27, .1, 600), .14, .8), seconds=.5) for k in range(2)]),
    },
    'farm': {
        'rooster': (-30, lambda: cuts('0704', [(.28, 2.5, .97), (11.62, 2.5, .93)], hp=350, lp=3600, fade=(.02, .3))),
        'hen': (-34, lambda: cuts('0282', [(3.0, .75, .95), (5.55, 1.0, .95), (16.25, .6, .95)], hp=300, lp=3800, fade=(.03, .2))),
        'sheep': (-30, lambda: cuts('2343', [(.1, .8, .92)], hp=200, lp=3200, fade=(.03, .2)) + cuts('2345', [(.06, .9, .95)], hp=200, lp=3200, fade=(.03, .2)) + cuts('2347', [(.06, .9, 1)], hp=200, lp=3200, fade=(.03, .2))),
        'horse': (-31, lambda: cuts('0284', [(.05, 1.5, .95)], hp=250, lp=3200, fade=(.03, .4)) + cuts('0286', [(.15, .5, .85)], hp=150, lp=3000, fade=(.03, .2))),
        'dog': (-31, lambda: cuts('0916', [(3.8, .75, .95), (12.65, 1.0, .92), (30.3, .75, .97)], hp=200, lp=1900, fade=(.01, .2))),
        'owl': (-31, lambda: cuts('1764', [(.1, 1.0, .95), (5.25, 1.3, .92)], hp=200, lp=1800, fade=(.05, .4))),
        'frog': (-35, lambda: cuts('0819', [(6.05, .65, .9), (7.6, .7, .9)], hp=300, lp=3200, fade=(.03, .2))),
    },
    'missile': {
        'missile-ignite': (-8, lambda: [ignite(k) for k in range(3)]),
        'missile-boom': (-7, lambda: [sonic(k) for k in range(3)]),
        'missile-pass': (-13, lambda: [past(k, 1.0, 1500, .36, .4) for k in range(3)]),
        'missile-tick': (-20, lambda: [tick(0), tick(1)]),
    },
    'firework': {
        'firework-fuse': (-27, lambda: [fuse(k) for k in range(2)]),
        'firework-up': (-20, lambda: [whistle(k) for k in range(3)]),
        'firework-burst': (-12, lambda: [shell(k) for k in range(3)]),
        'firework-crackle': (-20, lambda: [fizz(k) for k in range(2)]),
    },
    'blast': {'blast-great': (-5, lambda: [great(k) for k in range(3)])},
    'guns': {
        'cannon': (-9, lambda: [bang(k) for k in range(5)]),
        'cannon-far': (-18, lambda: [far(k) for k in range(4)]),
        'swivel': (-13, lambda: [bang(k + 5, .62, 1.3, 1.1, .2, .05) for k in range(3)]),
        'mortar': (-9, lambda: [mortar(k) for k in range(3)]),
        'iron-gun': (-8, lambda: [iron_gun(k) for k in range(3)]),
        'ball-past': (-17, lambda: [past(k) for k in range(4)]),
    },
    'hits': {
        'hit-wood': (-12, lambda: [wood(k) for k in range(5)]),
        'hit-stone': (-13, lambda: [stone(k) for k in range(4)]),
        'splash': (-20, lambda: [cut(s, a, d, .85, lp=5500, fade=(.004, .5)) for s, a, d in (('1529', .03, 1.2), ('1530', .08, 1.5), ('1531', 0, 1.3))]),
        'splash-big': (-14, lambda: [water(k) for k in range(4)]),
        'her-hit': (-9, lambda: [her_hit(k) for k in range(3)]),
    },
    # What breaks up: heard seldom, so kept by itself.
    'wreck': {
        'blast': (-8, lambda: [explode(k) for k in range(3)]),
        'ship-break': (-11, lambda: [ship_break(k) for k in range(3)]),
        'sinking': (-17, lambda: [sinking(k) for k in range(2)]),
        'crumble': (-14, lambda: [crumble(k) for k in range(3)]),
    },
    'fall': {
        'fall-gives': (-10, lambda: [gives(k) for k in range(2)]),
        'fall-lands': (-8, lambda: [lands(k) for k in range(3)]),
    },
    'war': {
        'war-horn': (-14, lambda: [war_horn(k) for k in range(3)]),
        'war-horn-away': (-15, lambda: [war_horn_away(k) for k in range(2)]),
        'war-drum': (-13, lambda: [war_drum(k) for k in range(4)]),
        'alarm': (-19, lambda: [alarm(k) for k in range(2)]),
    },
    # Raiders ashore.
    'raiders': {
        'landing': (-14, lambda: [landing(k) for k in range(3)]),
        'arms': (-20, lambda: [arms(k) for k in range(3)]),
        'loot': (-22, lambda: [loot(k) for k in range(3)]),
        'oars': (-22, lambda: [oars(k) for k in range(3)]),
    },
    'kraken': {
        'kraken-up': (-11, lambda: [kraken_up(k) for k in range(2)]),
        'kraken-call': (-13, lambda: [kraken_call(k) for k in range(3)]),
        'kraken-warn': (-14, lambda: [kraken_warn(k) for k in range(3)]),
        'kraken-blow': (-9, lambda: [kraken_blow(k) for k in range(3)]),
    },
    'serpent': {
        'serpent-up': (-12, lambda: [serpent_up(k) for k in range(2)]),
        'serpent-call': (-14, lambda: [serpent_call(k) for k in range(3)]),
        'serpent-warn': (-15, lambda: [serpent_warn(k) for k in range(2)]),
        'serpent-strike': (-10, lambda: [serpent_strike(k) for k in range(3)]),
        'serpent-dive': (-15, lambda: [serpent_dive(k) for k in range(2)]),
    },
}


def rocket():
    return tear(7, 900)


def rush():
    """The air over it: it hisses, and buffets."""
    n = 6 * SR
    r = np.random.default_rng(901)
    f = np.fft.rfftfreq(n, 1 / SR)
    band = lambda lo, hi, s: np.fft.irfft(np.fft.rfft(r.normal(0, 1, n)) / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4) * (np.maximum(f, 20) / 500) ** s, n)
    a, b, slow = band(350, 3800, -.5), band(60, 260, -.4), band(2, 14, 0)
    return even((a / a.std() + .7 * b / b.std()) * np.exp(.28 * slow / slow.std()))


def rumble():
    """Under a fall: the ground itself."""
    n = 7 * SR
    x = tear(7, 902, .15)
    f = np.fft.rfftfreq(n, 1 / SR)
    return even(np.fft.irfft(np.fft.rfft(x) / (1 + (f / 190) ** 3), n))


def around(name, a, seconds, rate=1.0, hp=None, lp=None, over=1.6):
    """A stretch of a recording that goes round, its loud moments held down so that none is known again."""
    x = mono(rec(name, a, (seconds + over) * rate + .2, rate, hp=hp, lp=lp, fade=(.001, .001)))
    e = np.sqrt(np.convolve(x ** 2, np.ones(int(.4 * SR)) / int(.4 * SR), 'same')) + 1e-6
    m = float(np.median(e))
    x = x * np.minimum(1, (1.25 * m / e)) ** .85
    top = 4.5 * float(np.sqrt(np.mean(x ** 2)))
    x = np.tanh(x / top) * top
    # Its end laid over its beginning.
    n, f = int(seconds * SR), int(over * SR)
    y = x[:n].copy()
    w = np.sin(np.linspace(0, np.pi / 2, f))
    y[:f] = y[:f] * w + x[n:n + f] * w[::-1]
    return y.astype(np.float32)


LOOPS = {'murmur': (-34, lambda: around('2969', 23.6, 13, .92, 160, 950)), 'birds': (-35, lambda: around('1906', 40, 14, .95, 900, 4200)), 'crickets': (-38, lambda: around('1470', 8, 11, .92, 1500, 7000)),
         'leaves': (-35, lambda: around('0100', 4, 12, .9, 200, 2400)), 'surf': (-30, lambda: around('0698', 20, 14, .92, 90, 3600)), 'rocks': (-29, lambda: around('1445', 58, 14, .9, 70, 4200)), 'fire': (-32, lambda: around('2857', 6, 12, .85, 120, 5200)),
         'rocket': (-15, rocket), 'rush': (-20, rush), 'rumble': (-16, rumble)}


# ── measuring, packing ────────────────────────────────────────────────────────────────────────────

db = lambda v: 20 * np.log10(max(1e-9, v))
TOP = 10 ** (-1.2 / 20)


def held(x, ceiling=TOP):
    """Its few highest points bent under the ceiling (the body keeps its level): a look-ahead limiter, both sides as one."""
    a = np.abs(x).max(1) if x.ndim == 2 else np.abs(x)
    need = np.minimum(1, ceiling / np.maximum(a, 1e-9))
    w = int(.0025 * SR)
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    g = uniform_filter1d(minimum_filter1d(need, 2 * w + 1), w)
    return (x * (g if x.ndim == 1 else g[:, None])).astype(np.float32)


def level(x, want):
    lo = loudest(mono(x))
    return held(x * 10 ** (want / 20) / lo)


def tell(name, x):
    m = mono(x)
    S = np.abs(np.fft.rfft(m)) ** 2
    f = np.fft.rfftfreq(len(m), 1 / SR)
    part = [int(round(100 * S[(f >= a) & (f < b)].sum() / S.sum())) for a, b in ((0, 60), (60, 150), (150, 500), (500, 2000), (2000, 20000))]
    a = np.abs(m)
    e = np.sqrt(np.convolve(m ** 2, np.ones(441) / 441, 'same'))
    i = int(np.argmax(e))
    j = i + int(np.argmax(e[i:] < e[i] * .1)) if (e[i:] < e[i] * .1).any() else len(m)
    print(f'  {name:16} {secs(x):5.2f} s  peak {db(a.max()):6.1f}  loud {db(loudest(m)):6.1f}  whole {db(np.sqrt(np.mean(m ** 2))):6.1f}  top at {i / SR:5.3f} s  −20 dB after {(j - i) / SR:4.2f} s  <60/150/500/2k/hi {part}')


def encode(name, x, kbps):
    """Kept at 24 kHz, as the desk decodes them: over 12 kHz they have next to nothing."""
    os.makedirs(WORK, exist_ok=True)
    w = os.path.join(WORK, f'{name}.wav')
    write(w, x if x.ndim == 2 else np.stack([x, x], 1))
    out = os.path.join(PAGE, f'{name}.mp3')
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', w, '-ac', '2' if x.ndim == 2 else '1', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', '-ar', '24000', out], check=True)
    print(f'{os.path.relpath(out, ROOT)}  {os.path.getsize(out) / 1e3:.0f} kB  {secs(x):.1f} s  {secs(x) * 24000 * 4 * (2 if x.ndim == 2 else 1) / 1e6:.1f} MB decoded')


def picture(name, x):
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    f, t, S = sg.spectrogram(mono(x), SR, nperseg=2048, noverlap=1536)
    fig, ax = plt.subplots(2, 1, figsize=(18, 8), height_ratios=[1, 3], sharex=True)
    ax[0].plot(np.arange(len(x))[::40] / SR, mono(x)[::40], lw=.4)
    ax[1].pcolormesh(t, f, 10 * np.log10(S + 1e-12), vmin=-110, vmax=-35, cmap='magma', shading='auto')
    ax[1].set_yscale('log')
    ax[1].set_ylim(25, 16000)
    fig.tight_layout()
    fig.savefig(os.path.join(WORK, f'{name}.png'), dpi=65)
    plt.close(fig)


def main():
    asked = [a for a in sys.argv[1:] if not a.startswith('--')]
    check = '--check' in sys.argv
    rows, loops = {}, {}
    for g, sounds in GROUPS.items():
        if asked and g not in asked:
            continue
        print(g)
        parts, at = [], GAP
        for name, (want, make) in sounds.items():
            for x in make():
                x = level(x, want)
                tell(name, x)
                rows.setdefault(name, (g, []))[1].append((round(at, 3), round(secs(x), 3)))
                parts.append((x, at))
                at += secs(x) + GAP
        wide = any(x.ndim == 2 for x, _ in parts)
        whole = np.zeros((int(at * SR) + 1, 2) if wide else int(at * SR) + 1, np.float32)
        for x, a in parts:
            i = int(round(a * SR))
            whole[i:i + len(x)] += x[:len(whole) - i]
        picture(g, whole)
        if not check:
            encode(g, whole, 96 if wide else 48)
    for name, (want, make) in LOOPS.items():
        if asked and f'loop-{name}' not in asked and 'loops' not in asked:
            continue
        x = make()
        n = len(x)
        x = held(x * 10 ** (want / 20) / np.sqrt(np.mean(x ** 2)))
        a, b = int(LEAD * SR), int(AFTER * SR)
        y = np.concatenate([x[-a:], x, x[:b]])
        tell(f'loop-{name}', x)
        picture(f'loop-{name}', y)
        loops[name] = round(n / SR, 3)
        if not check:
            encode(f'loop-{name}', y, 56 if name in ('rocket', 'rush', 'rumble') else 40)
    if not check:
        keep_bank(rows, loops)


def keep_bank(rows, loops):
    """Its rows in the bank; every other group's stay (./empire-sound.mjs keeps these the same way)."""
    s = open(BANK).read()
    mine = {g for g, _ in rows.values()}
    lines = [l for l in s.split('\n') if not any(f"{{ group: '{g}'" in l for g in mine) and not any(re.match(rf"  '?{re.escape(n)}'?: {{ group", l) for n in rows)]
    end = next(i for i, l in enumerate(lines) if l.startswith('} as const satisfies'))
    name = lambda i: i if re.fullmatch('[a-z]+', i) else f"'{i}'"
    num = lambda v: f'{v:g}'
    lines[end:end] = [f"  {name(i)}: {{ group: '{g}', at: [{', '.join(f'[{num(a)}, {num(d)}]' for a, d in at)}] }}," for i, (g, at) in rows.items()]
    s = '\n'.join(lines)
    groups = list(dict.fromkeys(re.findall(r"\{ group: '([a-z]+)'", s)))
    s = re.sub(r'^export type Group = .*$', 'export type Group = ' + ' | '.join(f"'{g}'" for g in groups) + ';', s, flags=re.M)
    if loops:
        was = re.search(r'^export const LOOPS = \{ (.*) \} as const;$', s, re.M).group(1)
        have = dict(p.split(': ') for p in was.split(', '))
        have.update({k: num(v) for k, v in loops.items()})
        s = s.replace(was, ', '.join(f'{k}: {v}' for k, v in have.items()))
    open(BANK, 'w').write(s)


if __name__ == '__main__':
    main()
