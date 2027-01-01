// Runs Orbit-8 in the browser: the trained network from the project, one photo at a time, with no server.
// It only knows the few operations this network uses. tests/orbit8.test.ts checks it against ONNX Runtime.
import plan from "../data/try/orbit.json";

/** Where a weight sits in the big list of numbers, then its shape. */
type Spot = number[];
interface Step { does: string; from: string[]; to: string; weight?: Spot; bias?: Spot; stride?: number; pad?: number; groups?: number }
/** `deep` layers of `tall` by `wide` numbers. */
interface Grid { deep: number; tall: number; wide: number; is: Float32Array }

const steps = plan.steps as Step[];
export const photos = plan.labels.length;
export const side = 64;
/** The weights that sit in memory and can be hit: every convolution and dense layer, as in the project's own test. */
const exposed = steps.flatMap((step) => (step.weight ? [step.weight] : []));
const sizeOf = ([, ...shape]: Spot) => shape.reduce((a, b) => a * b, 1);
const exposedNumbers = exposed.reduce((sum, spot) => sum + sizeOf(spot), 0);

export type Memory = "compact" | "full";
/** How many bits the weights take up, 8 or 32 for each number. */
export const bitsIn = (memory: Memory) => exposedNumbers * (memory === "compact" ? 8 : 32);

/** Visits each bit that flips. Every bit has the same chance, and none affects another. */
function strike(bits: number, chance: number, random: () => number, hit: (bit: number) => void) {
  let count = 0;
  for (let bit = -1; ; count += 1) {
    bit += 1 + Math.floor(Math.log(1 - random()) / Math.log(1 - chance));
    if (bit >= bits) return count;
    hit(bit);
  }
}

/**
 * Flips bits in a copy of the weights. "full" stores each weight as a 32-bit number. "compact" stores it as one of
 * 256 steps, sized for each output channel. That is the whole difference between the two.
 */
export function damage(weights: Float32Array, memory: Memory, chance: number, random: () => number = Math.random) {
  const hurt = weights.slice();
  let flipped = 0;
  for (const spot of exposed) {
    const [at, channels] = spot as [number, number];
    const size = sizeOf(spot);
    if (memory === "full") {
      const raw = new Uint32Array(hurt.buffer, at * 4, size);
      flipped += strike(size * 32, chance, random, (bit) => (raw[bit >> 5]! ^= 1 << (bit & 31)));
      continue;
    }
    const each = size / channels;
    const scales = new Float32Array(channels);
    const codes = new Int8Array(size);
    for (let c = 0; c < channels; c += 1) {
      let most = 0;
      for (let i = 0; i < each; i += 1) most = Math.max(most, Math.abs(weights[at + c * each + i]!));
      scales[c] = most / 127 || 1;
      for (let i = 0; i < each; i += 1) codes[c * each + i] = Math.round(weights[at + c * each + i]! / scales[c]!);
    }
    flipped += strike(size * 8, chance, random, (bit) => (codes[bit >> 3]! ^= 1 << (bit & 7)));
    for (let i = 0; i < size; i += 1) hurt[at + i] = codes[i]! * scales[(i / each) | 0]!;
  }
  return { weights: hurt, flipped };
}

function conv(x: Grid, step: Step, w: Float32Array): Grid {
  const [at, deep, , k] = step.weight as [number, number, number, number, number];
  const [biasAt] = step.bias!;
  const { stride = 1, pad = 0, groups = 1 } = step;
  const tall = Math.floor((x.tall + 2 * pad - k) / stride) + 1;
  const wide = Math.floor((x.wide + 2 * pad - k) / stride) + 1;
  const out = new Float32Array(deep * tall * wide);
  const inEach = x.deep / groups, outEach = deep / groups;
  for (let o = 0; o < deep; o += 1) {
    const base = o * tall * wide;
    out.fill(w[biasAt! + o]!, base, base + tall * wide);
    const first = Math.floor(o / outEach) * inEach;
    for (let i = 0; i < inEach; i += 1) {
      const from = (first + i) * x.tall * x.wide;
      for (let ky = 0; ky < k; ky += 1) {
        for (let kx = 0; kx < k; kx += 1) {
          const weight = w[at + ((o * inEach + i) * k + ky) * k + kx]!;
          // Only the places where this part of the window lands on the picture.
          const x0 = Math.max(0, Math.ceil((pad - kx) / stride)), x1 = Math.min(wide, Math.floor((x.wide - 1 + pad - kx) / stride) + 1);
          for (let y = 0; y < tall; y += 1) {
            const sy = y * stride - pad + ky;
            if (sy < 0 || sy >= x.tall) continue;
            let here = from + sy * x.wide + x0 * stride - pad + kx;
            for (let there = base + y * wide + x0, end = base + y * wide + x1; there < end; there += 1, here += stride) out[there]! += weight * x.is[here]!;
          }
        }
      }
    }
  }
  return { deep, tall, wide, is: out };
}

