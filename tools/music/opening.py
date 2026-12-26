"""The opening film's score (Look 06): "The Lamp Goes Out". Composed for the film; every cue is hung on a name of the film's
own clock (AT, FILM, TITLE), never on a second, so a film that is cut again needs only this run again.

    python3 tools/music/opening.py score [part …]   plays it, part by part, into .context/orchestra.noindex/out
    python3 tools/music/opening.py mix              the hall, the storm (./storm.py), both measured: opening-score.wav, -storm, -both
    python3 tools/music/opening.py ship             ... as the page's two files, and the beats they were made for (opening.made.json)
    python3 tools/music/opening.py check            what of the film has moved since

The theme (the Empire's own), eight notes, two short steps and a long one:

    C  D  G————  F  Eb  C————  D  Bb————      and at the end, in the major:   C  D  G————  F  E  C————  D  B——C————

In the night a lone string has it, a note to each pass of the lamp, and the lamp goes out on the Bb: it is never
finished. The horns have it as the storm opens; the sea-thing has it upside down; the wave has all of it. On the beach
the piano finishes it.
"""
import json, os, subprocess, sys
sys.path.insert(0, os.path.dirname(__file__))
from orchestra import *

OUT = os.path.join(HOME, 'out')
MADE = os.path.join(ROOT, 'tools/music/opening.made.json')
B = json.loads(subprocess.run(['node', os.path.join(ROOT, 'tools/music/film-beats.mjs')], capture_output=True, text=True, check=True).stdout)
AT, FILM, TITLE = (type('T', (), B[k]) for k in ('AT', 'FILM', 'TITLE'))
#: What still rings when the film is over.
RING = 4.0
LONG = FILM.length + RING


def between(a, b, k):
    return a + (b - a) * k


def pulses(a, b, near):
    """The running beat from a to b: as many even steps as come nearest to `near` seconds."""
    n = max(2, round((b - a) / near))
    return [between(a, b, k / n) for k in range(n)]


def accents(n):
    """Which of n steps are leaned on: threes, and twos where threes do not go."""
    out, i = set(), 0
    while i < n:
        out.add(i)
        i += 2 if (n - i) % 3 and (n - i) >= 2 and (n - i) % 3 != 0 and (n - i) in (2, 4, 5, 7, 8) else 3
    return out


def chord(st, name, at, notes, length, **k):
    for n in notes:
        play(st, name, at, n, length, **k)


def night(st):
    """The lamp's passes; a small tune, alone; it goes out before the tune is done."""
    a, b, c = AT.pass_
    lit = AT.lit[0]
    dies = AT.out - .05
    # The sea under her: an open fifth, hardly there.
    for n, g in (('C2', .55), ('G2', .4)):
        play(st, 'cellos', 0, n, AT.falter, loud=.12, to=.3, gain=g, attack=1.1, release=.5)
    play(st, 'basses', .1, 'C2', AT.falter - .1, loud=.15, to=.35, gain=.5, attack=1.2, release=.5)
    play(st, 'violins', lit, 'G5', AT.falter - lit, loud=.08, to=.2, gain=.16, attack=1.2, release=.4)
    # The tune: its long notes are the lamp's passes.
    s = (a - lit) / 2.7
    line = [('C4', a - 2 * s, s), ('D4', a - s, s), ('G4', a, (b - a) * .5), ('F4', between(a, b, .5), (b - a) * .25), ('Eb4', between(a, b, .75), (b - a) * .25), ('C4', b, (c - b) * .68), ('D4', between(b, c, .68), (c - b) * .32)]
    for n, t, d in line:
        play(st, 'violin', t, n, d + .06, loud=.32, to=.42 if d > .4 else .36, gain=1.15, attack=.1, release=.22, hall=.55)
    # The lamp dies under the last of it, and all of them go down with it like a wheel let go.
    down = [(0, 0), (AT.falter - c, 0), (AT.out - c, -3.2), (AT.out - c + .5, -5)]
    play(st, 'violin', c, 'Bb4', dies - c, loud=.5, to=.1, gain=1.15, attack=.08, release=.3, bend=down, hall=.55)
    for n in ('Eb3', 'G3'):
        play(st, 'violas', c, n, dies - c, loud=.4, to=.08, gain=.5, attack=.15, release=.3, bend=down)
    play(st, 'cellos', c, 'C2', dies - c, loud=.55, to=.1, gain=.6, attack=.1, release=.3, bend=down)
    # Each pass: a breath of horns that is full as the light is on her, a soft stroke, the harp.
    for i, (t, notes, loud) in enumerate(((a, ('C3', 'G3'), .28), (b, ('Ab2', 'Eb3', 'C4'), .38), (c, ('Eb2', 'Bb2', 'G3'), .55))):
        for n in notes:
            play(st, 'horns', t - .55, n, .55, loud=.04, to=loud, gain=.5, attack=.3, release=.05)
            play(st, 'horns', t, n, .35, loud=loud, to=.06, gain=.5, attack=.02, release=.55)
        hit(st, 'drum', t, loud=.3 + .13 * i, gain=.6, take=6 + i % 2, hall=.5, long=.45)
        play(st, 'harp', t, ('C3', 'Ab2', 'Eb2')[i], 2, loud=.5, gain=.55)
        play(st, 'harp', t + .01, ('G4', 'Eb4', 'Bb3')[i], 2, loud=.35, gain=.4)
    # The third shows what stands in the water about her.
    choir(st, c - .35, ['C3', 'Db3', 'G3'], dies - c + .25, 'oo', loud=.35, to=.12, gain=.5, attack=.35, release=.4, slide=-3)
    hit(st, 'gong', c, loud=.3, rate=.7, take=3, long=1.0, gain=.6)


