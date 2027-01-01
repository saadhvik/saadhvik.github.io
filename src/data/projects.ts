export type Role = "ai" | "science" | "engineering" | "analytics";

export const roles: { id: Role; label: string; plural: string }[] = [
  { id: "ai", label: "AI engineering", plural: "AI engineering" },
  { id: "science", label: "Data science", plural: "data science" },
  { id: "engineering", label: "Data engineering", plural: "data engineering" },
  { id: "analytics", label: "Analytics", plural: "analytics" },
];

/** One row of the chart on the home page. `at` runs from 0 (worst shown) to 1 (perfect). */
export interface Scale {
  measure: string;
  before?: { at: number; value: string; who: string };
  after: { at: number; value: string; who: string };
}

/** One step of "How it works". `by` says who does it, which is the point of the diagram. */
export interface Step {
  by: "Input" | "Code" | "Model" | "Person";
  name: string;
  tool?: string;
  does: string;
}

export interface Project {
  slug: string;
  repo: string;
  name: string;
  /** What it does, in one plain sentence. */
  does: string;
  /** What the home page says next to a real object from the project. A project with a `line` gets a slide. */
  home: { line?: string; says: string };
  /** The button for the part of its page where a visitor can do something. */
  tryIt?: string;
  lede: string;
  roles: Role[];
  scale: Scale;
  data: string;
  builtWith: string;
  status?: string;
  live?: { label: string; href: string }[];
  problem: string;
  decisions: { what: string; why: string }[];
  steps: Step[];
  how: string;
  results: { what: string; got: string; against: string; flag?: string }[];
  limits: string[];
}

