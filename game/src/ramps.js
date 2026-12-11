// The raised shot routes: ramps and the launch orbit. A fast ball crossing a
// route's mouth is swallowed by the rail, carried over the table, and dropped
// back into play at the far end.
import { BALL } from './config.js';
import { ROUTES } from './table.js';

const lengths = new Map();

function polyline(route) {
  if (!lengths.has(route.id)) {
    const pts = route.path;
    const segs = [];
    let total = 0;
    for (let i = 1; i < pts.length; i += 1) {
      const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      segs.push({ from: pts[i - 1], to: pts[i], len: d, at: total });
      total += d;
    }
    lengths.set(route.id, { segs, total });
  }
  return lengths.get(route.id);
}

export function pathPoint(route, t) {
  const { segs, total } = polyline(route);
  const want = Math.max(0, Math.min(1, t)) * total;
  for (const s of segs) {
    if (want <= s.at + s.len) {
      const k = s.len === 0 ? 0 : (want - s.at) / s.len;
      return [s.from[0] + (s.to[0] - s.from[0]) * k, s.from[1] + (s.to[1] - s.from[1]) * k];
    }
  }
  return route.path[route.path.length - 1];
}

// Did the ball cross this route's mouth in the right direction and fast enough?
function crossed(ball, prev, sensor) {
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed < sensor.minSpeed) return false;
  if (sensor.axis !== 'y') return false;
  const before = prev.y;
  const after = ball.y;
  const passed = sensor.dir < 0 ? before > sensor.at && after <= sensor.at : before < sensor.at && after >= sensor.at;
  if (!passed) return false;
  const x = (ball.x + prev.x) * 0.5;
  return x >= sensor.from && x <= sensor.to;
}

export function captureRoute(ball, prev) {
  if (ball.mode !== 'play' && ball.mode !== 'lane') return null;
  for (const route of ROUTES) {
    if (crossed(ball, prev, route.sensor)) return route;
  }
  return null;
}

export function enterRoute(ball, route) {
  const speed = Math.hypot(ball.vx, ball.vy);
  const { total } = polyline(route);
  ball.mode = 'ramp';
  ball.ramp = route;
  ball.rampT = 0;
  ball.rampSpeed = Math.max(420, speed * 0.92);
  ball.rampDuration = total / ball.rampSpeed;
  ball.vx = 0;
  ball.vy = 0;
  const [x, y] = pathPoint(route, 0);
  ball.x = x;
  ball.y = y;
  ball.z = BALL.r + route.height * 0.12;
  return { type: 'ramp', id: route.id, name: route.name, value: route.value, clue: route.clue, at: [x, y], power: 1 };
}

// Carry the ball along the rail. Returns an exit event on the frame it drops out.
export function advanceRoute(ball, dt) {
  const route = ball.ramp;
  if (!route) return null;
  ball.rampT += dt / Math.max(0.25, ball.rampDuration);
  const t = Math.min(1, ball.rampT);
  const [x, y] = pathPoint(route, t);
  const [px, py] = pathPoint(route, Math.max(0, t - 0.02));
  ball.x = x;
  ball.y = y;
  ball.angle += (x - px) * 0.05;
  ball.z = BALL.r + route.height * Math.sin(Math.PI * Math.min(1, t * 0.98 + 0.01));
  if (t < 1) return null;

  ball.mode = 'play';
  ball.ramp = null;
  ball.x = route.exit[0];
  ball.y = route.exit[1];
  ball.vx = route.exitVelocity[0];
  ball.vy = route.exitVelocity[1];
  ball.z = BALL.r;
  return { type: 'rampExit', id: route.id, value: route.value, clue: route.clue, at: [ball.x, ball.y] };
}
