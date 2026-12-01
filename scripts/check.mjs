/**
 * End-to-end check of both modes at 1440 and 390 wide, with screenshots.
 * Needs the dev server running (port 5540). Borrows Playwright from
 * iso-prototype's node_modules, as PokéMAPs and Pocket Tactics do.
 *   node scripts/check.mjs [outDir]
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire("/Users/pauljeon/Downloads/assets/iso-prototype/package.json");
const { chromium } = require("playwright");

const URL = process.env.URL ?? "http://localhost:5540/?debug";
const OUT = process.argv[2] ?? "shots";
fs.mkdirSync(OUT, { recursive: true });

const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
};

const state = (page) =>
  page.evaluate(() => {
    const s = window.quizStore.getState();
    const r = s.run;
    const left = r ? Math.max(0, r.runningSince == null ? r.bankMs : r.bankMs - (Date.now() - r.runningSince)) : null;
    return { run: r, left, daily: s.daily, best: s.arcadeBest };
  });
const answerName = (page) =>
  page.evaluate(() => {
    const r = window.quizStore.getState().run;
    return r ? r.queue[r.index] : null;
  });

async function namesMap(page) {
  return page.evaluate(async () => {
    const mod = await import("/src/lib/content.ts");
    return Object.fromEntries(mod.POKEMON.map((p) => [p.id, p.name]));
  });
}

/**
 * Types like a player, then presses Enter inside the page and returns how much
 * the clock changed across that one key press. Measuring only the key press
 * keeps the timing checks honest when the machine is under load.
 */
async function typeGuess(page, text) {
  const input = page.getByLabel("Guess a Pokémon by name");
  await input.fill("");
  await input.type(text, { delay: 15 });
  await page.waitForTimeout(80);
  const delta = await page.evaluate(() => {
    const left = () => {
      const r = window.quizStore.getState().run;
      return r.runningSince == null ? r.bankMs : r.bankMs - (Date.now() - r.runningSince);
    };
    const el = document.querySelector('input[aria-label="Guess a Pokémon by name"]');
    const before = left();
    el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    return before - left();
  });
  await page.waitForTimeout(120);
  return delta;
}

async function waitForStatus(page, status, ms = 4000) {
  await page.waitForFunction((st) => window.quizStore.getState().run?.status === st, status, { timeout: ms });
}

