// The Missions (Home 42), one list in town and at the helm. Derek, 2026-12-27: "the missions feel confusing... have a currently
// selected mission", "it should have more directive", "make it obvious what the reward of such a mission is". Owner: Home.
//
//   the list    a few missions, each leading with its reward (./rewards.ts: none, and it is no mission), only what her ships
//               can reach; the rest waits unseen
//   the picked  hers until it is done, she picks another or lets it go (kept with the game: src/life/lights/frame/missions.rules.ts).
//               It stands large: what to do now, where, how far; and the one pin on every map is at that very place
//               (src/life/lights/sea/chart/goals.ts). Nothing picked: no pin
//   the top     a wonder whose waters she is in, a siege, her town attacked: large while it lasts, what she picked right under it
//   a danger    a storm, a whirlpool: a line saying the way out, no pin, no reward
//   done        struck through, and its reward flies to the count; one that ends otherwise says so in a few words
//
// The card (src/life/lights/frame/mission-card.ts) is one element: it stands in the town's column, or in the helm's.

import { waterAt } from '@/empire/lights/sea/pay';
import { contentOf } from '@/empire/lights/shared/content';
import type { LifeStage } from '@/life/api';
import kraken from '@/life/lights/fighting/kraken/kraken.rules';
import harpooners from '@/life/lights/fighting/harpooners/harpooners.rules';
import angler from '@/life/lights/fighting/angler/angler.rules';
import serpent from '@/life/lights/fighting/serpent/serpent.rules';
import sirens, { type Sirens } from '@/life/lights/sea/sirens/sirens.rules';
import squadrons from '@/life/lights/fighting/foes/squadrons/squadrons.rules';
import townAttack from '@/life/lights/fighting/town-attack/town-attack.rules';
import towers from '@/life/lights/fighting/towers/towers.rules';
import { heldWords } from '@/life/lights/lighthouses/chain';
import { helmColumn } from '@/life/lights/frame/helm-column';
import { createMissionCard, type MissionView } from '@/life/lights/frame/mission-card';
import missionRules from '@/life/lights/frame/missions.rules';
import { goldText } from '@/life/lights/frame/numbers';
import { paint } from '@/life/lights/frame/places';
import areaRules from '@/life/lights/sea/areas/areas.rules';
import { areaName } from '@/life/lights/sea/areas/names';
import chartLines from '@/life/lights/sea/chart/chart.lines';
import { onMissionKey, onPick, setPin } from '@/life/lights/sea/chart/goals';
import hunts from '@/life/lights/sea/hunts/hunts.rules';
import jobLines from '@/life/lights/sea/jobs/jobs.lines';
import jobs from '@/life/lights/sea/jobs/jobs.rules';
import { portName } from '@/life/lights/sea/jobs/jobs.show';
import { seaOf } from '@/life/lights/sea/show';
import belt from '@/life/lights/sea/shop/belt/belt.rules';
import treasure from '@/life/lights/sea/treasure/treasure.rules';
import { soundAt } from '@/life/lights/sound/hooks';
import { stepFor, stepText } from '@/life/lights/towns/town-step';
import { townsAtSea } from '@/life/lights/towns/hail';
import { portName as traderPort } from '@/life/lights/towns/rounds/ports';
import rounds from '@/life/lights/towns/rounds/rounds.rules';
import stallLines from '@/life/lights/towns/stall/stall.lines';
import stallRules, { HOME } from '@/life/lights/towns/stall/stall.rules';
import { traderAt } from '@/life/lights/towns/towns.system';
import { sees, step } from '@/app/journal';
import { mapK } from '@/life/lights/view';
import { seaLayer } from '@/life/page';
import type { Empire } from '../api';
import { LIGHT_ID, lightNumbered } from '../guide/next-light';
import { NEXT_ID, type OpenStop } from '../guide/todo';
import start from '../guide/start.lines';
import logLines from '../logbook.lines';
import tellsLines from '../works/tells.lines';
import { pictureOf } from './pictures';
import { rareOf, reachOf, rewardsOf } from './rewards';
import lines from './missions.lines';
import './missions.css';