def ostinato(st, a, b, near, loud, tune=(0, 2, 7, 5, 3, 0), root=36, up=False, thick=True):
    """The tune's own six notes run small in the low strings, leaned on in threes."""
    ts = pulses(a, b, near)
    lean = accents(len(ts))
    for i, t in enumerate(ts):
        k = i / len(ts)
        v = loud * (.62 + .25 * k) * (1.25 if i in lean else .8)
        n = root + tune[i % 6]
        play(st, 'cellos-short', t, n + 12, .3, loud=min(1, v), gain=1.05)
        if i % 2 == 0 or i in lean:
            play(st, 'basses-short', t, n, .3, loud=min(1, v), gain=.95)
        if thick:
            play(st, 'violas-short', t, n + 24, .3, loud=min(1, v), gain=.75)
        if up:
            play(st, 'violins-short', t, n + 36, .3, loud=min(1, v), gain=.6)
        if i in lean and i:
            hit(st, 'taiko', t, loud=.5 * v + .1, rate=.8, gain=.8, hall=.4, pan=(-.3, .3)[i % 2])
        elif i:
            hit(st, 'taiko', t, loud=.18 * v, rate=1.05, gain=.8, hall=.35, pan=(.35, -.35)[i % 2])


def blow(st, t, size=1.0, notes=('C2', 'G2', 'C3'), top=('Eb3', 'G3', 'C4'), length=.5, crash=True, brass=True):
    """All of them at once."""
    hit(st, 'drum-hard', t, loud=size, rate=.82, gain=1.25, hall=.45)
    hit(st, 'taiko', t, loud=size, rate=.62, take=1, gain=1.1, hall=.45)
    play(st, 'timpani', t, 'C3' if notes[0][0] == 'C' else notes[0][:-1] + str(int(notes[0][-1]) + 1), 2, loud=size, gain=1.5)
    if crash:
        hit(st, 'cymbal', t, loud=.5 * size, gain=.7, hall=.5, pan=-.2)
    if brass:
        for n in notes[:2]:
            play(st, 'tuba', t, n, length, loud=size, to=.45 * size, gain=.85, release=.3)
        for n in notes:
            play(st, 'trombones', t, n, length, loud=size, to=.4 * size, gain=.95, release=.3)
        for n in top:
            play(st, 'horns', t, n, length, loud=size, to=.45 * size, gain=.9, release=.35)
    for n in notes:
        play(st, 'cellos', t, n, length, loud=size, to=.4 * size, gain=.9, attack=.01, release=.3)
        play(st, 'basses', t, notes[0], length, loud=size, gain=.4, attack=.01, release=.3)


def swell(st, t, seconds, loud=.7, take=0):
    """Metal and skin that arrive at t."""
    hit(st, 'cymbal-roll', t, loud=loud * .55, align='peak', long=seconds, take=take, gain=.8, hall=.5)


