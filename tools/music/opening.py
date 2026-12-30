"""The opening film's score (Look 13): "The Lamp Goes Out", one piece from its first bar to its last.

It is written in bars and nothing in it is hung on the picture: 3/4, a quarter at 140, never quicker nor slower. The film is cut to
it (src/life/lights/opening/trailer/way.ts `bar`). They meet on purpose four times: the lamp goes out (the end of bar 0), she is
thrown (bar 9), the wave breaks over into the dawn (bar 13), the title (bar 15). Everything else happens under the music.

    python3 tools/music/opening.py plan             its bars: chords, tune, how strong
    python3 tools/music/opening.py score [part …]   plays it, part by part, into .context/orchestra.noindex/out
    python3 tools/music/opening.py music            the hall: opening-score.wav, measured second by second
    python3 tools/music/opening.py mix              ... and the storm (./storm.py) beside it: -storm, -both
    python3 tools/music/opening.py ship             the page's two files, and the beats the storm was made for (opening.made.json)
    python3 tools/music/opening.py check            what of the film has moved since, and whether the four still meet

The tune (the Empire's own): two short steps and a long one, in the minor, C D G— F Eb C— D Bb—, and at the end, finished, in the
major: C D G— F E C— D B C—.

    -3 to 0    the night: a lone violin begins it; the lamp goes out and it is left open
    1 to 8     the storm: the horns have all of it, low, and it grows; bar 8 stands on the dominant
    9 to 12    thrown: it does not go home but up (Ab, Bb, C minor), the violins an octave over the horns; bar 12 on the dominant again
    13 to 16   the one arrival, C major: all of them; the title on the F of bar 15, already quieter
    17 to 18   home: the lone violin has the last note, the one it did not reach in the night
"""
import json, os, subprocess, sys
sys.path.insert(0, os.path.dirname(__file__))
from orchestra import *

OUT = os.path.join(HOME, 'out')
MADE = os.path.join(ROOT, 'tools/music/opening.made.json')
Q = 60 / 140
BAR = 3 * Q
ONE = 5.3
at = lambda bar, beat=1.0: ONE + (bar - 1) * BAR + (beat - 1) * Q
END = at(19)
#: What still rings when the film is over.
LONG = END + 4.0

