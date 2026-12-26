"""The big sounds one after another as four short scenes, for an ear that wants them without playing (Look 06): .context/<name>.mp3.

    python3 tools/music/reel.py        after ./sounds.py has made the groups (it reads what that packed, by the bank's own table)

About as loud against each other as the game has them (src/life/lights/sound/desk.ts); no music, no sea under them.
"""
import os, re
from sounds import *

_bank = {m[0]: (m[1], [tuple(map(float, p.split(', '))) for p in re.findall(r'\[([\d.]+, [\d.]+)\]', m[2])]) for m in re.findall(r"^  '?([a-z-]+)'?: \{ group: '([a-z]+)', at: (.*) \},$", open(BANK).read(), re.M)}
_wav = {}


def take(name, k=0, rate=1.0):
    g, at = _bank[name]
    if g not in _wav:
        o = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(PAGE, f'{g}.mp3'), '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
        _wav[g] = np.frombuffer(o, np.float32).reshape(-1, 2)
    a, d = at[k % len(at)]
    x = _wav[g][int(a * SR):int((a + d) * SR)]
    return speed(x, rate) if rate != 1 else x


def loop(name, seconds, level, rate):
    """`level`, `rate`: [(second, value)]."""
    o = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(PAGE, f'loop-{name}.mp3'), '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(o, np.float32).reshape(-1, 2)
    x = x[int(LEAD * SR):-int(AFTER * SR)]
    n = int(seconds * SR)
    at = np.cumsum(line(rate, n)) % (len(x) - 1)
    i = at.astype(int)
    f = (at - i)[:, None]
    return ((x[i] * (1 - f) + x[i + 1] * f) * line(level, n)[:, None]).astype(np.float32)


def scene(seconds, *events):
    out = np.zeros((int(seconds * SR), 2), np.float32)
    for x, at, gain, pan in events:
        i = int(at * SR)
        x = x[:len(out) - i]
        out[i:i + len(x)] += x * gain * np.array([min(1, 1 - pan), min(1, 1 + pan)], np.float32)
    return out


T = take
flight = scene(20, (T('missile-ignite', 0), .5, 1.0, 0), (loop('rocket', 9, [(0, 0), (.3, .5), (1.4, .9), (3, .6), (6, .65), (8.3, .9), (8.45, 0)], [(0, .85), (1.4, 1.15), (3, 1), (7.4, 1.05), (8.4, 1.4)]), .6, 1, 0),
               (loop('rush', 9, [(0, 0), (1.4, .8), (3, .4), (7.4, .45), (8.4, 1), (8.45, 0)], [(0, .9), (1.4, 1.3), (3, 1.1), (8.4, 1.7)]), .6, 1, 0), (T('missile-boom', 1), 1.9, .85, 0), (T('missile-pass', 0), 4.2, .9, -.3), (T('missile-pass', 2), 6.3, .9, .4),
               (T('blast-great', 0), 9.05, 1.0, 0), (T('fall-gives', 0), 11.6, .5, .2), (T('fall-lands', 0), 14.0, .6, .3), (T('fall-lands', 2), 15.1, .5, .1), (T('crumble', 1), 15.3, .5, .2))
fight = scene(27, *[(T('cannon', i), 1 + 2.6 * i, .9, 0) for i in range(4)], (T('splash-big', 0), 1.9, .5, .3), (T('cannon-far', 0), 2.6, .9, .4), (T('ball-past', 0), 3.0, .9, -.2), (T('splash-big', 2), 3.5, .6, -.4), (T('hit-wood', 0), 4.6, .8, .3), (T('cannon', 4, .97), 5.0, .5, .4),
              (T('her-hit', 0), 6.0, 1.0, 0), (T('hit-wood', 3), 7.1, .8, .3), (T('swivel', 0), 7.6, .7, -.1), (T('swivel', 1), 8.0, .7, .1), (T('hit-stone', 0), 9.7, .8, .4), (T('ship-break', 0), 10.4, .9, .25), (T('sinking', 0), 12.6, .7, .25), (T('mortar', 0), 15.5, .9, 0),
              (T('ball-past', 1, .55), 16.6, .6, .3), (T('blast', 0), 18.0, 1.0, .2), (T('iron-gun', 0), 21, 1.0, -.3), (T('iron-gun', 1), 21.4, .8, -.1), (T('blast', 1), 22.6, .8, .1), (T('crumble', 0), 22.9, .6, .1))
raid = scene(36, (T('war-horn', 0), .5, .8, -.4), (T('alarm', 0), 4.6, .6, .2), *[(T('war-drum', i), 7 + 1.7 * i, .35 + .07 * i, -.3) for i in range(9)], *[(T('war-drum', i + 1, 1.08), 7.34 + 1.7 * i, .2 + .04 * i, -.3) for i in range(9)], (T('war-horn', 1), 13.5, .8, -.2),
             (T('landing', 0), 20.5, .9, -.1), (T('arms', 0), 21.4, .8, 0), (T('landing', 1), 22.0, .7, .3), (T('arms', 1), 23.2, .7, .2), *[(T('loot', i), 24.8 + 1.7 * i, .9, .1 * i) for i in range(3)], (T('war-horn-away', 0), 29.6, .7, -.3), *[(T('oars', i), 30.2 + 1.05 * i, .8 - .12 * i, -.2) for i in range(5)])
beasts = scene(39, (T('kraken-warn', 0), .5, .8, 0), (T('kraken-up', 0), 3, 1, 0), (T('kraken-call', 0), 6.5, 1, 0), (T('kraken-warn', 1), 12, .9, -.3), (T('kraken-blow', 0), 14.2, 1, -.2), (T('her-hit', 1), 14.3, .7, 0), (T('kraken-call', 2, .85), 16.6, .9, 0),
               (T('serpent-up', 0), 23, 1, .2), (T('serpent-call', 0), 25.6, 1, .2), (T('serpent-warn', 0), 29.6, .9, -.2), (T('serpent-strike', 0), 30.9, 1, -.1), (T('serpent-call', 2), 32.4, .9, .2), (T('serpent-dive', 0), 35, .9, .3))
for name, x in (('big-sounds-1-missile', flight), ('big-sounds-2-guns', fight), ('big-sounds-3-raiders', raid), ('big-sounds-4-beasts', beasts)):
    x = held(x * 1.25, 10 ** (-1 / 20))
    w = os.path.join(WORK, f'{name}.wav')
    write(w, x)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', w, '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '192k', os.path.join(ROOT, '.context', f'{name}.mp3')], check=True)
    tell(name, x)
