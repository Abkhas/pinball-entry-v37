// Ball movement and collision against the table. Everything is 2D on the
// playfield plane: the render lifts the ball onto rails but the ball always
// rolls on the same numbers the table is drawn from.
import { BALL, PHYS } from './config.js';
import { LANE, SEGMENTS, BUMPERS, PLATES, SLINGS, POSTS } from './table.js';
import { collideFlipper } from './flippers.js';
import { applyDrag, clampSpeed, speedOf } from './ball.js';

function circleHit(ball, cx, cy, cr) {
  let nx = ball.x - cx;
  let ny = ball.y - cy;
  let d = Math.hypot(nx, ny);
  const reach = cr + BALL.r;
  if (d >= reach) return null;
  if (d < 0.0001) {
    nx = 0;
    ny = -1;
    d = 0.0001;
  }
  return { nx: nx / d, ny: ny / d, depth: reach - d, cx, cy };
}

function segmentHit(ball, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((ball.x - ax) * dx + (ball.y - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const px = ax + dx * t;
  const py = ay + dy * t;
  let nx = ball.x - px;
  let ny = ball.y - py;
  const d = Math.hypot(nx, ny);
  if (d >= BALL.r) return null;
  if (d < 0.0001) return { nx: -dy / Math.sqrt(len2), ny: dx / Math.sqrt(len2), depth: BALL.r, px, py };
  return { nx: nx / d, ny: ny / d, depth: BALL.r - d, px, py };
}

// A rail: separate, then reflect with restitution and a little friction.
function bounceRail(ball, hit, restitution, friction, events, id, strengthScale = 1) {
  const { nx, ny } = hit;
  ball.x += nx * hit.depth;
  ball.y += ny * hit.depth;
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn >= 0) return 0;
  const tx = -ny;
  const ty = nx;
  const vt = ball.vx * tx + ball.vy * ty;
  const outN = -vn * restitution;
  const outT = vt * (1 - friction);
  ball.vx = nx * outN + tx * outT;
  ball.vy = ny * outN + ty * outT;
  const impact = Math.abs(vn) * strengthScale;
  if (impact > 240 && events) events.push({ type: 'rail', id, at: [hit.px ?? ball.x, hit.py ?? ball.y], power: Math.min(1, impact / 2000) });
  return impact;
}

function insideRect(ball, r) {
  const l = r.x - r.w / 2;
  const rt = r.x + r.w / 2;
  const t = r.y - r.h / 2;
  const b = r.y + r.h / 2;
  return ball.x > l && ball.x < rt && ball.y > t && ball.y < b;
}

// A hypothesis plate: a small box. A plate that has been tested is dropped and
// the ball rolls straight over the gap.
function bouncePlate(ball, plate) {
  const l = plate.x - plate.w / 2;
  const rt = plate.x + plate.w / 2;
  const t = plate.y - plate.h / 2;
  const b = plate.y + plate.h / 2;
  if (insideRect(ball, plate)) {
    // Resolve along the shallowest axis so the ball is never swallowed.
    const left = ball.x - l;
    const right = rt - ball.x;
    const top = ball.y - t;
    const bottom = b - ball.y;
    const min = Math.min(left, right, top, bottom);
    let nx = 0;
    let ny = 0;
    if (min === left) nx = -1;
    else if (min === right) nx = 1;
    else if (min === top) ny = -1;
    else ny = 1;
    bounceRail(ball, { nx, ny, depth: min + BALL.r }, 0.5, 0.1, null, plate.id);
    return true;
  }
  const cx = Math.max(l, Math.min(rt, ball.x));
  const cy = Math.max(t, Math.min(b, ball.y));
  const hit = circleHit(ball, cx, cy, 0);
  if (!hit) return false;
  bounceRail(ball, hit, 0.52, 0.12, null, plate.id);
  return true;
}

function bumperHit(ball, bumper, events) {
  const hit = circleHit(ball, bumper.x, bumper.y, bumper.r);
  if (!hit) return false;
  ball.x += hit.nx * hit.depth;
  ball.y += hit.ny * hit.depth;
  const vn = ball.vx * hit.nx + ball.vy * hit.ny;
  const incoming = Math.abs(vn);
  const kick = Math.max(PHYS.bumperKick, incoming * PHYS.bumperRestitution);
  const tx = -hit.ny;
  const ty = hit.nx;
  const vt = ball.vx * tx + ball.vy * ty;
  ball.vx = hit.nx * kick + tx * vt * 0.82;
  ball.vy = hit.ny * kick + ty * vt * 0.82;
  events.push({ type: 'bumper', id: bumper.id, at: [bumper.x, bumper.y], power: Math.min(1, 0.4 + incoming / 1800) });
  return true;
}

function slingHit(ball, sling, events) {
  const hit = segmentHit(ball, sling.a[0], sling.a[1], sling.b[0], sling.b[1]);
  if (!hit) return false;
  const impact = bounceRail(ball, hit, 0.42, 0.08, null, sling.id);
  ball.vx += hit.nx * sling.kick;
  ball.vy += hit.ny * sling.kick;
  events.push({ type: 'sling', id: sling.id, at: [hit.px, hit.py], power: Math.min(1, 0.5 + impact / 1600) });
  return true;
}

function step(ball, h, ctx, events) {
  ball.vy += PHYS.gravity * h;
  applyDrag(ball, h);
  ball.x += ball.vx * h;
  ball.y += ball.vy * h;
  ball.angle += ball.vx * h * 0.02;

  if (ball.mode === 'lane') {
    const lo = LANE.left + BALL.r + 1;
    const hi = LANE.right - BALL.r - 1;
    if (ball.x < lo) {
      ball.x = lo;
      if (ball.vx < 0) ball.vx = -ball.vx * 0.3;
    }
    if (ball.x > hi) {
      ball.x = hi;
      if (ball.vx > 0) ball.vx = -ball.vx * 0.3;
    }
    if (ball.y > LANE.restY) {
      ball.y = LANE.restY;
      if (ball.vy > 0) ball.vy *= -0.18;
    }
    // A plunge too soft for the orbit caps out under the lane roof.
    if (ball.y < LANE.ceiling) {
      ball.y = LANE.ceiling;
      if (ball.vy < 0) ball.vy = -ball.vy * 0.28;
    }
    if (ball.vy < -300) ball.z = BALL.r;
    clampSpeed(ball);
    return;
  }

  for (const { seg, id } of SEGMENTS) {
    const hit = segmentHit(ball, seg[0], seg[1], seg[2], seg[3]);
    if (hit) bounceRail(ball, hit, PHYS.wallRestitution, PHYS.wallFriction, events, id);
  }

  for (const post of POSTS) {
    const hit = circleHit(ball, post.x, post.y, post.r);
    if (hit) {
      bounceRail(ball, hit, 0.62, 0.05, events, post.id, 1);
      ball.vx += hit.nx * 40;
      ball.vy += hit.ny * 40;
    }
  }

  for (let i = 0; i < BUMPERS.length; i += 1) bumperHit(ball, BUMPERS[i], events);

  for (let i = 0; i < PLATES.length; i += 1) {
    if (ctx.plateDown(i)) continue;
    if (bouncePlate(ball, PLATES[i])) {
      events.push({ type: 'plate', id: PLATES[i].id, index: i, at: [PLATES[i].x, PLATES[i].y], power: 0.7 });
    }
  }

  for (const sling of SLINGS) slingHit(ball, sling, events);

  for (const f of ctx.flippers) {
    if (ball.y > f.y + 120 || ball.y < f.y - 120) continue;
    const hit = collideFlipper(ball, f);
    if (hit && hit.strength > 0.02) events.push({ type: 'flipper', id: f.id, power: hit.strength, speed: hit.speed });
  }

  clampSpeed(ball);
}

// Split the frame's physics time into short slices so a fast ball can never
// pass through a rail. Returns the collision events of this slice of time.
export function advance(ball, dt, ctx) {
  const events = [];
  if (ball.mode === 'ramp' || ball.mode === 'gone') return events;
  const speed = speedOf(ball);
  const sliceLength = Math.max(PHYS.subStep, (BALL.r * 0.5) / Math.max(speed, 1));
  const slices = Math.max(1, Math.min(PHYS.maxSlices, Math.ceil(dt / sliceLength)));
  const h = dt / slices;
  for (let i = 0; i < slices; i += 1) step(ball, h, ctx, events);
  ball.speed = speedOf(ball);
  return events;
}
