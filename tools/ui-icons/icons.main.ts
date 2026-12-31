// The Empire's small pictures round the view (Home 42), painted from models in the game's own ink and colours by the ships'
// painter (tools/ships/pictures.main.ts): one family, one eye, one line. Run: node tools/ui-icons/icons.mjs
import { identity, rotationX, rotationY, rotationZ, translation, type Mat4Like } from '@/core/mat4';
import { MeshBuilder } from '@/gen/mesh';
import { PALETTE, RAMPS } from '@/style/palette';
import { paint } from '../ships/pictures.main';

const SIZE = 96;
const GOLD = '#f2c14e', PAPER = '#fbf3df', LEATHER = '#cf5f50', RED = RAMPS.roof[0]!, BLUE = RAMPS.roof[1]!, WALL = RAMPS.wall[0]!, WOOD = RAMPS.wood[0]!, DARK = RAMPS.wood[3]!;

const icon = (art: (b: MeshBuilder) => void, o: { turn?: number; rise?: number; fit?: number; ink?: number } = {}) => {
  const b = new MeshBuilder({ ink: 'icon' });
  art(b);
  return paint([{ mesh: b.build(), m: identity() as Mat4Like, on: true }], { w: SIZE, h: SIZE, flip: true, turn: 62, rise: 24, ink: 5, ...o });
};

/** Her town: a cottage seen by its gable, broad eaves, a lit window over a blue door, on its bit of green. */
const house = (b: MeshBuilder): void => {
  b.setInk('green').setColor(PALETTE.grass).lathe([[1.3, 0], [1.24, 0.16]], { segments: 26, capTop: true });
  const y = 0.16, w = 0.74, d = 0.7, eave = 0.84, top = 1.72, out = 1.02, over = 0.92, thick = 0.17, low = eave - 0.24;
  b.setInk('wall').setColor(PAPER).boxAt([0, y, 0], [w * 2, eave - y + 0.1, d * 2]);
  b.setInk('wall');
  for (const s of [1, -1]) b.tri([-w * s, eave, d * s], [w * s, eave, d * s], [0, top - 0.1, d * s]);
  for (const s of [1, -1]) {
    b.setInk(`roof${s}`).setColor(RED);
    const P = (x: number, h: number, z: number): [number, number, number] => [s * x, h, s * z];
    b.quad(P(out, low + thick, over), P(out, low + thick, -over), P(0, top + thick, -over), P(0, top + thick, over));
    b.quad(P(out, low, over), P(out, low, -over), P(out, low + thick, -over), P(out, low + thick, over));
    // (Its edge toward the eye, and away.)
    for (const e of [1, -1]) {
      const q: [number, number, number][] = [P(out, low, e * over), P(out, low + thick, e * over), P(0, top + thick, e * over), P(0, top, e * over)];
      b.quad(...((e > 0 ? q : q.reverse()) as [[number, number, number], [number, number, number], [number, number, number], [number, number, number]]));
    }
  }
  b.setInk('chimney').setColor(LEATHER).boxAt([0.52, 1.1, -0.25], [0.28, 0.86, 0.28]);
  b.setInk('door').setColor(BLUE).boxAt([0, y, d + 0.02], [0.5, 0.62, 0.07]);
  b.setInk('window').setColor(GOLD).boxAt([0, 1.02, d + 0.02], [0.36, 0.34, 0.07]);
};

