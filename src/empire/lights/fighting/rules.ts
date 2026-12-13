// Fighting's rules: raids, cannon, battles at sea and ashore, squads, Mend, powers. Owner: Fighting.
// installFighting() puts the rules other areas call onto the context; fightingApi() is Fighting's part of the Empire.

import { rand } from '@/core/rand';
import type { Empire, NationId, Power } from '../../lights-api';
import type { Ctx } from '../shared/context';
import { NATION_IDS } from '../shared/state';
import { stanceOf } from '../neighbours/towns';
import { ASSAULT, FORT_REBUILD, FORTS, MEND, RAID, SHIP_WAR, SQUAD } from '../tuning';
import { assaultRaider, chooseRaider, FIGHTING_BAG, raiderOfRaid, raidSize, readFightingBag, stolenBy, stolenFrom } from './raids';
import { endLine, isOutcome, type RaidOutcome } from './raid-plan';
import { assaultSize } from './war';
import { foesApi, installFoes } from './foes';
import { buyPowerOf, installPowers, POWERS, priceOf, usePowerOf } from '@/life/lights/fighting/powers/powers';

/** A claimed stone is broken (only the Big One breaks one): Lighthouse 9 asks it of its sealed cap. */
export { broken } from '@/life/lights/fighting/powers/powers';

/** Fighting's own bag of the save (`s.content['@fighting']`, raids.ts): whether a raid has burnt anything yet (the end line's Mend hint), the raids' kinds. */
export { FIGHTING_BAG };
const bagOf = readFightingBag;

/** What raids wait for, this session (never saved: each caller sets its own again): why, and the sky's part. */
interface RaidHolds {
  why: Set<string>;
  lastPlayed: number | null;
  part: 'day' | 'dusk' | 'night' | 'dawn';
  /** Raids begun in this session: one under way that was not (a save made mid-raid) is closed at once, nothing lost. */
  begun: Set<number>;
}
const holdsOf = new WeakMap<Ctx, RaidHolds>();
const holds = (ctx: Ctx): RaidHolds => {
  let h = holdsOf.get(ctx);
  if (!h) holdsOf.set(ctx, (h = { why: new Set(), lastPlayed: null, part: 'day', begun: new Set() }));
  return h;
};

