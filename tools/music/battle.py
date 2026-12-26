"""Combat's scores (Look 06), from the Empire's tune (./opening.py): composed here, played by ./orchestra.py.

    python3 tools/music/battle.py score [part …]   plays each part into .context/orchestra.noindex/out (one at a time: none takes long)
    python3 tools/music/battle.py mix [piece …]    the hall, the loop closed on itself, levels: <piece>-<part>.wav, and what it measures
    python3 tools/music/battle.py check [part …]   half steps that rub, and how high and low each plays, from the notes alone
    python3 tools/music/battle.py reel             three fights as the game joins them, to listen to (.context/fight-*.mp3)
    python3 tools/music/battle.py ship             the game's files, public/music/empire/<piece>-<part>.mp3

    tension   a gun is laid on her: a heart, the low strings, the horns with three notes of the tune and no answer. A loop.
    fight-1   "Broadsides", C minor: the tune, driven.             a: the battle   b: over it, when it goes badly or is nearly won
    fight-2   "Boarders", D minor, in threes and a two.            a, b as above
    boss      "What Stands in the Water", C minor, slow and huge.  a: the thing's, the tune upside down   b: hers, the right way up, over it
    …-won     the tune in the major, finished                      …-lost  the blow, and the lone string of the film's night, unfinished (the boss's is fight-1's)

A loop is closed by construction: what rings on past its last bar is laid over its first.
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from orchestra import *

OUT = os.path.join(HOME, 'out')
#: Before a loop's first beat in its file (./../../src/life/lights/sound/pieces.ts LEAD), and what is rendered before it.
LEAD, PRE, TAIL = .3, 1.5, 4.5
#: The choir is made, not recorded: it sits inside the orchestra, never before it.
CHOIR = .55
RATE = 32000


class Piece:
    def __init__(self, bpm, bars, up=0, loop=True, seed=3):
        self.q, self.bars, self.up, self.loop = 60 / bpm, bars, up, loop
        self.long = bars * 4 * self.q
        self.st = Stage(PRE + self.long + TAIL, seed)

    def t(self, bar, beat=0.0):
        """Bars and beats: bars from 1, beats from 0."""
        return PRE + ((bar - 1) * 4 + beat) * self.q

    def n(self, note):
        return (midi(note) if isinstance(note, str) else note) + self.up

    def play(self, who, bar, beat, note, beats, loud, to=None, **k):
        play(self.st, who, self.t(bar, beat), self.n(note), beats * self.q, loud=min(1, loud), to=None if to is None else min(1, to), **k)

    def hit(self, who, bar, beat, loud=1.0, **k):
        hit(self.st, who, self.t(bar, beat), loud=loud, **k)

    def line(self, who, bar, text, loud, to=None, shift=0, gain=1.0, hold=.96, part='tune', **k):
        """'C4:1 D4:1 G4:4 -:2': a tune and its beats, growing from `loud` to `to`."""
        notes = [w.split(':') for w in text.split()]
        whole, at = sum(float(b) for _, b in notes), 0.0
        for name, b in notes:
            b = float(b)
            if name != '-':
                v = loud + ((loud if to is None else to) - loud) * at / whole
                self.play(who, bar, at, midi(name) + shift, b * hold, v, min(1, v * 1.06), gain=gain, part=part, **k)
            at += b

    def chords(self, who, bar, text, loud, to=None, gain=1.0, hold=.97, **k):
        """'C2,G2,C3:4 Ab1,Eb2:4': chords and their beats."""
        parts = [w.split(':') for w in text.split()]
        whole, at = sum(float(b) for _, b in parts), 0.0
        for names, b in parts:
            b = float(b)
            v = loud + ((loud if to is None else to) - loud) * at / whole
            for name in names.split(','):
                if name != '-':
                    self.play(who, bar, at, name, b * hold, v, gain=gain, **k)
            at += b

    def sing(self, bar, text, loud, to=None, vowel='ah', gain=.8, each=4, **k):
        parts = [w.split(':') for w in text.split()]
        whole, at = sum(float(b) for _, b in parts), 0.0
        for names, b in parts:
            b = float(b)
            v = loud + ((loud if to is None else to) - loud) * at / whole
            if names != '-':
                choir(self.st, self.t(bar, at) - .04, [self.n(x) for x in names.split(',')], b * self.q * .97, vowel, loud=min(1, v), to=min(1, v * 1.08), gain=gain * CHOIR, each=each, attack=k.get('attack', .07), release=k.get('release', .22))
            at += b

    def swell(self, bar, beat=0.0, seconds=1.0, loud=.8, take=0, gain=.7):
        hit(self.st, 'cymbal-roll', self.t(bar, beat), loud=loud * .55, align='peak', long=seconds, take=take, gain=gain, hall=.5)

    def blow(self, bar, beat=0.0, size=1.0, root='C2', crash=True):
        """The big drums and the kettle together."""
        self.hit('drum-hard', bar, beat, size, rate=.82, gain=1.9, hall=.42)
        self.hit('taiko', bar, beat, size, rate=.64, take=1, gain=1.6, hall=.42)
        kettle = self.n(root) % 12 + 36
        play(self.st, 'timpani', self.t(bar, beat), kettle + (12 if kettle < 41 else 0), 2, loud=size, gain=2.6)
        if crash:
            self.hit('cymbal', bar, beat, .45 * size, gain=.65, hall=.5, pan=-.2)


def riff(p, bars, roots, loud, to=None, cells=(0, 0, 7, 0, 3, 0, 7, 5), lean=(0, 3, 6), who=(('cellos-short', 12, 1.0), ('violas-short', 24, .7)), bass=(0, 3, 6), step=.5):
    """The small notes under it all: one figure on each bar's own root, leaned on where `lean` says."""
    for i, (bar, root) in enumerate(zip(bars, roots)):
        v0 = loud + ((loud if to is None else to) - loud) * i / max(1, len(roots) - 1)
        r, minor = midi(root.rstrip('M')), not root.endswith('M')
        for k in range(int(4 / step)):
            c = cells[k % len(cells)]
            c = 4 if c == 3 and not minor else c
            v = v0 * ((1.0 if k in lean else .62) + p.st.rng.uniform(-.05, .05))
            for name, up, g in who:
                p.play(name, bar, k * step, r + c + up, .5, v, gain=g)
            if k in bass:
                p.play('basses-short', bar, k * step, r, .5, v0 * .95, gain=.9)