/** The chart: a sheet in four folds, an island on the sea, the gold pin in it. */
const map = (b: MeshBuilder): void => {
  const X = [-1.2, -0.6, 0, 0.6, 1.2], Y = [0, 0.22, 0, 0.22, 0], d = 0.85;
  const top = (x: number): number => { const i = Math.min(3, Math.max(0, Math.floor((x + 1.2) / 0.6))); return Y[i]! + ((x - X[i]!) / 0.6) * (Y[i + 1]! - Y[i]!); };
  const strip = (x0: number, x1: number, z0: number, z1: number, lift: number): void => void b.quad([x0, top(x0) + lift, z1], [x1, top(x1) + lift, z1], [x1, top(x1) + lift, z0], [x0, top(x0) + lift, z0]);
  for (let i = 0; i < 4; i++) {
    b.setInk(`p${i}`).setColor(PAPER);
    strip(X[i]!, X[i + 1]!, -d, d, 0);
    b.setColor(PALETTE.sea);
    strip(X[i]! + (i ? 0 : 0.13), X[i + 1]! - (i === 3 ? 0.13 : 0), -d + 0.13, d - 0.13, 0.01);
    b.quad([X[i]!, Y[i]! - 0.06, d], [X[i + 1]!, Y[i + 1]! - 0.06, d], [X[i + 1]!, Y[i + 1]!, d], [X[i]!, Y[i]!, d]);
  }
  const isle = (cx: number, cz: number, r: number, c: string, lift: number, id: string): void => {
    b.setInk(id).setColor(c);
    for (let i = 0; i < 14; i++) {
      const P = (k: number): [number, number, number] => { const t = (k / 14) * Math.PI * 2, q = r * (1 + 0.16 * Math.sin(k * 2.1)), x = cx + Math.cos(t) * q; return [x, top(x) + lift, cz + Math.sin(t) * q * 0.85]; };
      b.tri([cx, top(cx) + lift, cz], P((i + 1) % 14), P(i));
    }
  };
  isle(-0.45, 0.05, 0.5, PALETTE.sand, 0.03, 'isle');
  isle(-0.47, 0.03, 0.36, PALETTE.grass, 0.05, 'isle');
  isle(0.8, -0.35, 0.24, PALETTE.grass, 0.04, 'isle2');
  b.at(translation(0.45, 0.1, 0.25), () => {
    b.setInk('pin').setColor(GOLD).lathe([[0, 0], [0.24, 0.62], [0.3, 0.8], [0.22, 1.02], [0, 1.1]], { segments: 16 });
  });
};

/** The building book: closed, lying, a house on its cover. */
const book = (b: MeshBuilder): void => {
  b.at(rotationY(0.12), () => {
    b.setInk('back').setColor(LEATHER).boxAt([0, 0, 0], [1.6, 0.09, 1.9]);
    b.setInk('spine').boxAt([-0.8, 0, 0], [0.1, 0.52, 1.9]);
    b.setInk('leaves').setColor(PAPER).boxAt([0, 0.09, 0], [1.48, 0.34, 1.76]);
    b.setInk('cover').setColor(LEATHER).boxAt([0, 0.43, 0], [1.6, 0.09, 1.9]);
    b.setInk('plate').setColor(PAPER).boxAt([0.05, 0.52, 0], [1.08, 0.015, 1.3]);
    const y = 0.55;
    b.setInk('sign').setColor(BLUE).quad([-0.25, y, 0.42], [0.35, y, 0.42], [0.35, y, -0.02], [-0.25, y, -0.02]);
    b.setInk('sign2').setColor(GOLD).tri([-0.38, y, -0.02], [0.48, y, -0.02], [0.05, y, -0.48]);
    b.setInk('ribbon').setColor(GOLD).boxAt([0.5, 0.2, 0.95], [0.16, 0.05, 0.36]);
  });
};

/** A treasure map: a parchment half rolled, an X on it. */
const treasure = (b: MeshBuilder): void => {
  b.setInk('sheet').setColor('#ecd3a0').boxAt([0, 0, 0], [1.7, 0.03, 1.5]);
  b.setInk('x').setColor(PALETTE.redDark);
  for (const t of [0.8, -0.8]) b.at(translation(0.2, 0.04, 0.12), () => b.at(rotationY(t), () => b.boxAt([0, 0, 0], [0.75, 0.03, 0.18])));
  for (const x of [-0.92, 0.92]) b.at(translation(x, 0.14, 0), () => b.at(rotationX(Math.PI / 2), () => {
    b.setInk(`r${x}`).setColor('#dcbc82').lathe([[0.17, -0.8], [0.17, 0.8]], { segments: 14, capTop: true, capBottom: true });
  }));
};

