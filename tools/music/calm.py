"""The Empire's music at rest (Look 06): its tune (./opening.py) at home and at sea, by day and by night. Composed here.

    python3 tools/music/calm.py check [piece …]   half steps that rub, how high and low each plays, how long it is
    python3 tools/music/calm.py score [piece …]   plays and mixes it: .context/orchestra.noindex/out/<piece>.wav
    python3 tools/music/calm.py ship              the game's files, and their beats (calm.beats.json, read by tools/empire-beats.mjs)

    home-1      "Lamps Along the Shore", C      the piano has the tune, then all of them softly
    home-2      "The Masons' Waltz", F          harp and oboe: the town at work
    home-night  "Banked Fires", A minor to C    the lone string of the film's night, by a fire now
    sail-1      "Fair Wind", D, in six          the horns, over water that rolls
    sail-2      "Long Water", G                 the cellos, a harp, a flute a long way up
    stars       "By the Stars", E flat          at the helm by night: the tune twice as slow
    deep        "Under the Keel", C minor       the deep and the storm: the tune upside down, far below

Each breathes: a phrase leans forward and gives way at its end (`Calm.time`), so its beats are written out for the game,
whose fights begin on one.
"""
import battle
from battle import *

START = .4


class Calm(battle.Piece):
    """A piece whose beats are not even. `phrase`: bars after which it gives way; `last`: how much slower its end is."""

    def __init__(self, bpm, bars, up=0, meter=4, phrase=4, give=.09, last=.35, seed=21):
        self.q, self.bars, self.up, self.meter = 60 / bpm, bars, up, meter
        n = bars * meter
        at = np.arange(n + 1) / (phrase * meter) % 1
        slow = 1 + give * np.clip((at - .72) / .28, 0, 1) ** 1.5 - .025 * np.sin(np.pi * at)
        end = np.arange(n + 1) / n
        slow *= 1 + last * np.clip((end - (1 - 1.5 * meter / n)) / (1.5 * meter / n), 0, 1)
        self.beats = np.concatenate([[0], np.cumsum(self.q * slow[:-1])])
        self.long = float(self.beats[-1])
        self.st = Stage(PRE + self.long + 7, seed)
        self.keys, self.feet = [], []

    def when(self, b):
        n = len(self.beats) - 1
        return PRE + (float(np.interp(b, np.arange(n + 1), self.beats)) + max(0, b - n) * self.q)

    def t(self, bar, beat=0.0):
        return self.when((bar - 1) * self.meter + beat)

    def play(self, who, bar, beat, note, beats, loud, to=None, **k):
        a = self.t(bar, beat)
        battle.play(self.st, who, a, self.n(note), self.t(bar, beat + beats) - a, loud=min(1, loud), to=None if to is None else min(1, to), **k)

    def sing(self, bar, text, loud, to=None, vowel='oo', gain=.4, each=4, **k):
        at = 0.0
        for w in text.split():
            names, b = w.split(':')
            if names != '-':
                a = self.t(bar, at)
                battle.choir(self.st, a - .1, [self.n(x) for x in names.split(',')], self.t(bar, at + float(b)) - a, vowel, loud=loud, to=loud if to is None else to, gain=gain, each=each, attack=k.get('attack', .6), release=k.get('release', .8), hall=.85)
            at += float(b)

    def key(self, bar, beat, note, loud, beats=1.0):
        t = self.t(bar, beat)
        self.keys.append((self.n(note), t + self.st.rng.uniform(-.008, .012), loud * (1 + self.st.rng.uniform(-.06, .06)), max(.2, self.t(bar, beat + beats) - t)))

    def tune(self, bar, text, loud, shift=0, thumb=None):
        """The piano's right hand; `thumb`: a softer note this far under the long ones."""
        at = 0.0
        for w in text.split():
            name, b = w.split(':')
            if name != '-':
                m = midi(name) + shift
                self.key(bar, at, m, loud * (1.06 if float(b) >= 2 else .95), float(b))
            at += float(b)

    def hands(self, bar, chords, pattern, loud, who='piano', gain=.6):
        """Broken chords, a bar each. `chords`: 'C2,G2,E3,G3'; `pattern`: (beat, which note) a bar. The pedal goes with the bass."""
        for i, c in enumerate(chords.split()):
            names = c.split(',')
            if who == 'piano':
                self.feet.append(self.t(bar + i))
            for beat, k in pattern:
                for j in (k if isinstance(k, tuple) else (k,)):
                    if j < len(names):
                        v = loud * (1.12 if beat == 0 else .85 if beat % 1 else .93)
                        if who == 'piano':
                            self.key(bar + i, beat, names[j], v)
                        else:
                            self.play(who, bar + i, beat, names[j], self.meter - beat, v * (1 + self.st.rng.uniform(-.06, .06)), gain=gain)

    def pad(self, bar, text, loud, to=None, gain=.5, who=('cellos', 'violas', 'violins'), attack=.45, release=.6):
        """Held strings under it, each chord drawn into the next. Who plays a note is by how high it is."""
        parts = [w.split(':') for w in text.split()]
        whole, at = sum(float(b) for _, b in parts), 0.0
        for names, b in parts:
            b = float(b)
            v = loud + ((loud if to is None else to) - loud) * at / whole
            for name in names.split(','):
                if name != '-':
                    m = midi(name)
                    self.play(who[0] if m < 53 else who[1] if m < 65 else who[2], bar, at, name, b * 1.02, v, v * 1.1, gain=gain, attack=attack, release=release)
            at += b

    def air(self, who, bar, text, loud, to=None, shift=0, gain=.8, attack=.12, release=.3, **k):
        self.line(who, bar, text, loud, to, shift, gain, 1.0, attack=attack, release=release, **k)