def drums(p, bars, hits, loud, rate=.85, gain=1.25, who='taiko'):
    """`hits`: [(beat, how hard)] a bar."""
    for bar in bars:
        for i, (beat, z) in enumerate(hits):
            p.hit(who, bar, beat, loud * z * (1 + p.st.rng.uniform(-.06, .06)), rate=rate * (1 if z > .6 else 1.22), gain=gain, hall=.35, pan=(-.32, .32, .1)[i % 3])


# ── a gun is laid on her ──────────────────────────────────────────────────────────────────────────
def tension():
    p = Piece(132, 8)
    for bar in range(1, 9):
        k = (bar - 1) / 7
        p.hit('drum', bar, 0, .5 + .12 * k, rate=.8, gain=1.0, take=2, long=.5)
        p.hit('drum', bar, .75, .32 + .1 * k, rate=.86, gain=1.0, take=3, long=.4)
        if bar % 2 == 0:
            p.hit('taiko', bar, 3, .22 + .1 * k, rate=.7, gain=.8)
        for i in range(8):
            v = .3 + .14 * k + (.12 if i in (0, 3, 6) else 0)
            n = midi('C3') + ((1 if i == 6 else 0) if bar % 4 else (0, 0, 1, 0, 0, 3, 1, 0)[i])
            p.play('cellos-short', bar, i * .5, n, .5, v, gain=1.0)
            if i in (0, 3, 6):
                p.play('basses-short', bar, i * .5, 'C2', .5, v, gain=.9)
    p.chords('basses', 1, 'C2:32', .3, gain=.55, attack=.3, release=.4)
    p.chords('cellos-trem', 1, 'C2,G2:16 C2,Ab2:16', .22, .4, gain=.55, attack=.3, release=.3)
    p.chords('violas-trem', 3, 'C4:8 -:8 C4,Db4:8', .14, .4, gain=.5, attack=.4, release=.3)
    # Three notes of the tune, and nobody answers.
    p.line('horns', 2, 'C3:1 D3:1 G3:4', .34, .42, gain=.9, attack=.05)
    p.line('horns', 6, 'C3:1 D3:1 Ab3:4', .4, .5, gain=.9, attack=.05)
    p.line('trombones', 6, '-:2 C3:4', .3, .4, gain=.5)
    p.play('violins-trem', 7, 0, 'G5', 7.6, .08, .4, gain=.4, attack=.6, release=.1)
    p.swell(9, 0, 1.6, .55, 0, gain=.6)
    return p


# ── Broadsides ────────────────────────────────────────────────────────────────────────────────────
TUNE = 'C4:1 D4:1 G4:4 F4:1 Eb4:1 C4:3 D4:1 Bb4:4'
ANSWER = 'C4:1 D4:1 G4:4 Ab4:1 G4:1 F4:2 Eb4:1 D4:1 G4:4'
CLIMB = 'Ab4:2 C5:2 Bb4:2 D5:2 Eb5:3 D5:1 D5:2 B4:1.5 -:.5'
ONE_ROOTS = ['C2', 'C2', 'Ab1M', 'Eb2M', 'C2', 'C2', 'F2', 'G1M',
             'Ab1M', 'Ab1M', 'Eb2M', 'Bb1M', 'F2', 'C2', 'Db2M', 'G1M',
             'C2', 'C2', 'Ab1M', 'Eb2M', 'Ab1M', 'Bb1M', 'C2', 'G1M']
ONE_LOW = 'C2,G2,C3:4 C2,G2,C3:4 Ab1,Eb2,Ab2:4 Eb2,Bb2,Eb3:4 C2,G2,C3:4 Eb2,G2,C3:4 F2,C3,F3:4 G1,D2,G2:4'.split()
ONE_MID = 'Ab1,Eb2,C3:4 Ab1,Eb2,C3:4 Eb2,Bb2,G3:4 Bb1,F2,D3:4 F2,C3,Ab3:4 Eb2,C3,G3:4 Db2,Ab2,F3:4 G1,D2,B2:4'
ONE_END = 'C2,G2,C3:4 C2,G2,Eb3:4 Ab1,Eb2,C3:4 Eb2,Bb2,G3:4 Ab1,Eb2,C3:4 Bb1,F2,D3:4 C2,G2,Eb3:4 G1,D2,B2:3'
SONG = 'Eb5:3 C5:1 Ab4:2 C5:1 Eb5:1 G5:3 F5:.5 Eb5:.5 D5:2 F5:2 Ab5:3 G5:1 G5:2 Eb5:2 F5:3 Eb5:.5 Db5:.5 D5:2 B4:2'
WAR = [(0, 1), (1.5, .8), (2, .35), (2.5, .35), (3, .85), (3.5, .4)]