/** Her canvas a shade darker than the paper she stands on. */
const CLOTH = '#e6d3a8';
/** Her cog without her ropes: at 30 px they were all that was left of her. */
const cog = (b: MeshBuilder): void => {
  const X = [-1.25, -0.9, -0.2, 0.55, 1.3], half = [0.3, 0.46, 0.54, 0.44, 0.04], top = [0.95, 0.72, 0.6, 0.68, 1], keel = [0.18, 0.04, 0.02, 0.05, 0.34];
  const band = (lo: number, hi: number, c: string, id: string, out: number): void => {
    b.setInk(id).setColor(c);
    for (let i = 0; i < 4; i++) for (const z of [1, -1]) {
      const P = (k: number, f: number): [number, number, number] => [X[k]!, keel[k]! + (top[k]! - keel[k]!) * f, z * half[k]! * (0.55 + 0.45 * f + out)];
      if (z > 0) b.quad(P(i, lo), P(i + 1, lo), P(i + 1, hi), P(i, hi));
      else b.quad(P(i + 1, lo), P(i, lo), P(i, hi), P(i + 1, hi));
    }
  };
  band(0, 0.78, BLUE, 'hull', 0);
  band(0.78, 1, CLOTH, 'rail', 0.02);
  b.setInk('deck').setColor(WOOD);
  for (let i = 0; i < 4; i++) b.quad([X[i]!, top[i]! - 0.12, half[i]!], [X[i + 1]!, top[i + 1]! - 0.12, half[i + 1]!], [X[i + 1]!, top[i + 1]! - 0.12, -half[i + 1]!], [X[i]!, top[i]! - 0.12, -half[i]!]);
  b.setInk('stern').setColor(BLUE).quad([-1.25, 0.18, -0.17], [-1.25, 0.18, 0.17], [-1.25, 0.95, 0.3], [-1.25, 0.95, -0.3]);
  b.setInk('mast').setColor(WOOD).boxAt([-0.05, 0.4, 0], [0.1, 2.35, 0.1]);
  // The square sail, braced round so that it shows its face, her red band across it.
  b.at(translation(0.05, 0, 0.05), () => b.at(rotationY(-0.5), () => {
    const row = (y0: number, y1: number, c: string, id: string): void => {
      b.setInk(id).setColor(c);
      for (let i = 0; i < 6; i++) {
        const Z = (k: number, y: number): [number, number, number] => { const u = k / 3 - 1; return [u * 0.95, y, 0.12 + 0.24 * (1 - u * u) * (1 - Math.abs((y - 1.7) / 1.1))]; };
        b.quad(Z(i, y0), Z(i + 1, y0), Z(i + 1, y1), Z(i, y1));
      }
    };
    row(1, 1.32, CLOTH, 'low');
    row(1.32, 1.72, RED, 'band');
    row(1.72, 2.4, CLOTH, 'high');
    b.setInk('yard').setColor(DARK).boxAt([0, 2.38, 0.1], [2.1, 0.1, 0.1]);
  }));
  b.setInk('flag').setColor(BLUE).tri([-0.05, 2.75, 0], [-0.05, 2.98, 0], [-0.75, 2.86, 0]);
};

const coin = (b: MeshBuilder): void => {
  // (Clear of y = 0: the painter leaves out what is under water.)
  b.at(translation(0, 2, 0), () => b.at(rotationX(1.05), () => {
    b.setInk('rim').setColor('#d99f35').lathe([[1, 0], [1, 0.26]], { segments: 28, capBottom: true });
    b.setInk('face').setColor(GOLD).lathe([[1, 0.26], [0, 0.27]], { segments: 28 });
    b.setInk('mark').setColor('#fbe08c').lathe([[0.62, 0.3], [0, 0.31]], { segments: 24 });
  }));
};

