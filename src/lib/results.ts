import raw from "../data/results.json";

export type Verdict = "APPROVE" | "REJECT" | "NEEDS_HUMAN";
export type Truth = "good" | "bad" | "unknown";
export interface Fix {
  change: string;
  model: string;
  truth: Truth;
  tests: Verdict;
  referee: Verdict;
}

export const results = {
  ...raw,
  fixreferee: { ...raw.fixreferee, fixes: raw.fixreferee.fixes as Fix[] },
};

type Repo = keyof typeof raw.commits;

/** A link to the exact file a figure was drawn from, at the commit it was read. */
export const source = (repo: string, path: string) =>
  `https://github.com/saadhvik/${repo}/blob/${raw.commits[repo as Repo]}/${path}`;

export const percent = (share: number, digits = 1) => `${(share * 100).toFixed(digits)}%`;
export const count = (value: number) => value.toLocaleString("en-US");
export const millions = (value: number, digits = 1) => `${(value / 1e6).toFixed(digits)}M`;