def one_a():
    p = Piece(132, 24, seed=5)
    riff(p, range(1, 9), ONE_ROOTS[:8], .72, .8)
    riff(p, range(9, 17), ONE_ROOTS[8:16], .62, .8, cells=(0, 7, 12, 7, 0, 7, 12, 7), lean=(0, 4))
    riff(p, range(17, 25), ONE_ROOTS[16:], .8, .92)
    drums(p, [*range(1, 9), *range(17, 24)], WAR, .72)
    drums(p, range(9, 17), [(0, 1), (2.5, .5), (3, .7)], .62)
    drums(p, [8, 16], [(2, .7), (2.5, .75), (3, .85), (3.25, .6), (3.5, .95)], .8)
    drums(p, [24], [(0, 1), (1, .8), (2, .7), (2.5, .8), (2.75, .7), (3, .9)], .9)
    for bar, z in ((1, .95), (5, .75), (9, .8), (13, .65), (17, 1), (21, .85)):
        p.blow(bar, 0, z, ONE_ROOTS[bar - 1].rstrip('M'), crash=bar in (1, 9, 17))
    # The horns have it; the trombones stand under them, short, where the drums are.
    p.line('horns', 1, TUNE, .74, .82, gain=1.3, attack=.02, release=.14)
    p.line('horns', 5, ANSWER, .76, .86, gain=1.3, attack=.02, release=.14)
    p.line('violas', 1, TUNE, .6, .7, gain=.6, part='tune high')
    p.line('violas', 5, ANSWER, .6, .72, gain=.6, part='tune high')
    for bar, c in zip(range(1, 9), ONE_LOW):
        for name in c.split(':')[0].split(','):
            for beat, z in ((0, .75), (1.5, .6), (3, .62)):
                p.play('trombones-short', bar, beat, midi(name) + (12 if midi(name) < 36 else 0), .5, z, gain=.6)
        p.play('tuba', bar, 0, c.split(',')[0], 1.3, .62, .4, gain=.6)
    # The strings answer, wide; the brass only holds.
    p.line('violins', 9, SONG, .7, .88, gain=1.15, hold=1.0, attack=.04, release=.14)
    p.line('violas', 9, SONG, .7, .85, shift=-12, gain=.85, hold=1.0, attack=.04, release=.14)
    p.chords('trombones', 9, ONE_MID, .38, .62, gain=.6, release=.2)
    p.chords('cellos', 9, ONE_MID, .5, .7, gain=.45, release=.2)
    # All of it, and up.
    p.line('horns', 17, TUNE, .85, .92, gain=1.4, attack=.015, release=.13)
    p.line('horns', 21, 'Ab4:2 C5:2 Bb4:2 Bb4:2 C5:3 G4:1 G4:2 G4:1.5 -:.5', .88, .96, gain=1.15, attack=.015, release=.13)
    p.line('violins', 17, TUNE + ' ' + CLIMB, .75, .92, shift=12, gain=.95, attack=.03, release=.13, part='tune high')
    p.line('violas', 21, CLIMB, .75, .9, gain=.75, part='tune high')
    p.chords('trombones', 17, ONE_END, .55, .8, gain=.62, release=.15)
    p.chords('tuba', 17, 'C2:8 Ab1:4 Eb2:4 Ab1:4 Bb1:4 C2:4 G1:3', .6, .8, gain=.65, release=.15)
    # (The trombones answer the tune two bars behind it.)
    p.line('trombones', 19, '-:2 C3:1 D3:1 G3:3', .7, gain=.75)
    for bar, take in ((9, 0), (17, 2), (25, 0)):
        p.swell(bar, 0, 1.4, .7, take)
    return p


def one_b():
    """When it goes badly, or is nearly won: voices, trumpets, the fiddles running, twice the drums."""
    p = Piece(132, 24, seed=6)
    run = (0, 7, 12, 7, 15, 12, 7, 12, 0, 7, 12, 7, 14, 12, 7, 5)
    for bar, root in zip(range(1, 25), ONE_ROOTS):
        r, major = midi(root.rstrip('M')) % 12 + 55 - 7, root.endswith('M')
        r += 12 if r < 53 else 0
        for k in range(16):
            c = run[k]
            c = 16 if c == 15 and major else c
            v = (.52 + .2 * ((bar - 1) % 8) / 7) * (1 if k % 4 == 0 else .7)
            p.play('violins-short', bar, k * .25, r + c, .25, v, gain=.5)
            if k % 2 == 0:
                p.play('violas-short', bar, k * .25, r + c - 12, .25, v, gain=.55)
    for bar in range(1, 25):
        for k in range(16):
            z = (1, .3, .45, .7, .35, .3, .8, .3, .45, .35, .8, .3, .75, .4, .5, .6)[k]
            p.hit('taiko', bar, k * .25, .55 * z, rate=1.12, gain=.6, hall=.3, pan=(-.55, .55)[k % 2])
        if bar % 2:
            p.hit('drum-hard', bar, 0, .6, rate=.95, gain=.7)
        if bar % 4 == 1:
            p.hit('cymbal', bar, 0, .5, gain=.6, hall=.5, pan=.25)
    p.sing(1, 'C3,G3,Eb4:4 C3,G3,Eb4:4 C3,Ab3,Eb4:4 Bb2,G3,Eb4:4 C3,G3,Eb4:4 Eb3,G3,C4:4 C3,Ab3,F4:4 B2,G3,D4:4', .62, .78)
    p.sing(9, 'C3,Ab3,Eb4:4 C3,Ab3,Eb4:4 Bb2,G3,Eb4:4 Bb2,F3,D4:4 C3,Ab3,F4:4 C3,G3,Eb4:4 Db3,Ab3,F4:4 B2,G3,D4:4', .55, .8)
    p.sing(17, 'C3,G3,Eb4,G4:4 C3,G3,Eb4,G4:4 C3,Ab3,Eb4,Ab4:4 Bb2,G3,Eb4,Bb4:4 C3,Ab3,Eb4:4 D3,Bb3,F4:4 C3,G3,Eb4,G4:4 B2,G3,D4,G4:3', .75, .95, gain=.9)
    p.line('trumpets', 3, '-:2 Eb5:.5 D5:.5 C5:1 Bb4:3', .66, gain=1.0)
    p.line('trumpets', 7, 'C5:2 Bb4:1 Ab4:1 G4:1 B4:1 D5:2', .7, gain=1.0)
    p.line('trumpets', 17, TUNE + ' ' + CLIMB, .75, .92, gain=1.25, attack=.015, release=.12)
    for bar in range(9, 17):
        for beat in (0, 1.5, 3):
            for name in ('Eb4', 'Ab4') if bar in (9, 10) else ('G4', 'Bb4') if bar == 11 else ('F4', 'Bb4') if bar == 12 else ('F4', 'Ab4') if bar in (13, 15) else ('Eb4', 'G4') if bar == 14 else ('D4', 'G4'):
                p.play('horns-short', bar, beat, name, .5, .72, gain=.6)
    p.swell(17, 0, 1.2, .8, 1)
    p.swell(25, 0, 1.2, .8, 1)
    return p


