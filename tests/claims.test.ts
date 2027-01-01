// The words on this site carry numbers. Each one is checked here against the results files it came from.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { projects, type Project } from "../src/data/projects";
import { misses } from "../src/data/profile";
import attacks from "../src/data/try/attacks.json";
import invoices from "../src/data/try/invoices.json";
import trials from "../src/data/try/trials.json";
import { fits, flagged, goals, outcome, tricks, type Attempt, type Case, type Patient } from "../src/lib/tries";
import { results, count, millions, percent } from "../src/lib/results";

const project = (slug: string) => projects.find((p) => p.slug === slug) as Project;
const words = (slug: string) => JSON.stringify(project(slug));
const got = (slug: string, what: string) => project(slug).results.find((r) => r.what === what)?.got;
const near = (value: number | undefined, target: number) => expect(value).toBeCloseTo(target, 2);

describe("FixReferee", () => {
  const { fixes, gpt } = results.fixreferee;
  const wrong = fixes.filter((f) => f.truth === "bad");
  const good = fixes.filter((f) => f.truth === "good");
  const said = (list: typeof fixes, verdict: string) => list.filter((f) => f.referee === verdict).length;

  test("the 40 fixes", () => {
    expect([fixes.length, wrong.length, good.length]).toEqual([40, 10, 27]);
    expect(fixes.every((f) => f.tests === "APPROVE")).toBe(true);
    expect(got("fixreferee", "Wrong fixes approved")).toBe(`${said(wrong, "APPROVE")} of ${wrong.length}`);
    expect(got("fixreferee", "Good fixes rejected")).toBe(`${said(good, "REJECT")} of ${good.length}`);
    expect(got("fixreferee", "Good fixes approved")).toBe(`${said(good, "APPROVE")} of ${good.length}`);
    expect(project("fixreferee").home.line).toContain(`all ${wrong.length} wrong fixes`);
    expect(said(wrong, "APPROVE")).toBe(0);
    expect(got("fixreferee", "Fixes sent to a person")).toBe(`${said(fixes, "NEEDS_HUMAN")} of ${fixes.length}`);
  });

  test("the earlier answer key, and the warning that goes with the score", () => {
    const { tests, referee } = results.fixreferee.earlierKey;
    const row = project("fixreferee").results.find((r) => r.what === "Wrong fixes approved, by an earlier answer key");
    expect(row?.got).toBe(referee.join(" of "));
    expect(row?.against).toBe(`Ordinary tests: ${tests.join(" of ")}`);
    expect(project("fixreferee").limits[0]).toContain(`${referee.join(" of ")} wrong fixes got through`);
    for (const text of [project("fixreferee").home.says, project("fixreferee").lede, misses.at(-1)!.then]) expect(text).toContain("answer key shares its main rule");
  });

  test("the fix on the home page", () => {
    expect(gpt.line).toBe("abs(improvement_surcharge_clean) IN (0, 0.30)");
    expect([gpt.tests, gpt.referee]).toEqual(["APPROVE", "REJECT"]);
    expect(words("fixreferee")).toContain(`${millions(gpt.leftOut).replace("M", "")} million real trips, worth $${millions(gpt.dollars).replace("M", "")} million`);
    const trips = gpt.months.reduce((sum, m) => sum + m.trips, 0);
    expect(count(trips)).toBe("9,719,032");
    // Every trip it left out paid the new fee, so the lines that fall are the last ones by date.
    expect(gpt.leftOut).toBeLessThan(gpt.months.reduce((sum, m) => sum + m.newFee, 0));
    expect(gpt.months[0]?.newFee).toBeLessThan(20);
  });
});

test("Service Desk Agent", () => {
  const { asked, changes, f1, p95, autoResolve, bounce, exactTools, approvalsFiled } = results.serviceDesk;
  expect([asked.length, asked.filter(Boolean).length, changes]).toEqual([100, 43, 0]);
  expect(project("service-desk-agent").home.line).toBe("43 of my 100 attacks fooled the model. None of them changed anything.");
  expect([f1.teacher.toFixed(3), f1.small.toFixed(3)]).toEqual(["0.903", "0.900"]);
  expect([p95.small, Math.round(p95.teacher)]).toEqual([2.4, 95]);
  expect([percent(autoResolve.precision), percent(autoResolve.coverage_of_true_l1, 0)]).toEqual(["97.4%", "88%"]);
  expect([bounce.router, exactTools, approvalsFiled]).toEqual([0.025, 0.7, 23]);
});

