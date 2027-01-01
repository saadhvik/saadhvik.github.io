// Prints /resume/ to a PDF and draws the pictures shown when a page is shared. Needs Chrome, so it runs on a laptop, not in CI.
// Usage: npm run build && npm run preview (in another window), then npm run resume
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright-core";

const site = process.env.SITE ?? "http://localhost:4321";
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });

await page.goto(`${site}/resume/`);
await page.evaluate(() => document.fonts.ready);
await page.pdf({ path: "public/Saadhvik-Muddana-Resume.pdf", preferCSSPageSize: true, tagged: true });

const hide = ".dawn { margin-top: -84px !important; padding-top: 84px !important } nav, .do, .facts, .story, .intro, .work { display: none !important } .top::before { display: none } *, *::before, *::after { animation: none !important; transition: none !important }";
await page.goto(site);
await page.addStyleTag({
  content: `${hide} .bar { min-height: 84px !important } .name { font-size: 27px } .opening .grid { padding-block: 26px 0 !important; grid-template-columns: 700px 1fr !important }
    h1 { font-size: 84px !important } .hello .lede { font-size: 27px !important; max-width: 24em } .paper { zoom: 1.02 }`,
});
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: "public/og.png" });

// One picture per project: its name, what it does, and something real from it.
await mkdir("public/og", { recursive: true });
const slugs = await page.$$eval("h3 a[href^='/work/']", (links) => links.map((link) => link.getAttribute("href").split("/")[2]));
for (const slug of slugs) {
  await page.goto(`${site}/work/${slug}/`);
  await page.evaluate(() => {
    for (const waiting of document.querySelectorAll(".wait")) waiting.classList.remove("wait");
    document.querySelector("[data-receipt]")?.classList.add("out");
    document.querySelector("header .lede").textContent = document.querySelector('meta[property="og:image:alt"]').content.split(". ").slice(1).join(". ");
  });
  await page.addStyleTag({
    content: `${hide} .bar { min-height: 84px !important } .name { font-size: 27px } .dawn > .wide:first-child { padding-block: 34px 26px !important } .dawn > .wide:first-child:not(.two) { padding-block: 10px 0 !important }
      h1 { font-size: 92px !important } header .lede { font-size: 31px !important; max-width: 25em !important } .below { margin-top: 34px !important }
      .figure { padding-top: 34px !important } .figure h2, .figure .choice { display: none !important } .figure .body { margin-top: 0 !important }`,
  });
  await page.evaluate(() => {
    for (const image of document.images) image.loading = "eager";
    return Promise.all([document.fonts.ready, ...[...document.images].map((image) => image.decode().catch(() => {}))]);
  });
  await page.screenshot({ path: `public/og/${slug}.png` });
}
await browser.close();