#: bar: chord, bass, the inner voices (violas, low violins), how strong the bar begins (0 to 1)
BARS = {
    -3: ('C5', 'C3', ('G3',), .16), -2: ('Cm', 'C3', ('G3', 'Eb4'), .18), -1: ('Cm/Bb', 'Bb2', ('G3', 'Eb4'), .21), 0: ('Abmaj7', 'Ab2', ('G3', 'Eb4'), .22),
    1: ('Cm', 'C2', ('G3', 'C4'), .30), 2: ('Cm', 'C2', ('G3', 'Eb4'), .35), 3: ('Cm/Bb', 'Bb1', ('G3', 'Eb4'), .39), 4: ('Ab', 'Ab1', ('Ab3', 'Eb4'), .43),
    5: ('Bb', 'Bb1', ('F3', 'D4'), .47), 6: ('Eb', 'Eb2', ('G3', 'Eb4'), .52), 7: ('Eb/G', 'G1', ('G3', 'Eb4'), .55), 8: ('G7', 'G1', ('B3', 'D4'), .60),
    9: ('Ab', 'Ab1', ('Ab3', 'Eb4'), .66), 10: ('Bb', 'Bb1', ('Bb3', 'F4'), .69), 11: ('Cm', 'C2', ('C4', 'G4'), .72), 12: ('Gsus4 G', 'G1', ('D4', 'G4'), .73),
    13: ('C', 'C2', ('C4', 'G4'), 1.0), 14: ('C/E', 'E2', ('C4', 'G4'), .86), 15: ('F', 'F2', ('A3', 'F4'), .62), 16: ('G7', 'G1', ('B3', 'F4'), .46), 17: ('C', 'C2', ('G3', 'E4'), .36), 18: ('C', 'C2', ('G3', 'E4'), .26),
}
#: The tune: bar, beat, note, beats.
NIGHT = [(-3, 2, 'C4', 1), (-3, 3, 'D4', 1), (-2, 1, 'G4', 4), (-1, 2, 'F4', 1), (-1, 3, 'Eb4', 1), (0, 1, 'C4', 2.45)]
STORM_ = [(1, 2, 'C4', 1), (1, 3, 'D4', 1), (2, 1, 'G4', 4), (3, 2, 'F4', 1), (3, 3, 'Eb4', 1), (4, 1, 'C4', 4), (5, 2, 'D4', 2), (6, 1, 'Bb4', 4), (7, 2, 'Ab4', 1), (7, 3, 'G4', 1), (8, 1, 'F4', 2), (8, 3, 'G4', 1)]
CLIMB = [(9, 1, 'C5', 2), (9, 3, 'Bb4', 1), (10, 1, 'Bb4', 1), (10, 2, 'C5', 1), (10, 3, 'D5', 1), (11, 1, 'Eb5', 2), (11, 3, 'D5', 1), (12, 1, 'D5', 1), (12, 2, 'C5', 1), (12, 3, 'D5', 1)]
DAWN = [(13, 1, 'G5', 4), (14, 2, 'F5', 1), (14, 3, 'E5', 1), (15, 1, 'C5', 3), (16, 1, 'D5', 2), (16, 3, 'B4', 1), (17, 1, 'C5', 5)]
#: Under it, in the cellos and the low horns: a second voice that moves where the tune stands still.
SECOND = [(2, 2, 'Eb3', 1), (2, 3, 'D3', 1), (3, 1, 'C3', 3), (4, 2, 'Eb3', 1), (4, 3, 'F3', 1), (5, 1, 'F3', 3), (6, 1, 'G3', 1), (6, 2, 'F3', 1), (6, 3, 'Eb3', 1), (7, 1, 'D3', 1), (7, 2, 'Eb3', 2), (8, 1, 'D3', 3),
          (9, 1, 'Eb3', 1), (9, 2, 'F3', 1), (9, 3, 'G3', 1), (10, 1, 'F3', 3), (11, 1, 'G3', 1), (11, 2, 'Ab3', 1), (11, 3, 'Bb3', 1), (12, 1, 'C4', 2), (12, 3, 'B3', 1),
          (13, 1, 'C4', 1), (13, 2, 'D4', 1), (13, 3, 'E4', 1), (14, 1, 'G4', 3), (15, 1, 'A3', 1), (15, 2, 'G3', 1), (15, 3, 'F3', 1), (16, 1, 'F3', 3), (17, 1, 'E3', 5)]


def strong(bar, beat=1.0):
    """How strong it is there: a line through the bars' beginnings."""
    p = bar + (beat - 1) / 3
    ks = sorted(BARS)
    return float(np.interp(p, ks + [19], [BARS[k][3] for k in ks] + [.05]))


def sing(st, name, line, gain=1.0, up=0, k=1.0, part=None, **o):
    """A line in long bows: every note runs into the next, and leans a little to its middle."""
    for bar, beat, n, beats in line:
        a, b = strong(bar, beat), strong(bar, beat + beats)
        play(st, name, at(bar, beat), midi(n) + up, beats * Q + .05, **{**dict(loud=min(1, k * a), to=min(1, k * b), gain=gain, attack=.09, release=.22, part=part or name), **o})


def held(st, name, bars, notes, gain, k=1.0, attack=.22, release=.4, **o):
    """Chords: a voice that keeps its note over the bar line does not take a new bow."""
    bars = list(bars)
    voices = len(notes(bars[0]))
    for v in range(voices):
        i = 0
        while i < len(bars):
            j, n = i, notes(bars[i])[v]
            while j + 1 < len(bars) and j - i < 2 and notes(bars[j + 1])[v] == n:
                j += 1
            play(st, name, at(bars[i]), n, (j - i + 1) * BAR + .06, loud=min(1, k * strong(bars[i])), to=min(1, k * strong(bars[j] + 1)), gain=gain, attack=attack, release=release, **o)
            i = j + 1