ROLL = [(0, 0), (.5, 1), (1, 2), (1.5, 3), (2, 2), (2.5, 3), (3, 1), (3.5, 3)]
LOW_A = 'C2,G2,E3,G3 E2,G2,C3,G3 F2,C3,A3,C4 G2,D3,B3,D4 A2,E3,G3,C4 F2,C3,A3,C4 G2,D3,F3,B3 C2,G2,E3,G3'
LAMPS = 'C5:1 D5:1 G5:2 G5:2 F5:1 E5:1 C5:3 D5:1 B4:2 D5:2 C5:1 D5:1 G5:2 A5:2 G5:1 E5:1 D5:2 B4:1 D5:1 C5:4'


def home_1():
    p = Calm(78, 30, seed=21)
    p.hands(1, 'C2,G2,E3,G3 F2,C3,G3,C4', ROLL, .3)
    p.hands(3, LOW_A, ROLL, .3)
    p.tune(3, LAMPS, .5)
    p.pad(7, 'A2,E3,C4:4 F2,C3,A3:4 G2,D3,B3:4 C3,G3,E4:4', .1, .18, gain=.42)
    # The strings take it up; the piano only rolls.
    p.hands(11, LOW_A, ROLL, .32)
    p.air('violins', 11, LAMPS, .3, .4, gain=.9)
    p.pad(11, 'C3,G3,E4:4 E3,G3,C4:4 F2,C3,A3:4 G2,D3,B3:4 A2,E3,C4:4 F2,C3,A3:4 G2,D3,B3:4 C3,G3,E4:4', .2, .28, gain=.45)
    p.air('flute', 14, 'G5:1 A5:1 B5:2 -:8 F5:1 G5:1 B5:2 C6:4', .3, gain=.4)
    # Out over the water, and back.
    p.hands(19, 'A2,E3,A3,C4 E2,B2,G3,B3 F2,C3,A3,C4 C2,G2,E3,G3 D2,A2,F3,A3 B2,G3,D4,F4 F2,C3,E3,A3 G2,D3,F3,B3', ROLL, .34)
    p.tune(19, 'E5:2 D5:1 C5:1 B4:3 G4:1 A4:1 C5:1 F5:2 E5:3 D5:1 D5:1 E5:1 A5:2 G5:2 F5:1 D5:1 E5:1 F5:1 C5:2 D5:2 B4:2', .52)
    p.air('horn', 19, 'A3:4 G3:4 F3:2 A3:2 G3:4 A3:4 B3:4 C4:4 B3:4', .22, .32, gain=.5, attack=.25, release=.5, part='horn')
    p.pad(23, 'D3,A3,F4:4 B2,G3,D4:4 F3,C4,E4:4 G2,F3,D4:4', .16, .3, gain=.45)
    # The tune, finished: D, B, C.
    p.hands(27, 'C2,G2,E3,G3 F2,C3,A3,C4 G2,D3,F3,B3', ROLL, .3)
    p.hands(30, 'C2,G2,E3,C4', [(0, 0), (.5, 1), (1, 2), (2, 3)], .28)
    p.tune(27, 'C5:1 D5:1 G5:2 F5:1 E5:1 C5:2 D5:2 B4:2 C5:4', .46)
    p.pad(27, 'C3,G3,E4:4 F2,C3,A3:4 G2,D3,B3:4 C3,G3,E4,C5:6', .22, .1, gain=.45, release=1.8)
    p.play('violin', 29, 2, 'B4', 2, .25, gain=.5, attack=.2)
    p.play('violin', 30, 0, 'C5', 4.5, .27, .06, gain=.5, attack=.15, release=1.5)
    return p, -21


