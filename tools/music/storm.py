"""The storm of the opening film (Look 06): water, wind, wood and what lives in it, on the film's own clock, mixed for the score.

Recordings: Joseph Sardin, BigSoundBank (CC0 1.0, https://bigsoundbank.com/licenses.html), by number, and NOAA's humpback (public
domain), all fetched by `node tools/empire-sound.mjs --fetch`. What is only noise or a falling tone is made here.
"""
import os, subprocess
from orchestra import *

SRC = os.path.join(HOME, 'sound-src')
_src = {}


def rec(name, a=0.0, length=None, rate=1.0, **cut):
    """Seconds a… of a recording, as [n, 2]; `rate` slows it."""
    key = (name, a, length)
    if key not in _src:
        f = os.path.join(SRC, 'whale.ogg' if name == 'whale' else f'{name}.mp3')
        o = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(a), *(['-t', str(length)] if length else []), '-i', f, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
        x = np.frombuffer(o, np.float32).reshape(-1, 2)
        _src[key] = x / (np.abs(x).max() + 1e-9)
    x = _src[key]
    return shaped(speed(x, rate) if rate != 1 else x.copy(), **cut)


def shaped(x, hp=None, lp=None, fade=(.004, .1)):
    if hp:
        x = sg.sosfilt(sg.butter(2, hp, 'hp', fs=SR, output='sos'), x, axis=0)
    if lp:
        x = sg.sosfilt(sg.butter(2, lp, 'lp', fs=SR, output='sos'), x, axis=0)
    x = np.array(x, np.float32)
    a, b = (min(len(x), max(1, int(f * SR))) for f in fade)
    x[:a] *= np.linspace(0, 1, a)[:, None].astype(np.float32) ** 1.5
    x[-b:] *= (np.cos(np.linspace(0, np.pi / 2, b)) ** 2)[:, None].astype(np.float32)
    return x


def bed(name, a, seconds, rate=1.0, **cut):
    """As long as is asked: the recording joined to itself, blended over a second."""
    n, f = int(seconds * SR), SR
    x = rec(name, a, None, rate, **cut)
    x = x[SR // 2:-SR // 2]
    w = np.sin(np.linspace(0, np.pi / 2, f))[:, None].astype(np.float32)
    y = x
    while len(y) < n:
        y = np.concatenate([y[:-f], y[-f:] * w[::-1] + x[:f] * w, x[f:]])
    y = y[:n]
    return y / np.sqrt(np.mean(y ** 2)) * .1


def line(points, n):
    return np.interp(np.arange(n) / SR, [p[0] for p in points], [p[1] for p in points]).astype(np.float32)


def noise(seconds, lo, hi, seed, slope=0.0):
    r = np.random.default_rng(seed)
    x = r.normal(0, 1, (int(seconds * SR), 2))
    X = np.fft.rfft(x, axis=0)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    k = 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4) * (np.maximum(f, 20) / 500) ** slope
    y = np.fft.irfft(X * k[:, None], len(x), axis=0)
    return (y / np.sqrt(np.mean(y ** 2)) * .1).astype(np.float32)


def thump(f0, f1, seconds):
    t = np.arange(int(seconds * SR)) / SR
    f = f1 + (f0 - f1) * np.exp(-t / (seconds * .16))
    y = np.sin(TAU * np.cumsum(f) / SR) * np.minimum(1, t / .003) * np.exp(-t / (seconds * .3))
    return np.stack([y, y], 1).astype(np.float32)