def storm(st):
    """The sail cracks full and it does not let go of her."""
    w = AT.wind
    chord(st, 'cellos-trem', w - .25, ('C2', 'Db3'), AT.sail - w + .2, loud=.1, to=.75, gain=.8, release=.05)
    chord(st, 'violas-trem', w, ('C4', 'Db4'), AT.sail - w - .05, loud=.08, to=.7, gain=.6, release=.05)
    play(st, 'timpani-roll', w, 'C3', AT.sail - w - .04, loud=.1, to=.75, gain=.9, release=.04)
    swell(st, AT.sail, .8, .8, 0)
    blow(st, AT.sail, .85)
    ostinato(st, AT.sail, AT.bow, .2, .62)
    ostinato(st, AT.bow, AT.speck, .2, .68)
    ostinato(st, AT.speck, AT.bolt, .195, .76, tune=(0, 2, 7, 5, 4, 0), root=32, up=True)
    # The horns have the tune: its long notes are the bow in the air, the speck, the lightning.
    a, b, c, d = AT.sail, AT.bow, AT.speck, AT.bolt
    s = (b - a) / 3
    tune = [('C4', b - 2 * s, s), ('D4', b - s, s), ('G4', b, (c - b) * .5), ('F4', between(b, c, .5), (c - b) * .25), ('Eb4', between(b, c, .75), (c - b) * .25), ('C4', c, (d - c) * .5), ('D4', between(c, d, .5), (d - c) * .5), ('Bb4', d, .95)]
    for n, t, l in tune:
        play(st, 'horns', t, n, l * .96, loud=.72, to=.82, gain=1.3, attack=.02, release=.15, part='tune')
        play(st, 'violins', t, midi(n) + 12, l, loud=.6, to=.75, gain=.65, release=.12, part='tune high')
        play(st, 'violas', t, n, l, loud=.6, to=.75, gain=.5, release=.12, part='tune high')
    chord(st, 'trombones', b, ('C3', 'G3'), c - b - .1, loud=.42, to=.6, gain=.55)
    chord(st, 'trombones', c, ('Ab2', 'Eb3'), d - c - .05, loud=.5, to=.8, gain=.6)
    play(st, 'tuba', c, 'Ab1', d - c - .05, loud=.5, to=.8, gain=.7)
    for t, z in ((b, .62), (c, .66)):
        hit(st, 'drum-hard', t, loud=z, rate=.85, gain=1.1)
        play(st, 'timpani', t, 'C3' if t == b else 'Ab2', 2, loud=z, gain=1.2)
    # Lightning.
    swell(st, d, .7, .8, 2)
    blow(st, d, .95, ('Eb2', 'Bb2', 'Eb3'), ('G3', 'Bb3', 'Eb4'), .85)
    choir(st, d, ['Eb3', 'Bb3', 'G4', 'Bb4'], .8, 'ah', loud=.8, to=.5, gain=.7, attack=.05, release=.6)
    chord(st, 'trumpets', d, ('Bb4', 'Eb5'), .7, loud=.7, to=.4, gain=.5)


def under(st):
    """The drums are gone. Something goes by beneath: the tune upside down, as low as they can play."""
    a, u, e = AT.bolt + 1.0, AT.under, AT.eye
    play(st, 'basses', a, 'C2', e - a - .1, loud=.3, to=.6, gain=.7, attack=.4, release=.08)
    play(st, 'cellos-trem', u, 'Db2', e - u - .1, loud=.06, to=.65, gain=.6, attack=.5, release=.06)
    s = (e - u) / 8
    # C Bb F | G A C: every step the other way.
    for n, t, l in (('C3', u - 2 * s, s), ('Bb2', u - s, s), ('F2', u, 3 * s), ('G2', u + 3 * s, s), ('A2', u + 4 * s, s), ('Db2', u + 5 * s, 2.7 * s)):
        play(st, 'tuba', t, midi(n) - 0, l * 1.02, loud=.42, to=.5, gain=1.0, attack=.06, release=.2, part='below')
        play(st, 'trombones', t, n, l * 1.02, loud=.22, to=.3, gain=.5, attack=.08, release=.2, part='below')
    hit(st, 'gong', u - .05, loud=.6, rate=.5, take=1, gain=.9, hall=.5, long=1.6)
    choir(st, u - .2, ['C2', 'G2', 'Db3'], e - u + .1, 'oo', loud=.2, to=.75, gain=.8, attack=.6, release=.06)
    # A heart.
    for k in range(4):
        t = between(u, e, (k + .15) / 4.1)
        hit(st, 'drum', t, loud=.42 + .1 * k, rate=.8, gain=1.0, take=2)
        hit(st, 'drum', t + .17, loud=.26 + .08 * k, rate=.86, gain=1.0, take=3)
    chord(st, 'violins-trem', e - .95, ('C5', 'Db5', 'F#5'), .88, loud=.05, to=.85, gain=.5, attack=.2, release=.04, bend=[(0, -5), (.88, 0)])
    chord(st, 'violas-trem', e - .95, ('C4', 'Db4', 'F#4'), .88, loud=.05, to=.85, gain=.5, attack=.2, release=.04, bend=[(0, -5), (.88, 0)])
    swell(st, e, 1.0, .9, 1)