OOM = [(0, 0), (1, (1, 2)), (2, (1, 2))]
WALTZ = 'F4:2 G4:1 C5:3 Bb4:2 A4:1 F4:3 G4:2 Bb4:1 E4:3 F4:3 -:3'
WALTZ2 = 'A4:2 Bb4:1 C5:3 D5:2 C5:1 A4:3 Bb4:2 A4:1 G4:2 E4:1 F4:3 -:3'
WALTZ_LOW = 'F2,A3,C4 A2,C4,F4 E2,Bb3,C4 F2,A3,C4 G2,Bb3,D4 C3,G3,Bb3 F2,A3,C4 F2,A3,C4'
WALTZ_LOW2 = 'F2,A3,C4 A2,C4,F4 Bb2,F3,D4 F2,A3,C4 G2,Bb3,D4 C3,G3,Bb3 F2,A3,C4 F2,A3,C4'


def home_2():
    p = Calm(104, 48, meter=3, phrase=8, give=.12, seed=22)
    def soft(bar, low, v, short=True):
        p.hands(bar, low, OOM, v, 'harp', .38)
        if short:
            for i, c in enumerate(low.split()):
                p.play('cellos-short', bar + i, 0, c.split(',')[0], 1, v * .7, gain=.45)
    soft(1, 'F2,A3,C4 F2,A3,D4 F2,A3,C4 C3,G3,Bb3', .4, False)
    soft(5, WALTZ_LOW, .4, False)
    p.air('oboe', 5, WALTZ, .38, .44, shift=0, gain=.75, attack=.05, release=.18)
    soft(13, WALTZ_LOW2, .42)
    p.air('oboe', 13, WALTZ2, .4, .46, gain=.75, attack=.05, release=.18)
    p.pad(13, 'F3,C4:6 F3,D4:3 F3,C4:3 G3,D4:3 E3,C4:3 F3,C4:6', .14, .2, gain=.4)
    # Over the roofs.
    soft(21, 'D3,F3,A3 A2,E3,C4 Bb2,F3,D4 A2,F3,C4 G2,Bb3,D4 G2,Bb3,D4 C3,G3,E4 C3,G3,Bb3', .44)
    p.air('violins', 21, 'D5:2 C5:1 A4:3 Bb4:2 A4:1 F4:3 G4:2 A4:1 Bb4:2 D5:1 C5:3 E5:3', .32, .44, gain=.85, release=.25)
    p.air('violas', 21, 'F4:3 E4:3 D4:3 C4:3 Bb3:3 D4:3 E4:3 G4:3', .25, .35, gain=.5, part='under')
    p.air('flute', 27, 'Bb5:1 A5:1 G5:1 E5:3 C5:1 D5:1 E5:1', .34, gain=.5, attack=.04, release=.15)
    # All of them, still small.
    soft(29, WALTZ_LOW, .48)
    p.air('violins', 29, WALTZ, .38, .42, shift=12, gain=.75, release=.22)
    p.air('oboe', 29, WALTZ, .4, .45, gain=.55, attack=.05, release=.18)
    p.air('horn', 29, 'A3:6 Bb3:3 A3:3 Bb3:3 Bb3:3 A3:6', .25, gain=.5, attack=.15, part='horn')
    soft(37, WALTZ_LOW2, .46)
    p.air('violins', 37, WALTZ2, .4, .36, gain=.85, release=.22)
    p.air('flute', 37, WALTZ2, .36, .4, shift=12, gain=.5, attack=.05, release=.18)
    p.pad(37, 'F3,C4:6 F3,D4:3 F3,C4:3 G3,D4:3 E3,C4:3 F3,C4:6', .2, .14, gain=.45)
    # G, E, F.
    p.hands(45, 'Bb2,F3,D4 C3,G3,Bb3 F2,C4,A4', OOM, .36, 'harp', .4)
    p.play('harp', 48, 0, 'F2', 3, .34, gain=.55)
    p.play('harp', 48, 0, 'F4', 3, .3, gain=.5)
    p.air('oboe', 45, 'G4:3 E4:3 F4:5', .36, .22, gain=.7, attack=.06, release=.5)
    p.pad(45, 'Bb2,F3,D4:3 C3,G3,Bb3:3 F3,C4,A4:6', .16, .08, gain=.45, release=1.4)
    return p, -21


FIRES = 'A4:1 B4:1 E5:2 E5:2 D5:1 C5:1 A4:3 B4:1 G4:4 A4:1 B4:1 E5:2 F5:2 E5:1 D5:1 D5:2 B4:2 A4:4'
SLOW = [(0, 0), (.5, 1), (1, 2), (2, 3), (2.5, 2)]


