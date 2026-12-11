// Real-play screenshot session: no staged state, only keys and time. It plays
// until a clue lands, then until the case is solved, then makes one correct and
// one wrong accusation so the ledger holds both numbers.
import { chromium } from 'playwright-core';
import { createPilot } from './pilot.mjs';
import { statSync } from 'node:fs';

const EXE = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OUT = process.argv[2] ?? 'screenshots';
const SEED = Number(process.argv[3] ?? 4242);

const browser = await chromium.launch({
  executablePath: EXE,
  headless: true,
  args: ['--enable-unsafe-swiftshader', '--hide-scrollbars', '--mute-audio', '--force-device-scale-factor=1'],
});
const page = await browser.newPage({ viewport: { width: 1024, height: 640 }, deviceScaleFactor: 1 });
page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
page.on('console', (m) => {
  if (m.type() === 'error') console.log('CONSOLE', m.text());
});
await page.goto(`http://localhost:8099/?seed=${SEED}`, { waitUntil: 'load' });
await page.waitForFunction(() => window.__alibi && window.__alibi.ready);

const snap = () => page.evaluate(() => window.__alibi.snapshot());
const pilot = createPilot(page);
const taken = [];

async function shoot(name) {
  const path = `${OUT}/${name}.jpg`;
  await page.screenshot({ path, type: 'jpeg', quality: 90 });
  const bytes = statSync(path).size;
  taken.push({ name, bytes });
  console.log(`shot ${name} ${bytes} bytes`);
}

const log = (s, note) =>
  console.log(
    `${note} phase=${s.phase} score=${s.score} clues=${s.clues}/${s.ballClues} ball=${s.ballNumber}/${s.ballsLeft} at ${s.ball.x},${s.ball.y} cert=${s.certainty.join('/')} toast="${s.toast.text}"`,
  );

// 1. Cover, on the title screen with the machine already lit.
await page.waitForTimeout(900);
await shoot('1-cover');

// 2. Testimony: play until a clue lands while the ball is in the upper table.
await pilot.tick(await snap());
let shot2 = false;
let shot3 = false;
const t0 = Date.now();
let accusedCorrect = false;
let wrongDone = false;

while (Date.now() - t0 < 260000 && !shot3) {
  const s = await snap();
  // A new game wipes the ledger, so a lost ball to "game over" restarts the plan.
  if (s.phase === 'over' && wrongDone && !accusedCorrect) {
    wrongDone = false;
  }
  await pilot.tick(s);

  if (!shot2 && s.phase === 'play' && s.clues >= 2 && s.toast.t > 0.4 && s.ball.y < 820) {
    await shoot('2-testimony');
    log(s, 'testimony');
    shot2 = true;
    continue;
  }

  // A wrong name first, once there is real evidence to burn.
  if (shot2 && !wrongDone && s.phase === 'play' && s.clues >= 2 && s.score >= 200000) {
    const weakest = s.certainty.indexOf(Math.min(...s.certainty));
    await pilot.tap(String(weakest + 1));
    await page.waitForTimeout(150);
    const after = await snap();
    if (after.verdict && !after.verdict.correct) {
      wrongDone = true;
      log(after, 'wrong accusation');
      await page.waitForTimeout(180);
      continue;
    }
    log(after, 'that name was the killer after all, rebuilding');
    await page.waitForTimeout(200);
    continue;
  }

  // Then the name the evidence actually points at: the ledger closes with a win.
  if (wrongDone && !accusedCorrect && !shot3 && s.phase === 'play' && s.clues >= 2 && Math.max(...s.certainty) >= 0.78) {
    const best = s.certainty.indexOf(Math.max(...s.certainty));
    await pilot.tap(String(best + 1));
    await page.waitForTimeout(150);
    const after = await snap();
    if (after.verdict) {
      accusedCorrect = after.verdict.correct;
      log(after, after.verdict.correct ? 'correct accusation' : 'wrong accusation');
      if (after.verdict.correct) {
        await page.waitForTimeout(200);
        await shoot('3-ledger');
        shot3 = true;
        continue;
      }
    }
    await page.waitForTimeout(200);
    continue;
  }

  await page.waitForTimeout(28);
}

const ledger = await page.evaluate(() => window.__alibi.snapshot().ledger);
console.log('LEDGER', JSON.stringify(ledger));

if (!shot3) {
  const last = await snap();
  const weakest = last.certainty.indexOf(Math.min(...last.certainty));
  await pilot.tap(String(weakest + 1));
  await page.waitForTimeout(260);
  await shoot('3-ledger');
  shot3 = true;
  log(await snap(), 'ledger fallback');
}

// 4. Rules card.
await pilot.tap('h');
await page.waitForTimeout(320);
await shoot('4-rules');
await pilot.tap('h');
await pilot.releaseAll();

await browser.close();
console.log('DONE', JSON.stringify(taken));
if (!shot2 || !shot3) process.exitCode = 1;
