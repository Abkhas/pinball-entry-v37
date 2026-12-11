// Plays the table with real keyboard events: it only reads the live state
// through window.__alibi (never writes), then presses z and / like a person.
import { chromium } from 'playwright-core';

const EXE = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : args[i + 1];
};
const seed = Number(arg('seed', 11));
const secs = Number(arg('secs', 60));
const budget = Number(arg('clues', 5));

const browser = await chromium.launch({
  executablePath: EXE,
  headless: true,
  args: ['--enable-unsafe-swiftshader', '--hide-scrollbars', '--mute-audio', '--force-device-scale-factor=1'],
});
const page = await browser.newPage({ viewport: { width: 1024, height: 640 }, deviceScaleFactor: 1 });
page.on('pageerror', (e) => console.log('pageerror', e.message));
await page.goto(`http://localhost:8099/?seed=${seed}`, { waitUntil: 'load' });
await page.waitForFunction(() => window.__alibi && window.__alibi.ready);

const PLAYWRIGHT_KEY = { space: ' ', slash: '/', z: 'z', 1: '1', 2: '2', 3: '3' };
const held = new Set();
async function hold(key, on) {
  if (on && !held.has(key)) {
    held.add(key);
    await page.keyboard.down(PLAYWRIGHT_KEY[key] ?? key);
  } else if (!on && held.has(key)) {
    held.delete(key);
    await page.keyboard.up(PLAYWRIGHT_KEY[key] ?? key);
  }
}

let leftUntil = 0;
let rightUntil = 0;
let spaceUntil = 0;
let started = false;

async function tap(key) {
  await page.keyboard.press(PLAYWRIGHT_KEY[key] ?? key);
}

const t0 = Date.now();
let lastLog = 0;
await tap(' ');
started = true;

while ((Date.now() - t0) / 1000 < secs) {
  const now = Date.now();
  const s = await page.evaluate(() => window.__alibi.snapshot());
  const ball = s.ball;

  if (s.phase === 'title' || s.phase === 'over') {
    await tap(' ');
    await page.waitForTimeout(120);
    continue;
  }

  if (s.phase === 'serve') {
    if (now > spaceUntil) {
      await hold('space', true);
      spaceUntil = now + 900;
    }
    if (s.charge > 0.9) {
      await hold('space', false);
      spaceUntil = now + 5000;
    }
  } else {
    await hold('space', false);
  }

  if (s.phase === 'play') {
    const inZone = ball.y > 815 && ball.y < 950;
    if (inZone) {
      if (ball.x < 248 && now > leftUntil) leftUntil = now + 150;
      if (ball.x >= 248 && now > rightUntil) rightUntil = now + 150;
    }
    // A ball crawling along a sling gets a slap from the nearer flipper.
    if (ball.y > 760 && ball.y < 830 && Math.abs(ball.y - 800) < 8) {
      if (ball.x < 248 && now > leftUntil) leftUntil = now + 120;
      if (ball.x >= 248 && now > rightUntil) rightUntil = now + 120;
    }
  }

  await hold('z', now < leftUntil);
  await hold('slash', now < rightUntil);

  if (s.clues >= budget && s.phase === 'play') {
    // Safe accusation: only pull the trigger when the case is solved.
    if (s.solved) await tap('3');
  }

  if (now - lastLog > 500) {
    lastLog = now;
    console.log(
      `${((now - t0) / 1000).toFixed(1)}s ${s.phase} score=${s.score} clues=${s.clues}/${s.ballClues} ball=${s.ballNumber}/${s.ballsLeft} at ${ball.x},${ball.y}(${ball.mode}) cert=${s.certainty.join('/')}`,
    );
  }
  await page.waitForTimeout(33);
}

const final = await page.evaluate(() => window.__alibi.snapshot());
const recent = await page.evaluate(() => window.__alibi.recent.slice(-40));
console.log('EVENTS', recent.map((e) => `${e.t}:${e.type}${e.value ? '=' + e.value : ''}`).join(' '));
console.log('FINAL', JSON.stringify(final));
await hold('z', false);
await hold('slash', false);
await browser.close();
