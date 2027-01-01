// The satellite network on the site must be the network from the project, giving the project's results.
import { readFileSync } from "node:fs";
import sharp from "sharp";
import { expect, test } from "vitest";
import expected from "./orbit-answers.json";
import { best, bitsIn, damage, labels, photos, score, side, undamaged, type Memory } from "../src/lib/orbit8";
import { results } from "../src/lib/results";

const weights = new Float32Array(new Uint8Array(readFileSync("public/try/orbit8.bin")).buffer);
const { data, info } = await sharp("public/try/photos.webp").ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const dots = Array.from({ length: photos }, (_, k) => {
  const out = new Uint8Array(side * side * 4);
  const left = Math.floor(k / 5) * side, top = (k % 5) * side;
  for (let y = 0; y < side; y += 1) out.set(data.subarray(((top + y) * info.width + left) * 4, ((top + y) * info.width + left + side) * 4), y * side * 4);
  return out;
});
const answers = (memory: Float32Array) => dots.map((photo) => best(score(memory, photo)));
const right = (memory: Float32Array) => answers(memory).filter((answer, k) => answer === labels[k]).length;
/** A repeatable stream of random numbers. */
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

test("undamaged, it scores every photo as ONNX Runtime does", () => {
  dots.forEach((photo, k) => score(weights, photo).forEach((value, i) => expect(Math.abs(value - expected[k]![i]!)).toBeLessThan(0.001)));
  expect(answers(weights)).toEqual(undamaged);
});

test("damaged, it lands where the project's own test did", () => {
  const average = (memory: Memory, chance: number) => {
    const runs = [1, 2, 3].map((seed) => damage(weights, memory, chance, seeded(seed)));
    const flips = runs.reduce((sum, run) => sum + run.flipped, 0) / runs.length;
    expect(flips / (bitsIn(memory) * chance)).toBeGreaterThan(0.85);
    expect(flips / (bitsIn(memory) * chance)).toBeLessThan(1.15);
    return runs.reduce((sum, run) => sum + right(run.weights), 0) / runs.length;
  };
  const published = (line: typeof results.orbit.full, chance: number) => line.find((p) => p.ber === chance)!.accuracy * 100;
  const clean = right(weights);
  expect(clean).toBe(94);
  // These 100 photos are a small sample, so allow the sample's own gap from the full test of 2,025.
  expect(Math.abs(average("compact", 1e-4) - published(results.orbit.compact, 1e-4))).toBeLessThan(4);
  expect(Math.abs(average("compact", 1e-3) - published(results.orbit.compact, 1e-3))).toBeLessThan(7);
  expect(Math.abs(average("full", 1e-4) - published(results.orbit.full, 1e-4))).toBeLessThan(3);
}, 120_000);
