// Three directions for the opening as six rough frames each (Slice 07): sketches, not the film. `?board=A1`.
import { hue, mix3, pose, type Eye, type V3 } from '../../src/life/lights/films/ink/maths';
import type { Look, Page } from '../../src/life/lights/films/ink/stage';
import { Strokes } from '../../src/life/lights/films/ink/strokes';
import { drawBoat, lampOf, type BoatPose } from '../../src/life/lights/opening/trailer/crew';
import { EMBER, LAMP } from '../../src/life/lights/opening/trailer/looks';
import { person } from '../../src/life/lights/opening/trailer/props';
import { pack } from '../../src/life/lights/films/ink/pack';
import type { Trailer } from '../../src/life/lights/opening/trailer/trailer';

const PALE = hue('#ffe9b0'), INK = hue('#010208');
const skyN = { uSky: [hue('#16243c'), hue('#101b31'), hue('#0a1324'), hue('#060b18'), hue('#040712')], uSkyAt: [0.07, 0.22, 0.5, 1], uDisc: [1, 1, 1, 0], uBank: [0, 0, 1, 0], uBankLit: [0, 0, 0], uBankShade: [0, 0, 0], uStreak: [0, 0, 0, 0], uStreakC: [0, 0, 0], uStars: [...hue('#dbe6f2'), 0.55], uStorm: [0, 0, 0, 0], uFarSea: hue('#060b16') };
const lookN = (ember?: Look['ember'], beam?: Look['beam']): Look => ({ sun: [-0.3, 0.7, 0.5], lit: [0.3, 0.38, 0.6], shade: [0.1, 0.13, 0.26], deep: [0.05, 0.07, 0.16], rim: hue('#7f97c0'), rimK: [0.6, 0.7, 0], airA: hue('#101b31'), airB: hue('#0a1324'), airC: hue('#16243c'), airFrom: 300, airOver: 2500, airLow: 0.2, ember: ember ?? null, beam: beam ?? null });
const st = new Strokes();
const big = (m: Trailer): [never, Float32Array][] => (m.night as unknown as { tower: [never, Float32Array][] }).tower;
let keeper: unknown;

function calm(m: Trailer, eye: Eye, b: BoatPose, sky: object, o: { flip?: boolean; tower?: boolean; lamp?: number } = {}): Page {
  const ink = m.ink, lamp = lampOf(b, m.props), look = lookN({ at: lamp, reach: 8, colour: [1.3, 0.78, 0.36] });
  ink.begin(eye, look, 3);
  for (const s of [1, -1]) {
    const flip = pose(0, 0, 0, 0, 0, 0, [1, s, 1]), by = (a: Float32Array): Float32Array => { const r = new Float32Array(a); if (s < 0) for (let c = 0; c < 4; c++) r[c * 4 + 1] = -a[c * 4 + 1]!; return r; };
    void flip;
    if (o.tower !== false) ink.things(big(m).map(([t, a]) => [t, by(a)]), { glowK: 0, tint: hue('#02040a'), tintK: s < 0 ? 0.5 : 0 });
    const hull = m.props.boat;
    if (s < 0) { const a = pose(b.at[0], b.at[1], b.at[2], b.yaw); ink.things([[hull.hull, by(a)], [hull.mast, by(pose(b.at[0], b.at[1] + hull.at.mastAt[1], b.at[2] + 0, b.yaw))]], { tint: hue('#050a16'), tintK: 0.6 }); }
  }
  drawBoat(ink, m.props, b, 3);
  ink.sky({ ...skyN, uMirror: [1, 0.35, 0.05, 0], ...sky });
  st.clear().halo(lamp, 0.7, mix3(EMBER, LAMP, 0.35), 0.95, 0.3);
  st.halo([lamp[0], -lamp[1], lamp[2]], 0.6, EMBER, 0.6, 0.3);
  if (o.lamp !== 0) { st.halo([-330, 703, -1500], 70, PALE, 1, 60); st.halo([-330, -703, -1500], 60, PALE, 0.5, 60); }
  ink.light(st.data, st.corners, { halo: true });
  return { ink: INK, pen: 1.8 };
}
const still: BoatPose = { at: [0, -0.35, 0], yaw: 2.6, fill: 0.3 };
const gallery = (m: Trailer, eye: Eye, on: number, o: { who?: V3; look?: Partial<Look>; sky?: object; spark?: boolean } = {}): Page => {
  const ink = m.ink, top: V3 = [-330, 703, -1500];
  ink.begin(eye, { ...lookN({ at: top, reach: 160 * on + 0.01, colour: [1.3, 0.92, 0.5] }), ...o.look }, 3);
  ink.things(big(m), { glow: PALE, glowK: on });
  keeper ??= ink.thing(pack([person(7, 0, 'stand')]));
  if (o.who) ink.things([[keeper as never, pose(...o.who, 0.6, 0, 0, 7)]]);
  ink.sea({ uSeaC: [hue('#02040a'), hue('#0a1426'), hue('#1d3350'), hue('#cfe0e0')], uSeaK: [0, 0.5, 0.6, 0.3], uGlint: PALE, uWave: [[0.3, 0.95, 160, 14], [-0.6, 0.8, 60, 5], [0.9, 0.42, 20, 1]], uWaveM: [1, 0.7, 0, 0], uHill: [0, 0, 1, 0], uHillD: [0, 1, 1, 0] });
  ink.sky({ ...skyN, ...o.sky });
  st.clear();
  if (on > 0) st.halo(top, 34 * on, PALE, 1, 10);
  if (o.spark) st.halo([-250, 6, -1180], 7, EMBER, 1, 3);
  ink.light(st.data, st.corners, { halo: true });
  return { ink: INK, pen: 1.8 };
};