def home_night():
    p = Calm(62, 22, give=.12, seed=23)
    p.hands(1, 'A2,E3,A3,C4', SLOW, .26)
    p.hands(2, 'A2,E3,A3,C4 A2,E3,G3,C4 F2,C3,A3,C4 C2,G2,E3,G3 A2,E3,A3,C4 D2,A2,F3,A3 E2,B2,G3,D4 A2,E3,A3,C4', SLOW, .26)
    p.air('violin', 2, FIRES, .3, .36, gain=1.0, attack=.12, release=.35, hall=.65)
    p.pad(6, 'A2,E3,C4:4 D3,A3,F4:4 E3,B3,G4:4 A2,E3,C4:4', .1, .16, gain=.42, attack=.8)
    # By the fire: the cellos, and the piano answering.
    p.hands(10, 'F2,C3,A3,C4 C2,G2,E3,G3 D2,A2,F3,A3 A2,E3,A3,C4 F2,C3,A3,C4 E2,C3,G3,C4 D2,A2,F3,C4 E2,B2,E3,G#3', SLOW, .28)
    p.air('cellos', 10, 'C4:2 A3:2 G3:3 E3:1 F3:1 G3:1 D4:2 C4:3 B3:1', .3, .36, gain=.85)
    p.tune(12, '-:2 A4:1 F5:1 E5:3 -:1', .34)
    p.air('violin', 14, 'A4:1 C5:1 F5:2 E5:3 D5:1 C5:2 A4:2 B4:4', .34, .28, gain=1.0, attack=.12, release=.4, hall=.65)
    p.pad(14, 'F2,C3,A3:4 E3,G3,C4:4 D3,F3,A3:4 E3,G#3,B3:4', .14, .18, gain=.42, attack=.6)
    # And it comes home in the major.
    p.hands(18, 'A2,E3,A3,C4 F2,C3,A3,C4 G2,D3,F3,B3', SLOW, .25)
    p.air('violin', 18, 'A4:1 B4:1 E5:2 C5:2 A4:2 D5:2 B4:2', .3, .28, gain=.95, attack=.12, release=.35, hall=.65)
    p.hands(21, 'C2,G2,E3,G3 C2,G2,E3,C4', [(0, 0), (.5, 1), (1, 2), (2, 3)], .22)
    p.air('violin', 21, 'C5:7', .28, .05, gain=.9, attack=.15, release=1.6, hall=.7)
    p.pad(18, 'A2,E3,C4:4 F2,C3,A3:4 G2,D3,B3:4 C3,G3,E4:8', .16, .08, gain=.45, release=1.8)
    return p, -23


WIND = 'D4:2 E4:1 A4:3 A4:3 G4:2 F#4:1 D4:5 E4:1 E4:3 A4:3 D4:2 E4:1 B4:3 B4:3 A4:2 G4:1 E4:3 G4:2 E4:1 D4:6'
WIND2 = 'D4:2 E4:1 A4:3 A4:3 G4:2 F#4:1 D4:5 E4:1 E4:3 A4:3 D4:2 E4:1 B4:3 D5:3 B4:2 G4:1 E4:2 C#5:4 D5:6'
WIND_LOW = 'D2,A2,D3,F#3 F#2,A2,D3,F#3 G2,D3,G3,B3 A2,E3,A3,C#4 B2,F#3,B3,D4 G2,D3,G3,B3 A2,E3,G3,C#4 D2,A2,D3,F#3'
WIND_B = 'B4:3 D5:3 A4:5 F#4:1 G4:2 A4:1 B4:3 A4:6 F#5:3 E5:2 D5:1 C#5:5 A4:1 B4:2 C#5:1 D5:3 E5:3 C#5:3'
WIND_B_LOW = 'G2,D3,G3,B3 F#2,A2,D3,F#3 E2,B2,E3,G3 A2,E3,A3,C#4 B2,F#3,B3,D4 F#2,C#3,F#3,A3 G2,D3,G3,B3 A2,E3,G3,C#4'