def night(st):
    sing(st, 'violin', NIGHT[:-1], 1.15, k=1.9, hall=.6)
    # The lamp goes: the note under it goes too.
    play(st, 'violin', at(0), 'C4', 2.45 * Q, loud=.42, to=.12, gain=1.15, attack=.09, release=.3, hall=.6)
    held(st, 'cellos', (-3, -2, -1), lambda b: (BARS[b][1],), .6, attack=.5)
    held(st, 'violas', (-2, -1), lambda b: BARS[b][2], .4, attack=.5)
    play(st, 'cellos', at(0), 'Ab2', 2.35 * Q, loud=.24, to=.12, gain=.6, attack=.2, release=.35)
    for n in BARS[0][2]:
        play(st, 'violas', at(0), n, 2.35 * Q, loud=.24, to=.12, gain=.4, attack=.2, release=.35)


def tune(st):
    sing(st, 'horns', STORM_, 1.35, k=1.12)
    sing(st, 'cellos', STORM_[:6], .55, k=1.05, part='with the horns')
    sing(st, 'violas', STORM_[6:], .7, k=1.05, part='with the horns')
    # Thrown: the violins an octave over the horns.
    sing(st, 'violins', STORM_[6:], .45, up=12, k=.9)
    sing(st, 'violins', CLIMB + DAWN[:3], 1.25)
    sing(st, 'violins', CLIMB[5:] + DAWN[:3], .5, up=12, k=.9, part='violins high')
    sing(st, 'violas', CLIMB + DAWN[:3], .8, part='with the horns')
    sing(st, 'horns', CLIMB + DAWN[:3], 1.2, up=-12)
    sing(st, 'trumpets', DAWN[:3], .62, k=.85, attack=.05)
    # The title, and home: fewer and fewer, and at last the one of the night.
    sing(st, 'violins', DAWN[3:6], .85, k=.95)
    sing(st, 'horn', DAWN[3:6], .75, up=-12, k=.95)
    sing(st, 'violin', DAWN[3:], .95, k=1.1, hall=.65, release=1.2)


def second(st):
    sing(st, 'cellos', SECOND, .95, k=.95)
    sing(st, 'horns', [n for n in SECOND if 9 <= n[0] <= 14], .5, k=.85, part='low horns')


def ground(st):
    """Basses and cellos, the inner strings: long bows, a new chord on the bar."""
    held(st, 'basses', range(1, 19), lambda b: (BARS[b][1],), .8, attack=.1)
    held(st, 'cellos', range(1, 19), lambda b: (midi(BARS[b][1]) + 12,), .55, attack=.12)
    held(st, 'violas', range(1, 19), lambda b: BARS[b][2][:1], .6, k=.9)
    held(st, 'violins', range(2, 19), lambda b: BARS[b][2][1:], .45, k=.85)
    # The water: slow quarters, slurred, up and down the chord; the harp with them.
    for b in range(2, 17):
        lo, (x, y) = midi(BARS[b][1]) % 12 + 48, map(midi, BARS[b][2])
        for i, n in enumerate((lo, x, y) if b % 2 == 0 else (y, x, lo)):
            z = strong(b, i + 1)
            play(st, 'violas', at(b, i + 1), n, Q + .1, loud=.7 * z, gain=.34, attack=.1, release=.22, part='water')
            play(st, 'harp', at(b, i + 1), n + 12, 1.2, loud=.6 * z, gain=.4)


def brass(st):
    """Warm and low, from where she is thrown to the arrival and off it."""
    low = {9: ('Ab2', 'Eb3'), 10: ('Bb2', 'F3'), 11: ('C3', 'G3'), 12: ('G2', 'D3'), 13: ('C3', 'G3', 'E4'), 14: ('E3', 'G3', 'C4')}
    for b, ns in low.items():
        for n in ns:
            play(st, 'trombones', at(b), n, BAR + .04, loud=.68 * strong(b), to=.68 * strong(b + 1), gain=.6, attack=.1, release=.35)
        play(st, 'tuba', at(b), BARS[b][1], BAR + .04, loud=.65 * strong(b), to=.65 * strong(b + 1), gain=.6, attack=.1, release=.35)
    for n in ('C3', 'G3'):
        play(st, 'horns', at(17), n, 2 * BAR, loud=.24, to=.06, gain=.45, attack=.35, release=1.0, part='low horns')