const person = (b: MeshBuilder): void => {
  const one = (x: number, z: number, coat: string, hair: string, k: number): void => void b.at(translation(x, 0, z), () => {
    b.setInk(`c${x}`).setColor(coat).lathe([[0.42 * k, 0], [0.4 * k, 0.5 * k], [0.2 * k, 0.98 * k], [0, 1.02 * k]], { segments: 14 });
    b.at(translation(0, 1.2 * k, 0), () => {
      b.setInk(`h${x}`).setColor('#f6cfae').lathe([[0, -0.3 * k], [0.24 * k, -0.2 * k], [0.31 * k, 0], [0.31 * k, 0.03]], { segments: 14 });
      b.setInk(`a${x}`).setColor(hair).lathe([[0.32 * k, 0.03], [0.26 * k, 0.2 * k], [0, 0.33 * k]], { segments: 14 });
    });
  });
  one(-0.42, 0.25, BLUE, DARK, 1);
  one(0.48, -0.2, RED, WOOD, 0.88);
};

/** One Block, thick and plain, a lighter panel set in each face as the coin has its ring (Derek, 2026-12-30: one, not three). */
const block = (body: string, panel: string) => (b: MeshBuilder): void => {
  b.setInk('body').setColor(body).boxAt([0, 0, 0], [2, 2, 2]);
  b.setInk('panel').setColor(panel);
  b.boxAt([0, 0.36, 0], [2.03, 1.28, 1.28]).boxAt([0, 0.36, 0], [1.28, 1.28, 2.03]).boxAt([0, 1, 0], [1.28, 1.015, 1.28]);
};

const lighthouse = (b: MeshBuilder): void => {
  b.setInk('rock').setColor(PALETTE.stone).lathe([[0.75, 0], [0.62, 0.22]], { segments: 9, smooth: false, capTop: true });
  const R = [0.46, 0.41, 0.36, 0.31, 0.27];
  for (let i = 0; i < 4; i++) b.setInk(`s${i}`).setColor(i % 2 ? PALETTE.white : RED).lathe([[R[i]!, 0.22 + i * 0.42], [R[i + 1]!, 0.64 + i * 0.42]], { segments: 16 });
  b.setInk('deck').setColor(DARK).lathe([[0.4, 1.9], [0.4, 2]], { segments: 16, capTop: true, capBottom: true });
  b.setInk('lamp').setColor('#ffe08a').lathe([[0.24, 2], [0.24, 2.36]], { segments: 12 });
  b.setInk('cap').setColor(BLUE).lathe([[0.36, 2.34], [0, 2.75]], { segments: 14 });
};

/** A port: a house and its flag on a pier over the water. */
const port = (b: MeshBuilder): void => {
  b.setInk('sea').setColor(PALETTE.sea).lathe([[1.5, 0], [1.5, 0.1]], { segments: 24, capTop: true });
  b.setInk('pier').setColor(WOOD).boxAt([0.05, 0.42, 0.1], [2.1, 0.16, 1.3]);
  b.setInk('post').setColor(DARK);
  for (const x of [-0.8, 0.05, 0.9]) b.boxAt([x, 0.05, 0.66], [0.16, 0.4, 0.16]);
  b.at(translation(-0.28, 0.58, -0.02), () => {
    b.setInk('wall').setColor(PALETTE.white).boxAt([0, 0, 0], [1.1, 0.72, 0.85]);
    b.setInk('roof').setColor(BLUE).quad([-0.7, 0.66, 0.6], [0.7, 0.66, 0.6], [0.7, 1.3, 0.02], [-0.7, 1.3, 0.02]).quad([0.7, 0.66, -0.6], [-0.7, 0.66, -0.6], [-0.7, 1.3, -0.02], [0.7, 1.3, -0.02]);
    b.setInk('gable').setColor(PALETTE.white);
    for (const x of [-0.55, 0.55]) b.tri([x, 0.72, 0.42], [x, 0.72, -0.42], [x, 1.18, 0]);
    b.setInk('door').setColor(RED).boxAt([0, 0, 0.44], [0.34, 0.5, 0.05]);
  });
  b.setInk('pole').setColor(DARK).boxAt([0.82, 0.58, 0.1], [0.09, 1.7, 0.09]);
  b.setInk('flag').setColor(RED).boxAt([0.5, 1.82, 0.1], [0.6, 0.4, 0.05]);
};