def sail_1():
    p = Calm(178, 48, meter=6, phrase=8, give=.07, seed=24)
    wave = (0, 1, 2, 3, 2, 1)
    def roll(bar, low, v, high=False):
        """The water: a bow's wave a bar, up and over."""
        for i, c in enumerate(low.split()):
            names = c.split(',')
            for k in range(6):
                z = v * (1, .7, .8, .95, .75, .65)[k]
                p.play('cellos-short' if midi(names[wave[k]]) < 55 else 'violas-short', bar + i, k, names[wave[k]], 1, z, gain=.6)
                if high:
                    p.play('violins-short', bar + i, k, midi(names[wave[k]]) + 24 if midi(names[wave[k]]) + 24 < 86 else midi(names[wave[k]]) + 12, 1, z * .7, gain=.3)
            p.play('basses', bar + i, 0, names[0], 5.7, v * .55, v * .35, gain=.5, attack=.12, release=.4)
            p.play('harp', bar + i, 0, names[0], 4, v * .8, gain=.45)
            p.play('harp', bar + i, 3, names[2], 4, v * .6, gain=.35)
    roll(1, 'D2,A2,D3,F#3 D2,A2,D3,G3 D2,A2,D3,F#3 A2,E3,G3,C#4', .4)
    p.pad(1, 'D4,A4:12 D4,A4:6 E4,G4:6', .1, .2, gain=.4, attack=.9)
    roll(5, WIND_LOW, .42)
    p.air('horns', 5, WIND, .36, .42, gain=1.0, attack=.07, release=.25)
    roll(13, WIND_LOW, .48, True)
    p.air('violins', 13, WIND2, .42, .52, shift=12, gain=.85, attack=.08)
    p.air('violas', 13, WIND2, .4, .5, gain=.6, attack=.08, part='under')
    p.pad(13, 'D3,A3,F#4:12 D3,G3,B3:6 E3,A3,C#4:6 F#3,B3,D4:6 G3,B3,D4:6 E3,G3,C#4:6 D3,A3,F#4:6', .2, .3, gain=.4, attack=.25)
    # Open water.
    roll(21, WIND_B_LOW, .42)
    p.air('oboe', 21, WIND_B, .4, .48, gain=.7, attack=.06, release=.2)
    p.air('flute', 25, 'D5:3 C#5:2 B4:1 A4:5 F#4:1 G4:2 A4:1 B4:3 C#5:3 A4:3', .36, .42, shift=12, gain=.5, attack=.06, release=.2, part='under')
    roll(29, WIND_B_LOW, .5, True)
    p.air('violins', 29, WIND_B, .46, .6, gain=1.0, attack=.08)
    p.air('cellos', 29, 'G3:3 B3:3 F#3:6 E3:2 F#3:1 G3:3 E3:3 C#3:3 D3:3 F#3:3 A3:5 F#3:1 G3:2 A3:1 B3:3 A3:3 G3:3', .4, .5, gain=.6, part='under')
    p.pad(29, 'B3,D4:6 A3,D4:6 G3,B3:6 A3,C#4:6 B3,D4:6 A3,C#4:6 B3,D4:6 G3,C#4:6', .24, .4, gain=.4, attack=.2, who=('horns', 'horns', 'horns'))
    # The whole ship.
    roll(37, WIND_LOW, .54, True)
    p.air('horns', 37, WIND2, .56, .62, gain=1.1, attack=.05, release=.2)
    p.air('violins', 37, WIND2, .52, .58, shift=12, gain=.9, attack=.07)
    p.air('trumpets', 41, 'D4:2 E4:1 B4:3 D5:3 B4:2 G4:1 E4:2 C#5:4 D5:6', .3, .34, gain=.35, attack=.08, part='under')
    p.pad(37, 'D3,A3,F#4:12 D3,G3,B3:6 E3,A3,C#4:6 F#3,B3,D4:6 G3,B3,D4:6 E3,G3,C#4:6 D3,A3,F#4:6', .34, .4, gain=.45, attack=.15)
    for bar in (37, 41):
        play(p.st, 'timpani', p.t(bar), 'D3', 2, loud=.3, gain=.6)
        p.hit('drum', bar, 0, .3, rate=.85, gain=.6, take=2, long=.6)
    p.swell(37, 0, 1.6, .35, 0, gain=.5)
    # And she sails on.
    roll(45, 'G2,D3,G3,B3 A2,E3,G3,C#4 D2,A2,D3,F#3', .38)
    p.air('horn', 45, 'G4:3 F#4:3 E4:5 -:1 D4:10', .34, .2, gain=.8, attack=.12, release=.9)
    p.pad(45, 'G3,B3,D4:6 G3,C#4,E4:6 D3,A3,F#4,D5:12', .24, .08, gain=.5, release=1.8)
    p.play('harp', 48, 0, 'D2', 6, .3, gain=.5)
    p.play('harp', 48, .5, 'A3', 6, .24, gain=.45)
    p.play('harp', 48, 1, 'F#4', 6, .24, gain=.45)
    return p, -20.5


