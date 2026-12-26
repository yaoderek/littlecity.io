// The Monument (Empire only; Stage 4, chapter 5; pieces owner): a marble column on a stepped plinth, a gilt
// lantern on its top whose flame burns by itself after dark (the lights went out; this one never does; Home 40: a
// figure held it up before, and the Empire has no statues). One square; about as tall as a two-storey house,
// shorter than the Flag.
//
// Built standing on the origin (the centre of the cell's floor). Not a generator file: monument.gen.ts places it.

import { compose, rotationZ, translation } from '@/core/mat4';
import { PATTERN, type MeshBuilder } from '@/gen/mesh';
import { stick } from '@/parts/actors/boats/hull';
import { PALETTE } from '@/style/palette';

/** Heights: the plinth's three steps, the die, the column, its capital: where the lantern stands. */
export const MONUMENT = { step: 0.07, die: 0.34, shaft: 0.92, top: 1.66 } as const;

export function drawMonument(b: MeshBuilder, wobble = 0.5): void {
  const { step, die, shaft } = MONUMENT;
  // The stepped plinth.
  b.with({ color: PALETTE.stoneShade, pattern: PATTERN.marble, ink: 'plinth' }, () => {
    [0.88, 0.72, 0.56].forEach((w, i) => b.boxAt([0, i * step, 0], [w, step, w], { skip: ['bottom'], bevelTop: true }));
  });
  // The die: a base moulding, the block, its cornice.
  const y0 = 3 * step;
  b.with({ color: PALETTE.marble, pattern: PATTERN.marble, ink: 'die' }, () => {
    b.boxAt([0, y0, 0], [0.46, 0.04, 0.46], { skip: ['bottom'] });
    b.boxAt([0, y0 + 0.04, 0], [0.4, die - 0.08, 0.4], { skip: ['bottom'] });
    b.boxAt([0, y0 + die - 0.04, 0], [0.47, 0.04, 0.47], { skip: ['bottom'], bevelTop: true });
  });
  // A sunk panel on each face of the die.
  b.with({ color: PALETTE.stoneShade, pattern: PATTERN.none, ink: 'panels' }, () => {
    const h0 = y0 + 0.09, h1 = y0 + die - 0.09, w = 0.13, f = 0.201;
    b.quad([-w, h0, f], [w, h0, f], [w, h1, f], [-w, h1, f]);
    b.quad([w, h0, -f], [-w, h0, -f], [-w, h1, -f], [w, h1, -f]);
    b.quad([f, h0, w], [f, h0, -w], [f, h1, -w], [f, h1, w]);
    b.quad([-f, h0, -w], [-f, h0, w], [-f, h1, w], [-f, h1, -w]);
  });
  // The column: a moulded base, a fluted shaft narrowing as it rises, a round capital under a square abacus.
  const c0 = y0 + die;
  b.with({ color: PALETTE.marble, pattern: PATTERN.marble, ink: 'column' }, () => {
    b.at(translation(0, c0, 0), () => {
      b.lathe([[0.135, 0], [0.135, 0.025], [0.115, 0.045], [0.1, 0.05]], { segments: 14 });
      b.lathe([[0.1, 0.05], [0.096, 0.05 + shaft * 0.35], [0.084, 0.05 + shaft]], { segments: 16 });
      b.lathe([[0.084, 0.05 + shaft], [0.096, 0.05 + shaft + 0.02], [0.125, 0.05 + shaft + 0.05]], { segments: 14 });
    });
    b.boxAt([0, c0 + shaft + 0.1, 0], [0.29, 0.045, 0.29], { bevelTop: true });
  });
  // Flutes: thin shade lines up the shaft.
  b.with({ color: PALETTE.stoneShade, pattern: PATTERN.none, ink: 'flutes' }, () => {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r0 = 0.1, r1 = 0.085;
      stick(b, [Math.cos(a) * r0, c0 + 0.08, Math.sin(a) * r0], [Math.cos(a) * r1, c0 + shaft + 0.02, Math.sin(a) * r1], 0.008, 0.004);
    }
  });
  // The lantern: a marble foot, a gilt floor, eight slim bars round a tall flame, a domed roof with a ball on it.
  const gilt = '#d9a640';
  b.at(translation(0, c0 + shaft + 0.145, 0), () => {
    b.with({ color: PALETTE.marble, pattern: PATTERN.marble, ink: 'lantern-foot' }, () => b.lathe([[0.1, 0], [0.1, 0.03], [0.062, 0.055], [0.062, 0.085], [0.12, 0.115]], { segments: 12 }));
    b.with({ color: gilt, pattern: PATTERN.metal, ink: 'lantern' }, () => {
      b.lathe([[0.135, 0.112], [0.145, 0.125], [0.135, 0.145], [0, 0.146]], { segments: 16 });
      for (let i = 0; i < 8; i++) {
        const a = ((i + 0.5) / 8) * Math.PI * 2, x = Math.cos(a) * 0.112, z = Math.sin(a) * 0.112;
        stick(b, [x, 0.14, z], [x, 0.37, z], 0.012);
      }
      b.lathe([[0.112, 0.362], [0.155, 0.37], [0.15, 0.39], [0.125, 0.42], [0.08, 0.465], [0.026, 0.49], [0.018, 0.515]], { segments: 16, capBottom: true });
      b.at(translation(0, 0.535, 0), () => b.lathe([[0, -0.028], [0.024, -0.016], [0.028, 0.004], [0.016, 0.026], [0, 0.034]], { segments: 10 }));
    });
    b.at(compose(translation(0, 0.146, 0), rotationZ((wobble - 0.5) * 0.12)), () => {
      b.with({ color: gilt, pattern: PATTERN.metal, ink: 'lamp' }, () => b.lathe([[0.03, 0], [0.018, 0.02], [0.058, 0.05], [0.052, 0.06]], { segments: 10 }));
      b.with({ color: PALETTE.yellow, pattern: PATTERN.glow, ink: 'flame' }, () => b.lathe([[0.034, 0.045], [0.05, 0.085], [0.034, 0.135], [0, 0.195]], { segments: 10, capBottom: true }));
    });
  });
}