def terror(st):
    """The eye; the arm; the blow; it has her, and she goes up."""
    e, a, b, c, g, h = AT.eye, AT.arm, AT.blow, AT.coil, AT.grip, AT.hang
    blow(st, e, 1.0, ('C2', 'F#2', 'C3'), ('Db3', 'F#3', 'B3'), a - e - .1)
    choir(st, e, ['C3', 'F#3', 'Db4', 'G4', 'C5'], a - e + .3, 'ah', loud=.95, to=.6, gain=.95, attack=.05, release=.4)
    chord(st, 'trumpets', e, ('Db5', 'F#4'), a - e - .2, loud=.85, to=.5, gain=.5)
    hit(st, 'gong', e, loud=.9, rate=.8, take=1, gain=.9, hall=.5, long=2)
    # The arm goes up: so do they; and there is nothing for a moment before it lands.
    up = b - a - .12
    chord(st, 'violins-trem', a, ('G4', 'Ab4', 'Db5'), up, loud=.3, to=.95, gain=.6, release=.03, bend=[(0, 0), (up, 9)])
    chord(st, 'violas-trem', a, ('G3', 'Ab3', 'Db4'), up, loud=.3, to=.95, gain=.6, release=.03, bend=[(0, 0), (up, 9)])
    chord(st, 'horns', a, ('G3', 'Db4'), up, loud=.4, to=1, gain=.8, release=.04, bend=[(0, 0), (up, 5)])
    ostinato(st, a, b - .15, .16, .8, tune=(0, 1, 6, 0, 1, 7), thick=False)
    blow(st, b, 1.0, ('C2', 'Db2', 'G2'), ('F#3', 'C4', 'Db4'), .55)
    hit(st, 'gong', b, loud=.7, rate=.62, take=1, gain=.8, long=1.5)
    # It has her: low brass, closing by half steps.
    for i, t in enumerate(pulses(c, g, .25)):
        for n in ('C2', 'F#2', 'Db3'):
            play(st, 'trombones-short', t, midi(n) + i, .25, loud=.6 + .08 * i, gain=.95)
        play(st, 'tuba', t, 36 + i, .16, loud=.7, gain=.8, release=.08)
        play(st, 'horns-short', t, 54 + i, .25, loud=.7 + .06 * i, gain=.9)
        play(st, 'cellos-short', t, 48 + i, .25, loud=.9, gain=1)
        hit(st, 'taiko', t, loud=.5 + .1 * i, rate=.75, gain=.9)
    blow(st, g, .95, ('E2', 'B2', 'F3'), ('Bb3', 'E4', 'F4'), .5)
    # Up, and up: every string sliding, quicker drums, the voices with them.
    lift = h - g - .08
    for name, low in (('cellos', 'E3'), ('violas-trem', 'F4'), ('violins-trem', 'Bb4'), ('violins', 'E5')):
        for k in (0, 1, 6):
            play(st, name, g + .06, midi(low) + k, lift - .06, loud=.35, to=.95, gain=.42, attack=.15, release=.04, bend=[(0, 0), (lift * .4, 3), (lift, 13)])
    choir(st, g + .1, ['E3', 'Bb3', 'F4', 'B4'], lift - .1, 'ah', loud=.4, to=1, gain=.85, attack=.3, release=.05, slide=11)
    ts, t = [], g + .22
    while t < h - .1:
        ts.append(t)
        t += .2 - .1 * (t - g) / (h - g)
    for i, t in enumerate(ts):
        z = .35 + .5 * i / len(ts)
        hit(st, 'taiko', t, loud=z, rate=.8 + .25 * i / len(ts), gain=.85, pan=(-.3, .3)[i % 2])
        play(st, 'timpani', t, 'E3', .4, loud=z, gain=.7)
    swell(st, h - .02, 1.2, .9, 1)


