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
# (Home 41) Before the first stage: the first stall alone earns this a minute, and the mend of the beached boat costs this.
FIRST_STALL, MEND = 17, 25
BASE = 2.0                    # Blocks a minute with the first works
def work_cost(n): return 100 * 1.17 ** n   # gold for one more Block a minute, the n-th
# (Home 38) What a trip really brings, from what lies in the world (seed 7, counted from the rules, 2026-12-25), by water 1 to 5.
WATER = (0, 150, 260, 430, 600)            # columns from her fire where each water begins
SPEED = (2.6, 2.2, 2.4, 1.9, 2.2)          # columns a second: first boat, cog, frigate, galleon, ironclad
ONCE = (670, 4500, 18000, 34700, 59400)    # all that pays once: places, towers with their chests, the Court's and the Iron ships
FIND = (120, 500, 1400, 2850, 3500)        # of it, what one trip takes: a tower, or a place or two, or a ship of a fleet
BEAST = (50, 130, 350, 900, 2200)          # what the sea deals: a fight about every two minutes, she wins half (a guess)
FISH = (35, 50, 130, 320, 760)             # a catch every four minutes
AGAIN = (0, 100, 900, 1300, 1800)          # comes back: the Red pair (20 min), a kraken won now and then, a merchant saved
def sailed(i, richer=None):
    """(what comes back again, what pays once) on one trip of stage i: she sails out through the nearer waters and home again."""
    T, v, out, again = STAGES[i][1], SPEED[i] * 60, WATER[i] + 30, 0.
    left = T
    for w in range(i + 1):
        end = WATER[w + 1] if w < i else out
        m = left if w == i else 2 * (end - WATER[w]) / v
        m = min(m, left); left -= m
        again += m * (.4 * BEAST[w] + FISH[w] / 4)
    return again + AGAIN[i] + (richer[i] if richer else 0), FIND[i]
# The town's gold a minute and a trip's haul: as the game stood on 2026-12-25, and as Home 38 makes it.
WAS_TOWN = (43, 59, 87, 127, 165)
# Every town that joined her and every lighthouse lit: a fifth of the first pay more. How many she has as each stage goes on:
REACH, HALF = (0, 3, 7, 11, 16), .2
grown = lambda i: WAS_TOWN[i] * (1 + HALF * REACH[i])
# The new earners standing by then, gold a second before the world's share (fish market, counting house, glassworks, great exchange, mint).
EARNERS = (.1, .3, .55, .95, 1.75)
# Idle ships trading, gold a second in all: her own harbour takes two (a cog 0.4, a frigate 0.7, a galleon 2.4, an ironclad 4.8).
SHIPS_EARN = (0, .3, .5, 1.3, 2.6)
# (The director, 2026-12-25: home 35 to 45% of all gold in every stage, the ironclad at 4 to 5 h, the last voyage at 7 to 8.) What
# comes back again on a trip, as a share of the table's haul; what pays once is on top. And what she now also buys: ships to
# trade, the new earners, towns that join.
AGAIN_SHARE = (1, 1, .85, .65, .55)
ALSO = (120, 900, 3500, 13500, 45000)
def home(i, part=4):
    x = grown(i)
    if part >= 2: x += EARNERS[i] * 60 * (1 + HALF * REACH[i])
    if part >= 3: x += SHIPS_EARN[i] * 60
    return x
# (Home 39) A town that works together. What sells: its first pay, the most houses by road it can serve, the stage it stands from.
STEP = .05
SELLS = (('stall', .30, 4, 0), ('bakery', .21, 6, 0), ('shop', .20, 6, 1), ('inn', .20, 8, 2), ('smithy', .08, 4, 2), ('theatre', .22, 12, 3),
         ('fishmarket', .14, 10, 1), ('countinghouse', .16, 16, 1), ('glassworks', .25, 12, 2), ('exchange', .40, 24, 3), ('mint', .80, 32, 4))
