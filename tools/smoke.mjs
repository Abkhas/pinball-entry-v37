import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const EXE = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
let browser;
try {
  browser = await chromium.launch({
    executablePath: EXE,
    headless: true,
    args: ['--enable-unsafe-swiftshader', '--hide-scrollbars', '--mute-audio', '--force-device-scale-factor=1'],
  });
  const page = await browser.newPage({ viewport: { width: 1024, height: 640 }, deviceScaleFactor: 1 });
  page.on('console', (m) => console.log('console', m.type(), m.text()));
  page.on('pageerror', (e) => console.log('pageerror', e.message));
  page.on('requestfailed', (r) => console.log('reqfail', r.url(), r.failure() && r.failure().errorText));
  await page.goto('http://localhost:8099/?seed=7', { waitUntil: 'load' });
  await page.waitForTimeout(2500);
  const snap = await page.evaluate(() => (window.__alibi ? window.__alibi.snapshot() : null));
  console.log('snapshot', JSON.stringify(snap));
  mkdirSync('shots-work', { recursive: true });
  await page.screenshot({ path: 'shots-work/debug-title.png' });
  await page.keyboard.press('Space');
  await page.waitForTimeout(400);
  console.log('after-start', JSON.stringify(await page.evaluate(() => window.__alibi.snapshot())));
  await page.keyboard.down('Space');
  await page.waitForTimeout(600);
  await page.keyboard.up('Space');
  await page.waitForTimeout(1200);
  console.log('after-launch', JSON.stringify(await page.evaluate(() => window.__alibi.snapshot())));
  await page.screenshot({ path: 'shots-work/debug-play.png' });
} finally {
  if (browser) await browser.close();
}