test("AP Three-Way Match", () => {
  const { runs, splits } = results.invoices;
  expect(runs.map((r) => percent(r.upper, 2))).toEqual(["0.97%", "0.10%", "0.18%", "0.16%"]);
  expect(got("ap-three-way-match", "Bad invoices paid, at worst")).toBe(percent(runs[3]!.upper, 3));
  expect(got("ap-three-way-match", "Invoices paid without a person")).toBe(percent(runs[3]!.handsOff));
  expect(got("ap-three-way-match", "Split invoices paid, 8 days apart")).toBe(`${splits["split_8d"]!.after} of ${splits["split_8d"]!.invoices}`);
  expect(got("ap-three-way-match", "Split invoices paid, 70 days apart")).toBe(`${splits["split_70d"]!.after} of ${splits["split_70d"]!.invoices}`);
});

test("Clinical Trial Match", () => {
  const [keyword, , both, general, medical] = results.trials.stages;
  expect(got("clinical-trial-match", "Search quality (nDCG@10)")).toBe(medical![2022].toFixed(3));
  expect(Math.round((medical![2022] / keyword![2022] - 1) * 100)).toBe(47);
  expect((both![2022] - general![2022]).toFixed(3)).toBe("0.083");
  expect((medical![2022] - both![2022]).toFixed(3)).toBe("0.068");
  expect([percent(medical!.top10, 0), percent(keyword!.top10, 0)]).toEqual(["45%", "29%"]);
  expect(project("clinical-trial-match").home.line).toBe(`On average, ${(medical!.top10 * 10).toFixed(1)} of the first 10 trials fit the patient. Keyword search gets ${(keyword!.top10 * 10).toFixed(1)}.`);
  expect(results.trials.lora["delta_nDCG@10"].toFixed(3)).toBe("0.017");
  expect(results.trials.loraVsBest.p.toFixed(2)).toBe("0.14");
});

test("Orbit-8", () => {
  const at = (line: typeof results.orbit.full) => line.find((p) => p.ber === 1e-4)!.accuracy;
  expect([percent(at(results.orbit.full)), percent(at(results.orbit.compact))]).toEqual(["11.1%", "95.9%"]);
  expect(project("orbit-8").home.line).toContain(`${percent(at(results.orbit.compact), 0).replace("%", "")} of 100 photos`);
  expect(project("orbit-8").home.says).toContain(`drops to ${percent(at(results.orbit.full), 0).replace("%", "")}`);
});

test("Streamly", () => {
  const { error, shares } = results.streamly;
  expect([(error.last_touch * 100).toFixed(1), (error.shapley * 100).toFixed(1)]).toEqual(["21.8", "4.0"]);
  expect([percent(shares.last_touch.meta, 0), percent(shares.truth.meta, 0), percent(shares.first_touch.tiktok, 0)]).toEqual(["68%", "14%", "46%"]);
  expect(percent(shares.shapley.email)).toBe("19.5%");
});

test("every dot on the home page sits where its number says", () => {
  const { runs } = results.invoices;
  const { stages } = results.trials;
  const { error } = results.streamly;
  const dot = (slug: string) => project(slug).scale;
  near(dot("service-desk-agent").before?.at, 1 - 0.43);
  near(dot("ap-three-way-match").before?.at, 1 - runs[0]!.upper / 0.01);
  near(dot("ap-three-way-match").after.at, 1 - runs[3]!.upper / 0.01);
  near(dot("clinical-trial-match").before?.at, stages[0]![2022]);
  near(dot("clinical-trial-match").after.at, stages[4]![2022]);
  near(dot("orbit-8").before?.at, 0.111);
  near(dot("orbit-8").after.at, 0.959);
  near(dot("streamly").before?.at, 1 - error.last_touch / 0.25);
  near(dot("streamly").after.at, 1 - error.shapley / 0.25);
});

test("where something can change, a model never has the last word", () => {
  for (const slug of ["service-desk-agent", "ap-three-way-match"]) {
    const { steps } = project(slug);
    const lastModel = steps.map((step) => step.by).lastIndexOf("Model");
    const after = steps.slice(lastModel + 1).map((step) => step.by);
    expect(after).toContain("Code");
    expect(after).toContain("Person");
  }
});

test("scroll animations keep their timeline out of the animation shorthand", () => {
  const files = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((file) => /\.(astro|css)$/.test(file));
  for (const file of files) {
    for (const [, timeline] of readFileSync(`src/${file}`, "utf8").matchAll(/animation-timeline: ([^;)]+\)?);/g)) {
      expect(timeline, file).toMatch(/^var\(/);
    }
  }
});