def breath(st):
    """She hangs before it. One note, very high, very small, and a heart."""
    h, d, t = AT.hang, AT.draw, AT.thrown
    play(st, 'violin', h + .02, 'G5', d - h + .12, loud=.3, to=.42, gain=1.9, attack=.12, release=.18, hall=.7)
    choir(st, h + .1, ['G5'], d - h - .05, 'oo', loud=.18, to=.25, gain=.3, each=2, attack=.25, release=.2, hall=.85)
    hit(st, 'drum', between(h, d, .42), loud=.4, rate=.78, gain=.8, take=2, long=.3)
    hit(st, 'drum', between(h, d, .42) + .17, loud=.24, rate=.84, gain=.8, take=3, long=.3)
    # It draws back: the breath in.
    chord(st, 'cellos-trem', d, ('Db2', 'C3'), t - d - .03, loud=.05, to=1, gain=.9, attack=.05, release=.03)
    chord(st, 'horns', d, ('F#3', 'Db4'), t - d - .03, loud=.05, to=.95, gain=.8, attack=.05, release=.03, bend=[(0, -2), (t - d, 0)])
    swell(st, t, t - d + .1, .9, 2)


def wave(st):
    """Thrown (C), falling (D), and the whole weight of it (G): the tune, by all of them."""
    t0, l, top, over, f = AT.thrown, AT.lands, AT.top, AT.over, AT.falls
    m = between(t0, l, .5)
    r = top - l
    tune = [('C4', t0, m - t0), ('D4', m, l - m), ('G4', l, r * .40), ('F4', l + r * .40, r * .13), ('Eb4', l + r * .53, r * .13), ('C4', l + r * .66, r * .2), ('D4', l + r * .86, r * .14), ('Bb4', top, over - top + .1), ('Ab4', over + .1, (f - over) * .4), ('G4', over + .1 + (f - over) * .4, f - over - .1 - (f - over) * .4 - .03)]
    for n, t, d in tune:
        q = midi(n)
        play(st, 'horns', t, q, d * .97, loud=.95, to=.95, gain=1.5, attack=.015, release=.12, part='tune')
        play(st, 'trumpets', t, q + 12, d * .97, loud=.7, to=.8, gain=.62, attack=.015, release=.12, part='tune')
        play(st, 'trombones', t, q - 12, d * .97, loud=.8, to=.85, gain=.8, release=.12, part='tune')
        play(st, 'violins', t, q + 12, d, loud=.95, gain=1.0, attack=.03, release=.12, part='tune high')
        play(st, 'violins-trem', t, q + 12, d, loud=.8, gain=.55, attack=.03, release=.12, part='tune high')
        play(st, 'violas', t, q, d, loud=.9, gain=.7, attack=.03, release=.12, part='tune high')
        if t >= l:
            choir(st, t, [q, q + 12], d, 'ah', loud=.9, gain=.8, each=4, attack=.06, release=.14)
    blow(st, t0, .8, crash=False, length=.3)
    blow(st, m, .75, ('G2', 'D3', 'G3'), ('B3', 'D4', 'G4'), length=.3, crash=False)
    # What it stands on: C, Ab, Eb over the top, and the fall's own chord, which cannot stay.
    bars = [(l, l + r * .66, ('C2', 'G2', 'C3'), ('Eb3', 'G3', 'C4')), (l + r * .66, top, ('Ab1', 'Eb2', 'Ab2'), ('C3', 'Eb3', 'Ab3')), (top, over + .1, ('Eb2', 'Bb2', 'Eb3'), ('G3', 'Bb3', 'Eb4')), (over + .1, f - .03, ('Db2', 'Ab2', 'Db3'), ('F3', 'Ab3', 'B3'))]
    for i, (a, b, low, high) in enumerate(bars):
        blow(st, a, (1, .85, .95, .8)[i], low, high, b - a, crash=i in (0, 2))
        choir(st, a, [midi(n) for n in low[1:] + high[:2]], b - a, 'ah', loud=.75, to=.85, gain=.7, each=3, attack=.06, release=.12)
        for n in low[:2]:
            play(st, 'cellos', a, midi(n) + 12, b - a, loud=.85, gain=.7, attack=.02, release=.12)
        ostinato(st, a, b, .2, .85, tune=(0, 7, 12, 7, 12, 7), root=midi(low[0]), up=False)
    hit(st, 'gong', l, loud=.8, rate=.75, take=1, gain=.9, long=2.2)
    play(st, 'timpani-roll', over, 'C3', f - over - .04, loud=.4, to=1, gain=1, release=.03)
    swell(st, l, .6, .8, 0)
    swell(st, top, .9, .8, 0)
    swell(st, f, 1.0, 1, 1)