# ── Boarders ──────────────────────────────────────────────────────────────────────────────────────
#: (Written in C, played a tone up. In threes and a two: 1 . . 2 . . 3 .)
TWO_ROOTS = ['C2', 'C2', 'Bb1M', 'C2', 'C2', 'Ab1M', 'Bb1M', 'G1M',
             'F2', 'C2', 'Ab1M', 'Eb2M', 'F2', 'C2', 'F2', 'G1M',
             'C2', 'Bb1M', 'Ab1M', 'G1M', 'C2', 'Bb1M', 'Ab1M', 'G1M']
REEL = 'C4:1.5 D4:1.5 G4:1 G4:2.5 F4:.5 Eb4:.5 D4:.5 D4:1.5 Bb3:1.5 F4:1 Eb4:3 -:1 C4:1.5 D4:1.5 G4:1 Ab4:2.5 G4:.5 F4:.5 Eb4:.5 F4:1.5 D4:1.5 Bb4:1 G4:3 -:1'
HAUL = 'F4:1.5 G4:1.5 Ab4:1 G4:2.5 Eb4:.5 C4:1 C5:1.5 Bb4:1.5 Ab4:1 G4:3 Eb4:1 F4:1.5 G4:1.5 Ab4:1 G4:1.5 Eb4:1.5 C4:1 D4:1.5 F4:1.5 Ab4:1 G4:2 B4:2'
HOME = 'C5:3 G4:1 Bb4:3 F4:1 Ab4:1.5 G4:1.5 Eb4:1 D4:3 G4:1 C5:1.5 D5:1.5 Eb5:1 D5:1.5 Bb4:1.5 F4:1 Eb5:1.5 D5:1.5 C5:1 B4:2 D5:1.5 -:.5'
THREES = (0, 3, 6)


def two_a():
    p = Piece(148, 24, up=2, seed=7)
    riff(p, range(1, 9), TWO_ROOTS[:8], .74, .8, cells=(0, 7, 12, 0, 7, 12, 0, 7), lean=THREES, bass=THREES)
    riff(p, range(9, 17), TWO_ROOTS[8:16], .68, .82, cells=(0, 3, 7, 0, 3, 7, 12, 7), lean=THREES, bass=THREES)
    riff(p, range(17, 25), TWO_ROOTS[16:], .84, .94, cells=(0, 7, 12, 0, 7, 12, 3, 7), lean=THREES, bass=THREES)
    beat = [(0, 1), (1.5, .85), (2.5, .35), (3, .9), (3.5, .45)]
    drums(p, [*range(1, 8), *range(9, 16), *range(17, 24)], beat, .7)
    drums(p, [8, 16, 24], [(0, 1), (1.5, .85), (2, .6), (2.5, .7), (3, .9), (3.25, .7), (3.5, .95)], .8)
    for bar, z in ((1, .95), (5, .7), (9, .85), (17, 1), (21, .85)):
        p.blow(bar, 0, z, TWO_ROOTS[bar - 1].rstrip('M'), crash=bar in (1, 9, 17))
    # The reel: fiddles and violas low together, then the horns with them.
    p.line('violins', 1, REEL, .78, .85, gain=1.05, hold=.92, attack=.02, release=.09)
    p.line('violas', 1, REEL, .75, .82, gain=.85, hold=.92, attack=.02, release=.09)
    p.line('oboe', 1, REEL, .6, .7, gain=.4, hold=.92, part='tune high')
    p.line('horns', 5, 'C4:1.5 D4:1.5 G4:1 Ab4:4 F4:1.5 D4:1.5 Bb4:1 G4:3 -:1', .66, .8, gain=.95, attack=.02, release=.12)
    # The haul: horns and trombones, men's voices of the orchestra.
    p.line('horns', 9, HAUL, .8, .9, gain=1.3, hold=.93, attack=.015, release=.1)
    p.line('trombones', 9, HAUL, .68, .8, shift=-12, gain=.8, hold=.93, release=.1)
    p.line('violas', 9, HAUL, .7, .8, gain=.6, hold=.95, part='tune high')
    # Home over the rail: high strings, brass in the threes.
    p.line('violins', 17, HOME, .85, .95, shift=0, gain=1.25, attack=.025, release=.12)
    p.line('violas', 17, HOME, .8, .92, shift=-12, gain=.85, attack=.025, release=.12)
    p.line('horns', 17, HOME, .85, .94, shift=-12, gain=1.1, attack=.015, release=.12)
    for bar, root in zip(range(1, 25), TWO_ROOTS):
        r, third = midi(root.rstrip('M')), 4 if root.endswith('M') else 3
        z = .55 if bar < 9 else .62 if bar < 17 else .8
        for b in (0, 1.5, 3):
            for up in (12, 19, 24 + (third if bar >= 17 else 0)):
                p.play('trombones-short', bar, b, r + up, .5, z * (1 if b == 0 else .85), gain=.55)
            p.play('tuba', bar, b, r + (12 if r < 33 else 0), .9, z * .9, .4, gain=.5, release=.1)
    for bar, take in ((9, 0), (17, 2), (25, 0)):
        p.swell(bar, 0, 1.3, .7, take)
    return p


