"""The Empire's economy as a model player meets it (design of 2026-12-24). Run: python3 docs/studio/economy/model.py
Not the game: every number here is a choice to be tried, and a player is reduced to minutes, gold and Blocks."""
import itertools, random
# stage: what she saves for next; `trip` minutes out, `haul` gold home; `town` the town's own gold a minute.
# (Home 37) a stage's price is its first ship, unlocked and built, and any further ship at its build price only: frigate
# 2,900 + 1,000 and a cog 600; galleon 14,250 + 4,750 and a second frigate 1,000; ironclad 60,000 + 20,000.
STAGES = [ # name           trip haul   town  buys(name)                 gold    Blocks  extras(gear, fittings, defences): gold, Blocks
    ('First boat',          4,   350,   40,  'Cog',                       600,    25,    200,   15),
    ('Cog',                 6,   1500,  60,  'Frigate and a second cog',  4500,   110,   1500,  70),
    ('Frigate fleet',       8,   4500,  90,  'Galleon and a second frigate', 20000, 400, 8000,  250),
    ('Galleon fleet',       10,  12000, 130, 'Ironclad',                  80000,  1200,  30000, 700),
    ('Ironclad fleet',      12,  30000, 180, 'the last voyage',           200000, 2500,  60000, 1200),
]
BASE = 2.0                    # Blocks a minute with the first works
def work_cost(n): return 100 * 1.17 ** n   # gold for one more Block a minute, the n-th
def play(plan, sail=.6, raids=30., gets=.25, take=.25, back=.4, lose=.12, rng=None, today=False, cap=60*60):
    """sail: share of her time at sea. raids: minutes between raids; gets: share that get through; take: of the gold she holds;
    back: share chased down. lose: chance a trip costs her a ship (15% of the stage's price). Returns minutes at each step."""
    g = b = t = 0.; n = 0; out = []; sea = own = lost = 0.; shares = []
    for (name, trip, haul, town, _, G, B, eg, eb), more in zip(STAGES, plan):
        want = n + more; s0, o0 = sea, own; clock = 0.
        while True:
            t += 1; g += town; own += town; b += BASE + n
            if sail:
                clock += sail
                if clock >= trip:
                    clock -= trip; h = haul * (rng.uniform(.6, 1.4) if rng else 1); g += h; sea += h
                    l = lose * .15 * G if rng is None else (.15 * G if rng.random() < lose else 0)
                    l = min(l, g); g -= l
            if len(out) >= 1 and raids:
                r = gets / raids if rng is None else (1. if rng.random() < gets / raids else 0.)
                x = g * take * r * (1 - (back if rng is None else (1 if rng.random() < back else 0))); g -= x; lost += x
            while n < want and g >= work_cost(n): g -= work_cost(n); n += 1
            if n >= want and g >= G + eg and b >= B + eb: g -= G + eg; b -= B + eb; break
            if t > cap: return out + [None] * (len(STAGES) - len(out)), n, shares, lost
        out.append(t); shares.append((sea - s0) / max(1, sea - s0 + own - o0))
    return out, n, shares, lost
def best(**k):
    r = None
    for p in itertools.product((0, 2, 4, 6), (0, 3, 6), (0, 4, 8), (0, 4, 8, 12), (0, 6)):
        o = play(p, **k)
        if o[0][-1] and (r is None or o[0][-1] < r[1][0][-1]): r = (p, o)
    return r
h = lambda m: 'never' if m is None else f'{m/60:.1f} h' if m >= 60 else f'{m:.0f} min'
if __name__ == '__main__':
    def row(n, o): print(f'{n:44}', '  '.join(f'{h(x):>8}' for x in o[0]), '| works', o[1], '| lost to raids', round(o[3]), '| sea share', ' '.join(f'{100*x:.0f}%' for x in o[2]))
    print(' ' * 44, '  '.join(f'{s[4][:8]:>8}' for s in STAGES))
    p, o = best(); print('plan', p); row('sails 60%, builds, defends', o)
    row('sails 35%', play(p, sail=.35)); row('sails 60%, never builds works', play((0,) * 5))
    row('no defences: 85% of raids get through', play(p, gets=.85, back=.2))
    row('no defences, raids every 10 min', play(p, gets=.85, back=.2, raids=10)); row('defended, raids every 10 min', play(p, raids=10))
    q = best(sail=0); row('never sails, best building', q[1] if q else play((2, 3, 4, 4, 0), sail=0))
    rng = random.Random(7); runs = [play(p, rng=rng)[0] for _ in range(300)]
    for i, s in enumerate(STAGES):
        v = sorted(r[i] or 9e9 for r in runs); print(f'{s[4]:30} luck: 1 in 10 by {h(v[30])}, half by {h(v[150])}, 9 in 10 by {h(v[270])}')
