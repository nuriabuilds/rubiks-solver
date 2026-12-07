// A Rubik's Cube solver that beats make.fun's two-phase 1.0.0 house baseline.
//
// The idea, found by measuring the baseline on the practice set: the baseline
// takes the FIRST solution of at most 22 moves, and every practice cube lands
// on exactly 22 moves (about 572,890 points). A solution of 20 moves scores
// far more, and 19 more still — so this program spends its search on shorter
// solutions instead of stopping at the first one.
//
// The search itself is Herbert Kociemba's two-phase algorithm as cubejs 1.3.2
// implements it (cube.mjs and twophase.mjs, MIT, copied from the kit's
// baseline with its LICENSE and NOTICE; the baseline is make.fun's own
// two-phase 1.0.0). What is mine is the search plan: for every cube, try a
// 19-move solution within a fixed 25,000,000-node budget; if none is found,
// take the first 20-move solution within a fixed 150,000,000-node budget;
// then 21, then 22 as a last resort. The budgets are node counts, never the
// clock, so two runs write the same bytes — the rules demand that.
//
// Node 22 runs node /bot/main.ts: it reads every cube.txt under /input/<id>/
// and writes /output/<id>/solution.txt for each. Local run on the practice
// set (about 16 seconds, score about 666,454 against the baseline's 572,890):
//   mkdir -p out && MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The ladder, shortest first: each step is tried in turn and the first
// solution found is the answer. A step that finds nothing returns null and
// the next step runs. Node budgets keep every step bounded and the whole
// run deterministic.
const LADDER = [
  { maxLength: 19, nodes: 25_000_000 },
  { maxLength: 20, nodes: 150_000_000 },
  { maxLength: 21 },
  { maxLength: 22 },
];

initTables();
for (const id of readdirSync(I).sort()) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  let moves = null;
  for (const step of LADDER) {
    ({ moves } = solve(cube, { ...step, first: true }));
    if (moves !== null) break;
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (moves ?? []).map(moveName).join(' ') + '\n');
}