def two_b():
    p = Piece(148, 24, up=2, seed=8)
    for bar, root in zip(range(1, 25), TWO_ROOTS):
        r, third = midi(root.rstrip('M')) % 12 + 60, 4 if root.endswith('M') else 3
        r -= 12 if r > 66 else 0
        run = (0, third, 7, 12, 7, third, 0, third, 7, 12, 7, third, 7, 12, 7, third)
        for k in range(16):
            v = (.55 + .15 * ((bar - 1) % 8) / 7) * (1 if k in (0, 6, 12) else .68)
            p.play('violins-short', bar, k * .25, r + run[k], .25, v, gain=.5)
            if k in (0, 6, 12):
                p.play('violas-short', bar, k * .25, r + run[k], .25, min(1, v * 1.2), gain=.7)
        for k in range(16):
            z = (1, .3, .4, .4, .3, .4, .9, .3, .4, .4, .3, .4, .95, .4, .6, .6)[k]
            p.hit('taiko', bar, k * .25, .55 * z, rate=1.15, gain=.6, hall=.3, pan=(-.55, .55)[k % 2])
        if bar % 2:
            p.hit('drum-hard', bar, 0, .6, rate=.95, gain=.7)
        if bar % 4 == 1:
            p.hit('cymbal', bar, 0, .5, gain=.6, hall=.5, pan=.25)
        low = midi(root.rstrip('M')) % 12 + 48
        low -= 12 if low > 55 else 0
        notes = [low, low + 7, low + 12 + third] + ([low + 19] if bar >= 17 else [])
        for b, l in ((0, 1.4), (1.5, 1.4), (3, .9)) if bar < 17 else ((0, 3.8),):
            choir(p.st, p.t(bar, b) - .04, [p.n(x) for x in notes], l * p.q, 'ah', loud=.62 if bar < 9 else .7 if bar < 17 else .88, gain=.8 * CHOIR, each=4, attack=.05, release=.16)
    p.line('trumpets', 3, '-:1.5 F5:.5 D5:1 Bb4:1 C5:3 -:1', .7, gain=1.0, hold=.85)
    p.line('trumpets', 7, 'D5:1.5 Bb4:1.5 D5:1 D5:3 -:1', .72, gain=1.0, hold=.9)
    p.line('trumpets', 9, 'C5:1.5 -:1.5 C5:1 C5:1.5 -:1.5 C5:1 Eb5:1.5 -:1.5 C5:1 Bb4:3 -:1 C5:1.5 -:1.5 C5:1 C5:1.5 -:1.5 C5:1 D5:1.5 -:1.5 D5:1 D5:3 -:1', .66, .82, gain=.9, hold=.8)
    p.line('trumpets', 17, HOME, .8, .94, gain=1.25, attack=.015, release=.12)
    p.swell(17, 0, 1.2, .8, 1)
    p.swell(25, 0, 1.2, .8, 1)
    return p


# ── What Stands in the Water ──────────────────────────────────────────────────────────────────────
#: The tune upside down (every step the other way), low; and hers over the very same bars.
BELOW = 'C3:1 Bb2:1 F2:4 G2:1 Ab2:1 C3:3 Bb2:1 Db3:4'
BELOW2 = 'C3:1 Bb2:1 F2:4 F2:1 G2:1 Ab2:3 G2:1 G2:4'
BOSS_ROOTS = ['C2', 'F2', 'C2', 'Db2M', 'C2', 'F2', 'Ab1M', 'G1M', 'Ab1M', 'Eb2M', 'Db2M', 'C2', 'Ab1M', 'F2', 'Db2M', 'G1M', 'C2', 'F2', 'Ab1M', 'G1M']
BOSS_LOW = 'C2,G2:4 F2,C3:4 C2,G2:4 Db2,Ab2:4 C2,G2:4 F2,C3:4 Ab1,Eb2:4 G1,D2:4'
BOSS_MID = 'Ab1,Eb2,C3:4 Eb2,Bb2,G3:4 Db2,Ab2,F3:4 C2,G2,Eb3:4 Ab1,Eb2,C3:4 F2,C3,Ab3:4 Db2,Ab2,F3:4 G1,D2,B2:4'
BOSS_END = 'C2,G2,Eb3:4 F2,C3,Ab3:4 Ab1,Eb2,C3:4 G1,D2,B2:3.5'
HERS = 'C4:1 D4:1 G4:2 F4:3 Eb4:1 Eb4:3 D4:1 Db4:2 F4:2 C4:1 D4:1 G4:2 Ab4:3 F4:1 Eb4:2 C5:2 B4:2 G4:2'
HERS2 = 'C5:3 Bb4:1 Bb4:2 G4:2 Ab4:3 F4:1 G4:4 Ab4:1 Bb4:1 C5:2 C5:3 Ab4:1 F4:2 Ab4:2 G4:2 B4:2'
HERS3 = 'C5:1 D5:1 Eb5:2 F5:2 Eb5:1 C5:1 Eb5:2 C5:2 D5:2 B4:1.5 -:.5'


def boss_a():
    p = Piece(100, 20, seed=9)
    march = [(0, 1), (.75, .45), (1, .6), (2, .9), (2.75, .45), (3, .6), (3.5, .5)]
    drums(p, range(1, 21), march, .82, rate=.7, gain=1.4)
    for bar in range(1, 21):
        r = BOSS_ROOTS[bar - 1].rstrip('M')
        p.blow(bar, 0, (1 if bar in (1, 9, 17) else .72), r, crash=bar in (1, 9, 17))
        # A low saw that never lets go: strings in quarters of a beat, half steps leaning in.
        for k in range(16):
            c = (0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 3, 0, 1, 0, 0, 0)[k] if BOSS_ROOTS[bar - 1] in ('C2', 'F2') else (0, 0, 0, 0, 7, 0, 0, 0, 0, 0, 7, 0, 0, 0, 0, 0)[k]
            v = (.62 + .16 * ((bar - 1) % 8) / 7) * (1 if k in (0, 3, 8, 11) else .66)
            p.play('cellos-short', bar, k * .25, midi(r) + c + 12, .25, v, gain=.95)
            if k % 4 == 0:
                p.play('basses-short', bar, k * .25, r, .5, v, gain=1.0)
            if bar > 8:
                p.play('violas-short', bar, k * .25, midi(r) + c + 24, .25, v, gain=.6)
    for bar, tune, z in ((1, BELOW, .8), (5, BELOW2, .85), (17, 'C3:1 Bb2:1 F2:4 Ab2:1 C3:1 Eb3:3 C3:1 B2:2 G2:1.5 -:.5', .95)):
        p.line('trombones', bar, tune, z, z * 1.05, gain=1.35, attack=.015, release=.14)
        p.line('tuba', bar, tune, z, gain=1.2, release=.14)
        p.line('horns', bar, tune, z * .9, gain=.7, release=.14)
        p.line('cellos', bar, tune, z, gain=.6, attack=.03, release=.14, part='tune high')
    # Between: it draws up out of the water, in long chords; the voices are its own.
    p.chords('trombones', 9, BOSS_MID, .5, .85, gain=.8, release=.2)
    p.chords('horns', 9, 'Eb3,C4:4 G3,Bb3:4 F3,Db4:4 G3,C4:4 Eb3,C4:4 Ab3,C4:4 Ab3,Db4:4 G3,B3:4', .5, .85, gain=.85, release=.2)
    p.chords('tuba', 9, 'Ab1:4 Eb2:4 Db2:4 C2:4 Ab1:4 F2:4 Db2:4 G1:4', .55, .85, gain=.8, release=.2)
    p.sing(1, 'C3,G3:4 C3,F3:4 C3,G3:4 Db3,Ab3:4 C3,G3:4 C3,F3:4 C3,Ab3:4 B2,G3:4', .5, .7, vowel='oh', gain=.7)
    p.sing(9, 'C3,Ab3,Eb4:4 Bb2,G3,Eb4:4 Db3,Ab3,F4:4 C3,G3,Eb4:4 C3,Ab3,Eb4:4 C3,Ab3,F4:4 Db3,Ab3,F4:4 B2,G3,D4:4', .6, .9, gain=.95)
    p.sing(17, 'C3,G3,Eb4:4 C3,Ab3,F4:4 C3,Ab3,Eb4:4 B2,G3,D4:3.5', .9, .98, gain=.95)
    p.chords('violins-trem', 1, 'C5:4 Ab4,C5:4 G4,C5:4 Ab4,Db5:4 G4,C5:4 Ab4,C5:4 C5,Eb5:4 B4,D5:4', .3, .55, gain=.5, release=.15)
    p.chords('violins', 9, 'C5,Eb5:4 Bb4,Eb5:4 Ab4,F5:4 G4,Eb5:4 C5,Eb5:4 C5,F5:4 Db5,F5:4 B4,G5:4 C5,Eb5:4 C5,F5:4 C5,Ab5:4 B4,G5:3.5', .5, .85, gain=.6, attack=.06, release=.15)
    p.hit('gong', 1, 0, .8, rate=.6, take=1, gain=.9, hall=.5, long=3)
    p.hit('gong', 17, 0, .8, rate=.7, take=1, gain=.8, hall=.5, long=2.5)
    for bar in (9, 17, 21):
        p.swell(bar, 0, 1.8, .85, (0, 1, 2)[bar % 3])
    return p