def fall(st):
    """It comes down. Everything, once; then only what rings; the water has the rest."""
    f, b, t = AT.falls, AT.broke, FILM.touch
    blow(st, f, 1.0, ('C2', 'G2', 'C3'), ('G3', 'C4', 'G4'), 1.0)
    hit(st, 'gong', f, loud=1, rate=.6, take=1, gain=1.2, hall=.5, long=3)
    hit(st, 'drum-hard', f + .03, loud=1, rate=.6, gain=1.2, hall=.5)
    choir(st, f, ['C3', 'G3', 'C4', 'G4'], b - f, 'ah', loud=1, to=.25, gain=.9, attack=.04, release=1.2, slide=-1.5)
    chord(st, 'violins-trem', f + .1, ('C5', 'G5'), b - f, loud=.7, to=.1, gain=.6, release=.8, bend=[(0, 0), (b - f + .8, -12)])
    chord(st, 'violas-trem', f + .1, ('Eb4', 'C4'), b - f, loud=.7, to=.1, gain=.6, release=.8, bend=[(0, 0), (b - f + .8, -12)])
    # Under the white water: a low C that thins, and she is set down.
    play(st, 'cellos', b - .2, 'C2', FILM.hers - b, loud=.45, to=.08, gain=.7, attack=.4, release=.9)
    play(st, 'basses', b - .2, 'C2', FILM.hers - b, loud=.4, to=.08, gain=.6, attack=.4, release=.9)
    choir(st, b + .4, ['C3', 'G3'], t - b - .2, 'oo', loud=.3, to=.08, gain=.5, attack=.7, release=.9)
    hit(st, 'drum', t, loud=.45, rate=.75, gain=.9, take=2, long=.5)


def beach(st):
    """Morning. The piano has the tune, in the major, and this time it is finished as the eye comes down to the fire."""
    a, z = TITLE.from_, FILM.length
    q = .46
    b = a + 4.1 * q      # the C, over F
    c = b + 1.9 * q      # the B the night never reached, over G
    d = c + 1.9 * q      # and home
    keys = [('C4', a - 1.9 * q, .5), ('D4', a - .95 * q, .52), ('G4', a, .66), ('F4', b - 1.55 * q, .5), ('E4', b - .8 * q, .5), ('C4', b, .56), ('D4', c - 1.0 * q, .52), ('B4', c, .62), ('C5', d, .66)]
    low_ = [('C3', a, .45), ('G3', a + .5 * q, .34), ('E4', a + 1.1 * q, .3), ('F2', b, .45), ('C3', b + .5 * q, .34), ('A3', b + 1.0 * q, .33), ('G2', c, .46), ('F3', c + .5 * q, .34), ('D4', c + 1.0 * q, .32),
            ('C2', d, .5), ('G2', d + .02, .4), ('E3', d + .5 * q, .36), ('G3', d + 1.0 * q, .35), ('D4', d + 1.6 * q, .3), ('E4', d + 2.2 * q, .33), ('G4', d + 3.2 * q, .26)]
    piano(st, keys + low_, a - 2 * q, z + RING, [a, b, c, d])
    strings = [(a - .5, b, ('C3', 'G3'), ('E4', 'G4')), (b, c, ('F2', 'C3'), ('A3', 'C4', 'E4')), (c, d, ('G2', 'D3'), ('B3', 'F4', 'G4')), (d, z + 1.2, ('C2', 'G2', 'C3'), ('G3', 'E4', 'C5'))]
    for i, (t, e, low, high) in enumerate(strings):
        last = i == 3
        for n in low + high:
            who = 'cellos' if n in low else 'violas' if midi(n) < 64 else 'violins'
            play(st, who, t, n, e - t, loud=.16 + .04 * i, to=.06 if last else .3, gain=.5, attack=.6 if i == 0 else .22, release=1.6 if last else .35)
    # Horns, far off, take the last of it; the lone string of the night is with them. The harp, for the title and for home.
    for n in ('E3', 'G3', 'C4'):
        play(st, 'horns', d, n, 1.4, loud=.22, to=.05, gain=.42, attack=.25, release=.9)
    play(st, 'violin', c, 'B4', d - c + .04, loud=.28, gain=.7, attack=.14, release=.14, hall=.7)
    play(st, 'violin', d, 'C5', 1.6, loud=.3, to=.08, gain=.75, attack=.1, release=.8, hall=.7)
    for i, n in enumerate(('C4', 'G4', 'C5', 'E5', 'G5')):
        play(st, 'harp', a + .05 * i, n, 3, loud=.4, gain=.36)
    for i, n in enumerate(('C3', 'G3', 'C4', 'E4', 'G4', 'C5', 'E5', 'G5', 'C6')):
        play(st, 'harp', d + .06 * i, n, 3, loud=.4, gain=.32)
    choir(st, d, ['C4', 'E4', 'G4'], 1.5, 'oo', loud=.22, to=.05, gain=.32, attack=.5, release=1.0, hall=.9)


