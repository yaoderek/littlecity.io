# Draws what graph.mjs reckoned: graph.py <out> <title> <diff.json or ''>. Each panel one thing over the film's clock; a red tick is a kink:
# a change of speed within one sixtieth of a second that is out of all proportion to the movement about it.
import json, sys
import numpy as np
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
out, title, diff = sys.argv[1:4]
D = json.load(open(out + '.json')); R = D['rows']; AT = D['at']; F = D['film']
g = lambda k: np.array([np.nan if r.get(k) is None else r[k] for r in R], float)
t = g('t'); h = t[1] - t[0]
d = lambda a: np.gradient(a, h)
speed = lambda *a: np.sqrt(sum(d(x) ** 2 for x in a))
yaw = np.degrees(np.unwrap(np.radians(g('yaw'))))
vis = np.clip(g('size'), 1e-4, None)
def kinks(*a, floor):
    v = [d(x) for x in a]; j = np.sqrt(sum((np.roll(x, -2) - x) ** 2 for x in v)); j[-3:] = 0; j[:3] = 0
    j = np.nan_to_num(j)
    around = np.array([np.median(j[max(0, i - 40):i + 40]) for i in range(len(j))])
    hit = np.where((j > floor) & (j > 6 * around + 1e-9))[0]; keep = []
    for i in hit:
        if not keep or t[i] - t[keep[-1]] > .12: keep.append(i)
        elif j[i] > j[keep[-1]]: keep[-1] = i
    return keep
tips = sorted({k[3:-1] for r in R for k in r if k.startswith('tip')}, key=int)
main = [k for k in tips if k in ('200', '400', '1900')]
P = [
 ('Eye: speed through the world (columns a second, log)', speed(g('ex'), g('ey'), g('ez')), 'log', kinks(g('ex'), g('ey'), g('ez'), floor=1.2)),
 ('Eye: speed of its turn (degrees a second)', speed(yaw * np.cos(np.radians(g('pitch'))), g('pitch')), None, kinks(yaw, g('pitch'), floor=9)),
 ('Eye: its lean (degrees)', g('roll'), None, kinks(g('roll'), floor=9)),
 ('Eye: its lens (degrees)', g('fov'), None, kinks(g('fov'), floor=6)),
 ('Boat: her length on the page (page heights, log)', vis, 'log', kinks(np.log(vis), floor=.35)),
 ('Boat: her speed across the page (page heights a second)', speed(g('px') * 16 / 18, g('py') / 2), None, kinks(g('px'), g('py'), floor=.35)),
 ('Boat: her speed through the world (columns a second)', speed(g('bx'), g('by'), g('bz')), None, kinks(g('bx'), g('by'), g('bz'), floor=1.5)),
]
for k, n in (('200', 'The arm that strikes'), ('400', 'The arm that lifts her')):
    if k in main: P.append((f'{n}: speed of its tip (columns a second)', speed(*(g(f'tip{k}{c}') for c in 'xyz')), None, []))
waves = np.nanmax(np.vstack([np.where(np.isnan(g(k)), 0, g(k)) for k in ('wall', 'tide', 'surge')]), 0)
P.append(('The wave: height of its crest (columns)', waves, None, kinks(waves, floor=6)))
if diff:
    T, V = json.load(open(diff)); P.append(('The picture: change from one frame to the next (0 to 255, as played at 60)', (np.array(T), np.array(V)), None, []))
ink, mute, line, blue, red = '#0b0b0b', '#52514e', '#e1e0d9', '#2a78d6', '#d03b3b'
plt.rcParams.update({'font.family': 'sans-serif', 'font.size': 9, 'text.color': ink, 'axes.edgecolor': line, 'xtick.color': mute, 'ytick.color': mute})
f, A = plt.subplots(len(P), 1, figsize=(16, 1.55 * len(P)), sharex=True, facecolor='#fcfcfb')
marks = [k for k in AT if not isinstance(AT[k], list)] + ['touch', 'hers', 'sand']
end = F['sand']
for i, (a, (name, y, scale, K)) in enumerate(zip(A, P)):
    a.set_facecolor('#fcfcfb'); x = t
    if isinstance(y, tuple): x, y = y; s = (x > .8) & (x < end); x, y = x[s], y[s]
    a.plot(x, y, color=blue, lw=1.3)
    if scale == 'log': a.set_yscale('log')
    if scale == 'log' and i == 0: a.set_ylim(max(.02, np.nanmin(y)), None)
    for k in K: a.axvline(t[k], color=red, lw=1.1, ymax=.12)
    a.set_title(name + (f'   ({len(K)} kinks)' if K else ''), loc='left', fontsize=9.5, pad=3)
    for s in ('top', 'right'): a.spines[s].set_visible(False)
    a.grid(axis='y', color=line, lw=.6); a.set_xlim(0, end)
    for m in marks: a.axvline(AT.get(m, F.get(m)), color=line, lw=.8, zorder=0)
for j, m in enumerate(marks): A[0].annotate(m, (AT.get(m, F.get(m)), 1), xycoords=('data', 'axes fraction'), xytext=(2, 18 + 9 * (j % 3)), textcoords='offset points', fontsize=7.5, color=mute)
A[-1].set_xlabel("seconds of the film's own clock", color=mute); A[-1].set_xticks(range(0, int(end) + 1, 2))
f.suptitle(title, x=.01, ha='left', fontsize=13, y=.998); f.tight_layout(rect=(0, 0, 1, .985), h_pad=.5); f.savefig(out + '.png', dpi=100)
for name, y, s, K in P:
    if K: print(name, [round(float(t[k]), 2) for k in K])
v = P[0][1]; e = P[1][1]
rest = np.where((v < .35) & (e < 2.5))[0]; runs = []
for i in rest:
    if runs and i - runs[-1][1] < 6: runs[-1][1] = i
    else: runs.append([i, i])
print('the eye all but still:', [(round(float(t[a]), 2), round(float(t[b]), 2)) for a, b in runs if t[b] - t[a] > .08])