def boss_b():
    """Her own tune, the right way up, over the thing's: horns, then trumpets, and every fiddle running."""
    p = Piece(100, 20, seed=10)
    for bar, tune, z in ((1, HERS, .85), (9, HERS2, .9), (17, HERS3, .97)):
        p.line('horns', bar, tune, z, min(1, z * 1.08), shift=-12 if bar == 17 else 0, gain=1.5, attack=.015, release=.13)
        p.line('trumpets', bar, tune, z * .8, z * .92, gain=.6 if bar == 1 else .95, attack=.015, release=.13)
        p.line('violins', bar, tune, z, min(1, z * 1.05), shift=0 if bar == 17 else 12, gain=1.05, attack=.03, release=.13, part='tune high')
    for bar, root in zip(range(1, 21), BOSS_ROOTS):
        r, third = midi(root.rstrip('M')) % 12 + 60, 4 if root.endswith('M') else 3
        r -= 12 if r > 64 else 0
        for k in range(16):
            v = (.55 + .2 * ((bar - 1) % 8) / 7) * (1 if k % 4 == 0 else .7)
            p.play('violas-short', bar, k * .25, r + (0, 7, 12, 7, third, 7, 12, 7)[k % 8], .25, v, gain=.7)
            p.play('violins-short', bar, k * .25, r + 12 + (0, 7, third, 7, 0, 7, third, 7)[k % 8], .25, v, gain=.42)
        for k in range(8):
            p.hit('taiko', bar, k * .5 + .25, .4 * (1, .7)[k % 2], rate=1.05, gain=.6, hall=.3, pan=(-.5, .5)[k % 2])
        if bar % 4 == 1:
            p.hit('cymbal', bar, 0, .55, gain=.65, hall=.5, pan=.25)
    p.sing(1, 'G4,C5:4 F4,C5:4 Eb4,C5:4 F4,Db5:4 G4,C5:4 Ab4,C5:4 Ab4,C5:4 G4,B4:4', .6, .8, gain=.6)
    p.sing(9, 'Ab4,C5:4 G4,Bb4:4 F4,Ab4:4 G4,C5:4 Ab4,C5:4 Ab4,C5:4 F4,Ab4:4 G4,B4:4 G4,Eb5:4 Ab4,F5:4 Ab4,Eb5:4 G4,D5:3.5', .7, .95, gain=.7)
    p.swell(21, 0, 1.4, .85, 1)
    return p


# ── how it ends ───────────────────────────────────────────────────────────────────────────────────
def won(bpm, up=0, great=False):
    """The tune in the major, and finished: the last note is the first time all of them stand still."""
    p = Piece(bpm, 6 if not great else 5, up=up, loop=False, seed=12)
    tune = 'C4:1 D4:1 G4:3 F4:.5 E4:.5 C4:2 D4:1 B4:1'
    z = .92 if great else .84
    p.blow(1, 0, .85)
    p.line('horns', 1, tune, z, z * 1.06, gain=1.4, attack=.015, release=.12)
    p.line('trumpets', 1, tune, z * .82, z * .95, gain=.7, attack=.015, release=.12)
    p.line('violins', 1, tune, z, shift=12, gain=1.05, attack=.03, release=.12, part='tune high')
    p.line('violas', 1, tune, z, gain=.8, attack=.03, release=.12, part='tune high')
    low = 'C2,G2,C3:2 G1,D2,B2:3 A1,E2,C3:1 F2,C3,A3:2 G1,D2,B2:2'
    p.chords('trombones', 1, low, .68, .9, gain=.7, release=.12)
    p.chords('tuba', 1, 'C2:2 G1:3 A1:1 F2:2 G1:2', .7, .85, gain=.75, release=.12)
    p.chords('cellos', 1, low, .7, .9, gain=.65, release=.12)
    p.sing(1, 'G3,E4:2 G3,D4:3 A3,C4:1 A3,F4:2 G3,D4:2', .7, .92, gain=.8)
    riff(p, [1, 2], ['C2M', 'G1M'], .8, .9, cells=(0, 7, 12, 7, 0, 7, 12, 7))
    drums(p, [1, 2], WAR, .72)
    drums(p, [3], [(0, .8), (.5, .5), (1, .85), (1.5, .8), (1.75, .8)], .85)
    p.swell(3, 2, 1.2, .9, 1)
    # Home.
    at, long = 3, (9 if not great else 7.5)
    p.blow(at, 2, 1)
    p.hit('gong', at, 2, .6, rate=.85, take=1, gain=.8, hall=.5, long=2.5)
    for who, names, g in (('horns', ('E4', 'G4', 'C5'), .95), ('trombones', ('C3', 'G3', 'E4'), .8), ('trumpets', ('G4', 'C5', 'E5'), .5), ('tuba', ('C2',), .85), ('cellos', ('C2', 'G2', 'C3'), .7), ('violas', ('E4', 'G4'), .7), ('violins', ('C5', 'G5', 'C6'), .75), ('basses', ('C2',), .7)):
        for n in names:
            p.play(who, at, 2, n, long * .62, z, .16, gain=g, attack=.02, release=1.3)
    p.st.part = None
    choir(p.st, p.t(at, 2) - .04, [p.n(x) for x in ('C3', 'G3', 'E4', 'G4', 'C5')], long * .6 * p.q, 'ah', loud=.9, to=.2, gain=.85, each=4, attack=.05, release=1.4)
    play(p.st, 'timpani-roll', p.t(at, 2.2), p.n('C3'), 3.5 * p.q, loud=.55, to=.1, gain=.6, release=.6)
    for i, n in enumerate(('C3', 'G3', 'C4', 'E4', 'G4', 'C5', 'E5', 'G5', 'C6')):
        play(p.st, 'harp', p.t(at, 2) + .055 * i, p.n(n), 3, loud=.6, gain=.45)
    return p