/** Rows listed, and how many of them before "2 more". */
const LIST = { most: 11, few: 4 } as const;
/** (Home 44) Of those before "2 more": this many hunts, one of the story's or a light, one job or place. And the wonders listed beside the next light. */
const HUNTS = 2, WONDERS = 3;
const EXPLORE = 'explore:', HUNT = 'show-hunt-';
/** Metres to a column (../../../life/lights/sea/chart/goal-arrow.show.ts); nearer than this many columns, no distance is said. */
const FAR = { metres: 4, near: 8 } as const;
/** Seconds a picked mission that is gone may be away before it is over: its show may not have begun yet, as a game opens. */
const GONE = { opening: 25, later: 2.5 } as const;
/** (Sea 54) A trader in port is told of within this many columns of her boat (in town: the one at home). */
const TRADER = 60;
/** Dangers: a way out, never a mission. */
const DANGERS: readonly string[] = ['show-storm', 'show-whirlpool'];
/** The rows' numbers stay this long after a number is pressed, and at most so long in all (ms). */
const QUIET = { key: 2000, most: 6000 } as const;
/** Those that may run from her. */
const RUNS: readonly string[] = ['show-warships', 'show-kraken', 'show-serpent', 'show-angler', 'show-sirens', 'show-harpooners'];
/** (Sea 55) How it went with the Sirens. */
const sirensEnd = (q: Sirens | null | undefined): { ending: string } | null => (q?.now?.phase === 'won' ? { ending: 'won' } : null);
/** The order they are listed in: what is urgent, what the story asks, then the sea's steady work. */
const ORDER = ['show-harpooners', 'show-wonder-gold', 'show-guard-harbour', 'show-fleet-lesson', 'story', 'show-angler-bait', LIGHT_ID, HUNT, 'show-mending', 'trader:', 'town-', 'show-deed-', 'realm-', 'show-jobs-cargo', EXPLORE, 'show-jobs-bounty', 'next-ship-', 'show-towers', 'show-red-pair', 'show-grey-navy', 'show-'];
const rankOf = (s: OpenStop): number => {
  if (s.line?.lead) return -1;
  const i = ORDER.findIndex((k) => s.id.startsWith(k));
  return i < 0 ? ORDER.indexOf('story') : i;
};

/** (Home 44) What a row is like: no two alike stand before "2 more". */
const likeOf = (id: string): string =>
  id.startsWith('show-towers') || id.startsWith(`${HUNT}towers`) ? 'tower' : /^show-(jobs-bounty|red-pair|grey-navy|warships|hunt-(ships|unhurt|mortar|missile|plane))/.test(id) ? 'sink' : id.startsWith(EXPLORE) || id.startsWith('show-wreck-chart-') ? 'explore' : id.startsWith('show-race-dock') || id.startsWith(`${HUNT}race`) ? 'race' : id;
/** Done in town: at the helm it is under "more". */
const ASHORE = /^(realm-|show-(mending|guard-harbour))/;
/** Work that is always there: a different one of it stands before "2 more" as she does them. */
const TURNS = /^(explore:|show-(jobs-|treasure|race-dock|red-pair|grey-navy|wreck-chart-))/;

export interface Missions {
  readonly el: HTMLElement;
  /** A few times a second, in town and at the helm. */
  refresh(): void;
  /** Its row, else the card's first (a hint put away flies there). */
  rowOf(id: string): HTMLElement | null;
  /** (A phone) One line, or the whole card. */
  open(on: boolean): boolean;
  /** Where she has picked, for a click that goes there. */
  placeOf(id: string): { x: number; z: number } | null;
  dispose(): void;
}
export interface MissionsOptions {
  empire(): Empire;
  stage: LifeStage | null;
  /** Her landing's fire (columns). */
  home(): { x: number; z: number } | null;
  /** The column in town. */
  town: HTMLElement;
  touch(): boolean;
  /** What may be done now (the guide's). */
  stops(): { guided: string | null; stops: OpenStop[] } | null;
  isDone(id: string): boolean;
  /** She picked it, or asks again how it is done; null: she let it go. */
  act(s: OpenStop | null, picked: boolean): void;
  finished(): void;
  shown(): boolean;
  season(): string | null;
}