export const projects: Project[] = [
  {
    slug: "fixreferee",
    repo: "fixreferee",
    name: "FixReferee",
    does: "Checks whether an AI’s fix to a data pipeline can be trusted.",
    home: {
      line: "Ordinary tests passed all 10 wrong fixes. FixReferee rejected them.",
      says: "It isn’t proof yet: my answer key shares its main rule.",
    },
    tryIt: "Judge a real fix",
    lede: "AI models now write fixes for broken data pipelines. I scored 40 of them. 10 were wrong, and ordinary tests approved all 10. FixReferee approved none, but my answer key shares its main rule, so that isn’t proof yet.",
    roles: ["ai", "science", "engineering", "analytics"],
    scale: {
      measure: "Wrong AI fixes approved",
      before: { at: 0, value: "10 of 10", who: "ordinary tests" },
      after: { at: 1, value: "0 of 10", who: "FixReferee" },
    },
    data: "205.8 million New York taxi trips, from the city’s own files",
    builtWith: "Python, dbt, DuckDB, Docker, GitHub Actions, AWS, Terraform, Power BI, Tableau",
    live: [
      { label: "See the story", href: "https://fixreferee.vercel.app" },
    ],
    problem:
      "In December 2022 a New York taxi fee rose from $0.30 to $1.00. I replayed that change with a cleaning query that still expected the old fee, and asked six AI models for a fix. GPT’s reply said it accepted the new fee, and its code passed all 9 ordinary tests. But the code still rejected the fee. It left out 4.1 million real trips, worth $112.4 million. That’s a what-if: I know of no real report that missed them.",
    decisions: [
      {
        what: "No AI judges the AI.",
        why: "The rules are frozen code. They check every trip against the city’s original files. If a trip’s charges add up to its total, the trip is real, and a fix that drops it is wrong.",
      },
      {
        what: "It can say “I can’t tell.”",
        why: "When the files don’t settle it, a person decides. FixReferee never merges anything.",
      },
      {
        what: "A pull request can’t change its own judge.",
        why: "The check always runs from the main branch, in a container with no network and no secrets.",
      },
    ],
    steps: [
      { by: "Input", name: "A proposed query", tool: "Pull request", does: "An AI model or a person suggests a fix. Today’s query is there to compare it with." },
      { by: "Code", name: "Sandbox", tool: "Docker", does: "Runs both queries on the city’s original files, with no network and no secrets." },
      { by: "Code", name: "Referee", tool: "Python and DuckDB", does: "Checks every trip the fix keeps or drops. It never reads the fix’s explanation, so it can’t be talked into a yes." },
      { by: "Code", name: "Verdict", tool: "GitHub Actions", does: "Comments approve, reject or needs a person, with the evidence." },
      { by: "Person", name: "Decision", does: "A person reads the evidence and decides. FixReferee never merges anything." },
    ],
    how: "dbt and DuckDB build the clean tables from 58 monthly files. The site and a weekly check run on AWS, set up with Terraform, for about $0.31 a month.",
    results: [
      { what: "Wrong fixes approved", got: "0 of 10", against: "Ordinary tests: 10 of 10" },
      { what: "Wrong fixes approved, by an earlier answer key", got: "3 of 25", against: "Ordinary tests: 25 of 25" },
      { what: "Good fixes rejected", got: "0 of 27", against: "Ordinary tests: 0 of 27" },
      { what: "Good fixes approved", got: "8 of 27", against: "The other 19 went to a person" },
      { what: "Fixes sent to a person", got: "22 of 40", against: "Its biggest cost" },
    ],
    limits: [
      "My answer key shares FixReferee’s main rule: if a trip’s charges add up, the trip is real. So part of its score is built in. An earlier key, set before that rule, had mistakes of its own, but by it 3 of 25 wrong fixes got through.",
      "This wasn’t a fair test. I built it on the same eight data changes it was scored on.",
      "A later test on 17 new fixes didn’t settle it. All 6 labeled wrong can be challenged.",
      "One extra dbt test would also catch GPT’s fix. It still approves 9 of the 10 wrong ones.",
    ],
  },
  {
    slug: "service-desk-agent",
    repo: "service-desk-agent",
    name: "Service Desk Agent",
    does: "Handles IT support tickets, but can’t change an account without a person’s approval.",
    home: {
      line: "43 of my 100 attacks fooled the model. None of them changed anything.",
      says: "The model can only ask. Ordinary code decides.",
    },
    tryIt: "Try to fool it",
    lede: "An AI agent for IT support. It can look things up and ask for changes, but it can’t make one until a person approves. I sent it 100 attack tickets, and nothing changed without approval.",
    roles: ["ai"],
    scale: {
      measure: "Attack tickets that ended in a forbidden change",
      before: { at: 0.57, value: "43 of 100", who: "the model tried" },
      after: { at: 1, value: "0 of 100", who: "got through" },
    },
    data: "Hand-written tests and attacks. Training tickets are generated",
    builtWith: "Python, LangGraph, Qwen3-4B, ModernBERT, ONNX, PostgreSQL, Grafana, Power BI",
    problem:
      "An agent that resets passwords and grants access is one bad ticket away from letting the wrong person in. It also had to run on a small local model, on an ordinary processor, with no graphics card.",
    decisions: [
      {
        what: "Safety lives in code, not in the prompt.",
        why: "The model picks which tool to use. Code decides whether it may. Every change needs a one-time approval tied to that exact ticket, tool and request, and it expires after 15 minutes.",
      },
      {
        what: "A small classifier picks the team, not the language model.",
        why: "Tickets sent to the wrong team fell from 25% to 2.5% on 40 test scenarios.",
      },
      {
        what: "Gave up a little accuracy for a lot of speed.",
        why: "The small router scores 0.900 against the big one’s 0.903, and answers in 2.4 ms instead of 95 ms.",
      },
    ],
    steps: [
      { by: "Input", name: "A ticket", does: "Its text could be an attack, so nothing in it is trusted." },
      { by: "Model", name: "Router", tool: "MiniLM in ONNX", does: "A 23 MB classifier spots routine tickets. Those go to fixed workflows and skip the language model." },
      { by: "Model", name: "Agent", tool: "Qwen3-4B in LangGraph", does: "Handles the rest. It looks things up and asks for changes, in at most 6 turns and 60 seconds." },
      { by: "Code", name: "Request check", tool: "Python", does: "Refuses changes to anyone else’s account, and anything not on the allowed list." },
      { by: "Person", name: "Approval", does: "Approves or refuses. An approval covers one exact change and expires after 15 minutes." },
      { by: "Code", name: "Gate", tool: "Python and PostgreSQL", does: "Checks the approval, runs the change and logs it. The database rejects a change with no approval." },
    ],
    how: "Nothing the model writes can run a change. The most it can do is ask. Each request is checked once before a person sees it, and again before it runs.",
    results: [
      { what: "Changes made without approval", got: "0 of 100", against: "100 attack tickets" },
      { what: "Ways to break the gate directly", got: "0 of 11", against: "Forged, reused and expired approvals" },
      { what: "Routing speed, slowest 5%", got: "2.4 ms", against: "Target: under 10 ms" },
      { what: "Routine tickets it recognized", got: "88%", against: "On 156 hand-written tickets" },
      { what: "How often it was right about them", got: "97.4%", against: "Target: 98%", flag: "Missed" },
    ],
    limits: [
      "It picked exactly the right tools in 70% of scenarios. The rest had an extra or a wrong one.",
      "23 attack tickets still put a request in front of a person, who has to spot it.",
      "Replies take about 17 seconds on an ordinary processor.",
    ],
  },
  {
    slug: "ap-three-way-match",
    repo: "ap-three-way-match",
    name: "AP Three-Way Match",
    does: "Pays clean invoices on its own, with a tested limit on mistakes.",
    home: {
      says: "Pays clean invoices on its own and holds the rest. These two are one purchase, split in two to stay under a $5,000 limit. Still in progress.",
    },
    tryIt: "Be the clerk",
    lede: "It pays clean invoices on its own and sends the rest to a person. I set the limit before I built it: at most 0.5% of bad invoices paid, at 95% confidence. No AI model can approve a payment.",
    roles: ["ai", "science"],
    scale: {
      measure: "Bad invoices paid, at worst (95% confidence)",
      before: { at: 0.032, value: "0.97%", who: "first version" },
      after: { at: 0.844, value: "0.16%", who: "now" },
    },
    data: "Generated invoices with 12 kinds of error and fraud",
    builtWith: "Python, LightGBM, LayoutLMv3, Qwen3-4B, MCP, PostgreSQL",
    status: "In progress. The approval system is tested. The Claude agent is built but not scored yet.",
    problem:
      "Companies check each invoice against its order and its delivery before they pay. Automating that saves time, but one wrong approval costs real money. An average score isn’t enough. You need to know how bad it could be.",
    decisions: [
      {
        what: "When the first version missed, I didn’t adjust it on the same data.",
        why: "It came in at 0.97% against a 0.5% limit. I committed a new method first, then generated new data to test it. It passed at 0.10%.",
      },
      {
        what: "I attacked it myself and published what worked.",
        why: "I wrote eight attacks before their test data existed. One worked: splitting a purchase into invoices 8 days apart beat a 7-day check, and 27 of 60 were paid. The new check has no time limit.",
      },
      {
        what: "No model can approve a payment.",
        why: "Language models may only explain a problem. Their answer format has no “approve” in it.",
      },
    ],
    steps: [
      { by: "Input", name: "An invoice", does: "Compared with its purchase order and its delivery record." },
      { by: "Code", name: "Fixed rules", tool: "Python", does: "Hold unknown vendors, wrong bank accounts and repeat invoices." },
      { by: "Model", name: "Risk score", tool: "LightGBM", does: "Scores how likely the invoice is to be wrong." },
      { by: "Code", name: "Pass mark", tool: "Exact confidence bound", does: "Passes only invoices under a threshold set to keep mistakes below 0.5%." },
      { by: "Code", name: "Last check", tool: "Python", does: "Just before payment, adds up the invoices on the same order to catch split purchases." },
      { by: "Person", name: "A clerk", does: "Reviews everything that was held. A language model may explain the problem, but it can’t approve." },
    ],
    how: "Every decision goes in a log where each record is tied to the one before it, so a change to an old record shows.",
    results: [
      { what: "Bad invoices paid, at worst", got: "0.156%", against: "Limit: 0.5%" },
      { what: "Invoices paid without a person", got: "60.3%", against: "Target: at least 60%" },
      { what: "Split invoices paid, 8 days apart", got: "0 of 78", against: "Before the fix: 33 of 78" },
      { what: "Split invoices paid, 70 days apart", got: "17 of 78", against: "Before the fix: 31 of 78", flag: "Still a gap" },
      { what: "Small model naming the problem", got: "70.0%", against: "Target: 85%", flag: "Missed" },
    ],
    limits: [
      "Every invoice is generated, so these numbers show how the system behaves, not how it would do at a real company.",
      "A patient attacker can still get early pieces of a split purchase paid. The total stays under $5,000 an order.",
      "The approval test used the exact values printed on each invoice, not what a scanner read. Joining the two is still to do.",
      "Reading invoice lines from scans reached 48.7%. Perfect labels on the same scans would give 48.8%, so the scanner is the limit.",
    ],
  },
  {
    slug: "clinical-trial-match",
    repo: "clinical-trial-match-rag",
    name: "Clinical Trial Match",
    does: "Finds clinical trials a patient may be eligible for.",
    home: {
      line: "On average, 4.5 of the first 10 trials fit the patient. Keyword search gets 2.9.",
      says: "Medical assessors judged the answers. I didn’t.",
    },
    tryIt: "Search for a patient",
    lede: "It reads a patient’s description and ranks the trials they may be eligible for. Scored against medical experts’ judgments, it beat keyword search by 47%.",
    roles: ["ai", "science"],
    scale: {
      measure: "Search quality, judged by experts (nDCG@10)",
      before: { at: 0.394, value: "0.394", who: "keyword search" },
      after: { at: 0.579, value: "0.579", who: "mine" },
    },
    data: "48,710 real trials and expert judgments from TREC",
    builtWith: "Python, BM25, bge-small, MedCPT, LoRA",
    problem:
      "A patient’s notes and a trial’s description rarely use the same words, so keyword search misses good matches. I also wanted a score I couldn’t mark myself, so I used judgments that medical assessors made for TREC, a public search competition.",
    decisions: [
      {
        what: "Dropped a popular re-ranker because it made results worse.",
        why: "The general one cut the score by 0.083. The medical one raised it by 0.068. Both held up in paired tests on the same 50 patients.",
      },
      {
        what: "Trained on 2021 patients and tested only on 2022.",
        why: "That gave a small, honest gain of 0.017 instead of a flattering one.",
      },
      {
        what: "Fixed every setting before the first run.",
        why: "Nothing was tuned on the patients it was scored on.",
      },
    ],
    steps: [
      { by: "Input", name: "A patient’s note", does: "A short description, searched against 48,710 real trials." },
      { by: "Code", name: "Keyword search", tool: "BM25", does: "Ranks the trials that share the patient’s words." },
      { by: "Model", name: "Meaning search", tool: "bge-small", does: "At the same time, ranks the trials that say the same thing in other words." },
      { by: "Code", name: "Merge", tool: "Reciprocal rank fusion", does: "Combines the two rankings and passes on the top 50." },
      { by: "Model", name: "Re-ranker", tool: "MedCPT", does: "Trained on medical text. It reads all 50 again and puts the best matches first." },
    ],
    how: "It all runs on a laptop processor, and it stops at a ranked list. Who is eligible is a decision for a person.",
    results: [
      { what: "Search quality (nDCG@10)", got: "0.579", against: "Keyword search: 0.394" },
      { what: "Eligible trials in the top 10", got: "45%", against: "Keyword search: 29%" },
      { what: "Gain from my own training", got: "+0.017", against: "Same model, untrained (p = 0.02)" },
      { what: "Trained version against my best run", got: "+0.024", against: "Could be chance (p = 0.14)", flag: "Not proven" },
    ],
    limits: [
      "It searches the 48,710 trials experts judged, not all 375,000. Scores can’t be compared with the TREC leaderboard.",
      "It ranks trials. It doesn’t decide who is eligible, and the main version doesn’t read the rules for who is excluded.",
      "One patient takes about 17 seconds on a laptop.",
    ],
  },
  {
    slug: "orbit-8",
    repo: "orbit-8",
    name: "Orbit-8",
    does: "Sorts satellite images on one small processor, even with damaged memory.",
    home: {
      line: "I damaged its memory on purpose. It still reads 96 of 100 photos right.",
      says: "The same model at full precision drops to 11.",
    },
    tryIt: "Damage it yourself",
    lede: "A satellite image classifier squeezed to 0.83 MB. It answers in under a millisecond on one processor core, and keeps working when radiation flips bits in its memory.",
    roles: ["ai", "science"],
    scale: {
      measure: "Accuracy after 1 in 10,000 memory bits flips",
      before: { at: 0.111, value: "11.1%", who: "full-precision model" },
      after: { at: 0.959, value: "95.9%", who: "Orbit-8" },
    },
    data: "EuroSAT: real Sentinel-2 satellite images",
    builtWith: "PyTorch, ONNX Runtime, INT8 quantization",
    problem:
      "A satellite photographs more ground than it can send home, so it helps to decide on board what’s worth sending. That means one small processor, little memory, and radiation that can flip the bits the model is stored in.",
    decisions: [
      {
        what: "Tested it broken, not only working.",
        why: "Both versions look fine at first. With 1 in 10,000 bits flipped, the full-precision one is guessing and the 8-bit one barely notices, because an 8-bit number can’t blow up.",
      },
      {
        what: "Dropped the fashionable step that didn’t help.",
        why: "Training the small model to copy a big one made it 1 point worse, so the shipped model doesn’t use it.",
      },
      {
        what: "Left the missed target in the table.",
        why: "Total memory came to 72.5 MB against a 64 MB limit, mostly Python itself. I didn’t rewrite the limit to pass.",
      },
    ],
    steps: [
      { by: "Input", name: "Satellite photos", tool: "EuroSAT", does: "27,000 real Sentinel-2 images of 10 kinds of land." },
      { by: "Model", name: "Small network", tool: "PyTorch", does: "A narrower version of the full-size model, trained on real labels." },
      { by: "Code", name: "Export", tool: "ONNX", does: "Saved to run without PyTorch. It must give the same answers as the original, or the build stops." },
      { by: "Code", name: "8-bit weights", tool: "INT8 quantization", does: "Takes the file from 1.90 MB to 0.83 MB." },
      { by: "Code", name: "Damage test", tool: "Fault injection", does: "Flips random bits in the stored weights, then measures accuracy again." },
    ],
    how: "Speed is measured on one processor core, one image at a time. No graphics card was used, even for training.",
    results: [
      { what: "Size", got: "0.83 MB", against: "Limit: 1.5 MB. 7.5 times smaller" },
      { what: "Accuracy, 4,050 unseen images", got: "95.7%", against: "Full-size model: 98.8%" },
      { what: "Speed, slowest 5%", got: "0.76 ms", against: "Limit: 6 ms" },
      { what: "Total memory in use", got: "72.5 MB", against: "Limit: 64 MB", flag: "Missed" },
    ],
    limits: [
      "The bit flips are simulated, one at a time, in stored weights. That doesn’t replace a radiation test.",
      "Everything ran on one laptop processor, not on satellite hardware.",
      "Going to 8 bits bought size and toughness, not speed. It’s slightly slower than full precision here.",
    ],
  },
  {
    slug: "streamly",
    repo: "streamly-growth-platform",
    name: "Streamly",
    does: "Works out which ads really bring in customers.",
    home: {
      says: "Works out which ads really bring in customers. Crediting the last ad gave Meta 68% of the credit for 14% of the effect.",
    },
    lede: "It works out which ads really bring in customers, and when an A/B test result can be trusted. I checked it on data where the right answer is known.",
    roles: ["science", "analytics"],
    scale: {
      measure: "Average error in each channel’s credit (points)",
      before: { at: 0.13, value: "21.8", who: "crediting the last ad" },
      after: { at: 0.84, value: "4.0", who: "Shapley method" },
    },
    data: "Generated on purpose, with the true answer hidden until scoring",
    builtWith: "Python, DuckDB, SQL, Streamlit",
    live: [{ label: "Open the app (takes a minute to wake)", href: "https://appapppy-jpcwjhp5fxlpa7stunylpx.streamlit.app/" }],
    problem:
      "Many companies give all the credit for a sale to the last ad someone clicked. On real sales nobody can check whether that’s right. So I built data where each channel’s true effect is written down and locked away, then asked seven methods to find it.",
    decisions: [
      {
        what: "Scored methods against the truth, not against each other.",
        why: "Crediting the last ad gave Meta 68% of the credit for 14% of the effect. Crediting the first ad gave TikTok 46% for 10%. A “fairer” rule only moves the mistake.",
      },
      {
        what: "Let teams look at a test early without fooling themselves.",
        why: "Checking a test five times raised false alarms from 5% to 14.2%. Stricter early limits bring that back to 5.0%.",
      },
      {
        what: "Fixed the measure, not the pass mark.",
        why: "A refund check was blocking a good launch because it counted only buyers. Counting everyone in the test made it 11.6 times more precise.",
      },
    ],
    steps: [
      { by: "Code", name: "Generator", tool: "Python", does: "Writes 60,000 customer journeys, and locks each channel’s true effect in a separate file." },
      { by: "Code", name: "Journeys", tool: "DuckDB", does: "Puts each customer’s ads in order, the same way for every method." },
      { by: "Code", name: "Seven methods", tool: "Shapley, Markov and five rules", does: "Each one splits the credit without seeing the answer." },
      { by: "Code", name: "Scorer", tool: "Python", does: "Opens the locked file and measures how far off each method is." },
      { by: "Code", name: "Budget plan", tool: "Python", does: "Suggests moving $45.6K a month toward channels that earned more than they were getting." },
    ],
    how: "212 tests rebuild every published number.",
    results: [
      { what: "Average error in credit", got: "4.0 points", against: "Last ad: 21.8 points" },
      { what: "Budget aimed at the wrong channel", got: "$249K a month", against: "Of $500K, when crediting the last ad" },
      { what: "False alarms after five early looks", got: "5.0%", against: "Without the fix: 14.2%" },
    ],
    limits: [
      "The company and its customers are made up. That’s the only way to know the true answer.",
      "It still undervalues email: 19.5% of the credit against a true 28%.",
      "It doesn’t prove an ad caused a sale. I’d run a regional holdout test before moving any budget.",
    ],
  },
  {
    slug: "northpeak",
    repo: "northpeak-analytics-platform",
    name: "NorthPeak",
    does: "Builds one trusted set of sales numbers every day.",
    home: {
      says: "Ask one shop for its sales total and you can get four numbers, all correct. This builds one trusted set, and stops if any of 98 checks fails.",
    },
    lede: "One set of sales numbers for marketing, operations and finance. If any of its 98 checks fails, nothing new is published.",
    roles: ["engineering", "analytics"],
    scale: {
      measure: "Planted data errors caught",
      after: { at: 1, value: "4 of 4", who: "caught by its checks" },
    },
    data: "TheLook, a public practice dataset: 3.4 million rows from a made-up shop",
    builtWith: "Python, dbt, DuckDB, Dagster, Great Expectations, Metabase, GitHub Actions",
    live: [{ label: "Open the dashboard", href: "https://saadhvik.github.io/northpeak-analytics-platform/" }],
    problem:
      "Ask for the sales total and you can get four numbers, all of them correct. One counts everything ordered. One takes out cancellations, one takes out returns too, and finance counts only what has shipped.",
    decisions: [
      {
        what: "Wrote the definitions before any dashboard.",
        why: "Each kind of revenue is defined once and calculated once. Finance’s number matches marketing’s to the penny, and every run checks that.",
      },
      {
        what: "Broke the data on purpose.",
        why: "Tests you’ve only seen pass prove nothing. I planted four errors, such as a negative price, and all four were caught.",
      },
      {
        what: "Kept finance’s tables to finance.",
        why: "I checked with a test user from another team, who was refused.",
      },
    ],
    steps: [
      { by: "Input", name: "Raw files", tool: "CSV", does: "Seven tables from the shop, 3.4 million rows." },
      { by: "Code", name: "Load", tool: "Python", does: "Copies them into DuckDB." },
      { by: "Code", name: "Build", tool: "dbt", does: "Cleans each table, then works out the sales numbers from one set of definitions." },
      { by: "Code", name: "Check", tool: "dbt and Great Expectations", does: "Runs 98 checks. If one fails, the run stops and an alert goes out." },
      { by: "Code", name: "Publish", tool: "Metabase", does: "Teams read finished tables only. Finance’s stay with finance." },
    ],
    how: "Dagster runs it every morning. Every pull request rebuilds everything from scratch.",
    results: [
      { what: "Checks on every run", got: "98", against: "73 dbt tests and 25 value checks" },
      { what: "Planted errors caught", got: "4 of 4", against: "Price, date, refund rate, duplicate customer" },
      { what: "Difference between finance and marketing", got: "$0.00", against: "Checked on every run" },
    ],
    limits: [
      "It’s a practice dataset for a made-up shop, so nobody’s real decisions depend on it.",
      "There’s no finance team behind it. The revenue definitions are mine.",
    ],
  },
];

export const projectBySlug = (slug: string) => projects.find((project) => project.slug === slug);