export function installFighting(ctx: Ctx): void {
  installFoes(ctx);
  installPowers(ctx);
  const s = ctx.s;
  const emit = ctx.emit;
  const held = holds(ctx);
  // The rules read the sky's part (raids wait for morning): Home's `sky` is told it first, then Fighting hears it.
  const homeSky = ctx.sky;
  ctx.sky = (part, progress) => {
    held.part = part;
    homeSky(part, progress);
  };
  /** Where the raiders come from: beyond the edge of the player's light, on a bearing from the seed. */
  function raidFrom(id: number): { x: number; z: number } {
    const m = ctx.lastMask;
    if (!m) return { x: 0, z: 0 };
    let sx = 0, sz = 0, n = 0;
    for (let z = 0; z < m.size; z++) for (let x = 0; x < m.size; x++) if (m.clear(x, z)) {
          sx += x;
          sz += z;
          n++;
        }
    if (n === 0) return { x: 0, z: 0 };
    const cx = sx / n, cz = sz / n;
    const reach = Math.sqrt(n / Math.PI) + 25;
    const a = rand(s.seed, 'raid-from', id) * Math.PI * 2;
    const clamp = (v: number) => Math.max(0, Math.min(m.size - 1, Math.round(v)));
    return { x: clamp(cx + Math.cos(a) * reach), z: clamp(cz + Math.sin(a) * reach) };
  }
  function raidTick(): boolean {
    const r = s.raid;
    // While a hold is on (away from the town, at a helm, in a fight) the time to the next raid does not run.
    const dt = held.lastPlayed === null ? 0 : Math.max(0, s.played - held.lastPlayed);
    held.lastPlayed = s.played;
    if (held.why.size > 0 && !r.under && r.nextAt !== null) r.nextAt += dt;
    // A save made mid-raid: nothing of it is on the screen, so it is called off with nothing lost. It was not seen off
    // (leaving at the bell must not count as answering it): the same raid comes again once she has been back a while.
    if (r.under && !held.begun.has(r.under.id)) {
      const off = r.under;
      r.under = null;
      r.count = Math.max(0, r.count - 1);
      r.nextAt = s.played + RAID.afterCalledOff;
      emit('raidEnded', { id: off.id, repelled: true, burnt: 0, gold: 0 });
      emit('changed', null);
      return true;
    }
    if (r.under) {
      // Never reported (the page closed mid-raid and Defence did not take it up): closed, nothing lost.
      if (s.played - r.under.startedAt >= RAID.staleAfter) closeRaid({ repelled: true, burnt: 0, stolen: false });
      return false;
    }
    if (r.nextAt === null || s.played < r.nextAt) return false;
    // Only while playing: an idle game is never attacked (design 11.2; Review Focus 1).
    if (s.lastTouch === null || s.played - s.lastTouch > RAID.touchedWithin) return false;
    // Never while a hold is on; one due in the night waits for morning.
    if (held.why.size > 0 || held.part === 'dusk' || held.part === 'night') return false;
    const id = r.nextId++;
    // Its kind (raiders/<name>/), drawn among those installed; none installed: as before. The first raid is the
    // gentle one only with a kind that may come first (one a scene asked for may not).
    const kind = chooseRaider(ctx, id, r.count, r.count === 0);
    const first = r.count === 0 && (!kind || kind.odds({ count: 0, first: true }) > 0);
    const size = kind ? kind.size(ctx.awake(), first) : raidSize(ctx.awake(), first);
    const friend = ctx.townList.find((t) => stanceOf(ctx.townOf(t.id).standing) === 'friendly');
    const warned = friend !== undefined;
    r.under = { id, startedAt: s.played, first };
    held.begun.add(id);
    r.count++;
    r.nextAt = null;
    if (!s.raided) {
      s.raided = true;
      ctx.restaff();
    }
    emit('raid', { id, ...size, from: raidFrom(id), warned, landsIn: warned ? RAID.warnedLead : RAID.unwarnedLead, first, ...(friend ? { warnedBy: friend.name } : {}) });
    return true;
  }
  function closeRaid(rep: { repelled: boolean; burnt: number; stolen: boolean }) {
    const r = s.raid;
    const under = r.under!;
    const kind = raiderOfRaid(ctx, under.id);
    const stolen = rep.stolen ? stolenBy(kind, s.gold, under.first) : 0;
    s.gold -= stolen;
    const burnt = Math.max(0, Math.floor(rep.burnt));
    const seenOff = burnt === 0;
    // A nation's kind beaten off weakens their fort, as their assault does.
    if (kind?.nation && rep.repelled && s.nations[kind.nation]) ctx.nation(kind.nation).weakUntil = s.played + ASSAULT.weakenFor;
    if (seenOff) r.answered = true;
    else r.owed = true;
    r.under = null;
    r.nextAt = s.played + RAID.every;
    emit('raidEnded', { id: under.id, repelled: rep.repelled, burnt, gold: stolen });
    ctx.checkChapter();
    emit('changed', null);
    return { stolen, burnt, seenOff };
  }
  function mendPrice(squares: number) {
    const blocks = Math.ceil(Math.max(0, squares) / MEND.squaresPerBlock);
    return { blocks, gold: Math.round(MEND.goldShare * ctx.blockPrice(blocks)) };
  }
  function powerPrice(p: Power): number {
    return priceOf(ctx, p);
  }
  /** Squads trained on clock time; nations' assaults only while the game is played; their fleets rebuilt. */
  function warTick(): boolean {
    let changed = false;
    for (const q of s.squads)
      if (q.state === 'training' && s.now - q.startedAt >= SQUAD.minutes * 60_000) {
        q.state = 'ready';
        emit('trained', { squad: q.id, barracks: q.barracks });
        changed = true;
      }
    if (changed) ctx.checkChapter();
    for (const id of NATION_IDS) {
      const n = s.nations[id];
      if (!n || !n.noticed || n.beaten) continue;
      if (n.lost > 0 && s.played - n.rebuiltAt >= FORT_REBUILD) {
        n.lost--;
        n.rebuiltAt = s.played;
      }
      if (n.under) {
        if (s.played - n.under.startedAt >= ASSAULT.staleAfter) closeAssault(id, { repelled: true, burnt: 0, stolen: false });
        continue;
      }
      if (n.nextAt === null || s.played < n.nextAt) continue;
      // Only while playing: an idle game is never attacked (Review Focus 1).
      if (s.lastTouch === null || s.played - s.lastTouch > RAID.touchedWithin) continue;
      const cannons = ctx.world ? [...ctx.world.blocks.values()].filter((b) => b.kind === 'cannon' && !b.ruin && b.seq >= (s.baseSeq ?? 0)).length : 0;
      const home = s.squads.filter((q) => q.state === 'ready').length;
      const size = assaultSize(id, cannons, home);
      const aid = s.raid.nextId++;
      assaultRaider(ctx, aid, id);
      n.under = { id: aid, startedAt: s.played };
      n.count++;
      n.nextAt = null;
      if (!s.raided) {
        s.raided = true;
        ctx.restaff();
      }
      const fort = s.forts.find((f) => f.id === id);
      emit('assault', { id: aid, nation: id, ...size, from: fort ? { x: fort.x, z: fort.z } : raidFrom(aid), landsIn: ASSAULT.lead });
      changed = true;
    }
    return changed;
  }
  function closeAssault(id: NationId, rep: { repelled: boolean; burnt: number; stolen: boolean }) {
    const n = ctx.nation(id);
    const under = n.under!;
    const stolen = rep.stolen ? stolenFrom(s.gold, false) : 0;
    s.gold -= stolen;
    const burnt = Math.max(0, Math.floor(rep.burnt));
    if (burnt > 0) s.raid.owed = true;
    n.under = null;
    n.nextAt = s.played + ASSAULT.every;
    // A beaten assault weakens their fort for thirty minutes.
    if (rep.repelled) n.weakUntil = s.played + ASSAULT.weakenFor;
    emit('raidEnded', { id: under.id, repelled: rep.repelled, burnt, gold: stolen });
    emit('changed', null);
    return { stolen, burnt, seenOff: burnt === 0 };
  }
  /** The expedition comes home: its squads land again as ready, its ships back to idle. */
  function endExpedition(): void {
    const ex = s.expedition;
    if (!ex) return;
    for (const q of s.squads) if (ex.squads.includes(q.id) && q.state !== 'training') q.state = q.ship !== null ? 'aboard' : 'ready';
    s.expedition = null;
  }
  /** Ships and the squads aboard them are lost; nothing else (never stuck: gold, blocks and the town stand). */
  function loseShips(ids: readonly number[]): void {
    const lost = new Set(ids);
    s.ships = s.ships.filter((sh) => !lost.has(sh.id));
    s.squads = s.squads.filter((q) => !(q.ship !== null && lost.has(q.ship)));
    if (s.flagship !== null && lost.has(s.flagship)) s.flagship = null;
    if (s.expedition) {
      s.expedition.ships = s.expedition.ships.filter((x) => !lost.has(x));
      s.expedition.squads = s.expedition.squads.filter((x) => s.squads.some((q) => q.id === x));
    }
    ctx.restaff();
  }
  Object.assign(ctx, { raidFrom, raidTick, closeRaid, mendPrice, powerPrice, warTick, closeAssault, endExpedition, loseShips });
}