LONG = 'G3:1 A3:1 D4:2 D4:2 C4:1 B3:1 G3:3 A3:1 F#4:3 E4:1 E4:1 F#4:1 B4:2 G4:2 E4:1 C4:1 D4:2 A3:1 C4:1 B3:4'
LONG_LOW = 'G2,D3,G3,B3,D4 B2,D3,G3,B3,D4 C3,G3,C4,E4,G4 D3,A3,D4,F#4,A4 E2,B2,E3,G3,B3 C3,G3,C4,E4,G4 D3,A3,C4,F#4,A4 G2,D3,G3,B3,D4'
UPDOWN = [(0, 0), (.5, 1), (1, 2), (1.5, 3), (2, 4), (2.5, 3), (3, 2), (3.5, 1)]


def sail_2():
    p = Calm(74, 28, seed=25)
    p.hands(1, 'G2,D3,G3,B3,D4 C3,G3,B3,E4,G4', UPDOWN, .36, 'harp', .42)
    p.pad(1, 'D4,G4:4 E4,G4:4', .06, .14, gain=.4, attack=1.2)
    p.hands(3, LONG_LOW, UPDOWN, .36, 'harp', .42)
    p.air('cellos', 3, LONG, .36, .44, gain=1.05, attack=.1)
    p.pad(7, 'G3,B3:4 G3,E4:4 A3,F#4:4 D4,G4:4', .12, .18, gain=.36, who=('violas', 'violas', 'violins'))
    # The cellos stay; the flute goes up over them.
    p.hands(11, 'E2,B2,E3,G3,B3 B2,F#3,B3,D4,F#4 C3,G3,C4,E4,G4 G2,D3,G3,B3,D4 A2,E3,A3,C4,E4 E2,B2,E3,G3,B3 C3,G3,C4,E4,G4 D3,A3,D4,F#4,A4', UPDOWN, .38, 'harp', .42)
    p.air('flute', 11, 'B4:3 A4:1 F#4:3 D4:1 E4:1 F#4:1 G4:2 D4:4 C5:1 D5:1 A5:2 G5:2 F#5:1 E5:1 E5:2 G5:2 F#5:2 A5:2', .36, .46, gain=.75, attack=.07)
    p.air('cellos', 11, 'G3:4 F#3:4 E3:2 G3:2 B3:4 C4:4 B3:4 G3:4 A3:4', .24, .34, gain=.7, part='under')
    p.pad(13, 'G3,C4:4 G3,B3:4 A3,E4:4 G3,E4:4 G3,E4:4 A3,D4:4', .14, .26, gain=.4, who=('violas', 'violas', 'violins'))
    # Together, wide.
    p.hands(19, LONG_LOW, UPDOWN, .42, 'harp', .42)
    p.air('violins', 19, LONG, .42, .5, shift=12, gain=.95)
    p.air('cellos', 19, LONG, .4, .46, gain=.75, part='under')
    p.air('horns', 19, 'D3:4 D3:4 E3:4 F#3:4 G3:4 G3:4 F#3:4 G3:4', .22, .3, gain=.55, attack=.2, release=.5, part='horn')
    p.pad(19, 'G2,B3,D4:4 B2,G3,D4:4 C3,G3,E4:4 D3,A3,D4:4 E3,G3,B3:4 C3,G3,E4:4 D3,A3,C4:4 G2,D3,B3:4', .24, .28, gain=.4)
    p.hands(27, 'C3,G3,B3,E4,G4', UPDOWN, .32, 'harp', .42)
    p.hands(28, 'G2,D3,G3,B3,D4', [(0, 0), (.5, 1), (1, 2), (1.5, 3), (2, 4)], .3, 'harp', .55)
    p.air('flute', 27, 'E5:2 D5:2 D5:5', .3, .12, gain=.6, release=1.2)
    p.pad(27, 'C3,G3,E4:4 G2,D3,B3,G4:6', .2, .07, gain=.45, release=1.8)
    return p, -21