def storm(AT, FILM, LONG):
    st = Stage(LONG, seed=77)
    n = st.n
    put = st.put
    whole = LONG
    # ── what goes on ─────────────────────────────────────────────────────────────────────────────
    # Wind: one low body, and two voices that rise and fall by themselves and with the film.
    gust = line([(0, 0), (1.2, .10), (AT.falter, .14), (AT.out, .2), (AT.wind, .55), (AT.sail, 1), (AT.bolt, .95), (AT.under - .3, .35), (AT.eye - .4, .42), (AT.eye, .7), (AT.blow, .95), (AT.grip, .9), (AT.hang - .05, 1), (AT.hang + .12, .16), (AT.draw, .16), (AT.thrown, 1.1), (AT.lands, 1.1), (AT.top - .2, .85), (AT.over, .9), (AT.falls, 1.3), (AT.broke, .7), (FILM.touch, .25), (FILM.sand, .05), (FILM.length, .02), (LONG, 0)], n)
    w = bed('0146', 5, whole, .8, lp=1100, hp=50)
    put(w * (gust ** 1.3)[:, None], 0, 1.0, 0, .2, 'wind')
    t = np.arange(n) / SR
    for k, (base, wide, seed) in enumerate(((430, .5, 3), (690, .42, 4))):
        x = noise(whole, 60, 9000, seed)
        r = np.random.default_rng(seed)
        sway = np.interp(t, np.arange(0, whole + 1, .7), r.normal(0, 1, len(np.arange(0, whole + 1, .7))))
        f = base * 2 ** (wide * (.8 * sway + 1.6 * (gust - .6)))
        # (A band whose middle moves: noise through short filtered blocks, overlapped.)
        y = np.zeros_like(x)
        B = 4096
        win = np.hanning(B + 1)[:B, None]
        q = np.fft.rfftfreq(B, 1 / SR)
        for i in range(0, n - B, B // 2):
            c = f[i + B // 2]
            y[i:i + B] += np.fft.irfft(np.fft.rfft(x[i:i + B] * win, axis=0) * np.exp(-((q - c) / (c * .13)) ** 2 / 2)[:, None], B, axis=0)
        put(y * (gust ** 2.2)[:, None] * 1.5, 0, 1.0, (-.4, .45)[k], .45, 'howl')
    rain = line([(AT.wind, 0), (AT.sail, .7), (AT.bolt, .8), (AT.under, .25), (AT.eye, .35), (AT.blow, .7), (AT.hang, .6), (AT.hang + .15, .12), (AT.draw, .12), (AT.thrown, .7), (AT.top, .5), (AT.broke, .6), (AT.broke + .6, 0)], n)
    put(bed('0740', 60, whole, 1, hp=500, lp=9000) * rain[:, None], 0, .42, 0, .1, 'rain')
    rough = line([(AT.out, 0), (AT.wind, .35), (AT.sail, .8), (AT.bolt, .8), (AT.under - .2, .3), (AT.eye, .4), (AT.blow, .9), (AT.hang, .7), (AT.hang + .15, .15), (AT.draw, .2), (AT.thrown, .8), (AT.lands, 1.3), (AT.top, 1.1), (AT.falls, 1.2), (AT.broke, 1.5), (AT.broke + 1, 1.4), (FILM.touch, .7), (FILM.sand, .25), (FILM.sand + 2, 0)], n)
    put(bed('2570', 60, whole, .85, lp=3000, hp=45) * rough[:, None], 0, .9, 0, .12, 'sea')
    # ── her, in the night ────────────────────────────────────────────────────────────────────────
    creak = lambda a, d, rate, **k: rec('0306', a, d, rate, hp=70, lp=k.get('lp', 1700), fade=(.06, .3))
    put(creak(.3, 1.5, .55), 1.35, .13, -.15, .3, 'wood')
    put(rec('0518', 1.65, .7, .75, hp=160, lp=2600, fade=(.04, .2)), 2.8, .08, .25, .3, 'wood')
    put(creak(4.6, 1.4, .5), AT.pass_[1] + .5, .15, .1, .3, 'wood')
    put(rec('whale', 25.75, 1.6, .5, hp=45, lp=700, fade=(.4, 1.2)), AT.pass_[2] - .05, .22, .3, .8, 'beast')
    # ── the storm ────────────────────────────────────────────────────────────────────────────────
    thunder = {'crack': ('3113', 1.15, 3.6), 'roll': ('3114', 1.15, 6), 'long': ('3116', .4, 8), 'low': ('3179', .35, 7.5)}
    def thun(which, at, gain, rate=1.0, lp=6000, pan=0, hall=.3, out=2.0):
        s, a, d = thunder[which]
        put(rec(s, a, d, rate, lp=lp, fade=(.004, out)), at, gain, pan, hall, 'thunder')
    thun('low', AT.wind - .4, .35, .8, 350, .3)
    flap = lambda a, d, rate, at, gain, pan=0: put(rec('1633', a, d, rate, hp=60, lp=4500, fade=(.004, .4)), at, gain, pan, .25, 'sail')
    flap(32.95, 1.3, .75, AT.sail, .75)
    put(thump(150, 45, .35), AT.sail, .5, 0, .2, 'sail')
    crack = noise(.25, 400, 6500, 9) * np.exp(-np.arange(int(.25 * SR)) / SR / .03)[:, None].astype(np.float32)
    put(crack, AT.sail, 2.2, 0, .3, 'sail')
    flap(45.2, 1.4, .8, AT.sail + .7, .35, .3)
    thun('roll', AT.sail + .4, .45, .9, 1800, -.4)
    def splash(at, size, rate=.7, pan=0, which='1521', lp=5000):
        a, d = {'1519': (.1, 1.9), '1521': (.06, 2.2), '1529': (.03, 1.2)}[which]
        put(rec(which, a, d, rate, lp=lp, fade=(.006, .9)), at, size, pan, .3, 'water')
        put(thump(85, 34, .7), at + .02, size * .6, pan, .2, 'water')
    splash(AT.bow - .35, .4, .8, -.3, '1519')
    splash(AT.bow + .62, .75, .55, -.1)
    put(creak(1.2, 2.2, .7), AT.bow - .1, .3, 0, .3, 'wood')
    splash(AT.speck + .1, .35, .6, .4, '1519')
    put(creak(2.6, 1.3, .8), AT.speck - .3, .25, .1, .3, 'wood')
    # Lightning: the crack first, dry and very near; then the sky.
    c2 = noise(.5, 700, 11000, 10, .2) * np.exp(-np.arange(int(.5 * SR)) / SR / .05)[:, None].astype(np.float32)
    put(c2, AT.bolt, 3.6, .1, .25, 'thunder')
    put(noise(.03, 1500, 14000, 12), AT.bolt + .055, 2.5, .2, .2, 'thunder')
    thun('crack', AT.bolt + .01, 1.0, .85, 7000)
    thun('long', AT.bolt + .1, .6, .8, 900, -.2, .4, 3)
    # ── below ────────────────────────────────────────────────────────────────────────────────────
    put(rec('1521', .06, 2.2, .42, lp=700, fade=(.5, 2.2)), AT.under - .5, .6, 0, .3, 'water')
    put(rec('whale', 41.85, 1.9, .3, hp=30, lp=420, fade=(.7, 2))[:int(2 * SR)] * np.linspace(1, 0, int(2 * SR))[:, None].astype(np.float32), AT.under - .1, .7, .15, .7, 'beast')
    deep = noise(AT.eye - AT.under + .5, 25, 90, 21)
    put(shaped(deep, fade=(1.4, .2)), AT.under, 1.0, 0, .1, 'beast')
    def roar(at, size, rate=1.0, part='beast'):
        """Its voice: a whale's, far too slow, with a rough edge that opens and shuts."""
        x = rec('whale', 25.75, 1.6, .33 * rate, hp=40, lp=1400, fade=(.05, 1.3))
        k = np.arange(len(x)) / SR
        x = np.tanh(x * 5) * (.72 + .28 * np.sin(TAU * (27 + 5 * np.sin(TAU * .7 * k)) * k))[:, None].astype(np.float32)
        put(shaped(x.astype(np.float32)[:int(2.1 * SR)], lp=1500, hp=45, fade=(.05, 1.5)), at, size * .36, 0, .5, part)
        y = rec('whale', 41.85, 1.9, .46 * rate, hp=70, lp=2200, fade=(.08, 1.4))
        put(shaped(np.tanh(y * 3).astype(np.float32)[:int(1.9 * SR)], fade=(.08, 1.3)), at + .05, size * .24, .2, .6, part)
        z = noise(2.4, 120, 1100, 31)
        put(shaped(z, fade=(.12, 1.9)), at, size * 1.6, -.1, .4, part)
    roar(AT.eye - .05, 1.0)
    splash(AT.eye - .3, .5, .45, 0)
    # ── it has her ───────────────────────────────────────────────────────────────────────────────
    put(rec('1519', .1, 1.9, .5, lp=2600, fade=(.05, 1.6)), AT.arm - .1, .5, .3, .3, 'water')
    whoosh = lambda at, d, size, lo=150, hi=1500, seed=41, pan=0: put(noise(d, lo, hi, seed) * (np.sin(np.linspace(0, np.pi, int(d * SR)) ** 1.0 * 1) ** 2 * np.linspace(.3, 1, int(d * SR)))[:, None].astype(np.float32), at, size, pan, .3, 'air')
    whoosh(AT.blow - .55, .6, 3.0, seed=41)
    def smash(at, size, rate=.7):
        put(rec('2750', 18.72, 1.0, rate, hp=70, lp=5500, fade=(.002, .5)), at, .9 * size, -.05, .3, 'wood')
        put(rec('2750', 11.45, .9, rate * .8, hp=60, lp=4000, fade=(.002, .5)), at + .03, .7 * size, .15, .3, 'wood')
        put(rec('0706', 14.4, .5, .55, lp=3500, fade=(.002, .3)), at, .6 * size, 0, .3, 'wood')
        put(thump(120, 36, .7), at, 1.0 * size, 0, .25, 'wood')
        put(noise(.12, 500, 8000, 51) * np.exp(-np.arange(int(.12 * SR)) / SR / .018)[:, None].astype(np.float32), at, 2.6 * size, 0, .2, 'wood')
    smash(AT.blow, 1.0)
    put(rec('1022', 1.7, 3.2, .8, hp=120, lp=3800, fade=(.05, 1.8)), AT.blow + .15, .4, .2, .3, 'wood')   # her mast coming down
    splash(AT.blow + .35, .7, .6, .3)
    put(rec('0518', 5.55, .5, .5, hp=90, lp=1800, fade=(.05, .3)), AT.coil, .4, -.3, .3, 'wood')
    for i, (a, d, r) in enumerate(((.3, 1.5, .6), (2.6, 1.3, .52), (4.6, 1.4, .45))):
        put(creak(a, d, r, lp=2600), AT.coil + .1 + .28 * i, .5 + .1 * i, (-.2, .25, 0)[i], .3, 'wood')
    smash(AT.grip, .7, .6)
    roar(AT.grip + .1, .55, 1.25)
    whoosh(AT.grip + .1, AT.hang - AT.grip - .05, 1.3, 180, 2200, 42)
    put(bed('1519', 0, 2.6, .8, hp=700, lp=7000)[:int(1.5 * SR)] * np.linspace(.7, 0, int(1.5 * SR))[:, None].astype(np.float32), AT.grip + .25, .8, .2, .2, 'water')   # the sea pouring off her
    # Held: a timber, drops, its breath.
    put(creak(4.6, 1.4, .62), AT.hang + .12, .22, .1, .5, 'wood')
    put(shaped(noise(.75, 90, 520, 61), fade=(.35, .35)), AT.hang + .1, .45, .2, .5, 'beast')
    put(shaped(noise(AT.thrown - AT.draw, 110, 900, 62), fade=(AT.thrown - AT.draw - .05, .04)), AT.draw, 2.6, .1, .4, 'beast')
    # ── thrown ───────────────────────────────────────────────────────────────────────────────────
    roar(AT.thrown - .02, .8, 1.1)
    whoosh(AT.thrown, .85, 3.2, 200, 3000, 43, -.2)
    splash(AT.lands, 1.0, .5)
    smash(AT.lands + .02, .6, .62)
    thun('crack', AT.lands + .3, .5, .7, 1500, .3)
    # The wave: a low roar that never stops growing, a hiss off its crest.
    d = AT.falls - AT.thrown + .1
    g = np.linspace(0, 1, int(d * SR)) ** 1.5
    put(noise(d, 28, 260, 71, -.25) * g[:, None].astype(np.float32), AT.thrown, 2.6, 0, .15, 'wave')
    put(noise(d, 900, 7000, 72, -.4) * (g ** 1.6)[:, None].astype(np.float32), AT.thrown, 1.2, 0, .15, 'wave')
    put(creak(1.2, 2.2, .55), AT.lands + 1.0, .3, .2, .3, 'wood')
    whoosh(AT.over - .1, AT.broke - AT.over + .1, 2.6, 160, 1800, 44)
    # It falls: a blow under everything; then white water for as long as it takes.
    put(thump(74, 24, 1.8), AT.broke, 1.5, 0, .2, 'wave')
    thun('crack', AT.broke + .03, .8, .6, 2600, 0, .3)
    put(rec('1022', 1.7, 3.2, .5, lp=2200, fade=(.02, 2)), AT.broke + .02, .45, 0, .3, 'wave')
    m = FILM.sand - AT.broke + 1.5
    t = np.arange(int(m * SR)) / SR
    e = (np.minimum(1, t / .05) * np.exp(-t / 1.05)).astype(np.float32)
    put(noise(m, 45, 3600, 73, -.45) * e[:, None], AT.broke, 5.2, 0, .15, 'wave')
    put(noise(m, 2000, 9500, 74, -.3) * (np.minimum(1, t / .2) * np.exp(-t / .8)).astype(np.float32)[:, None], AT.broke + .1, 1.4, 0, .1, 'wave')
    splash(AT.broke + .35, .8, .42)
    splash(AT.broke + .7, .6, .5, -.3, '1519')
    # Up the sand; she touches; it runs back.
    up = FILM.touch - AT.broke
    put(noise(up + 1.6, 350, 6000, 81, -.4) * line([(0, 0), (up * .8, 1), (up + .1, .8), (up + 1.6, 0)], int((up + 1.6) * SR))[:, None], AT.broke, .9, 0, .1, 'shore')
    put(rec('2750', 11.45, .9, .55, hp=50, lp=1500, fade=(.004, .5)), FILM.touch, .5, 0, .2, 'wood')
    put(thump(88, 38, .5), FILM.touch, .6, 0, .2, 'wood')
    put(creak(.3, 1.5, .5), FILM.touch + .35, .25, 0, .25, 'wood')
    put(noise(2.4, 900, 8000, 82, -.3) * line([(0, 0), (.7, .5), (2.4, 0)], int(2.4 * SR))[:, None], FILM.touch + .9, .35, 0, .1, 'shore')
    # Morning: water on sand, twice, and gulls, far.
    for at, z in ((FILM.sand + 1.2, .55), (FILM.sand + 4.1, .45)):
        put(noise(3.6, 300, 5000, int(at * 10), -.5) * line([(0, 0), (1.3, 1), (1.7, .7), (3.6, 0)], int(3.6 * SR))[:, None], at, .36 * z, .1, .15, 'shore')
    for a, d, at, pan, z in ((15.45, .5, FILM.sand - .2, .5, .10), (44.0, 2.6, FILM.sand + 1.1, -.5, .08), (25.2, .5, FILM.sand + 3.1, .3, .06)):
        put(rec('2573', a, d, 1, hp=550, lp=4200, fade=(.03, .2)), at, z, pan, .55, 'gull')
    return st