def voices(st):
    sung = {9: ('C4', 'Eb4', 'Ab4'), 10: ('D4', 'F4', 'Bb4'), 11: ('Eb4', 'G4', 'C5'), 12: ('D4', 'G4', 'D5'), 13: ('E4', 'G4', 'C5', 'G5'), 14: ('E4', 'G4', 'C5')}
    for b, ns in sung.items():
        choir(st, at(b), ns, BAR + .05, 'ah', loud=.72 * strong(b), to=.72 * strong(b + 1), gain=.62, attack=.16, release=.4)
    choir(st, at(15), ('C4', 'F4', 'A4'), BAR, 'oo', loud=.4, to=.32, gain=.42, attack=.25, release=.4)
    choir(st, at(16), ('B3', 'F4', 'G4'), BAR, 'oo', loud=.32, to=.26, gain=.4, attack=.2, release=.4)
    choir(st, at(17), ('C4', 'E4', 'G4'), 2 * BAR, 'oo', loud=.28, to=.05, gain=.36, attack=.3, release=1.2)


def arrivals(st):
    """Skin and metal: where she is thrown, and the dawn."""
    play(st, 'timpani', at(9), 'Ab2', 3, loud=.62, gain=.95)
    play(st, 'timpani-roll', at(12), 'G2', BAR - .03, loud=.18, to=.55, gain=.6, release=.06)
    play(st, 'timpani', at(13), 'C3', 3, loud=.9, gain=1.4)
    hit(st, 'cymbal', at(13), loud=.42, gain=.7, hall=.55, pan=-.15)
    # Home.
    for i, n in enumerate(('C3', 'G3', 'C4', 'E4', 'G4', 'C5', 'E5')):
        play(st, 'harp', at(17) + .085 * i, n, 3, loud=.3, gain=.18)


PARTS = dict(night=night, tune=tune, second=second, ground=ground, brass=brass, voices=voices, arrivals=arrivals)
#: How loud each part stands against the others (dB).
BALANCE = dict(night=-3, tune=-.5, second=-2, ground=-1, brass=2, voices=2, arrivals=5)


def score(which):
    """Each part is its own render (kept as it was if it is not asked for)."""
    for name in which or PARTS:
        st = Stage(LONG, seed=11 + list(PARTS).index(name))
        PARTS[name](st)
        np.savez(os.path.join(OUT, f'part-{name}.npz'), dry=st.dry.astype(np.float16), hall=st.hall.astype(np.float16))
        print(name, ' '.join(f'{k}:{10 * np.log10(v.sum() + 1e-12):.0f}' for k, v in st.parts.items()))


def level(x, a, b):
    return 10 * np.log10(np.mean(x[int(a * SR):int(b * SR)] ** 2) + 1e-12)


def music():
    st = Stage(LONG)
    each = {}
    for name in PARTS:
        z = np.load(os.path.join(OUT, f'part-{name}.npz'))
        d, h = (z[k].astype(np.float32) * np.float32(lin(BALANCE[name])) for k in ('dry', 'hall'))
        st.dry += d
        st.hall += h
        each[name] = d + h
    x = eq(halled(st, wet=.85, rt=2.8), ('hp', 28), ('low', 90, .8), ('peak', 300, -1.5, .8), ('peak', 2200, 1.0, .9), ('high', 5000, 2.0))
    x *= lin(MUSIC) / np.sqrt(np.mean(x[int(at(1) * SR):int(at(15) * SR)] ** 2))
    x *= np.interp(np.arange(len(x)) / SR, [0, .05, LONG - 1.6, LONG], [0, 1, 1, 0])[:, None].astype(np.float32)
    x = limit(x, -3)
    f = os.path.join(OUT, 'opening-score.wav')
    write(f, x)
    print('the score', loudness(f))
    print('bar  RMS dB   ' + ' '.join(f'{k:>8}' for k in PARTS))
    for b in sorted(BARS):
        print(f'{b:3}  {level(x, max(0, at(b)), at(b + 1)):6.1f}   ' + ' '.join(f'{level(each[k], max(0, at(b)), at(b + 1)):8.1f}' for k in PARTS))
    print('second by second', ' '.join(f'{s}:{level(x, s, min(LONG, s + 1)):.0f}' for s in range(int(LONG))))
    return x