def stars():
    p = Calm(60, 22, phrase=4, give=.1, seed=26)
    wide = 'Eb2,Bb2,G3,Bb3,Eb4 Eb2,Bb2,G3,Bb3,D4 Ab2,Eb3,Ab3,C4,Eb4 C3,G3,Bb3,Eb4,G4 Bb2,F3,Ab3,D4,F4 G2,D3,Bb3,D4,G4 C3,G3,C4,Eb4,G4 Ab2,Eb3,Ab3,C4,Eb4'
    few = [(0, 0), (1, 2), (1.5, 3), (2, 4), (3, 3)]
    p.hands(1, 'Eb2,Bb2,G3,Bb3,Eb4 Ab2,Eb3,G3,C4,Eb4', few, .32, 'harp', .6)
    p.pad(1, 'Eb3,Bb3:4 Eb3,Ab3:4', .08, .14, gain=.45, attack=1.2)
    p.hands(3, wide, few, .32, 'harp', .6)
    p.air('violin', 3, 'Eb4:2 F4:2 Bb4:4 Ab4:2 G4:2 Eb4:4 F4:4 D5:4 Eb5:4 C5:4', .28, .34, gain=.95, attack=.18, release=.5, hall=.7)
    p.pad(3, 'Eb3,Bb3,G4:8 Ab2,Eb3,C4:4 C3,G3,Eb4:4 Bb2,F3,D4:4 G2,D3,Bb3:4 C3,G3,Eb4:4 Ab2,Eb3,C4:4', .12, .18, gain=.42, attack=.7)
    p.sing(7, 'Bb3,F4:4 Bb3,D4:4 G3,Eb4:4 Ab3,Eb4:4', .22, .28, gain=.26)
    # A horn, from another ship, or from the shore.
    p.hands(11, 'Eb2,Bb2,G3,Bb3,Eb4 G2,D3,Bb3,D4,G4 Ab2,Eb3,C4,Eb4,Ab4 Eb2,Bb2,G3,Bb3,Eb4 F2,C3,Ab3,C4,F4 C3,G3,C4,Eb4,G4 Ab2,Eb3,Ab3,C4,F4 Bb2,F3,Ab3,D4,F4', few, .34, 'harp', .6)
    p.air('horn', 11, 'Bb3:3 Ab3:1 G3:4 C4:3 Bb3:1 G3:4 F3:1 G3:1 C4:2 Eb4:4 C4:2 F4:2 D4:4', .28, .36, gain=.75, attack=.16, release=.6)
    p.air('violins', 15, 'Ab5:4 G5:4 F5:4 F5:4', .12, .2, gain=.4, attack=.8, release=.8, part='under')
    p.pad(11, 'Eb3,Bb3,G4:4 G2,D3,Bb3:4 Ab2,Eb3,C4:4 Eb3,Bb3,G4:4 F3,C4,Ab4:4 C3,G3,Eb4:4 Ab2,Eb3,C4:4 Bb2,F3,D4:4', .14, .22, gain=.42, attack=.6)
    p.hands(19, 'Eb2,Bb2,G3,Bb3,Eb4 Ab2,Eb3,Ab3,C4,Eb4 Bb2,F3,Ab3,D4,F4', few, .3, 'harp', .6)
    p.air('violin', 19, 'Eb4:1 F4:1 Bb4:2 Ab4:1 G4:1 Eb4:2 F4:2 D5:2 Eb5:5', .3, .1, gain=.95, attack=.16, release=1.6, hall=.7)
    p.pad(19, 'Eb3,Bb3,G4:4 Ab2,Eb3,C4:4 Bb2,F3,D4:4 Eb2,Bb2,G3,Eb4:7', .18, .07, gain=.45, attack=.5, release=2)
    p.sing(19, 'G3,Bb3:4 Ab3,Eb4:4 Bb3,F4:4 Bb3,Eb4,G4:5', .24, .1, gain=.26, release=1.6)
    p.hands(22, 'Eb2,Bb2,G3,Bb3,Eb4', [(0, 0), (1, 2), (2, 4)], .26, 'harp', .6)
    return p, -23


def deep():
    p = Calm(56, 22, give=.06, last=.2, seed=27)
    # It is always there: a low C, and what leans on it.
    p.pad(1, 'C2,G2:8 C2,Ab2:8 C2,G2:8 C2,F2:8 C2,G2:8 C2,Ab2:8 C2,G2:8 Db2,Ab2:8 C2,G2:8 C2,Ab2:8 C2,G2:10', .16, .24, gain=.55, attack=1.4, release=1.6)
    p.air('basses', 1, 'C2:16 F2:8 C2:8 C2:16 C2:8 Db2:8 C2:26', .2, .26, gain=.5, attack=1.2, release=1.4, part='under')
    # The tune upside down, a long way under her.
    p.air('trombones', 3, 'C3:2 Bb2:2 F2:7 -:1 G2:2 Ab2:2 C3:4', .2, .26, gain=.75, attack=.25, release=.9)
    p.air('tuba', 3, 'C3:2 Bb2:2 F2:7 -:1 G2:2 Ab2:2 C3:4', .24, .3, gain=.7, attack=.25, release=.9)
    p.sing(8, '-:2 C3,G3:6 C3,Ab3:6', .2, .3, gain=.4, attack=1.4, release=1.6)
    # One string, asking.
    p.air('violin', 9, '-:2 C4:1 D4:1 G4:4 F4:1 Eb4:1 C4:4 -:2', .26, .32, gain=.85, attack=.2, release=.7, hall=.75)
    p.air('tuba', 13, 'C3:2 Bb2:2 F2:4 G2:2 Ab2:2 Db3:7', .28, .36, gain=.75, attack=.2, release=.9)
    p.air('trombones', 13, 'C3:2 Bb2:2 F2:4 G2:2 Ab2:2 Db3:7', .22, .32, gain=.75, attack=.2, release=.9)
    p.chords('cellos-trem', 15, 'F3,Ab3:4 Ab3,C4:4 Ab3,Db4:4', .08, .3, gain=.4, attack=1.0, release=.9)
    p.sing(16, 'C3,Ab3:4 Db3,Ab3,F4:5', .24, .36, gain=.45, attack=1.2, release=1.6)
    p.air('violin', 18, '-:3 C4:.5 D4:.5 G4:3 Ab4:1 G4:4 -:1 F4:1 Eb4:1 C4:5', .3, .16, gain=.85, attack=.2, release=1.4, hall=.75)
    for bar, z in ((1, .3), (7, .22), (13, .34), (16, .3), (20, .22)):
        p.hit('drum', bar, 0, z, rate=.7, gain=1.0, take=2, hall=.6, long=1.0)
    p.hit('gong', 1, 0, .22, rate=.5, take=3, gain=.7, hall=.6, long=4)
    p.hit('gong', 16, 0, .26, rate=.5, take=3, gain=.7, hall=.6, long=4)
    for bar in (5, 11, 21):
        p.play('harp', bar, 2, 'C3', 4, .3, gain=.5)
        p.play('harp', bar, 2.5, 'Eb4', 4, .22, gain=.4)
        p.play('harp', bar, 3, 'G4', 4, .2, gain=.4)
    return p, -23


