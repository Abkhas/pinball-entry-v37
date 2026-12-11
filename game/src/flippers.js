// The two flippers. They swing at a fixed angular speed, and the ball is
// batted by the surface velocity at the contact point, which is what makes a
// tip shot faster than a shot near the pivot.
import { BALL, PHYS } from './config.js';
import { FLIPPERS } from './table.js';

export function createFlippers() {
  return FLIPPERS.map((spec) => ({
    ...spec,
    angle: spec.rest,
    omega: 0,
    pressed: false,
    tipX: spec.x + Math.cos(spec.rest) * spec.length,
    tipY: spec.y + Math.sin(spec.rest) * spec.length,
    flash: 0,
  }));
}

export function updateFlipper(f, dt, pressed) {
  const target = pressed ? f.active : f.rest;
  const rate = pressed ? PHYS.flipperOmega : PHYS.flipperOmega * 0.72;
  const delta = target - f.angle;
  const travel = rate * dt;
  const prev = f.angle;
  if (Math.abs(delta) <= travel) f.angle = target;
  else f.angle += Math.sign(delta) * travel;
  f.omega = dt > 0 ? (f.angle - prev) / dt : 0;
  f.pressed = pressed;
  f.flash = Math.max(0, f.flash - dt * 3.4);
  f.tipX = f.x + Math.cos(f.angle) * f.length;
  f.tipY = f.y + Math.sin(f.angle) * f.length;
}

// Surface velocity of the flipper body at a world point.
export function flipperVelocityAt(f, px, py) {
  if (Math.abs(f.omega) < 0.001) return { x: 0, y: 0 };
  const rx = px - f.x;
  const ry = py - f.y;
  return { x: -f.omega * ry, y: f.omega * rx };
}

// Capsule test against the flipper's spine. Returns a hit record or null.
export function collideFlipper(ball, f) {
  const ax = f.x;
  const ay = f.y;
  const bx = f.tipX;
  const by = f.tipY;
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((ball.x - ax) * dx + (ball.y - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + dx * t;
  const cy = ay + dy * t;
  let nx = ball.x - cx;
  let ny = ball.y - cy;
  const d = Math.hypot(nx, ny) || 0.0001;
  const reach = BALL.r + f.r;
  if (d >= reach) return null;
  nx /= d;
  ny /= d;

  // Separate the ball out of the flipper body first.
  const push = reach - d;
  ball.x += nx * push;
  ball.y += ny * push;

  const fv = flipperVelocityAt(f, cx, cy);
  const relX = ball.vx - fv.x;
  const relY = ball.vy - fv.y;
  const un = relX * nx + relY * ny;
  if (un >= 0) return { side: f.id, strength: 0, speed: 0 };

  const bounce = -(1 + PHYS.flipperRestitution) * un;
  ball.vx += nx * bounce;
  ball.vy += ny * bounce;

  // Slight tangential drag models the rubber face.
  const tx = -ny;
  const ty = nx;
  const ut = relX * tx + relY * ty;
  ball.vx -= tx * ut * PHYS.flipperFriction;
  ball.vy -= ty * ut * PHYS.flipperFriction;

  f.flash = Math.min(1, f.flash + 0.8);
  return { side: f.id, strength: Math.min(1, Math.abs(un) / 2200), speed: Math.hypot(ball.vx, ball.vy) };
}