def piano(st, notes, start, end, pedals):
    """The game's own piano (tools/music/piano.mjs)."""
    job = dict(start=start, seconds=end - start, notes=[dict(t=t - start + .02, len=.5, m=midi(n), v=int(30 + 75 * v)) for n, t, v in notes],
               pedal=[dict(t=max(0, p - start + k), on=on) for p in [start] + pedals for k, on in ((0, False), (.09, True))])
    f = os.path.join(OUT, 'piano.json')
    json.dump(job, open(f, 'w'))
    subprocess.run(['node', os.path.join(ROOT, 'tools/music/opening-piano.mjs'), f, f.replace('.json', '.wav')], check=True)
    x = read(f.replace('.json', '.wav'))
    st.put(x, start - .02, .62, 0, .3, 'piano')


PARTS = dict(night=night, storm=storm, under=under, terror=terror, breath=breath, wave=wave, fall=fall, beach=beach)
AT.pass_ = getattr(AT, 'pass')
TITLE.from_ = getattr(TITLE, 'from')


def score(which):
    """Each part of the film is its own render (kept as it was if it is not asked for), so none takes long."""
    for name in which or PARTS:
        st = Stage(LONG, seed=11 + list(PARTS).index(name))
        PARTS[name](st)
        np.savez(os.path.join(OUT, f'part-{name}.npz'), dry=st.dry.astype(np.float16), hall=st.hall.astype(np.float16), parts=json.dumps({k: float(v.sum()) for k, v in st.parts.items()}))
        p = sorted(((10 * np.log10(v.sum() + 1e-12), k) for k, v in st.parts.items()), reverse=True)
        lead = {'night': 'violin', 'storm': 'tune', 'under': 'below', 'breath': 'violin', 'wave': 'tune', 'beach': 'piano'}.get(name)
        zero = 10 * np.log10(st.parts[lead].sum()) if lead else p[0][0]
        print(f'{name} (against {lead or p[0][1]})', ' '.join(f'{k}:{v - zero:+.0f}' for v, k in p))


#: How loud each part stands against the others (dB).
BALANCE = dict(night=-1, storm=-1, under=-1, terror=-1.5, breath=0, wave=1.5, fall=2, beach=1.5)




def held_back(x, tail):
    """Where the film stops, what rings stops too (a hall would run on through the silence)."""
    t = np.arange(len(x)) / SR
    g = np.interp(t, [0, AT.out, AT.out + .35, AT.wind - .3, AT.wind, AT.blow - .13, AT.blow - .05, AT.blow - .004, AT.hang - .02, AT.hang + .2, AT.draw, AT.thrown, AT.lands - .09, AT.lands - .05, AT.lands - .012, AT.lands, AT.falls - .16, AT.falls - .09, AT.falls - .012, AT.falls], [1, 1, .3, .3, 1, 1, tail, 1, 1, tail, .7, 1, 1, .4, .4, 1, 1, tail, tail, 1])
    return x * g[:, None].astype(np.float32)