async function run(width, height, tag) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: tag === "390" ? 2 : 1 });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

  await page.goto(URL);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(900);
  const names = await namesMap(page);
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(OUT, `${tag}-00-howto.png`) });
  check(`${tag} How to play opens on the first visit`, (await page.getByRole("dialog").count()) === 1);
  await page.getByRole("button", { name: "Got it" }).click();
  await page.waitForTimeout(500);
  await page.reload();
  await page.waitForTimeout(900);
  check(`${tag} How to play stays closed after that`, (await page.getByRole("dialog").count()) === 0);
  await page.screenshot({ path: path.join(OUT, `${tag}-01-start.png`), fullPage: true });

  // ——— Daily ———
  await page.getByRole("button", { name: /^Play Daily$/ }).click();
  await page.waitForTimeout(900);
  let s = await state(page);
  check(`${tag} daily starts with 6 queued and hint 1`, s.run.queue.length === 6 && s.run.hints === 1);
  await page.screenshot({ path: path.join(OUT, `${tag}-02-hint1.png`) });

  const ans = s.run.queue[0];
  const wrongIds = [1, 4, 7, 25, 133].filter((id) => id !== ans);
  const cost = await typeGuess(page, names[wrongIds[0]]);
  s = await state(page);
  check(`${tag} wrong guess costs 5s and shows hint 2`, s.run.hints === 2 && cost >= 5000 && cost < 5100, `${cost}ms`);

  // A name it doesn't recognise costs nothing.
  const none = await typeGuess(page, "zzqqxx");
  s = await state(page);
  check(`${tag} unrecognised text costs nothing`, s.run.hints === 2 && none < 100, `${none}ms`);

  // Catch a wrong-guess hit while it is still on screen.
  {
    const input = page.getByLabel("Guess a Pokémon by name");
    await input.fill("");
    await input.type(names[wrongIds[1]], { delay: 10 });
    await input.press("Enter");
    await page.waitForTimeout(60);
    await page.screenshot({ path: path.join(OUT, `${tag}-02b-wrong-hit.png`) });
    await page.waitForTimeout(500);
  }
  await typeGuess(page, names[wrongIds[2]]);
  s = await state(page);
  check(`${tag} hints cap at 4`, s.run.hints === 4);
  await typeGuess(page, names[wrongIds[3]]);
  s = await state(page);
  check(`${tag} a fifth wrong guess still costs time with 4 hints`, s.run.hints === 4 && s.run.wrong.length === 4);
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(OUT, `${tag}-03-four-hints.png`) });

  // Show the autofill and a typo being forgiven.
  const answer = names[ans];
  const typo = answer.length > 4 ? answer.slice(0, 2) + answer.slice(3) : answer;
  const input = page.getByLabel("Guess a Pokémon by name");
  await input.fill("");
  await input.type(answer.slice(0, 3), { delay: 20 });
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(OUT, `${tag}-04-typing.png`) });
  const gain = -(await typeGuess(page, typo));
  s = await state(page);
  check(`${tag} typo "${typo}" names ${answer}`, s.run.status === "reveal" && s.run.solved[0]?.id === ans);
  check(`${tag} correct adds 10s`, gain > 9900 && gain <= 10000, `${gain}ms`);
  check(`${tag} clock stops during the reveal`, s.run.status === "reveal" && s.run.runningSince === null);
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(OUT, `${tag}-05-reveal.png`) });

  for (let i = 1; i < 6; i++) {
    await waitForStatus(page, "playing");
    const id = await answerName(page);
    if (i === 2) await typeGuess(page, names[id === 1 ? 4 : 1]); // one wrong along the way
    await typeGuess(page, names[id]);
  }
  await waitForStatus(page, "done", 5000);
  await page.waitForTimeout(1200);
  s = await state(page);
  const rec = Object.values(s.daily)[0];
  check(`${tag} daily finishes with 6 named and time left recorded`, rec && rec.solved.length === 6 && rec.endMs > 0, `${rec?.endMs}ms`);
  check(`${tag} daily hint counts recorded`, rec && rec.solved[0].hints === 4 && rec.solved[2].hints === 2);
  await page.screenshot({ path: path.join(OUT, `${tag}-06-daily-result.png`), fullPage: true });

  // One attempt per day.
  await page.getByRole("button", { name: "Back to the start" }).click();
  await page.waitForTimeout(900);
  const playBtn = await page.getByRole("button", { name: /^Play Daily$/ }).count();
  check(`${tag} daily cannot be replayed`, playBtn === 0);
  await page.evaluate(() => window.quizStore.getState().startDaily());
  s = await state(page);
  check(`${tag} startDaily is a no-op once played`, s.run === null);
  await page.evaluate(() => {
    const g = window.quizStore.getState();
    g.startDaily(g.debug.dayOffset + 9999);
  });
  s = await state(page);
  check(`${tag} a future day cannot be started`, s.run === null);
  check(`${tag} no Daily number anywhere`, !/Daily #|PokéFinder #/.test(await page.locator("body").innerText()));
  check(`${tag} missed past days can be played`, (await page.getByRole("button", { name: "Play this day" }).count()) > 0);
  await page.screenshot({ path: path.join(OUT, `${tag}-07-start-after-daily.png`), fullPage: true });

  // Persistence across reload.
  await page.reload();
  await page.waitForTimeout(800);
  s = await state(page);
  check(`${tag} daily result survives reload`, Object.keys(s.daily).length === 1);

  // ——— Arcade ———
  await page.getByRole("button", { name: "Play Arcade" }).first().click();
  await page.waitForTimeout(900);
  for (let i = 0; i < 3; i++) {
    await waitForStatus(page, "playing");
    const id = await answerName(page);
    await typeGuess(page, names[id]);
  }
  await waitForStatus(page, "playing");
  s = await state(page);
  const peakOk = s.run.peakMs >= s.run.bankMs && s.run.peakMs > 90_000;
  check(`${tag} arcade peak tracks the highest clock`, peakOk, `${s.run.peakMs}ms`);
  // Tab switch pauses the clock and hides the hints.
  await page.evaluate(() => window.quizStore.getState().pause());
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(OUT, `${tag}-08-paused.png`) });
  const p1 = (await state(page)).left;
  await page.waitForTimeout(400);
  check(`${tag} pause stops the clock`, (await state(page)).left === p1);
  await page.getByRole("button", { name: "Resume" }).first().click();
  // Let it run out.
  await page.evaluate(() => window.quizStore.getState().setClock(600));
  await waitForStatus(page, "over", 4000);
  await page.waitForTimeout(1300);
  s = await state(page);
  check(`${tag} arcade ends at zero and keeps the run`, s.best.length === 1 && s.best[0].count === 3 && s.best[0].order.length === 3);
  await page.screenshot({ path: path.join(OUT, `${tag}-09-arcade-result.png`), fullPage: true });

  await page.getByRole("button", { name: "Back to the start" }).click();
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(OUT, `${tag}-10-start-records.png`), fullPage: true });

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check(`${tag} no horizontal overflow`, overflow <= 0, `${overflow}px`);
  check(`${tag} no console errors`, errors.length === 0, errors.slice(0, 3).join(" | "));
  await browser.close();
}

await run(1440, 900, "1440");
await run(390, 844, "390");
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