PIECES = {'home-1': home_1, 'home-2': home_2, 'home-night': home_night, 'sail-1': sail_1, 'sail-2': sail_2, 'stars': stars, 'deep': deep}


def score(names):
    for name in names or PIECES:
        p, want = PIECES[name]()
        if p.keys:
            end = PRE + p.long + 5
            piano(p.st, p.keys, PRE - .5, end, sorted(p.feet))
        st = p.st
        s = sorted(((10 * np.log10(v.sum() + 1e-12), k) for k, v in st.parts.items()), reverse=True)
        lead = 'piano' if name == 'home-1' else 'tune'
        zero = 10 * np.log10(st.parts[lead].sum())
        print(name, f'(against {lead})', ' '.join(f'{k}:{v - zero:+.0f}' for v, k in s), flush=True)
        x = halled(st, wet=.85, rt=2.7)
        x = eq(x, ('hp', 28), ('peak', 300, -1.0, .8), ('peak', 2200, 1.0, .9), ('high', 5000, 2.0))[int((PRE - START) * SR):]
        for _ in range(2):
            x *= lin(want - lufs(x))
        x = limit(x, -2)
        e = np.sqrt(np.add.reduceat((x ** 2).mean(1), np.arange(0, len(x), 4410)) / 4410)
        x = x[:min(len(x), (int(np.nonzero(e > lin(-58))[0][-1]) + 1) * 4410)]
        f = int(2.5 * SR)
        x[-f:] *= np.linspace(1, 0, f)[:, None].astype(np.float32) ** 1.5
        out = os.path.join(OUT, f'{name}.wav')
        write(out, x)
        e = [round(10 * np.log10((x[int(k * 6 * SR):int((k * 6 + 6) * SR)] ** 2).mean() + 1e-12)) for k in range(int(len(x) / SR / 6))]
        print('   ', f'{len(x) / SR:.1f} s', loudness(out), '6 s RMS', e, flush=True)


def check(names):
    # (The notes of the piano and the harp ring on; what rubs is asked of all that is held.)
    battle.PARTS = {n: (lambda f=f: (lambda p: ([battle.play(p.st, 'piano', t, m, held) for m, t, _, held in p.keys], p)[1])(f()[0])) for n, f in PIECES.items()}
    battle.check(names)


def ship():
    total, beats = 0, {}
    for name, make in PIECES.items():
        f = os.path.join(ROOT, f'public/music/empire/{name}.mp3')
        mp3(os.path.join(OUT, f'{name}.wav'), f, 7, RATE)
        total += os.path.getsize(f)
        battle.play = battle.choir = battle.hit = lambda *a, **k: None
        p = make()[0]
        beats[name] = [round(float(b) + START, 2) for b in p.beats[:-1]]
        print(name, os.path.getsize(f) // 1000, 'kB')
    json.dump(beats, open(os.path.join(ROOT, 'tools/music/calm.beats.json'), 'w'))
    print(total // 1000, 'kB in all')


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    how, names = sys.argv[1], sys.argv[2:]
    {'score': lambda: score(names), 'check': lambda: check(names), 'ship': ship}[how]()