def together():
    """The score: its parts, in the hall."""
    st = Stage(LONG)
    for name in PARTS:
        z = np.load(os.path.join(OUT, f'part-{name}.npz'))
        d, h = (z[k].astype(np.float32) * np.float32(lin(BALANCE[name])) for k in ('dry', 'hall'))
        st.dry += d
        st.hall += h
    breath_ = np.load(os.path.join(OUT, 'part-breath.npz'))
    alone = Stage(LONG)
    alone.dry, alone.hall = (breath_[k].astype(np.float32) * np.float32(lin(BALANCE['breath'])) for k in ('dry', 'hall'))
    st.dry -= alone.dry
    st.hall -= alone.hall
    x = held_back(halled(st, wet=.8, rt=2.7), .12) + halled(alone, wet=1.0, rt=3.2)
    return eq(x, ('hp', 28), ('low', 90, 1.0), ('peak', 300, -1.5, .8), ('peak', 2200, 2.0, .9), ('high', 5000, 3.0))


def level(x, a, b):
    return 10 * np.log10(np.mean(x[int(a * SR):int(b * SR)] ** 2) + 1e-12)


def mix():
    """The two beside each other: each limited by itself (the page plays them as two, each under its own switch)."""
    from storm import storm as weather
    m = together()
    w = weather(AT, FILM, LONG)
    s = eq(halled(w, wet=.7, rt=2.2), ('hp', 26))
    # The storm makes room where the tune lies, and steps back while the music strikes.
    s = eq(s, ('peak', 420, -2.5, .6), ('peak', 1800, -2, .7))
    s *= np.interp(np.arange(len(s)) / SR, [AT.falls - .16, AT.falls - .09, AT.falls - .012, AT.falls], [1, .3, .3, 1])[:, None].astype(np.float32)
    m *= lin(MUSIC) / np.sqrt(np.mean(m[int(AT.sail * SR):int(AT.falls * SR)] ** 2))
    s *= lin(STORM) / np.sqrt(np.mean(s[int(AT.sail * SR):int(AT.falls * SR)] ** 2))
    fade = np.interp(np.arange(len(m)) / SR, [0, .05, LONG - 1.6, LONG], [0, 1, 1, 0])[:, None].astype(np.float32)
    m, s = limit(m * fade, -3), limit(s * fade, -4)
    both = limit(m + s, -1.2)
    for name, x in (('score', m), ('storm', s), ('both', both)):
        f = os.path.join(OUT, f'opening-{name}.wav')
        write(f, x)
        print(name, loudness(f))
    marks = [('night', 0, AT.falter), ('dark', AT.out + .1, AT.wind), ('storm', AT.sail, AT.bolt), ('bolt', AT.bolt, AT.bolt + 1), ('under', AT.under, AT.eye - .6), ('eye', AT.eye, AT.arm), ('blow', AT.blow, AT.coil), ('lift', AT.grip, AT.hang), ('breath', AT.hang + .2, AT.draw), ('wave', AT.lands, AT.top), ('top', AT.top, AT.falls), ('fall', AT.falls, AT.broke), ('water', AT.broke, FILM.touch), ('beach', FILM.touch, TITLE.from_), ('title', TITLE.from_, FILM.length), ('ring', FILM.length, LONG)]
    print('RMS dB     ' + ' '.join(f'{k:>7}' for k, _, _ in marks))
    for name, x in (('score', m), ('storm', s), ('both', both)):
        print(f'{name:10} ' + ' '.join(f'{level(x, a, b):7.1f}' for _, a, b in marks))


#: The storm part of each, RMS dB.
MUSIC, STORM = -17.0, -20.5

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    how = sys.argv[1] if len(sys.argv) > 1 else 'score'
    if how == 'score':
        score(sys.argv[2:])
    elif how == 'mix':
        mix()
    elif how == 'ship':
        mp3(os.path.join(OUT, 'opening-score.wav'), os.path.join(ROOT, 'public/music/empire/opening.mp3'), 4)
        mp3(os.path.join(OUT, 'opening-storm.wav'), os.path.join(ROOT, 'public/sound/empire/opening-storm.mp3'), 5, 32000)
        json.dump(B, open(MADE, 'w'), indent=1)
    elif how == 'check':
        was = json.load(open(MADE))
        moved = [f'{g}.{k}: {was[g].get(k)} -> {v}' for g in B for k, v in B[g].items() if was[g].get(k) != v]
        print('\n'.join(moved) or 'the score fits the film')
