# saadhvik.github.io

The portfolio of Saadhvik Muddana, AI engineer. Live at **[saadhvik.github.io](https://saadhvik.github.io)**.

The page opens with a real New York taxi ride that an AI-written fix would have thrown away. Each project then shows one real object from its own data, and has something for a visitor to try.

## Where the numbers come from

Every chart is drawn from results files in the project repos, not typed in by hand.

1. `npm run pull` downloads those files at a fixed commit of each repo and saves what the site needs to `src/data/results.json`.
2. The charts are drawn from that file when the site is built, and each one links to its source.
3. `npm test` checks the numbers in the text against the same file. GitHub runs it on every push to `source`.

The one exception is Streamly, which prints its result instead of saving it. `scripts/streamly-validate.json` is that printed output, saved.

## The parts you can try

Each one uses a project's own saved results, or the project's own model. Nothing is acted out.

| Project | What a visitor does | What is behind it |
|---|---|---|
| FixReferee | Decides whether to merge a real AI-written fix | The fix, its test results and the ride it would drop |
| Service Desk Agent | Picks one of 100 attacks and sends it | The saved log of what the model and the code did with each one |
| Clinical Trial Match | Picks one of 50 patients and compares two searches | The saved first ten results, with the assessors' judgments |
| Orbit-8 | Flips random bits in the model's memory | The trained network, running in the browser on 100 of its test photos |
| AP Three-Way Match | Decides whether to pay an invoice | The project's 60 hand-written test invoices and the small model's saved answers |

`scripts/pull-try.py` builds that data. Orbit-8's weights and the trial search runs are too big for their own repos, so the script reads them from the project folders. `src/lib/orbit8.ts` runs the network in plain TypeScript, and a test checks that it scores all 100 photos the way ONNX Runtime does.

## Run it

You need Node 22.12 or newer.

```bash
npm install
npm run dev
```

To publish, commit, then run `npm run build` and `npm run publish-site`, and push `main` and `source`.

After changing the résumé or a project's headline number, build and preview the site, then run `npm run resume`. It prints a new PDF and redraws the pictures shown when a page is shared. It needs Chrome.

## How it is built

- **Astro**, so pages are plain HTML and work without JavaScript.
- **[Motion](https://motion.dev)** for the springs. Things move when you do something, or once when you reach them. With "reduce motion" on, nothing moves.
- **No chart library.** The charts are HTML and SVG.
- **One link per job.** `/?for=engineering` opens the projects already filtered. `ai`, `science` and `analytics` work too.
- **Two branches.** `source` has the code. `main` has the finished pages, which is what GitHub Pages serves.

| Folder | What is in it |
|---|---|
| `src/data` | The words, and the results pulled from each repo |
| `src/components/objects` | The real thing shown for each project |
| `src/components/try` | The parts a visitor can try |
| `src/components/figures` | One chart per case study |
| `src/components/Flow.astro` | The "How it works" diagram: which steps are code, a model or a person |
| `src/pages` | Home, case studies, résumé |
| `scripts` | Pulling results, building the data to try, printing the résumé, publishing |
| `tests` | Checks that the words match the results, and that the network matches the original |

## Credits

- Satellite photos: [EuroSAT](https://github.com/phelber/EuroSAT) by Helber and others (MIT licence), made with Copernicus Sentinel data.
- Patients and judgments: the [TREC 2022 Clinical Trials Track](https://www.trec-cds.org/2022.html). Trials: [ClinicalTrials.gov](https://clinicaltrials.gov).
- Taxi ride: the [NYC Taxi and Limousine Commission](https://www.nyc.gov/site/tlc/about/tlc-trip-record-data.page)'s public trip records.
- Type: Google Sans Flex and Commit Mono, both under the SIL Open Font License.