function dense(x: Grid, step: Step, w: Float32Array): Grid {
  const [at, deep, across] = step.weight as [number, number, number];
  const out = new Float32Array(deep);
  for (let o = 0; o < deep; o += 1) {
    let sum = w[step.bias![0]! + o]!;
    for (let i = 0; i < across; i += 1) sum += w[at + o * across + i]! * x.is[i]!;
    out[o] = sum;
  }
  return { deep, tall: 1, wide: 1, is: out };
}

const each = (x: Grid, change: (v: number) => number): Grid => ({ ...x, is: x.is.map(change) });
/** Two grids, number by number. One of them may be a single number for each layer. */
function pair(a: Grid, b: Grid, join: (p: number, q: number) => number): Grid {
  const [small, big] = a.is.length < b.is.length ? [a, b] : [b, a];
  const per = big.is.length / small.is.length;
  return { ...big, is: big.is.map((v, i) => join(v, small.is[(i / per) | 0]!)) };
}
function mean(x: Grid): Grid {
  const area = x.tall * x.wide;
  const out = new Float32Array(x.deep);
  for (let d = 0; d < x.deep; d += 1) {
    let sum = 0;
    for (let i = d * area; i < (d + 1) * area; i += 1) sum += x.is[i]!;
    out[d] = sum / area;
  }
  return { deep: x.deep, tall: 1, wide: 1, is: out };
}

/** The ten scores for one photo, given its red, green and blue values from 0 to 255 in rows of `side`, four per dot. */
export function score(weights: Float32Array, dots: ArrayLike<number>): Float32Array {
  const area = side * side;
  const start = new Float32Array(3 * area);
  for (let c = 0; c < 3; c += 1) for (let i = 0; i < area; i += 1) start[c * area + i] = (dots[i * 4 + c]! / 255 - plan.mean[c]!) / plan.std[c]!;
  const grids = new Map<string, Grid>([[plan.input, { deep: 3, tall: side, wide: side, is: start }]]);
  for (const step of steps) {
    const [a, b] = step.from.map((name) => grids.get(name)!) as [Grid, Grid];
    const done = {
      conv: () => conv(a, step, weights),
      gemm: () => dense(a, step, weights),
      relu: () => each(a, (v) => (v > 0 ? v : 0)),
      hardswish: () => each(a, (v) => (v * Math.min(6, Math.max(0, v + 3))) / 6),
      hardsigmoid: () => each(a, (v) => Math.min(1, Math.max(0, v / 6 + 0.5))),
      mean: () => mean(a),
      mul: () => pair(a, b, (p, q) => p * q),
      add: () => pair(a, b, (p, q) => p + q),
      same: () => a,
    }[step.does]!();
    grids.set(step.to, done);
  }
  return grids.get(plan.output)!.is;
}

/** Which class scored highest. A network full of broken numbers falls back to the first class. */
export const best = (scores: Float32Array) => scores.reduce((top, v, i) => (v > scores[top]! || Number.isNaN(scores[top]!) ? i : top), 0);

const names = ["Annual crops", "Forest", "Wild plants", "Highway", "Industrial", "Pasture", "Permanent crops", "Homes", "River", "Sea or lake"];
export const nameOf = (label: number) => names[label]!;
export const { labels, undamaged } = plan;