interface Row {
  s: OpenStop;
  view: MissionView;
}

export function createMissions(o: MissionsOptions): Missions {
  const word = lines.line;
  const card = createMissionCard(
    {
      title: start.line('start.title'), choose: word('missions.choose'), chooseKeys: (from, to) => word('missions.choose-keys', { from, to }), letGo: word('missions.let-go'), surprise: word('missions.surprise'), done: logLines.line('logbook.done'),
      more: (n) => word('missions.more', { n }), gold: (n) => word('missions.gold', { n: goldText(n) }), blocks: (n) => word('missions.blocks', { n: goldText(n) }),
      rate: (n) => word('missions.rate', { n: n * 60 < 10 ? (Math.round(n * 600) / 10).toLocaleString() : goldText(Math.round(n * 60)) }), step: (n, of) => word('missions.step', { n, of }),
    },
    {
      pick: (id) => pick(id),
      look: (id) => {
        const r = rows.find((q) => q.s.id === id);
        if (r) o.act(r.s, false);
      },
    },
  );
  let rows: Row[] = [];
  let shownRows: Row[] = [];
  let big: string | null = null;
  /** What pays was last seen, by mission: a new one means it was done. */
  const paid = new Map<string, unknown>();
  let goneSince: number | null = null, seenPicked = false;
  /** Where the picked one stood as she picked it: the nearest of its kind does not take its place as she sails. */
  let held: { id: string; at: { x: number; z: number } } | null = null;

  const picks = (): { readonly id: string | null; pick(id: string | null): void } | null => contentOf(o.empire(), missionRules);
  const boat = (): { x: number; z: number } | null => (o.stage && seaOf(o.stage)?.voyage?.boat) ?? null;
  const helm = (): boolean => !!(o.stage && seaOf(o.stage)?.voyage?.helm);
  const home = o.home;
  const farHome = (at: { x: number; z: number }): number => {
    const h = home();
    return h ? Math.hypot(at.x - h.x, at.z - h.z) : 0;
  };

  function pick(id: string | null): void {
    // (Home 44) A hunt let go of: another comes after a while.
    const was = picks()?.id;
    step(id === null ? `mission let go ${was ?? ''}` : `mission picked ${id}`);
    if (id === null && was?.startsWith(HUNT)) contentOf(o.empire(), hunts)?.drop(Number(was.split('-').at(-1)));
    picks()?.pick(id);
    held = null;
    seenPicked = id !== null;
    goneSince = null;
    api.refresh();
    o.act(id === null ? null : (rows.find((r) => r.s.id === id)?.s ?? null), true);
    api.refresh();
  }

  /** What tells that a mission of this kind was done: it changes as it pays. */
  const proofOf = (id: string): unknown => {
    const e = o.empire();
    if (id.startsWith('show-jobs-')) return contentOf(e, jobs)?.paid.filter((p) => id.includes(p.what)).at(-1);
    if (id === 'show-treasure') return contentOf(e, treasure)?.dug.length;
    if (id.startsWith(EXPLORE) || id.startsWith('show-wreck-chart-')) return contentOf(e, areaRules)?.found;
    if (id.startsWith('show-towers:')) return contentOf(e, towers)?.count().taken;
    return undefined;
  };
  const proven = (id: string): boolean => id.startsWith('show-jobs-') || id === 'show-treasure' || id.startsWith(EXPLORE) || id.startsWith('show-wreck-chart-') || id.startsWith('show-towers:');
  /** It has left the list: done, or why not (null: nothing to say). */
  const endOf = (r: Row): { done: true } | { why: string | null; told?: true } => {
    const e = o.empire(), id = r.s.id;
    if (r.s.line?.ends) return { why: r.s.line.ends(), told: true };
    if (o.isDone(id) || r.s.line?.isDone?.()) return { done: true };
    // (Fighting 53: its own word is that it is not done. She left a wonder's waters, or her fleet was sunk there: it simply goes.)
    if (r.s.line?.isDone) return { why: null };
    if (proven(id)) return paid.has(id) && paid.get(id) !== proofOf(id) ? { done: true } : { why: word(id.startsWith('show-jobs-cargo') ? 'missions.moved' : 'missions.gone') };
    if (id.startsWith('trader:')) return bought(id) ? { done: true } : { why: word('missions.moved') };
    if (RUNS.includes(id)) {
      const now = id === 'show-warships' ? contentOf(e, squadrons)?.now : id === 'show-kraken' ? contentOf(e, kraken)?.now : id === 'show-serpent' ? contentOf(e, serpent)?.now : id === 'show-angler' ? contentOf(e, angler)?.now : id === 'show-sirens' ? sirensEnd(contentOf(e, sirens)) : contentOf(e, harpooners)?.hunt;
      return now?.ending === 'won' ? { done: true } : { why: word('missions.away') };
    }
    if (id === 'show-town-attack') return contentOf(e, townAttack)?.now?.over === 'beaten' ? { done: true } : { why: null };
    return id.startsWith('show-') ? { done: true } : { why: word('missions.gone') };
  };

  /** The picked one while its owner lists another in its place (the town in sight, the nearest light, tower or area): still hers. */
  const still = (id: string): OpenStop | null => {
    const e = o.empire();
    const town = /^town-(.+):(join|sorry)$/.exec(id);
    if (town) {
      const tw = townsAtSea()?.towns.find((t) => t.id === town[1]), step = tw && stepFor(tw);
      return step?.id === id ? { id, text: stepText(step), picture: { icon: `town-${step.town.character}` }, steps: ['town'], pays: null, at: step.at } : null;
    }
    if (id.startsWith(LIGHT_ID)) {
      const l = lightNumbered(e, Number(id.slice(LIGHT_ID.length)));
      return l && { id, text: l.text, picture: { icon: 'lighthouse' }, steps: ['light'], pays: null, at: l.at };
    }
    if (id.startsWith('show-towers:')) {
      const t = contentOf(e, towers), p = t?.all().find((q) => `show-towers:${q.id}` === id);
      const like = rows.find((r) => r.s.id === id)?.s;
      return p && t && !t.taken(p.id) && like ? { ...like, at: { x: p.x, z: p.z } } : null;
    }
    return null;
  };

  /** (Home 44; Derek, 2026-12-30: "only points to one spot whereas i could go any direction") Any area not found yet will do: no place, no pin. */
  const explore = (): OpenStop | null => {
    const a = contentOf(o.empire(), areaRules);
    return a?.map && a.homeOpen ? { id: `${EXPLORE}${a.found}`, text: word('missions.explore'), picture: { icon: 'compass' }, steps: [], pays: null } : null;
  };

  /** (Home 44) The lights that may be lit now beside the next one: the wonders her ships can reach, the nearest first. */
  const wonders = (next: string | undefined, said: ReadonlySet<string | undefined>): OpenStop[] => {
    const e = o.empire(), most = reachOf(e);
    return !next
      ? []
      : e.lighthouses()
          .filter((l) => l.state !== 'lit' && l.id.startsWith('wonder-') && `${LIGHT_ID}${l.n}` !== next && !said.has(`${LIGHT_ID}${l.n}`) && waterAt(farHome(l)) <= most)
          .sort((p, q) => farHome(p) - farHome(q))
          .slice(0, WONDERS)
          .flatMap((l) => still(`${LIGHT_ID}${l.n}`) ?? []);
  };

  /** (Sea 54) A trader lying near her with a thing sold nowhere else: `trader:<port>|<kind>-<id>`, so a thing bought is one done. */
  function traders(picked: string | null): OpenStop[] {
    const e = o.empire(), stall = contentOf(e, stallRules), b = helm() ? boat() : null, mine = e.traderHere() && o.stage ? traderAt(o.stage) : null;
    if (!stall) return [];
    const lying = [...(mine ? [{ port: HOME, x: mine.x, z: mine.z }] : []), ...(contentOf(e, rounds)?.lying() ?? [])];
    return lying.flatMap((q): OpenStop[] => {
      const g = stall.goods(q.port).find((w) => rareOf(w) && !w.got && stall.price(w, q.port) !== null), id = `trader:${q.port}|${g ? rareOf(g) : ''}`;
      if (!g || (id !== picked && (b ? Math.hypot(q.x - b.x, q.z - b.z) > TRADER : q.port !== HOME))) return [];
      const place = q.port === HOME ? jobLines.line('jobs.home') : traderPort(e, townsAtSea()?.towns ?? [], q.port);
      return [{ id, text: stallLines.line('stall.here', { place }), picture: { icon: 'dock' }, steps: [], cost: { gold: stall.price(g, q.port)! }, pays: null, at: { x: q.x - 0.5, z: q.z - 0.5 } }];
    });
  }
  /** She bought it: it lies there sold. */
  const bought = (id: string): boolean => {
    const [port, what] = id.slice('trader:'.length).split('|');
    return !!contentOf(o.empire(), stallRules)?.goods(port!).some((g) => g.got && rareOf(g) === what);
  };

  /** The name of the area a place lies in, once she has found it. */
  const areaAt = (at: { x: number; z: number }): string | undefined => {
    const a = contentOf(o.empire(), areaRules), i = a?.map?.at(at.x, at.z) ?? -1;
    return a?.map && i >= 0 && a.has(i) ? areaName(a.map.list[i]!) : undefined;
  };

  /** A stop as the card shows it; null: it pays nothing she can be shown, so it is no mission. */
  const viewOf = (s: OpenStop): MissionView | null => {
    const e = o.empire(), reward = rewardsOf(e, s, farHome);
    if (!reward.length) return null;
    const view: MissionView = { id: s.id, picture: pictureOf(s.picture), name: s.text, reward };
    if (!s.at) view.anywhere = true;
    const b = boat(), d = s.at && b ? Math.hypot(s.at.x + 0.5 - b.x, s.at.z + 0.5 - b.z) : 0;
    if (d > FAR.near) view.far = chartLines.line('chart.far', { n: goldText(Math.round((d * FAR.metres) / 10) * 10) }).replace(' ', '\u00a0');
    const cost = [...(s.cost?.blocks ? [logLines.line('logbook.cost-blocks', { n: s.cost.blocks })] : []), ...(s.cost?.gold ? [logLines.line('logbook.cost-gold', { gold: goldText(s.cost.gold) })] : [])].join(tellsLines.line('tells.and'));
    if (cost) view.where = word('missions.costs', { what: cost });
    else if (s.at) {
      const name = areaAt(s.at);
      if (name && !s.text.includes(name)) view.where = name;
    }
    const c = s.id.startsWith('show-jobs-cargo') ? contentOf(e, jobs)?.cargo : null;
    if (c) {
      const to = portName(e, c.to);
      view.picture = c.to.kind === 'home' ? paint('home') : c.to.kind === 'light' ? paint('lighthouse') : pictureOf({ icon: `town-${townsAtSea()?.towns.find((t) => t.id === c.to.id)?.character ?? ''}` }, paint('port'));
      view.now = c.aboard ? jobLines.line('jobs.todo-carry', { to }) : word('missions.fetch', { to });
      view.solo = true; // (Where it goes is in what to do: said once.)
      view.step = [c.aboard ? 2 : 1, 2];
      if (c.aboard) delete view.where;
      else view.where = word('missions.merchant');
    } else if (s.id.startsWith(NEXT_ID)) {
      // ("Galleon: 300 more gold": the ship is the reward, said over it.)
      const what = s.text.replace(/^[^:：]*[:：]\s*/, '');
      view.name = what.charAt(0).toLocaleUpperCase() + what.slice(1);
    } else if (s.id === 'show-treasure') view.name = word('missions.dig');
    else if (s.id.startsWith(EXPLORE)) view.now = word('missions.explore-how');
    else if (s.line?.hint) view.now = s.line.hint;
    else if (s.id.startsWith(LIGHT_ID)) {
      // (Nothing holding it, there is nothing to say but its name.)
      const l = e.lighthouses().find((q) => q.n === Number(s.id.slice(LIGHT_ID.length))), held = l && heldWords(e, l.id);
      if (held) view.now = held;
    }
    return view;
  };

  /**
   * (Home 44) A good mix before "2 more": what leads (a fight in sight), then one of the story's or the next light, two hunts
   * (the one nearest done first), one job or place; no two alike. The rest after them, as they rank.
   */
  const mixed = (list: readonly Row[], top: string | null, picked: string | null): Row[] => {
    const first = list.filter((r) => r.s.id === top || r.s.id === picked || r.s.line?.lead), rest = list.filter((r) => !first.includes(r));
    const like = new Set(first.map((r) => likeOf(r.s.id))), out: Row[] = [], room = LIST.few - first.filter((r) => r.s.line?.lead).length;
    const take = (from: readonly Row[], n: number): void => {
      for (const r of from) {
        if (n <= 0 || out.length >= room) return;
        if (out.includes(r) || like.has(likeOf(r.s.id))) continue;
        out.push(r);
        like.add(likeOf(r.s.id));
        n--;
      }
    };
    const isHunt = (r: Row): boolean => r.s.id.startsWith(HUNT), story = (r: Row): boolean => r.s.id.startsWith(LIGHT_ID) || (!r.s.line && rankOf(r.s) === ORDER.indexOf('story'));
    const hunting = contentOf(o.empire(), hunts)?.on ?? [], far = (r: Row): number => {
      const h = hunting.find((q) => r.s.id === `${HUNT}${q.k}-${q.n}`);
      return h ? h.have / h.of : 0;
    };
    const jobs = rest.filter((r) => !isHunt(r) && !story(r)), turns = jobs.filter((r) => TURNS.test(r.s.id)), now = jobs.filter((r) => !turns.includes(r) && !r.s.id.startsWith(NEXT_ID) && !(helm() && ASHORE.test(r.s.id)));
    const turn = turns.length ? ((contentOf(o.empire(), areaRules)?.found ?? 0) + (hunting.length ? Math.max(...hunting.map((h) => h.n)) : 0)) % turns.length : 0;
    take(rest.filter(story), 1);
    take(rest.filter(isHunt).sort((p, q) => far(q) - far(p)), HUNTS);
    take([...now, ...turns.slice(turn), ...turns.slice(0, turn)], 1);
    take(rest, LIST.few);
    // (Of the rest the wonders come after the hunt and the work of the sea: the numbers at the helm end at 9.)
    const more = rest.filter((r) => !out.includes(r)), late = (r: Row): boolean => !isHunt(r) && !turns.includes(r) && !now.includes(r);
    return [...first, ...out, ...more.filter((r) => !late(r)), ...more.filter(late)];
  };

  /** The missions now, the picked one and the top ones among them, in the order they are listed. */
  const read = (picked: string | null): { list: Row[]; live: ReadonlySet<string>; top: string | null; danger: OpenStop | null; ready: boolean } => {
    const now = o.stops();
    if (!now) return { list: [], live: new Set(), top: null, danger: null, ready: false };
    const e = o.empire(), most = reachOf(e), danger = helm() ? (now.stops.find((s) => DANGERS.includes(s.id)) ?? null) : null;
    // (A mission of the kind that comes again is one of its own each time: another cargo, another tower.)
    const said = new Set(now.stops.map((s) => s.line?.instead));
    const all = now.stops.filter((s) => !DANGERS.includes(s.id) && !said.has(s.id)).map((s): OpenStop => {
      if (s.id === 'show-jobs-cargo') return { ...s, id: `${s.id}:${contentOf(e, jobs)?.cargo?.to.id ?? ''}` };
      if (s.id === 'show-towers') return { ...s, id: `${s.id}:${contentOf(e, towers)?.all().find((p) => p.x === s.at?.x && p.z === s.at.z)?.id ?? ''}` };
      return s;
    });
    if (now.guided) {
      const s = all.find((q) => q.id === now.guided), view = s && viewOf(s);
      return { list: s && view ? [{ s, view }] : [], live: new Set(all.map((q) => q.id)), top: view ? now.guided : null, danger, ready: true };
    }
    const any = explore();
    if (any) all.push(any);
    all.push(...wonders(now.stops.find((s) => s.id.startsWith(LIGHT_ID))?.id, said), ...traders(picked));
    if (picked && !all.some((s) => s.id === picked)) {
      const s = still(picked);
      if (s) all.push(s);
    }
    const top = all.find((s) => s.line?.now) ?? all.find((s) => s.line?.first) ?? all.find((s) => s.line?.siege) ?? all.find((s) => s.id === 'show-town-attack') ?? null;
    const b = boat(), from = b ?? home(), far = (s: OpenStop): number => (s.at && from ? Math.hypot(s.at.x - from.x, s.at.z - from.z) : Infinity);
    // (World 25) What can wait comes high only as the nearest thing to do; else it is under "more".
    const nearest = all.filter((s) => s.at && s !== top).sort((p, q) => far(p) - far(q))[0];
    const place = (s: OpenStop): number => (s === top ? -3 : s.id === picked ? -2 : s.line?.waits ? ORDER.indexOf(s === nearest ? 'story' : EXPLORE) + 0.5 : rankOf(s));
    const list = all
      .filter((s) => s === top || s.id === picked || s.line?.lead || s.id.startsWith('trader:') || s.id === 'show-angler-bait' || !s.at || waterAt(farHome(s.at)) <= most)
      .map((s, i) => ({ s, i, at: place(s) }))
      .sort((p, q) => p.at - q.at || p.i - q.i)
      .flatMap(({ s }): Row[] => {
        const view = viewOf(s);
        return view ? [{ s, view }] : [];
      });
    return { list: mixed(list, top?.id ?? null, picked).slice(0, LIST.most), live: new Set(all.map((s) => s.id)), top: top?.id ?? null, danger, ready: true };
  };

  /** The card stands in the town's column, or at the helm in the helm's (a phone: a line of its own beside the way out). */
  const stand = (): void => {
    const at = helm(), layer = at ? seaLayer() : null, touch = o.touch();
    const to = at ? (touch ? layer : (helmColumn() ?? layer)) : o.town;
    if (to && card.el.parentElement !== to) {
      to.append(card.el);
      card.el.dataset.ui = at ? 'helm-missions' : 'missions';
      card.el.classList.toggle('lc-helm-missions', at);
      card.el.classList.toggle('lc-helm-missions-touch', at && touch);
      if (touch) card.open(false);
    }
    card.el.classList.toggle('lc-mission-touch', touch);
  };

  onPick((id) => pick(id));
  // (Home 43; Derek, 2026-12-28: "maybe bind them to numbers?") The mouse aims at the helm: a number picks. Only while the card is
  // to be seen: over a map, in a race, in flight and in a film the keys are not its.
  let pressed = -Infinity;
  onMissionKey((e) => {
    if (!helm() || !card.el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return false;
    if ((e.target as HTMLElement | null)?.closest?.('input, textarea, select, [contenteditable]')) return false;
    const was = picks()?.id ?? null;
    if (/^(Digit|Numpad)\d$|^Tab$/.test(e.code)) pressed = performance.now();
    if (!card.key(e.code)) return false;
    if (o.stage && (picks()?.id ?? null) !== was) soundAt(o.stage, 'tap');
    return true;
  });
  /** The first number that is free: those before it use what is fitted to the ship she steers (../../../life/lights/sea/shop/belt). */
  let firstWas: number | null = null, owed: number | null = null;
  const firstKey = (): number | null => {
    const n = helm() && !o.touch() ? 1 + (contentOf(o.empire(), belt)?.items().length ?? 0) : null;
    const move = (): number | null => {
      owed = null;
      return (firstWas = n);
    };
    if (n === firstWas || n === null || firstWas === null) return move();
    // (Fitted, or another ship taken, as she is choosing: the numbers move once her hand is off them.)
    const now = performance.now(), busy = now - pressed < QUIET.key || !!card.el.querySelector('[aria-expanded="true"]');
    if (busy && now - (owed ??= now) < QUIET.most) return firstWas;
    return move();
  };
  const api: Missions = {
    el: card.el,
    refresh() {
      const p = picks(), now = performance.now() / 1000;
      const { list, live, top, danger, ready } = read(p?.id ?? null);
      stand();
      const areas = contentOf(o.empire(), areaRules), b = helm() ? boat() : null;
      sees({ helm: helm(), map: mapK() > 0.05, area: (b && areas?.map?.list[areas.map.at(b.x, b.z)]?.id) || null, mission: p?.id ?? shownRows[0]?.s.id ?? null });
      const at = helm(), fight = !!(o.stage && seaOf(o.stage)?.fighting);
      if (ready) {
        for (const r of list) {
          // (Hers stays where it was: the nearest wreck changes as she sails.)
          if (r.s.id !== p?.id || !r.s.at) continue;
          if (r.s.id === 'bring-home' || r.s.id === 'sail-out') {
            const b = boat();
            if (held?.id === r.s.id && b && Math.hypot(held.at.x - b.x, held.at.z - b.z) > 14) r.s = { ...r.s, at: held.at };
            else held = { id: r.s.id, at: r.s.at };
          }
        }
        let waits = false;
        for (const r of shownRows) {
          // (Further down than the list goes is not over.)
          if (live.has(r.s.id)) continue;
          const mine = r.s.id === p?.id, end = endOf(r);
          if ('done' in end) {
            step(`mission done ${r.s.id}`);
            card.leave(r.view, null);
            o.finished();
            if (mine) p?.pick(null);
          } else if (end.told) {
            if (end.why) card.leave(r.view, end.why);
            if (mine) p?.pick(null);
          } else if (mine || r.s.id === big) {
            // (Hers: away a moment is not over.)
            if (mine && now - (goneSince ??= now) < GONE.later) {
              list.unshift(r);
              waits = true;
              continue;
            }
            if (end.why) card.leave(r.view, end.why);
            if (mine) p?.pick(null);
          }
          paid.delete(r.s.id);
        }
        const mine = p?.id ? list.some((r) => r.s.id === p.id) : false;
        if (mine) seenPicked = true;
        if (mine || !p?.id) {
          if (!waits) goneSince = null;
        } else if (!seenPicked) {
          // (A game opened: what she had picked may take a while to be there. Never there: let go without a word.)
          goneSince ??= now;
          if (now - goneSince > GONE.opening) p.pick(null);
        }
        for (const r of list) if (!paid.has(r.s.id)) paid.set(r.s.id, proofOf(r.s.id));
        rows = shownRows = list;
      }
      const picked = p?.id && rows.some((r) => r.s.id === p.id) ? p.id : null;
      big = top ?? picked;
      const one = rows.find((r) => r.s.id === big);
      setPin(one?.s.at ? { id: one.s.id, text: one.view.solo ? one.view.now! : one.view.name, x: one.s.at.x + 0.5, z: one.s.at.z + 0.5, ...(one.s.line?.first ? { first: true } : {}) } : null);
      card.draw(rows.map((r) => r.view), { big, picked, few: LIST.few, first: firstKey(), danger: danger ? { name: danger.text, how: danger.line?.hint ?? '' } : null, aside: o.season() });
      const off = !o.shown() || (at && (mapK() > 0.05 || (o.touch() && fight)));
      card.el.classList.toggle('lc-mission-away', off);
    },
    rowOf: (id) => (card.el.hidden ? null : (card.rowOf(id) ?? card.el)),
    open: (on) => card.open(on),
    placeOf: (id) => rows.find((r) => r.s.id === id)?.s.at ?? null,
    dispose() {
      setPin(null);
      onPick(null);
      onMissionKey(null);
      card.el.remove();
    },
  };
  return api;
}