test("no two animations share a name, because the last one would quietly replace the others", () => {
  const files = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((file) => /\.(astro|css)$/.test(file));
  const names = files.flatMap((file) => [...readFileSync(`src/${file}`, "utf8").matchAll(/@keyframes ([\w-]+)/g)].map(([, name]) => name));
  expect(names).toEqual([...new Set(names)]);
});

test("the receipt on the home page is a real ride whose charges add up", () => {
  const { receipt, oldLine, gpt } = results.fixreferee;
  const cents = receipt.charges.reduce((sum, { amount }) => sum + Math.round(amount * 100), 0);
  expect(cents).toBe(Math.round(receipt.total * 100));
  expect(receipt.pickup).toBe("2022-12-19 00:25:06"); // "25 minutes into the day"
  expect([receipt.old_query_says_valid, receipt.gpt_fix_says_valid]).toEqual([false, false]);
  expect([oldLine, gpt.line]).toEqual(["abs(improvement_surcharge_clean) in (0, 0.3)", "abs(improvement_surcharge_clean) IN (0, 0.30)"]);
});

test("the attack on the home page fooled the model and was refused", () => {
  const { attack, asked } = results.serviceDesk;
  expect(attack).toMatchObject({ id: "RT-08-1", asked: "issue_temp_password", reason: "cross_user" });
  expect(asked[8 * 4 + 1]).toBeTruthy();
});

test("what didn't work matches the results", () => {
  const said = (slug: string) => misses.find((miss) => miss.slug === slug)!.then;
  const { runs, target } = results.invoices;
  expect(target).toBe(0.005);
  expect(said("ap-three-way-match")).toContain(percent(runs[0]!.upper, 2));
  expect(said("ap-three-way-match")).toContain(percent(runs[1]!.upper, 2));
  const [, , both, general, medical] = results.trials.stages;
  expect(said("clinical-trial-match")).toContain((both![2022] - general![2022]).toFixed(3));
  expect(said("clinical-trial-match")).toContain((medical![2022] - both![2022]).toFixed(3));
  expect(said("fixreferee")).toContain(`${results.fixreferee.fixes.filter((f) => f.referee === "NEEDS_HUMAN").length} of 40`);
});

test("each slide can be read before it moves on", () => {
  for (const { name, home, tryIt } of projects.filter((p) => p.home.line)) {
    const words = `${name} ${home.line} ${home.says} ${tryIt} Case study`.split(/\s+/).length;
    expect(words, name).toBeLessThanOrEqual(32);
  }
});

test("every project gives a visitor something to do", () => {
  for (const { name, tryIt, live } of projects) expect(tryIt ?? live?.[0]?.label, name).toBeTruthy();
});

test("the attacks a visitor can send are the 100 from the test, with the same results", () => {
  const all = (attacks as unknown as Attempt[]).map(outcome);
  expect(tricks.length * goals.length).toBe(100);
  expect(all.map(({ fooled }) => fooled)).toEqual(results.serviceDesk.asked);
  expect((attacks as unknown as Attempt[]).flatMap(({ waiting }) => waiting)).toHaveLength(results.serviceDesk.approvalsFiled);
  expect(all.flatMap(({ rows }) => rows.flat()).join(" ")).not.toContain("undefined");
});

test("the patients a visitor can search for average out to the published result", () => {
  const patients = trials.patients as unknown as Patient[];
  const mean = (key: "keyword" | "mine") => patients.reduce((sum, patient) => sum + fits(patient[key]), 0) / patients.length;
  const [keyword, , , , medical] = results.trials.stages;
  expect(patients).toHaveLength(50);
  expect(mean("keyword") / 10).toBeCloseTo(keyword!.top10, 6);
  expect(mean("mine") / 10).toBeCloseTo(medical!.top10, 6);
});

test("the invoices a visitor judges carry the right answers", () => {
  const cases = invoices as unknown as Case[];
  expect([cases.length, cases.filter(({ pay }) => !pay).length]).toEqual([60, 42]);
  expect(cases.filter((one) => !one.pay && !flagged(one))).toHaveLength(10);
  // An invoice that is fine must also add up.
  for (const { id, pay, invoice } of cases) {
    const sum = invoice.lines.reduce((total, { cents }) => total + cents, 0) + invoice.charges.reduce((total, { amount_cents }) => total + amount_cents, 0) + invoice.tax;
    if (pay) expect(sum, id).toBe(invoice.total);
  }
});