export function fightingApi(ctx: Ctx): Partial<Empire> {
  const s = ctx.s;
  const emit = ctx.emit;
  const held = holds(ctx);
  return {
    ...foesApi(ctx),
    barracks() {
      return ctx.barracksList.map((b) => {
        const on = s.squads.find((q) => q.barracks === b.key && q.state === 'training');
        const t = ctx.homeTownsAt.findIndex((h) => h.id === b.town);
        return {
          key: b.key,
          at: b.at,
          town: b.town,
          price: SQUAD.price,
          people: SQUAD.people,
          training: on ? { squad: on.id, progress: Math.min(1, (s.now - on.startedAt) / (SQUAD.minutes * 60_000)) } : null,
          can: !on && s.gold >= SQUAD.price && (ctx.townPeople[Math.max(0, t)] ?? 0) >= SQUAD.people,
        };
      });
    },
    train(key_) {
      const b = ctx.barracksList.find((x) => x.key === key_);
      if (!b || s.squads.some((q) => q.barracks === key_ && q.state === 'training') || s.gold < SQUAD.price) return false;
      const t = Math.max(0, ctx.homeTownsAt.findIndex((h) => h.id === b.town));
      if ((ctx.townPeople[t] ?? 0) < SQUAD.people || s.people < SQUAD.people) return false;
      s.gold -= SQUAD.price;
      s.people -= SQUAD.people; // they leave their homes for the barracks: the homes take settlers again
      s.squads.push({ id: s.nextSquad++, barracks: key_, town: b.town, state: 'training', ship: null, startedAt: s.now });
      ctx.restaff();
      emit('changed', null);
      return true;
    },
    squads() {
      return s.squads.map((q) => ({ id: q.id, barracks: q.barracks, town: q.town, state: q.state, ship: q.ship }));
    },
    fleet: () => s.ships.filter((sh) => sh.inFleet).map((sh) => sh.id),
    setFleet(ship, on) {
      const sh = s.ships.find((x) => x.id === ship);
      if (!sh || sh.state === 'building' || s.expedition) return false;
      if (on && sh.state === 'route') {
        sh.state = 'idle';
        sh.route = null;
        ctx.restaff();
      }
      sh.inFleet = on;
      emit('changed', null);
      return true;
    },
    get flagship() {
      return s.flagship;
    },
    setFlagship(ship) {
      if (s.expedition) return false;
      if (ship === null) s.flagship = null;
      else {
        const sh = s.ships.find((x) => x.id === ship);
        if (!sh || sh.state === 'building') return false;
        s.flagship = ship;
        sh.inFleet = true;
        if (sh.state === 'route') {
          sh.state = 'idle';
          sh.route = null;
          ctx.restaff();
        }
      }
      emit('changed', null);
      return true;
    },
    board(squad, ship) {
      const q = s.squads.find((x) => x.id === squad);
      if (!q || q.state === 'training' || q.state === 'ashore' || s.expedition) return false;
      if (ship === null) {
        q.ship = null;
        q.state = 'ready';
        return true;
      }
      const sh = s.ships.find((x) => x.id === ship);
      if (!sh || sh.state === 'building') return false;
      if (s.squads.filter((x) => x.ship === ship).length >= SHIP_WAR.carries[sh.kind]) return false;
      q.ship = ship;
      q.state = 'aboard';
      emit('changed', null);
      return true;
    },
    get assaultDue() {
      let best: number | null = null;
      for (const id of NATION_IDS) {
        const n = s.nations[id];
        if (!n || !n.noticed || n.beaten || n.under || n.nextAt === null) continue;
        const d = Math.max(0, n.nextAt - s.played);
        if (best === null || d < best) best = d;
      }
      return best;
    },
    assaultOver(id, r) {
      for (const nid of NATION_IDS) if (s.nations[nid]?.under?.id === id) return ctx.closeAssault(nid, r);
      return null;
    },
    expedition() {
      const ex = s.expedition;
      return ex ? { nation: ex.nation, ships: [...ex.ships], squads: [...ex.squads], phase: ex.phase } : null;
    },
    sendFleet(id) {
      const n = ctx.nation(id);
      if (!n.noticed || n.beaten || s.expedition || s.flagship === null) return false;
      const ships = s.ships.filter((sh) => sh.inFleet && sh.state !== 'building').map((sh) => sh.id);
      if (!ships.includes(s.flagship)) ships.push(s.flagship);
      const flag = s.ships.find((sh) => sh.id === s.flagship);
      if (!flag || SHIP_WAR.guns[flag.kind] === 0) return false; // the flagship must be able to fight
      const squads = s.squads.filter((q) => q.ship !== null && ships.includes(q.ship) && q.state === 'aboard').map((q) => q.id);
      for (const sh of s.ships) if (ships.includes(sh.id) && sh.state === 'route') {
        sh.state = 'idle';
        sh.route = null;
      }
      s.expedition = { nation: id, ships, squads, phase: 'sailing' };
      ctx.restaff();
      emit('fleetSailed', { nation: id, ships, squads });
      emit('changed', null);
      return true;
    },
    battleBegun(id) {
      const ex = s.expedition;
      if (!ex || ex.nation !== id || ex.phase !== 'sailing') return 0;
      ex.phase = 'battle';
      const ships = ctx.fortOf(id).ships;
      emit('battle', { nation: id, ships });
      return ships;
    },
    battleOver(id, r) {
      const ex = s.expedition;
      if (!ex || ex.nation !== id || ex.phase !== 'battle') return false;
      const n = ctx.nation(id);
      n.lost = Math.min(FORTS[id].ships, n.lost + Math.max(0, r.theirsLost));
      n.rebuiltAt = s.played;
      ctx.loseShips(r.oursLost.filter((x) => ex.ships.includes(x)));
      if (!r.won || ex.squads.length === 0) ctx.endExpedition();
      else ex.phase = 'landing';
      emit('changed', null);
      return true;
    },
    landing(id) {
      const ex = s.expedition;
      if (!ex || ex.nation !== id || ex.phase !== 'landing') return false;
      for (const q of s.squads) if (ex.squads.includes(q.id)) q.state = 'ashore';
      emit('landed', { nation: id, squads: ex.squads, garrison: ctx.fortOf(id).garrison });
      return true;
    },
    fortTaken(id) {
      const ex = s.expedition;
      const fort = s.forts.find((f) => f.id === id);
      if (!ex || ex.nation !== id || ex.phase !== 'landing' || !fort) return null;
      const n = ctx.nation(id);
      n.beaten = true;
      n.under = null;
      n.nextAt = null;
      for (const q of s.squads) if (ex.squads.includes(q.id)) q.state = q.ship !== null ? 'aboard' : 'ready';
      s.expedition = null;
      const light = ctx.fortLight(fort);
      emit('beaten', { nation: id, light });
      ctx.owner = null;
      ctx.checkChapter();
      emit('changed', null);
      return light;
    },
    fortLost(id) {
      const ex = s.expedition;
      if (!ex || ex.nation !== id) return false;
      const ashore = s.squads.filter((q) => ex.squads.includes(q.id) && q.state === 'ashore').map((q) => q.id);
      s.squads = s.squads.filter((q) => !ashore.includes(q.id));
      emit('fortLost', { nation: id, squads: ashore });
      s.expedition = null;
      ctx.restaff();
      emit('changed', null);
      return true;
    },
    get raidDue() {
      const r = s.raid;
      return r.under || r.nextAt === null ? null : Math.max(0, r.nextAt - s.played);
    },
    get raiding() {
      return s.raid.under?.id ?? null;
    },
    raidOver(id, rep) {
      if (!s.raid.under || s.raid.under.id !== id) return null;
      // The plan's outcome (raid-plan.ts), or the old report of buildings burnt and whether the gold was reached.
      const o: RaidOutcome = isOutcome(rep)
        ? rep
        : { first: s.raid.under.first, ships: 0, sunk: 0, inSea: 0, burnt: Array.from({ length: Math.max(0, Math.floor(rep.burnt)) }, () => ({ id: '', kind: '', squares: 0 })), spared: [], stolen: rep.stolen };
      const loss = ctx.closeRaid(isOutcome(rep) ? { repelled: !rep.stolen, burnt: rep.burnt.length, stolen: rep.stolen } : rep);
      const bag = bagOf(s);
      const said = endLine(o, loss.stolen, loss.burnt > 0 && bag.burnt !== true);
      if (loss.burnt > 0) s.content[FIGHTING_BAG] = { ...bag, burnt: true };
      return { ...loss, said };
    },
    // Mend waits until the raiders are gone: the price says so, and nothing is paid.
    mendPrice: (squares) => (s.raid.under ? { ...ctx.mendPrice(squares), raid: true as const } : ctx.mendPrice(squares)),
    holdRaids(why, on) {
      const had = held.why.size > 0;
      if (on) held.why.add(why);
      else held.why.delete(why);
      // The last hold lifted: the next raid is never under RAID.afterHold away.
      if (had && held.why.size === 0 && s.raid.nextAt !== null) s.raid.nextAt = Math.max(s.raid.nextAt, s.played + RAID.afterHold);
    },
    payMend(squares, paidWith) {
      if (s.raid.under) return false;
      const pr = ctx.mendPrice(squares);
      if (paidWith === 'blocks') {
        if (ctx.blocksLeft() < pr.blocks) return false;
        s.lost.blocks += pr.blocks; // spent outside the world
      } else {
        if (s.gold < pr.gold) return false;
        s.gold -= pr.gold;
      }
      emit('changed', null);
      return true;
    },
    // The raid's powers (src/life/lights/fighting/powers/, `raid: true`); every power is bought and spent by name there.
    powers() {
      return POWERS.filter((p) => p.raid).map((p) => ({ power: p.name as Power, price: ctx.powerPrice(p.name as Power), held: s.powers[p.name as Power] ?? 0 }));
    },
    buyPower(p) {
      return buyPowerOf(ctx, p);
    },
    usePower(p) {
      return usePowerOf(ctx, p) !== null;
    },
    setRaided() {
      if (s.raided) return;
      s.raided = true;
      ctx.restaff();
      emit('changed', null);
    },
  };
}
