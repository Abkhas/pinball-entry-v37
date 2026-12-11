import { chromium } from 'playwright-core';
import { writeFileSync, mkdirSync } from 'node:fs';

const EXE = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const browser = await chromium.launch({ executablePath: EXE, headless: true, args: ['--enable-unsafe-swiftshader', '--mute-audio'] });
const page = await browser.newPage({ viewport: { width: 1024, height: 640 } });
await page.goto('http://localhost:8099/', { waitUntil: 'load' });
const out = await page.evaluate(async () => {
  const m = await import('/src/tableart.js');
  return {
    playfield: m.paintPlayfield().toDataURL('image/png'),
    wall: m.paintWall().toDataURL('image/png'),
    apron: m.paintApron().toDataURL('image/png'),
  };
});
mkdirSync('shots-work', { recursive: true });
for (const [name, url] of Object.entries(out)) {
  writeFileSync(`shots-work/art-${name}.png`, Buffer.from(url.split(',')[1], 'base64'));
}
console.log('wrote', Object.keys(out).join(', '));
await browser.close();