const crate = (b: MeshBuilder): void => {
  b.setInk('box').setColor(WOOD).boxAt([-0.35, 0, 0], [1.2, 1.05, 1.1]);
  b.setInk('slat').setColor(DARK).boxAt([-0.35, 0, 0], [1.3, 0.2, 1.2]);
  b.setInk('lid').setColor(RAMPS.wood[5]!).boxAt([-0.35, 1.02, 0], [1.3, 0.16, 1.2]);
  b.at(translation(0.72, 0, 0.35), () => {
    b.setInk('keg').setColor(RAMPS.wood[2]!).lathe([[0.32, 0], [0.42, 0.42], [0.32, 0.84]], { segments: 14, capTop: true });
    b.setInk('hoop').setColor(DARK).lathe([[0.4, 0.2], [0.42, 0.3]], { segments: 14 }).lathe([[0.42, 0.55], [0.4, 0.65]], { segments: 14 });
  });
};

const chest = (b: MeshBuilder): void => {
  b.setInk('box').setColor(WOOD).boxAt([0, 0, 0], [1.6, 0.75, 1]);
  b.at(translation(0, 0.75, 0), () => b.at(rotationZ(Math.PI / 2), () => b.setInk('lid').setColor(RAMPS.wood[2]!).lathe([[0.5, -0.8], [0.5, 0.8]], { segments: 18, capTop: true, capBottom: true })));
  b.setInk('band').setColor(GOLD);
  for (const x of [-0.6, 0.6]) b.boxAt([x, 0, 0], [0.18, 0.78, 1.06]);
  b.boxAt([0, 0.55, 0.53], [0.32, 0.36, 0.08]);
};

/** A bent arrow standing up, thick: back, again, and round. */
const arrow = (from: number, to: number, flip: number, color: string) => (b: MeshBuilder): void => {
  b.at(rotationX(Math.PI / 2), () => {
    const R = 0.78, w = 0.3, n = 16, out: [number, number][] = [], inn: [number, number][] = [];
    for (let i = 0; i <= n; i++) {
      const t = from + ((to - from) * i) / n;
      out.push([flip * Math.cos(t) * (R + w), -Math.sin(t) * (R + w)]);
      inn.push([flip * Math.cos(t) * (R - w), -Math.sin(t) * (R - w)]);
    }
    const P = (r: number, t: number): [number, number] => [flip * Math.cos(t) * r, -Math.sin(t) * r], tip = to + 0.95;
    b.setInk('arrow').setColor(color).extrude([...out, P(R + 0.78, to), P(R * 1.05, tip), P(R - 0.72, to), ...inn.reverse()], -0.16, 0.16);
  });
};

export const ICONS: Record<string, () => { w: number; h: number; colour: Uint8Array }> = {
  home: () => icon(house, { turn: 74, rise: 14 }),
  map: () => icon(map, { rise: 42, turn: 74 }),
  book: () => icon(book, { rise: 48, turn: 66 }),
  treasure: () => icon(treasure, { rise: 50, turn: 72 }),
  coin: () => icon(coin, { turn: 78, rise: 12, ink: 7 }),
  people: () => icon(person, { turn: 86, rise: 12, ink: 6 }),
  blocks: () => icon(block('#5b9bd0', '#a9d3f0'), { turn: 45, rise: 30, ink: 7 }),
  lighthouse: () => icon(lighthouse, { rise: 12 }),
  cargo: () => icon(crate),
  port: () => icon(port, { rise: 20 }),
  chest: () => icon(chest),
  undo: () => icon(arrow(0.1, 2.5, 1, GOLD), { turn: 90, rise: 0, ink: 7 }),
  redo: () => icon(arrow(0.1, 2.5, -1, GOLD), { turn: 90, rise: 0, ink: 7 }),
  ship: () => icon(cog, { turn: 72, rise: 14 }),
};
