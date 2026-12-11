// The steel ball. A single ball lives at a time; it is re-served on the
// plunger after a drain, and it rides the raised routes by mode.
import { BALL, PHYS } from './config.js';
import { LANE } from './table.js';

export function createBall() {
  return {
    x: LANE.x,
    y: LANE.restY,
    z: 0,
    vx: 0,
    vy: 0,
    angle: 0,
    spin: 0,
    mode: 'lane', // lane | play | ramp | gone
    ramp: null,
    rampT: 0,
    speed: 0,
  };
}

// Plunger: a full pull gives roughly 2.1x the speed of a tap. A weak plunge
// cannot climb the lane and rolls back onto the plunger.
export function launch(ball, charge) {
  const pull = Math.min(1, Math.max(0, charge));
  ball.vy = -(720 + 1560 * pull);
  ball.vx = 0;
  ball.mode = 'lane';
  ball.z = BALL.r;
  return ball.vy;
}

export function speedOf(ball) {
  return Math.hypot(ball.vx, ball.vy);
}

export function clampSpeed(ball, max = BALL.maxSpeed) {
  const s = speedOf(ball);
  if (s > max) {
    const k = max / s;
    ball.vx *= k;
    ball.vy *= k;
  }
  ball.speed = Math.min(s, max);
}

export function applyDrag(ball, dt) {
  const k = Math.max(0, 1 - PHYS.airDrag * dt);
  ball.vx *= k;
  ball.vy *= k;
}