def lost(bpm, up=0):
    """One blow; it all goes down with her; and the lone string that had the tune the night the lamp went out."""
    p = Piece(bpm, 6, up=up, loop=False, seed=13)
    q = 60 / 80          # its own slow time
    p.blow(1, 0, 1)
    p.hit('gong', 1, 0, .9, rate=.6, take=1, gain=1.0, hall=.5, long=3)
    for who, names, g in (('trombones', ('C2', 'G2', 'Eb3'), .9), ('horns', ('C4', 'Eb4', 'G4'), .8), ('cellos', ('C2', 'G2'), .8), ('violas-trem', ('Eb4', 'G4'), .7), ('violins-trem', ('C5', 'G5'), .6)):
        for n in names:
            play(p.st, who, p.t(1), p.n(n), 1.5, loud=.95, to=.12, gain=g, attack=.01, release=.7, bend=[(0, 0), (.35, 0), (2.2, -7)])
    choir(p.st, p.t(1) - .03, [p.n(x) for x in ('C3', 'G3', 'Eb4', 'C5')], 1.6, 'ah', loud=.9, to=.15, gain=.8, each=4, attack=.04, release=.8, slide=-5)
    a = p.t(1) + 1.9
    for n, t, d in (('C4', 0, .8), ('D4', .8, .8), ('G4', 1.6, 2.2), ('F4', 3.8, .6), ('Eb4', 4.4, .6), ('C4', 5.0, 1.6), ('D4', 6.6, .8), ('Bb3', 7.4, 2.4)):
        play(p.st, 'violin', a + t * q, p.n(n), d * q + .05, loud=.4 if t < 5 else .34, to=.44 if t < 5 else .3 if t < 7 else .06, gain=1.25, attack=.09, release=.25 if t < 7 else 1.1, hall=.6)
    for n, t, d in (('C2', 0, 5), ('G2', 0, 5), ('Eb3', 1.6, 3.4), ('Ab2', 5, 2.4), ('C3', 5, 2.4), ('Eb2', 7.4, 2.4), ('Bb2', 7.4, 2.4), ('G3', 7.4, 2.4)):
        play(p.st, 'violas' if n == 'G3' else 'cellos', a + t * q, p.n(n), d * q, loud=.26, to=.06 if t > 7 else .24, gain=.55, attack=.5 if t < 5 else .15, release=1.2 if t > 7 else .3)
    play(p.st, 'basses', a, p.n('C2'), 5 * q, loud=.24, gain=.5, attack=.5, release=.4)
    for t in (0, 5):
        p.st.part = None
        hit(p.st, 'drum', a + t * q, loud=.4, rate=.78, gain=.8, take=2, long=.6)
    return p


PARTS = {
    'tension': tension, 'fight-1-a': one_a, 'fight-1-b': one_b, 'fight-2-a': two_a, 'fight-2-b': two_b, 'boss-a': boss_a, 'boss-b': boss_b,
    'fight-1-won': lambda: won(132), 'fight-2-won': lambda: won(148, 2), 'boss-won': lambda: won(100, 0, True),
    'fight-1-lost': lambda: lost(132), 'fight-2-lost': lambda: lost(148, 2),
}
PARTS_BARS = {'fight-1': 24, 'fight-2': 24, 'boss': 20}
LOOPED = ('tension', 'fight-1-a', 'fight-1-b', 'fight-2-a', 'fight-2-b', 'boss-a', 'boss-b')
#: How loud each is to stand (LUFS), and its ceiling (dBFS): a and b sound together, and must not clip.
LEVEL = {'tension': (-25, -6), 'a': (-19.5, -5), 'b': (-20.5, -6.5), 'won': (-17.5, -3), 'lost': (-20, -4)}


def score(names):
    for name in names or PARTS:
        p = PARTS[name]()
        np.savez(os.path.join(OUT, f'battle-{name}.npz'), dry=p.st.dry.astype(np.float16), hall=p.st.hall.astype(np.float16), long=p.long)
        s = sorted(((10 * np.log10(v.sum() + 1e-12), k) for k, v in p.st.parts.items()), reverse=True)
        zero = 10 * np.log10(p.st.parts['tune'].sum()) if 'tune' in p.st.parts else s[0][0]
        print(name, ' '.join(f'{k}:{v - zero:+.0f}' for v, k in s), flush=True)