def film():
    return json.loads(subprocess.run(['node', os.path.join(ROOT, 'tools/music/film-beats.mjs')], capture_output=True, text=True, check=True).stdout)


def clock():
    b = film()
    AT, FILM, TITLE = (type('T', (), b[k]) for k in ('AT', 'FILM', 'TITLE'))
    AT.pass_, TITLE.from_ = getattr(AT, 'pass'), getattr(TITLE, 'from')
    return b, AT, FILM, TITLE


def mix():
    """The two beside each other: each limited by itself (the page plays them as two, each under its own switch)."""
    from storm import storm as weather
    _, AT, FILM, _ = clock()
    m = music()
    s = eq(halled(weather(AT, FILM, LONG), wet=.7, rt=2.2), ('hp', 26), ('peak', 420, -3, .6), ('peak', 1800, -3, .7))
    s *= lin(STORM) / np.sqrt(np.mean(s[int(AT.sail * SR):int(AT.broke * SR)] ** 2))
    s *= np.interp(np.arange(len(s)) / SR, [0, .05, LONG - 1.6, LONG], [0, 1, 1, 0])[:, None].astype(np.float32)
    s = limit(s, -6)
    both = limit(m + s, -1.2)
    for name, x in (('storm', s), ('both', both)):
        f = os.path.join(OUT, f'opening-{name}.wav')
        write(f, x)
        print(name, loudness(f), ' '.join(f'{k}:{level(x, k, k + 1):.0f}' for k in range(int(LONG))))


#: RMS dB: the music from bar 1 to the title, the storm from the sail to where the wave breaks.
MUSIC, STORM = -18.5, -26.0


def plan():
    lines = NIGHT + STORM_ + CLIMB + DAWN
    for b in sorted(BARS):
        c, bass, _, z = BARS[b]
        print(f'{b:3} {at(b):6.2f}s  {c:8} bass {bass:4} {z:4.2f}  ' + '  '.join(f'{n}({beats:g})' for k, _, n, beats in lines if k == b) + ('' if any(k == b for k, *_ in lines) else '—'))


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    how = sys.argv[1] if len(sys.argv) > 1 else 'plan'
    if how == 'plan':
        plan()
    elif how == 'score':
        score(sys.argv[2:])
    elif how == 'music':
        music()
    elif how == 'mix':
        mix()
    elif how == 'ship':
        mp3(os.path.join(OUT, 'opening-score.wav'), os.path.join(ROOT, 'public/music/empire/opening.mp3'), 4)
        if 'music' not in sys.argv:
            mp3(os.path.join(OUT, 'opening-storm.wav'), os.path.join(ROOT, 'public/sound/empire/opening-storm.mp3'), 5, 32000)
            json.dump(film(), open(MADE, 'w'), indent=1)
    elif how == 'check':
        b, AT, FILM, TITLE = clock()
        was = json.load(open(MADE))
        print('\n'.join(f'{g}.{k}: {was[g].get(k)} -> {v}' for g in b for k, v in b[g].items() if was[g].get(k) != v) or 'the storm fits the film')
        for name, t, bar in (('the lamp goes out', AT.out, at(0) + 2.45 * Q), ('thrown', AT.thrown, at(9)), ('the wave breaks', AT.broke, at(13)), ('the title', TITLE.from_, at(15)), ('the end', FILM.length, END)):
            print(f'{name}: film {t:.3f}, music {bar:.3f}' + ('' if abs(t - bar) < .04 else '   <- apart'))
