// Everything the playfield is made of, in one place, in playfield millimetres.
// The renderer builds its meshes from these numbers and the physics collides
// against the very same numbers, so the table the player sees is the table the
// ball rolls on.

export const PLAY_CENTER = 248;
export const LANE = { x: 502, left: 470, right: 534, top: 290, restY: 900, ceiling: 257 };
export const DRAIN_Y = 995;

// A cubic curve sampled into a polyline: the top arch of the cabinet.
function cubic(p0, p1, p2, p3, steps) {
  const pts = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const u = 1 - t;
    const x = u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0];
    const y = u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1];
    pts.push([Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
  }
  return pts;
}

export const ARCH = cubic([26, 246], [118, 96], [378, 96], [470, 246], 18);

// Rail height in millimetres and the rubber cap on top of it.
export const RAIL = { h: 26, w: 7 };

export const WALLS = [
  {
    id: 'left-outer',
    kind: 'rail',
    points: [[26, 246], [26, 880], [142, 976], [170, 1002]],
  },
  {
    id: 'right-funnel',
    kind: 'rail',
    points: [[470, 880], [354, 976], [326, 1002]],
  },
  {
    id: 'launch-divider',
    kind: 'rail',
    points: [[470, 940], [470, 290]],
  },
  {
    id: 'launch-outer',
    kind: 'rail',
    points: [[534, 940], [534, 246]],
  },
  {
    id: 'launch-cap',
    kind: 'rail',
    points: [[470, 940], [534, 940]],
  },
  {
    id: 'lane-roof',
    kind: 'rail',
    points: [[470, 246], [534, 246]],
  },
  {
    id: 'left-lane',
    kind: 'rail',
    points: [[96, 700], [96, 470]],
  },
];

export const ARCH_WALL = { id: 'arch', kind: 'rail', points: ARCH };

// Bumper cluster: the interrogation room. Three round bumpers that fill a
// testimony meter; every third hit is a clue.
export const BUMPERS = [
  { id: 'b0', x: 248, y: 296, r: 30, tint: 0xe0b64d },
  { id: 'b1', x: 178, y: 368, r: 26, tint: 0x6fa8c8 },
  { id: 'b2', x: 318, y: 368, r: 26, tint: 0xc2554f },
];

// Five hypothesis plates in an arc. A lit plate is an untested hypothesis: hit
// it and the lab returns a clue.
export const PLATES = [
  { id: 'p0', x: 100, y: 520, w: 44, h: 15 },
  { id: 'p1', x: 174, y: 508, w: 44, h: 15 },
  { id: 'p2', x: 248, y: 502, w: 44, h: 15 },
  { id: 'p3', x: 322, y: 508, w: 44, h: 15 },
  { id: 'p4', x: 396, y: 520, w: 44, h: 15 },
];

// Slingshots: a triangular rubber face above each flipper.
export const SLINGS = [
  { id: 's0', a: [80, 792], b: [178, 846], kick: 560, side: 'left' },
  { id: 's1', a: [416, 792], b: [318, 846], kick: 560, side: 'right' },
];

// Raised shot routes. `enter` is the sensor that swallows the ball, `path` the
// rail it rides, `exit` where it drops back onto the playfield.
export const ROUTES = [
  {
    id: 'chute',
    name: 'EVIDENCE CHUTE',
    value: 60000,
    clue: true,
    sensor: { axis: 'y', at: 470, from: 26, to: 96, dir: -1, minSpeed: 420 },
    path: [[60, 470], [52, 372], [72, 282], [128, 206], [196, 172], [244, 196]],
    height: 54,
    exit: [244, 206],
    exitVelocity: [26, 250],
  },
  {
    id: 'morgue',
    name: 'MORGUE RETURN',
    value: 60000,
    clue: true,
    sensor: { axis: 'y', at: 660, from: 398, to: 470, dir: -1, minSpeed: 760 },
    path: [[440, 660], [452, 552], [448, 442], [414, 342], [356, 288]],
    height: 58,
    exit: [356, 298],
    exitVelocity: [-30, 240],
  },
  {
    id: 'orbit',
    name: 'THE LONG ARM',
    value: 15000,
    clue: false,
    sensor: { axis: 'y', at: 300, from: 470, to: 534, dir: -1, minSpeed: 260 },
    path: [[502, 300], [506, 208], [470, 172], [380, 158], [286, 156], [190, 166], [124, 206], [100, 286]],
    height: 66,
    exit: [100, 300],
    exitVelocity: [70, 230],
  },
];

// Flippers: pivot, length, and the angles (radians, y-down) they swing through.
export const FLIPPERS = [
  {
    id: 'left',
    x: 164,
    y: 896,
    length: 71,
    r: 9,
    rest: 0.454, // +26 degrees, pointing down toward the drain gap
    active: -0.594, // -34 degrees, snapped up
  },
  {
    id: 'right',
    x: 332,
    y: 896,
    length: 71,
    r: 9,
    rest: Math.PI - 0.454,
    active: Math.PI + 0.594,
  },
];

// Rubber posts that keep the top of the table interesting.
export const POSTS = [
  { id: 'post0', x: 112, y: 262, r: 9, tint: 0xd8b552 },
  { id: 'post1', x: 384, y: 262, r: 9, tint: 0xd8b552 },
];

export function segmentsOf(points) {
  const segs = [];
  for (let i = 1; i < points.length; i += 1) {
    segs.push([points[i - 1][0], points[i - 1][1], points[i][0], points[i][1]]);
  }
  return segs;
}

// Full set of rail segments for collision.
export const SEGMENTS = [...WALLS, ARCH_WALL].flatMap((w) =>
  segmentsOf(w.points).map((s) => ({ id: w.id, seg: s })),
);