def check(names):
    """What the notes say before any is played: half steps that rub (a second or more of it, or two long notes), and notes no player has."""
    global play, choir, hit
    N = 'C Db D Eb E F F# G Ab A Bb B'.split()
    say = lambda m: f'{N[int(round(m)) % 12]}{int(round(m)) // 12 - 1}'
    for name in names or PARTS:
        got = []
        play = lambda st, who, at, note, length, **k: got.append((at, at + min(length, .3 if 'short' in who else 99), midi(note) if isinstance(note, str) else note, who))
        choir = lambda st, at, notes, length, *a, **k: got.extend((at, at + length, midi(n) if isinstance(n, str) else n, 'choir') for n in notes)
        hit = lambda *a, **k: None
        p = PARTS[name]()
        both = got
        if name.endswith('-b'):
            a, got = got, []
            PARTS[name[:-1] + 'a']()
            both = a + got
        rub, wide = {}, {}
        for i, (s, e, m, w) in enumerate(both):
            wide.setdefault(w, []).append(m)
            for s2, e2, m2, w2 in both[i + 1:]:
                o = min(e, e2) - max(s, s2)
                if o > .3 and abs(m - m2) % 12 in (1, 11):
                    bar, beat = divmod((max(s, s2) - PRE) / p.q, 4)
                    k = (int(bar) + 1, *sorted((say(m)[:-1], say(m2)[:-1])))
                    rub.setdefault(k, set()).add(f'{w}/{w2} {beat:.1f} {o:.1f}s')
        print(name, f'{p.long:.1f} s', ' '.join(f'{w}:{say(min(v))}-{say(max(v))}' for w, v in sorted(wide.items())))
        for k, v in sorted(rub.items()):
            print('   bar', *k, '|', '; '.join(sorted(v)[:4]), f'(+{len(v) - 4})' if len(v) > 4 else '')


def lufs(x, f=os.path.join(OUT, 'measure.wav')):
    write(f, x * np.float32(min(1, .98 / np.abs(x).max())))
    return loudness(f)['lufs'] - 20 * np.log10(min(1, .98 / np.abs(x).max()))


def mix(names):
    for name in names or PARTS:
        z = np.load(os.path.join(OUT, f'battle-{name}.npz'))
        kind = name if name == 'tension' else name.rsplit('-', 1)[1]
        want, top = LEVEL[kind]
        looped = name in LOOPED
        long, pre = float(z['long']), int(PRE * SR)
        st = Stage(1)
        st.n = len(z['dry'])
        st.dry, st.hall = z['dry'].astype(np.float32), z['hall'].astype(np.float32)
        x = halled(st, wet=.72, rt=2.1 if looped else 2.8)
        n = int(round(long * SR))
        if looped:
            y = x[pre:pre + n].copy()
            tail = x[pre + n:]
            y[:len(tail)] += tail
            y[-pre:] += x[:pre]
            x = np.concatenate([y, y, y])
        x = eq(x, ('hp', 30), ('low', 90, .5), ('peak', 300, -1.5, .8), ('peak', 2200, 2.0, .9), ('high', 5000, 3.0))
        cut = (lambda q: q[n:2 * n]) if looped else (lambda q: q[pre:])
        for _ in range(3):
            x *= lin(want - lufs(cut(x)))
            out = limit(x, top)
            x = out if _ == 2 else x
            if abs(want - lufs(cut(out))) < .3:
                x = out
                break
        lead = int(LEAD * SR)
        if looped:
            out = x[n - lead:2 * n + int(.5 * SR)]
        else:
            out = x[pre - lead:].copy()
            # (Till it is no longer heard, and gone over its last second and a half.)
            e = np.sqrt(np.add.reduceat((out ** 2).mean(1), np.arange(0, len(out), 4410)) / 4410)
            out = out[:min(len(out), (int(np.nonzero(e > lin(-52))[0][-1]) + 1) * 4410)]
            f = int(1.5 * SR)
            out[-f:] *= np.linspace(1, 0, f)[:, None].astype(np.float32) ** 1.5
        write(os.path.join(OUT, f'{name}.wav'), out)
        print(name, f'{len(out) / SR:.2f} s', loudness(os.path.join(OUT, f'{name}.wav')), flush=True)


def reel():
    """Three fights as the game joins them, to listen to: .context/fight-<n>-….mp3."""
    get = lambda n: read(os.path.join(OUT, f'{n}.wav'))
    lead = int(LEAD * SR)
    for out, piece, bpm, bars, danger, end in (('fight-1-broadsides-won', 'fight-1', 132, 32, 16, 'won'), ('fight-2-boarders-lost', 'fight-2', 148, 28, 16, 'lost'), ('fight-3-boss-won', 'boss', 100, 24, 8, 'won')):
        a, b, t, e = get(f'{piece}-a')[lead:], get(f'{piece}-b')[lead:], get('tension')[lead:], get(f'{piece}-{end}')[lead:]
        n, bar, first = int(round(PARTS_BARS[piece] * 240 / bpm * SR)), 240 / bpm, int(4 * 240 / 132 * SR)
        long = int((bars * bar + (.5 if end == 'won' else 0) * bar) * SR)
        loop = lambda x: np.concatenate([x[:n]] * 3)[:long]
        gain = np.clip((np.arange(long) / SR - danger * bar) / (bar / 4), 0, 1)[:, None]
        main = loop(a) + loop(b) * gain
        main[-300:] *= np.linspace(1, 0, 300)[:, None]
        y = np.concatenate([t[:first], main, e]).astype(np.float32)
        f = os.path.join(OUT, 'reel.wav')
        write(f, y)
        mp3(f, os.path.join(ROOT, f'.context/{out}.mp3'), 3)
        print(out, f'{len(y) / SR:.0f} s: battle {first / SR:.1f}, danger {first / SR + danger * bar:.1f}, end {(first + long) / SR:.1f}', loudness(f))


def ship():
    total = 0
    for name in PARTS:
        f = os.path.join(ROOT, f'public/music/empire/{name}.mp3')
        mp3(os.path.join(OUT, f'{name}.wav'), f, 7 if name.endswith('-b') else 6, RATE)
        total += os.path.getsize(f)
        print(name, os.path.getsize(f) // 1000, 'kB')
    print(total // 1000, 'kB in all')


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    how, names = sys.argv[1], sys.argv[2:]
    {'score': lambda: score(names), 'mix': lambda: mix(names), 'check': lambda: check(names), 'reel': reel, 'ship': ship}[how]()
