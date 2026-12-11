// A keyboard-only pilot: it reads the public snapshot and taps the same keys a
// player would. Used by the play tests and by the screenshot session.
const KEY = { space: ' ', slash: '/' };
const keyOf = (key) => KEY[key] ?? key;

export function createPilot(page) {
  const held = new Set();
  let leftUntil = 0;
  let rightUntil = 0;
  let plunger = false;

  async function set(key, on) {
    if (on === held.has(key)) return;
    if (on) {
      held.add(key);
      await page.keyboard.down(keyOf(key));
    } else {
      held.delete(key);
      await page.keyboard.up(keyOf(key));
    }
  }

  async function tap(key) {
    await page.keyboard.press(keyOf(key));
  }

  async function tick(s) {
    const now = Date.now();
    if (s.phase === 'title' || s.phase === 'over') {
      await set('space', false);
      plunger = false;
      await tap('space');
      return;
    }

    if (s.phase === 'serve') {
      // Hold the plunger, let it go at full charge, then wait for the lane.
      if (!plunger) {
        plunger = true;
        await set('space', true);
      } else if (s.charge > 0.92) {
        await set('space', false);
      }
    } else if (plunger) {
      plunger = false;
      await set('space', false);
    }

    if (s.phase === 'play') {
      const ball = s.ball;
      const inStrike = ball.y > 812 && ball.y < 952;
      if (inStrike) {
        if (ball.x < 248 && now > leftUntil) leftUntil = now + 150;
        if (ball.x >= 248 && now > rightUntil) rightUntil = now + 150;
      }
      // Slap a ball that is crawling along a slingshot.
      if (ball.y > 752 && ball.y < 830 && Math.abs(ball.y - 792) < 9) {
        if (ball.x < 248 && now > leftUntil) leftUntil = now + 110;
        if (ball.x >= 248 && now > rightUntil) rightUntil = now + 110;
      }
    }

    await set('z', now < leftUntil);
    await set('slash', now < rightUntil);
  }

  return {
    tick,
    tap,
    async releaseAll() {
      for (const key of [...held]) await set(key, false);
    },
  };
}
