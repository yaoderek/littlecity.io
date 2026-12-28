// Fighting's rules: raids, cannon, battles at sea, Mend, powers. Owner: Fighting.
// installFighting() puts the rules other areas call onto the context; fightingApi() is Fighting's part of the Empire.

import { isGun } from '@/core/guns';
import { rand } from '@/core/rand';
import type { Empire, NationId, Power } from '../../lights-api';
import type { Ctx } from '../shared/context';
import { NATION_IDS } from '../shared/state';
import { holdRevenge, revengeDue } from '../neighbours/memory';
import { stanceOf } from '../neighbours/towns';
import { ASSAULT, FORT_REBUILD, FORTS, MEND, RAID, SHIP_WAR } from '../tuning';
import { assaultRaider, bossFight, chooseRaider, FIGHTING_BAG, fightingBag, heldHard, leadOf, nextIn, raiderOfRaid, raidSize, readFightingBag, seaAttacksOf, theftOf } from './raids';
import { endLine, isOutcome, type RaidOutcome } from './raid-plan';
import { assaultSize } from './war';
import { toldSky } from './sky-over';
import { foesApi, installFoes } from './foes';
import { isWorlds } from '../shared/own';
import { dropUpgrades } from '../sea/upgrades';
import { powerOf } from '../lighthouses/powers';
import { dropGear } from '../sea/gear';
import { buyPowerOf, givePowerOf, installPowers, POWERS, priceOf, usePowerOf } from '@/life/lights/fighting/powers/powers';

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
  /** (Fighting 34) Nobody has touched the game for a while: the clock stands still; and for how long so far. */
  idle: boolean;
  idleFor: number;
  /** (Fighting 42) Her fleet was away. */
  out: boolean;
  /** (Platform 37) Her coming home has put off the one that is due: seconds of its peace she has had at home (null: it has not). */
  rested: number | null;
  /** (Platform 37) One began since she last came home. */
  came: boolean;
}
const holdsOf = new WeakMap<Ctx, RaidHolds>();
const holds = (ctx: Ctx): RaidHolds => {
  let h = holdsOf.get(ctx);
  if (!h) holdsOf.set(ctx, (h = { why: new Set(), lastPlayed: null, part: 'day', begun: new Set(), idle: false, idleFor: 0, out: false, rested: null, came: false }));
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
    toldSky(ctx, part, progress);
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
  /**
   * (Fighting 34) The one clock of every attack: it stands still while she is idle, runs no nearer than RAID.afterHold as she
   * is back, and never comes within RAID.sailing seconds of her first sailing. A save raided already sailed long ago.
   */
  function raidClock(dt: number, stands: number): void {
    const r = s.raid;
    const idle = s.lastTouch === null || s.played - s.lastTouch > RAID.touchedWithin;
    if (r.nextAt !== null && idle) r.nextAt += dt;
    if (r.nextAt !== null && !idle && held.idleFor > RAID.touchedWithin) r.nextAt = Math.max(r.nextAt, s.played + RAID.afterHold);
    held.idle = idle;
    // (Neighbours 10) A town's revenge goes by the same clock: not while she is idle, nor in a fight or with a card open.
    if (idle || stands > 0) holdRevenge(ctx, idle ? dt : stands);
    held.idleFor = idle ? held.idleFor + dt : 0;
    if (!s.sea.sailed) return;
    const at = readFightingBag(s).sailedAt, sailedAt = typeof at === 'number' && Number.isFinite(at) ? at : (fightingBag(s).sailedAt = r.count > 0 ? 0 : s.played);
    if (r.nextAt !== null && r.nextAt < sailedAt + RAID.sailing) r.nextAt = sailedAt + RAID.sailing;
    holdRevenge(ctx, 0, sailedAt + RAID.sailing);
  }
  /** The one under way is over with nothing lost, and the same comes again. */
  function callOff(repelled: boolean): void {
    const r = s.raid, off = r.under;
    if (!off) return;
    r.under = null;
    r.count = Math.max(0, r.count - 1);
    r.nextAt = s.played + RAID.afterCalledOff;
    holdRevenge(ctx, 0, r.nextAt);
    emit('raidEnded', { id: off.id, repelled, burnt: 0, gold: 0 });
    emit('changed', null);
  }
  function raidTick(): boolean {
    const r = s.raid;
    // While a hold is on (away from the town, at a helm, in a fight) the time to the next raid does not run.
    const dt = held.lastPlayed === null ? 0 : Math.max(0, s.played - held.lastPlayed);
    held.lastPlayed = s.played;
    // (Fighting 42) Nothing sets out while her fighting ships are away; home again, she has a rest first. (Platform 37) The clock
    // goes on meanwhile at `awayPace`: standing, one who sails a lot met her first raid after two hours. One may come due out there, and waits.
    const sea = seaAttacksOf(ctx), fleet = sea?.fleet() ?? 'home', still = fleet === 'away' || heldHard(held.why), small = fleet === 'none';
    const stands = heldHard(held.why) ? dt : fleet === 'away' ? dt * (1 - RAID.awayPace) : 0;
    if (!r.under) raidClock(dt, stands);
    else [held.rested, held.came] = [null, true];
    if (held.rested !== null && !held.idle && fleet !== 'away') held.rested += dt;
    if (fleet === 'away') held.out = true;
    else if (held.out) {
      held.out = false;
      // (Platform 37) The rest is so long in all for the same one, however often she comes and goes: a fresh one each time, and one
      // never home for three minutes on end was never raided at all.
      // Never at two homecomings one after the other (one that turned back as she left comes again): the next is long quiet.
      const again = held.came, until = s.played + (again ? RAID.again : Math.max(RAID.afterHold, RAID.rest - (held.rested ?? 0))), off = r.nextAt !== null && r.nextAt < until;
      held.came = false;
      if (off) r.nextAt = until;
      if ((holdRevenge(ctx, 0, until) || off) && !again) held.rested ??= 0;
      const left = r.nextAt === null ? Infinity : r.nextAt - s.played;
      if (left <= RAID.told && r.count > 0 && !readFightingBag(s).rested) {
        fightingBag(s).rested = true;
        sea!.rests(left);
      }
    }
    // (Sea 46) Her cannon is still with the shipwrecked, and she has no other ship: nothing comes, however long she waits.
    if ((s.content.gun as { waits?: unknown } | undefined)?.waits === true && s.ships.length === 0 && !r.under) {
      if (r.nextAt !== null) r.nextAt += dt;
      return false;
    }
    // (Home 41) Her very first raid is a thing to get ready for: its sails are seen some minutes before, and never fewer than RAID.rest.
    if (sea?.sighted && r.count === 0 && !r.under && r.nextAt !== null && r.nextAt - s.played <= RAID.told && !held.idle && fleet !== 'away' && !readFightingBag(s).sighted && readFightingBag(s).next === undefined && readFightingBag(s).soon === undefined) {
      const b = fightingBag(s);
      b.sighted = b.rested = true;
      r.nextAt = Math.max(r.nextAt, s.played + RAID.rest);
      sea.sighted(r.nextAt - s.played, raidFrom(r.nextId));
      emit('changed', null);
    }
    const soft = held.why.size > 0, dark = held.part === 'dusk' || held.part === 'night';
    const seaComes = !!sea && r.count > 0 && sea.ready(r.count);
    if (!held.idle && !r.under && r.nextAt !== null) r.nextAt += fleet === 'away' ? stands : (seaComes ? still : soft || still) ? dt : 0;
    // A save made mid-raid: nothing of it is on the screen, so it is called off with nothing lost. It was not seen off
    // (leaving at the bell must not count as answering it): the same raid comes again once she has been back a while.
    if (r.under && !held.begun.has(r.under.id)) {
      callOff(true);
      return true;
    }
    if (r.under) {
      // Never reported (the page closed mid-raid and Defence did not take it up): closed, nothing lost.
      if (!sea?.under(r.under.id) && s.played - r.under.startedAt >= RAID.staleAfter) closeRaid({ repelled: true, burnt: 0, stolen: false, prize: null });
      return false;
    }
    // (Neighbours 10) A town she fired on comes for her home, in the place of a raid. (Her very first raid is the gentle one: it waits for that.)
    const by = sea && !held.idle && !still && (r.count > 0 || r.nextAt === null) ? revengeDue(ctx) : null;
    if (by !== null) {
      const id = r.nextId;
      if (!bossFight(ctx) && sea!.begin(id, { soft, dark, by, small })) {
        r.nextId++;
        r.under = { id, startedAt: s.played, first: false };
        held.begun.add(id);
        if (r.count > 0) r.count++;
        r.nextAt = null;
        emit('changed', null);
        return true;
      }
      holdRevenge(ctx, 0, s.played + RAID.afterHold);
    }
    if (r.nextAt === null || s.played < r.nextAt) return false;
    // Only while playing: an idle game is never attacked (design 11.2; Review Focus 1).
    if (held.idle || fleet === 'away') return false;
    // (Fighting 34) Nor in a boss fight: it waits till that is over.
    if (bossFight(ctx)) {
      r.nextAt = s.played + RAID.afterHold;
      return false;
    }
    if (seaComes && !still && sea.wants({ count: r.count, soft, dark, small })) {
      const id = r.nextId;
      if (sea.begin(id, { soft, dark, small })) {
        r.nextId++;
        r.under = { id, startedAt: s.played, first: false };
        held.begun.add(id);
        r.count++;
        r.nextAt = null;
        emit('changed', null);
        return true;
      }
    }
    // (A landing) never while a hold is on; one due in the night waits for morning.
    if (soft || dark) return false;
    const id = r.nextId++;
    // Its kind (raiders/<name>/), drawn among those installed; none installed: as before. The first raid is the
    // gentle one only with a kind that may come first (one a scene asked for may not).
    const asked = readFightingBag(s).next !== undefined, kind = chooseRaider(ctx, id, r.count, r.count === 0);
    const first = r.count === 0 && (!kind || kind.odds({ count: 0, first: true }) > 0);
    const few = small && !asked, of = kind ? kind.size(ctx.awake(), first || few) : raidSize(ctx.awake(), first || few);
    // (Fighting 42) No ship of hers to fight them: one longship.
    const size = few ? { ...of, ships: 1 } : of;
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
    emit('raid', { id, ...size, from: raidFrom(id), warned, landsIn: leadOf(ctx, warned ? RAID.warnedLead : RAID.unwarnedLead), first, ...(friend ? { warnedBy: friend.name } : {}) });
    return true;
  }
  /**
   * `took`: gold already carried off in it (an attack from the sea takes it as the chest comes aboard). (Fighting 37)
   * `prize`: the power a raid beaten off leaves her (lightning; null: none).
   */
  function closeRaid(rep: { repelled: boolean; burnt: number; stolen: boolean; took?: number; prize?: string | null }) {
    const r = s.raid;
    const under = r.under!;
    const kind = raiderOfRaid(ctx, under.id);
    // (Fighting 40: less of it under her town's guns.)
    const left = rep.stolen ? Math.floor(theftOf(ctx, { first: under.first }) * (seaAttacksOf(ctx)?.leaves?.() ?? 1)) : 0;
    s.gold -= left;
    const stolen = left + (rep.took ?? 0);
    const burnt = Math.max(0, Math.floor(rep.burnt));
    const seenOff = burnt === 0;
    // A nation's kind beaten off weakens their fort, as their assault does.
    if (kind?.nation && rep.repelled && s.nations[kind.nation]) ctx.nation(kind.nation).weakUntil = s.played + ASSAULT.weakenFor;
    if (seenOff) r.answered = true;
    else r.owed = true;
    r.under = null;
    if (burnt > 0) fightingBag(s).grace = true;
    if (rep.repelled && rep.prize !== null) givePowerOf(ctx, rep.prize ?? 'lightning');
    r.nextAt = s.played + nextIn(ctx, under.id) * (powerOf(s, 'guard') ?? 1); // (Lighthouses 10: the Colossus keeps them off)
    if (left > 0 && !under.first) seaAttacksOf(ctx)?.robbed(left);
    emit('raidEnded', { id: under.id, repelled: rep.repelled, burnt, gold: stolen });
    ctx.checkChapter();
    emit('changed', null);
    return { stolen, burnt, seenOff };
  }
  function mendPrice(squares: number) {
    const blocks = Math.ceil(Math.max(0, squares) / MEND.squaresPerBlock);
    const gold = Math.round(MEND.goldShare * ctx.blockPrice(blocks));
    // (Fighting 30) Never stuck: after an attack her first mend is free if she can pay for not even the least of them.
    const least = MEND.goldShare * ctx.blockPrice(1);
    if (readFightingBag(s).grace && ctx.blocksLeft() < 1 && s.gold < least) return { blocks: 0, gold: 0 };
    return { blocks, gold };
  }
  function powerPrice(p: Power): number {
    return priceOf(ctx, p);
  }
  /** Nations' assaults only while the game is played; their fleets rebuilt. */
  function warTick(): boolean {
    let changed = false;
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
      // (Fighting 34) It comes in the place of a raid, as one is due: all attacks go by one clock.
      if (s.raid.under || (s.raid.nextAt !== null && s.played < s.raid.nextAt) || bossFight(ctx)) continue;
      const cannons = ctx.world ? [...ctx.world.blocks.values()].filter((b) => isGun(b.kind) && !b.ruin && !isWorlds(b.seq, s)).length : 0;
      const size = assaultSize(id, cannons);
      const aid = s.raid.nextId++;
      assaultRaider(ctx, aid, id);
      n.under = { id: aid, startedAt: s.played };
      n.count++;
      n.nextAt = null;
      if (s.raid.nextAt !== null) s.raid.nextAt = s.played + nextIn(ctx, aid) * (powerOf(s, 'guard') ?? 1);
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
    const stolen = rep.stolen ? theftOf(ctx) : 0;
    s.gold -= stolen;
    if (stolen > 0) seaAttacksOf(ctx)?.robbed(stolen);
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
  /** The expedition comes home: its ships back to idle. */
  function endExpedition(): void {
    if (!s.expedition) return;
    s.expedition = null;
  }
  /** Ships are lost; nothing else (never stuck: gold, blocks and the town stand). */
  function loseShips(ids: readonly number[]): void {
    const lost = new Set(ids);
    // (Slice 05) Her upgrades go down with her.
    for (const id of lost) {
      dropUpgrades(s.sea.up, String(id));
      dropGear(s.content.shop, String(id)); // (Sea 29) what was fitted to her goes down with her
    }
    s.ships = s.ships.filter((sh) => !lost.has(sh.id));
    if (s.flagship !== null && lost.has(s.flagship)) s.flagship = null;
    if (s.expedition) s.expedition.ships = s.expedition.ships.filter((x) => !lost.has(x));
    ctx.restaff();
  }
  const elsewhere = (): boolean => held.why.has('away') || held.why.has('helm');
  function raidBegun(id: number): boolean {
    if (s.raid.under) return false;
    s.raid.under = { id, startedAt: s.played, first: false };
    held.begun.add(id);
    s.raid.count++;
    emit('changed', null);
    return true;
  }
  Object.assign(ctx, { elsewhere, raidBegun, callOff, raidFrom, raidTick, closeRaid, mendPrice, powerPrice, warTick, closeAssault, endExpedition, loseShips });
}

export function fightingApi(ctx: Ctx): Partial<Empire> {
  const s = ctx.s;
  const emit = ctx.emit;
  const held = holds(ctx);
  return {
    ...foesApi(ctx),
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
      return ex ? { nation: ex.nation, ships: [...ex.ships], phase: ex.phase } : null;
    },
    sendFleet(id) {
      const n = ctx.nation(id);
      if (!n.noticed || n.beaten || s.expedition || s.flagship === null) return false;
      const ships = s.ships.filter((sh) => sh.inFleet && sh.state !== 'building').map((sh) => sh.id);
      if (!ships.includes(s.flagship)) ships.push(s.flagship);
      const flag = s.ships.find((sh) => sh.id === s.flagship);
      if (!flag || SHIP_WAR.guns[flag.kind] === 0) return false; // the flagship must be able to fight
      for (const sh of s.ships) if (ships.includes(sh.id) && sh.state === 'route') {
        sh.state = 'idle';
        sh.route = null;
      }
      s.expedition = { nation: id, ships, phase: 'sailing' };
      ctx.restaff();
      emit('fleetSailed', { nation: id, ships });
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
      // (Slice 03) No landing any more: a sea fight won takes their fort at once.
      const fort = s.forts.find((f) => f.id === id);
      if (!r.won || !fort) {
        ctx.endExpedition();
        emit('changed', null);
        return true;
      }
      n.beaten = true;
      n.under = null;
      n.nextAt = null;
      s.expedition = null;
      emit('beaten', { nation: id, light: ctx.fortLight(fort) });
      ctx.owner = null;
      ctx.checkChapter();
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
      // (Her first mend after an attack is paid for, or was free: the next has its price.)
      if (readFightingBag(s).grace) delete fightingBag(s).grace;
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