export const BOARDS: Record<string, (m: Trailer) => Page> = {
  // A: the beam goes round; each pass shows more.
  A1: (m) => m.night.draw(2.2), A2: (m) => m.night.draw(4.0), A3: (m) => m.night.draw(7.9), A4: (m) => m.night.draw(11.9), A5: (m) => m.night.draw(14), A6: (m) => m.storm.draw(20.6),
  // B: a dead calm; two skies; the stars in the water go out first.
  B1: (m) => calm(m, { eye: [6, 3.5, 34], at: [-14, 6, -40], fov: 52 }, still, {}, { tower: false, lamp: 0 }),
  B2: (m) => calm(m, { eye: [9, 5, 46], at: [-40, 9, -160], fov: 58 }, still, {}),
  B3: (m) => calm(m, { eye: [2, 15, 20], at: [0, -1, -4], fov: 58 }, still, { uGlow: [0.1, 0.5, 0.6, 3], uGlowC: hue('#02040a') }),
  B4: (m) => calm(m, { eye: [9, 5, 46], at: [-40, 9, -160], fov: 58 }, still, { uStars: [0, 0, 0, 0], uSky: skyN.uSky.map((c) => mix3(c as never, INK, 0.6)) }),
  B5: (m) => calm(m, { eye: [9, 5, 46], at: [-40, 9, -160], fov: 58 }, still, { uStars: [0, 0, 0, 0], uSky: skyN.uSky.map((c) => mix3(c as never, INK, 0.85)) }, { lamp: 0 }),
  B6: (m) => m.storm.draw(26.9),
  // C: the keeper of the great lamp.
  C1: (m) => gallery(m, { eye: [-300, 706, -1420], at: [-330, 700, -1500], fov: 46 }, 1, { who: [-322, 684, -1478] }),
  C2: (m) => gallery(m, { eye: [-345, 745, -1545], at: [-290, 560, -1330], fov: 66, roll: -8 }, 1, { spark: true }),
  C3: (m) => gallery(m, { eye: [-120, 640, -1240], at: [-330, 660, -1500], fov: 52 }, 0.4, { sky: { uStorm: [0.8, 0.6, 0.4, 0.2], uStormC: [hue('#0a1022'), hue('#172243'), hue('#2a3a66')], uFlashC: hue('#f3f6ff') } }),
  C4: (m) => gallery(m, { eye: [-120, 640, -1240], at: [-330, 660, -1500], fov: 52 }, 0, { sky: { uStorm: [0.8, 0.6, 0.4, 0], uStormC: [hue('#0a1022'), hue('#172243'), hue('#2a3a66')], uFlashC: hue('#f3f6ff') } }),
  C5: (m) => gallery(m, { eye: [-240, 12, -1150], at: [-330, 330, -1500], fov: 70, roll: 6 }, 0, { spark: true }),
  C6: (m) => m.storm.draw(17.8),
};