# Houses joined by road, squares in the biggest field, trees in the biggest orchard, by stage: one who lays a road or two, one who plans.
TOWNS = {'careless': ((0,) * 5, (4,) * 5, (4,) * 5), 'some roads': ((2, 4, 6, 8, 10), (4, 8, 8, 12, 16), (4, 6, 6, 9, 9)),
         'planned': ((5, 12, 20, 28, 36), (12, 24, 48, 80, 120), (6, 12, 20, 30, 42))}
def together(i, who):
    '''gold a second more than today's town, before the reach'''
    h, f, t = (x[i] for x in TOWNS[who])
    return sum(r * STEP * min(h, most) for _, r, most, at in SELLS if at <= i) + .01 * (f - 4) + .015 * (t - 4)
def field_blocks(n): return max(0, min(n, 16)) / 4 + max(0, min(n, 64) - 16) / 2 + max(0, n - 64)
def its_blocks(i, who):
    '''the Blocks a stage's houses, field squares and trees take beyond what every town has'''
    of = lambda j: 0 if j < 0 else (TOWNS[who][0][j] - TOWNS['careless'][0][j]) * 2 + field_blocks(TOWNS[who][1][j]) - 1 + TOWNS[who][2][j] - 4
    return of(i) - of(i - 1)
def home39(i, who): return home(i) + together(i, who) * 60 * (1 + HALF * REACH[i])
# (Sea 49) Areas: what one pays by its water (src/empire/lights/sea/pay.ts AREA), how many lie in each water (seed 7, home not
# counted), what each adds to the town's pay (REACH_PAYS.area), and how many she finds on an ordinary trip.
AREA, AREAS, EACH, A_TRIP = (500, 1200, 2000, 3500, 6000), (7, 4, 14, 11, 8), .1, 1.5
# Gold on the water between them: gold a minute of sailing, by water (pieces a minute times what one holds: pay.ts AFLOAT).
# They take the place of the rafts that washed in (Home 38), about one a trip.
PIECES, FLOATING, RAFT = 2.9, (20, 30, 40, 80, 150), (45, 100, 180, 420, 900)
# A dash: her first boat, the nearest thing to the best way round (every hop 15% longer than it is straight): minutes, areas by water.
DASH = {10: (0, 0, 1, 3, 7), 15: (0, 0, 4, 8, 7), 30: (5, 3, 11, 11, 8)}
def town49(i, found, who='some roads', rate=(1, 1, 1)):
    '''the town's gold a minute with so many areas found; `rate`: glassworks, exchange, mint against what they pay today'''
    first = WAS_TOWN[i] / 60 + EARNERS[i] + together(i, who) - sum((1 - k) * r * (1 + STEP * min(TOWNS[who][0][i], most)) for k, (n, r, most, at) in zip(rate, SELLS[-3:]) if at <= i)
    return first * 60 * (1 + HALF * REACH[i] + EACH * found) + SHIPS_EARN[i] * 60
# (Home 46) Container ships: what one costs in gold and Blocks and brings a minute; a port serves two. The dry dock and the port climb a
# fifth of their first price for each she has. (`src/empire/lights/home/tuning.ts` GREAT; sea/boats/freighter.ts)
SHIP46, PORT46, DOCK46, CLIMB = (7500, 300, 500), 2500, 6000, .2
def next46(c):
    '''gold and Blocks for her (c+1)-th container ship: the dock before the first, a port before every second'''
    return SHIP46[0] + (DOCK46 if c == 0 else 0) + (PORT46 * (1 + CLIMB * (c // 2)) if c % 2 == 0 else 0), SHIP46[1]
def play(plan, sail=.6, raids=30., gets=.25, take=.25, back=.4, lose=.12, rng=None, today=False, cap=60*60, town_of=None, richer=None, real=False, also=(0,) * 5, blocks=(0,) * 5, areas=None, dash=0, floats=False, rate=(1, 1, 1), who='some roads', cargo=(0,) * 5):
    """sail: share of her time at sea. raids: minutes between raids; gets: share that get through; take: of the gold she holds;
    back: share chased down. lose: chance a trip costs her a ship (15% of the stage's price). Returns minutes at each step."""
    left = list(areas or ()); found = 0; dashed = False
    g = b = t = 0.; n = 0; out = []; sea = own = lost = 0.; shares = []; boxes = 0   # boxes: her container ships
    for i, ((name, trip, haul, town, _, G, B, eg, eb), more) in enumerate(zip(STAGES, plan)):
        if town_of: town = town_of(i)
        if real: haul, find = sailed(i, richer); pool = ONCE[i] * .7
        want = n + more; s0, o0 = sea, own; clock = 0.; eg += also[i]; eb += blocks[i]
        while True:
            if areas: town = town49(i, found, who, rate)
            t += 1; g += town + boxes * SHIP46[2]; own += town + boxes * SHIP46[2]; b += BASE + n
            if dash and not dashed and t >= 3:
                # (All she does for so long: straight round, paid as she comes to each; the town goes on by itself.)
                dashed = True; got = DASH[dash]; h = sum(k * a for k, a in zip(got, AREA)) + dash * PIECES * FLOATING[2]
                left = [a - k for a, k in zip(left, got)]; found += sum(got); g += h; sea += h
                g += town * dash; own += town * dash; b += (BASE + n) * dash; t += dash
            if sail:
                clock += sail
                if clock >= trip:
                    clock -= trip; h = haul * (rng.uniform(.6, 1.4) if rng else 1)
                    if real: f = min(pool, find); pool -= f; h += f
                    if floats: h += -RAFT[i] + trip * PIECES * (.6 * FLOATING[i] + .4 * FLOATING[max(0, i - 1)])
                    todo = A_TRIP
                    for w in range(i, -1, -1):
                        k = min(todo, left[w]) if left else 0
                        if k: left[w] -= k; todo -= k; found += k; h += k * AREA[w]
                    g += h; sea += h
                    l = lose * .15 * G if rng is None else (.15 * G if rng.random() < lose else 0)
                    l = min(l, g); g -= l
            if len(out) >= 1 and raids:
                r = gets / raids if rng is None else (1. if rng.random() < gets / raids else 0.)
                x = g * take * r * (1 - (back if rng is None else (1 if rng.random() < back else 0))); g -= x; lost += x
            while n < want and g >= work_cost(n): g -= work_cost(n); n += 1
            while boxes < cargo[i] and g >= next46(boxes)[0] and b >= next46(boxes)[1]: g -= next46(boxes)[0]; b -= next46(boxes)[1]; boxes += 1
            if n >= want and boxes >= cargo[i] and g >= G + eg and b >= B + eb: g -= G + eg; b -= B + eb; break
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
    print('\nHome 38. A trip: what it was to bring; what it brings (comes back again + once only, while it lasts); the town, gold a second: was, by reach, with earners, with ships')
    for i, s in enumerate(STAGES):
        a, f = sailed(i); print(f'{s[0]:15} {s[2]:>6}  {a:6.0f} + {f:<5} once in all {ONCE[i]:>6}   {WAS_TOWN[i]/60:5.2f} {home(i,1)/60:6.1f} {home(i,2)/60:6.1f} {home(i,3)/60:6.1f}')
    row('as the table hoped', o)
    row('as it was, really', play(p, town_of=lambda i: WAS_TOWN[i], real=True))
    for part, name in ((1, '1 the world buys'), (2, '1 and new earners'), (3, '1, 2 and idle ships')): row(name, play(p, town_of=lambda i: home(i, part), real=True))
    want = [max(0, s[2] * AGAIN_SHARE[i] - sailed(i)[0]) for i, s in enumerate(STAGES)]
    print('a trip needs this much more that comes back:', [round(x) for x in want])
    # (More gold buys more works: her plan is chosen afresh.)
    now = dict(town_of=lambda i: home(i), real=True, richer=want, also=ALSO)
    q, a = best(**now); print('plan', q)
    row('all four', a)
    row('all four, sails 35%', play(q, sail=.35, **now))
    row('all four, no defences, raids every 10 min', play(q, gets=.85, back=.2, raids=10, **now))
    # (Who never sails has no town join and no light lit: her town pays as it did.)
    row('all four, never sails', play((0, 0, 0, 0, 0), sail=0, town_of=lambda i: WAS_TOWN[i]))
    ITEMS = (5, 12, 15, 14, 12)   # things bought in a stage: ships, unlocks, fittings, gear, cannons, works, buildings
    for name, f, r in (('was', lambda i: WAS_TOWN[i], None), ('now', home, want)):
        print(f'minutes of income to the next thing bought, {name}:', [round((s[5] + s[7]) / ITEMS[i] / (f(i) + .6 * sum(sailed(i, r)) / s[1]), 1) for i, s in enumerate(STAGES)])

    print('\nHome 39. The town, gold a minute (without ships): careless, some roads, planned; planned against careless')
    for i, st in enumerate(STAGES):
        c, r, b = (home39(i, w) - SHIPS_EARN[i] * 60 for w in TOWNS); print(f'{st[0]:15} {c:6.0f} {r:6.0f} {b:6.0f}   x{b / c:.2f}   Blocks for it {its_blocks(i, "planned"):.0f}')
    for who in TOWNS:
        k = {**now, 'town_of': lambda i: home39(i, who), 'blocks': tuple(its_blocks(i, who) for i in range(5))}
        for sail in (.6, .35):
            o = play(q, sail=sail, **k); print(f'{who}, sails {sail:.0%}:'.ljust(28), ' '.join(f'{h(x):>8}' for x in o[0]), '| home', ' '.join(f'{100 - 100 * x:.0f}%' for x in o[2]))

    print('\nSea 49. Named areas, each paid once and making the town pay more, and gold on the water between them')
    print('an area pays', AREA, 'in all', sum(a * n for a, n in zip(AREA, AREAS)), '| a piece on the water', FLOATING)
    new = {**now, 'town_of': None, 'areas': AREAS, 'floats': True}
    def with49(name, who='some roads', before=False, **k):
        '''her plan chosen afresh: more gold buys more works'''
        bl = tuple(its_blocks(i, who) for i in range(5))
        _, o = best(**{**(now if before else new), 'blocks': bl, **({'town_of': lambda i: home39(i, who)} if before else {'who': who}), **k})
        print(f'{name:36}', ' '.join(f'{h(x):>8}' for x in o[0]), f'| frigate to galleon {o[0][2] - o[0][1]:.0f} min | home', ' '.join(f'{100 - 100 * x:.0f}%' for x in o[2]))
    for w in ('some roads', 'planned'): with49(f'{w}, before', w, True); with49(f'{w}, now', w)
    with49('some roads, sails 35%, before', before=True, sail=.35); with49('some roads, sails 35%, now', sail=.35)
    for m in DASH: with49(f'some roads, a dash of {m} min first', dash=m)
    # (Sea 50) A wreck gives a thing: its gold is gone from what pays once, and what she finds she need not buy (by water: what
    # the wrecks of it paid; the unlock and one piece of what they give, the half of it she would have bought in that stage).
    print('\nSea 50. Wrecks that give things')
    old = STAGES[:], ONCE, FIND
    STAGES[:] = [(*s[:7], max(0, s[7] - f), s[8]) for s, f in zip(STAGES, (0, 325, 1550, 3700, 3700))]
    ONCE = tuple(a - k for a, k in zip(ONCE, (200, 0, 1000, 0, 0))); FIND = tuple(a - k for a, k in zip(FIND, (40, 0, 80, 0, 0)))
    with49('some roads, now'); with49('some roads, sails 35%, now', sail=.35)
    # (Sea 51) A chest on an ordinary island's shore, once each: how many lie in each water (seed 7), and what one pays (pay.ts `ashore`).
    print('\nSea 51. Chests on the ordinary islands')
    CHESTS, ASHORE = (3, 3, 4, 1, 6), (60, 130, 270, 600, 1200)
    print('in all', sum(n * g for n, g in zip(CHESTS, ASHORE)), 'gold')
    ONCE = tuple(a + n * g for a, n, g in zip(ONCE, CHESTS, ASHORE)); FIND = tuple(f + g // 2 for f, g in zip(FIND, ASHORE))
    with49('some roads, now'); with49('some roads, sails 35%, now', sail=.35)
    STAGES[:], ONCE, FIND = old
    print('a first trip of five minutes:', round((sum(sailed(0)) - RAFT[0]) * 5 / 4 + 5 * PIECES * FLOATING[0]), 'gold (as it was:', round(sum(sailed(0)) * 5 / 4), '), and each area', AREA[0])
    print(f'\nHome 41. The mend of the first boat: {MEND} gold, {MEND / FIRST_STALL:.1f} min of the first stall (at 50 gold: {50 / FIRST_STALL:.1f} min)')
    # (Home 42) A cargo by its way: gold a minute by the water it goes to (pay.ts `jobs.cargo`), a minute more to load and unload;
    # carried on every trip, out and home. Was: at most 75, 225, 400, 950, 2000.
    print('\nHome 42. A cargo pays by its way')
    MINUTE, WAS, TO = (130, 180, 360, 600, 1200), (75, 225, 400, 950, 2000), (100, 215, 350, 520, 650)
    cargo = [round(MINUTE[i] * (d / (SPEED[i] * 60) + 1) / 10) * 10 for i, d in enumerate(TO)]
    print('one to the middle of each water:', cargo, 'was at most', WAS)
    for name, more in (('one each way, as it was', [2 * c * .8 for c in WAS]), ('one each way, now', [2 * c for c in cargo]), ('on half her trips, now', cargo)):
        with49(name, richer=[a + b for a, b in zip(want, more)])
    # (Home 44) Hunts: one done in every so many minutes at sea, whether she picked it or not, paid by her stage (pay.ts `hunts`),
    # beside what the thing itself pays, which the table has already. On top of a cargo on half her trips (Home 42).
    print('\nHome 44. Hunts')
    HUNTS, WORTH = (70, 180, 450, 1000, 2000), 1.03   # WORTH: the kinds' mean (hunts.rules.ts `worth`)
    for sail in (.6, .35):
        with49(f'no hunts, sails {sail:.0%}', richer=[a + b for a, b in zip(want, cargo)], sail=sail)
        for every in (7, 5):
            more = [HUNTS[i] * WORTH * s[1] / every for i, s in enumerate(STAGES)]
            with49(f'one in {every} min at sea, sails {sail:.0%}', richer=[a + b + c for a, b, c in zip(want, cargo, more)], sail=sail)
    # (Home 46) Container ships beside all of it: how many she has by each stage; her plan of works chosen afresh.
    print('\nHome 46. Container ships: gold', SHIP46[0], 'Blocks', SHIP46[1], 'a minute', SHIP46[2])
    for c in (0, 2, 4, 8): g = next46(c)[0] - (DOCK46 if c == 0 else 0) + SHIP46[0]; print(f'  ships {c + 1} and {c + 2} with their port: {g:.0f} gold, back in {g / 2 / SHIP46[2]:.1f} min; the dry dock too: {(g + DOCK46) / 2 / SHIP46[2]:.1f}')
    rest = [a + b + HUNTS[i] * WORTH * STAGES[i][1] / 7 for i, (a, b) in enumerate(zip(want, cargo))]
    for sail in (.6, .35):
        for fleet in ((0, 0, 0, 0, 0), (0, 0, 0, 2, 2), (0, 0, 0, 2, 4), (0, 0, 0, 4, 8), (0, 0, 2, 6, 12)):
            with49(f'{fleet[2:]} container ships, sails {sail:.0%}', richer=rest, sail=sail, cargo=fleet)
