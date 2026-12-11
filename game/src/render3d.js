// The three.js stage: a cabinet under two work lamps, the painted baize, brass
// rails, wire ramps and a steel ball. The simulation stays 2D; this module only
// maps playfield millimetres to world metres (well, millimetres) and draws.
import * as THREE from '../vendor/three.module.min.js';
import { PALETTE } from './config.js';
import {
  WALLS,
  ARCH_WALL,
  RAIL,
  BUMPERS,
  PLATES,
  SLINGS,
  ROUTES,
  FLIPPERS,
  LANE,
  POSTS,
  PLAY_CENTER,
} from './table.js';
import { paintPlayfield, paintFloor, paintApron, paintWall } from './tableart.js';

const CENTER = PLAY_CENTER;
const Z0 = 520;
const wx = (x) => x - CENTER;
const wz = (y) => y - Z0;

function easeOut(t) {
  return 1 - Math.pow(1 - t, 3);
}

function buildEnvironment(renderer) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, '#39424b');
  g.addColorStop(0.45, '#131a1f');
  g.addColorStop(1, '#05080a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 64);
  for (let i = 0; i < 5; i += 1) {
    const x = 12 + i * 26;
    const rg = ctx.createRadialGradient(x, 14, 0, x, 14, 30);
    rg.addColorStop(0, 'rgba(255,238,205,0.95)');
    rg.addColorStop(1, 'rgba(255,238,205,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(x - 30, 0, 60, 60);
  }
  ctx.fillStyle = 'rgba(216,181,82,0.5)';
  ctx.fillRect(0, 46, 128, 4);
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromEquirectangular(tex).texture;
  tex.dispose();
  pmrem.dispose();
  return env;
}

function railMeshGroup(points, height, width, material, capMaterial) {
  const group = new THREE.Group();
  for (let i = 1; i < points.length; i += 1) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    if (len < 1) continue;
    const midX = wx((x0 + x1) / 2);
    const midZ = wz((y0 + y1) / 2);
    const angle = -Math.atan2(dy, dx);

    const body = new THREE.Mesh(new THREE.BoxGeometry(len + width * 0.6, height, width), material);
    body.position.set(midX, height / 2, midZ);
    body.rotation.y = angle;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(len + width * 0.6, 3.5, width + 3), capMaterial);
    cap.position.set(midX, height + 1.4, midZ);
    cap.rotation.y = angle;
    group.add(cap);
  }
  return group;
}

function rampMesh(route, railMaterial, glassMaterial) {
  const pts = route.path.map(([x, y]) => new THREE.Vector3(wx(x), route.height, wz(y)));
  const curve = new THREE.CatmullRomCurve3(pts);
  const group = new THREE.Group();

  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 90, 9.5, 10, false), glassMaterial);
  tube.castShadow = false;
  group.add(tube);

  for (const side of [-1, 1]) {
    const offset = route.path.map(([x, y], i) => {
      const prev = route.path[Math.max(0, i - 1)];
      const next = route.path[Math.min(route.path.length - 1, i + 1)];
      const tx = next[0] - prev[0];
      const ty = next[1] - prev[1];
      const l = Math.hypot(tx, ty) || 1;
      return new THREE.Vector3(wx(x - (ty / l) * 14 * side), route.height + 12, wz(y + (tx / l) * 14 * side));
    });
    const railCurve = new THREE.CatmullRomCurve3(offset);
    const rail = new THREE.Mesh(new THREE.TubeGeometry(railCurve, 90, 2.6, 8, false), railMaterial);
    rail.castShadow = true;
    group.add(rail);
  }

  // Mouth posts that mark the shot.
  const mouth = route.path[route.path.length - 1];
  for (const side of [-1, 1]) {
    const prev = route.path[route.path.length - 2];
    const tx = mouth[0] - prev[0];
    const ty = mouth[1] - prev[1];
    const l = Math.hypot(tx, ty) || 1;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 20, 10), railMaterial);
    post.position.set(wx(mouth[0] - (ty / l) * 14 * side), 10, wz(mouth[1] + (tx / l) * 14 * side));
    group.add(post);
  }
  return group;
}

export function createStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.42;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x06090b);
  scene.fog = new THREE.Fog(0x05080a, 2100, 4600);
  scene.environment = buildEnvironment(renderer);

  const camera = new THREE.PerspectiveCamera(40, 16 / 10, 10, 6000);
  camera.position.set(0, 505, 1010);
  const look = new THREE.Vector3(0, 25, 70);
  camera.lookAt(look);

  // ---------- materials ----------
  const wood = new THREE.MeshStandardMaterial({ color: 0x1d1712, roughness: 0.72, metalness: 0.12 });
  const woodDark = new THREE.MeshStandardMaterial({ color: 0x120e0a, roughness: 0.8, metalness: 0.1 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xb08e3e, roughness: 0.34, metalness: 0.92 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x141a1d, roughness: 0.94, metalness: 0.02 });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x8fb6b3,
    roughness: 0.15,
    metalness: 0,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xbfc8cf, roughness: 0.22, metalness: 1 });

  // ---------- room ----------
  const floorTex = new THREE.CanvasTexture(paintFloor());
  floorTex.wrapS = THREE.RepeatWrapping;
  floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(9, 9);
  floorTex.colorSpace = THREE.SRGBColorSpace;
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(4200, 4200),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 1, metalness: 0 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -178, -200);
  floor.receiveShadow = true;
  scene.add(floor);

  // The evidence wall, painted rather than lit so it stays exactly as dark as
  // the baize it has to sit behind.
  const wallTex = new THREE.CanvasTexture(paintWall());
  wallTex.colorSpace = THREE.SRGBColorSpace;
  const backWall = new THREE.Mesh(
    new THREE.PlaneGeometry(2400, 1200),
    new THREE.MeshBasicMaterial({ map: wallTex, fog: false }),
  );
  backWall.position.set(0, 300, -880);
  scene.add(backWall);

  // ---------- cabinet ----------
  const playfieldTex = new THREE.CanvasTexture(paintPlayfield());
  playfieldTex.colorSpace = THREE.SRGBColorSpace;
  playfieldTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const apronTex = new THREE.CanvasTexture(paintApron());
  apronTex.colorSpace = THREE.SRGBColorSpace;

  const playfieldSkin = new THREE.MeshStandardMaterial({
    map: playfieldTex,
    roughness: 0.8,
    metalness: 0.08,
    emissive: 0xffffff,
    emissiveMap: playfieldTex,
    emissiveIntensity: 1.1,
  });
  const playfield = new THREE.Mesh(
    new THREE.BoxGeometry(560, 34, 1040),
    [
      woodDark,
      woodDark,
      playfieldSkin,
      woodDark,
      new THREE.MeshStandardMaterial({ map: apronTex, roughness: 0.7, metalness: 0.1 }),
      wood,
    ],
  );
  playfield.position.set(0, -17, 0);
  playfield.receiveShadow = true;
  playfield.castShadow = true;
  scene.add(playfield);

  // Cabinet sides and front lip.
  for (const side of [-1, 1]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(46, 168, 1120), wood);
    panel.position.set(side * (280 + 23), -84, 0);
    panel.castShadow = true;
    panel.receiveShadow = true;
    scene.add(panel);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 1120), brass);
    trim.position.set(side * (280 + 23), 8, 0);
    scene.add(trim);
  }
  const frontLip = new THREE.Mesh(new THREE.BoxGeometry(606, 130, 44), wood);
  frontLip.position.set(0, -60, 548);
  frontLip.castShadow = true;
  scene.add(frontLip);

  // ---------- backboard ----------

  // ---------- rails ----------
  const railGroup = new THREE.Group();
  for (const wall of [...WALLS, ARCH_WALL]) {
    railGroup.add(railMeshGroup(wall.points, RAIL.h, RAIL.w, rubber, brass));
  }
  scene.add(railGroup);

  // ---------- bumpers ----------
  const bumperMeshes = BUMPERS.map((b) => {
    const group = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(b.r, b.r * 1.04, 26, 32), rubber);
    body.position.y = 13;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const ringMat = new THREE.MeshStandardMaterial({
      color: b.tint,
      emissive: new THREE.Color(b.tint),
      emissiveIntensity: 0.7,
      roughness: 0.4,
      metalness: 0.4,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(b.r - 3, 3.2, 10, 40), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 26;
    group.add(ring);

    const capMat = new THREE.MeshStandardMaterial({
      color: 0x1b2327,
      emissive: new THREE.Color(b.tint),
      emissiveIntensity: 0.25,
      roughness: 0.5,
      metalness: 0.6,
    });
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(b.r - 6, b.r - 6, 4, 24), capMat);
    cap.position.y = 27.5;
    group.add(cap);

    const halo = new THREE.PointLight(b.tint, 1.1, 150, 2);
    halo.position.y = 34;
    group.add(halo);

    group.position.set(wx(b.x), 0, wz(b.y));
    scene.add(group);
    return { group, ringMat, capMat };
  });

  // ---------- posts ----------
  for (const post of POSTS) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(post.r, post.r, 22, 14), rubber);
    mesh.position.set(wx(post.x), 11, wz(post.y));
    mesh.castShadow = true;
    scene.add(mesh);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(post.r * 0.9, 14, 10), brass);
    cap.position.set(wx(post.x), 23, wz(post.y));
    scene.add(cap);
  }

  // ---------- hypothesis plates ----------
  const plateMeshes = PLATES.map((p) => {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: 0x1c2629,
      emissive: new THREE.Color(0xd8b552),
      emissiveIntensity: 0.9,
      roughness: 0.45,
      metalness: 0.5,
    });
    const plate = new THREE.Mesh(new THREE.BoxGeometry(p.w, 9, p.h), mat);
    plate.position.y = 4.5;
    plate.castShadow = true;
    group.add(plate);
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(p.w + 10, p.h + 10),
      new THREE.MeshBasicMaterial({ color: 0xd8b552, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 9.6;
    group.add(glow);
    group.position.set(wx(p.x), 0, wz(p.y));
    scene.add(group);
    return { group, mat, glow, baseY: 0 };
  });

  // ---------- slingshots ----------
  for (const sling of SLINGS) {
    const [ax, ay] = sling.a;
    const [bx, by] = sling.b;
    const cx = ax + (sling.side === 'left' ? -12 : 12);
    const cy = by + 36;
    const shape = new THREE.Shape();
    shape.moveTo(wx(ax), -wz(ay));
    shape.lineTo(wx(bx), -wz(by));
    shape.lineTo(wx(cx), -wz(cy));
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 26, bevelEnabled: true, bevelSize: 2, bevelThickness: 2, bevelSegments: 2 });
    const mat = new THREE.MeshStandardMaterial({ color: 0x4a1614, roughness: 0.88, metalness: 0.08 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 20;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);

    const face = new THREE.Mesh(
      new THREE.BoxGeometry(Math.hypot(bx - ax, by - ay), 12, 5),
      new THREE.MeshStandardMaterial({ color: 0x9c2f26, emissive: new THREE.Color(0x4a1614), emissiveIntensity: 0.3, roughness: 0.82 }),
    );
    face.position.set(wx((ax + bx) / 2), 4, wz((ay + by) / 2));
    face.rotation.y = -Math.atan2(by - ay, bx - ax);
    scene.add(face);
  }

  // ---------- ramps ----------
  for (const route of ROUTES) scene.add(rampMesh(route, chrome, glass));

  // ---------- flippers ----------
  const flipperMeshes = FLIPPERS.map((spec) => {
    const group = new THREE.Group();
    group.position.set(wx(spec.x), 0, wz(spec.y));
    const mat = new THREE.MeshStandardMaterial({
      color: 0xc9c2ae,
      roughness: 0.42,
      metalness: 0.5,
      emissive: new THREE.Color(0xd8b552),
      emissiveIntensity: 0.06,
    });
    const body = new THREE.Mesh(new THREE.BoxGeometry(spec.length, 15, 22), mat);
    body.position.set(spec.length / 2, 9, 0);
    body.castShadow = true;
    group.add(body);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 15, 18), mat);
    tip.position.set(spec.length, 9, 0);
    tip.castShadow = true;
    group.add(tip);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(13, 13, 20, 18), brass);
    hub.position.y = 10;
    group.add(hub);
    scene.add(group);
    return { group, mat, spec };
  });

  // ---------- ball ----------
  const ballMat = new THREE.MeshStandardMaterial({ color: 0xd9dee3, roughness: 0.16, metalness: 1, envMapIntensity: 1.4 });
  const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(11, 40, 28), ballMat);
  ballMesh.castShadow = true;
  scene.add(ballMesh);
  const ballLight = new THREE.PointLight(0xffe9c4, 6, 220, 2);
  scene.add(ballLight);

  // ---------- plunger ----------
  const plunger = new THREE.Group();
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 70, 12), chrome);
  rod.position.y = 35;
  plunger.add(rod);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(12, 16, 12), brass);
  knob.position.y = -4;
  plunger.add(knob);
  plunger.position.set(wx(LANE.x), -60, wz(LANE.restY + 34));
  scene.add(plunger);

  // ---------- lights ----------
  scene.add(new THREE.HemisphereLight(0x59697a, 0x0a0d10, 0.9));

  const key = new THREE.SpotLight(0xffe4b8, 360, 1900, 0.62, 0.45, 1.6);
  key.position.set(-180, 720, 240);
  key.target.position.set(0, 0, 40);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 240;
  key.shadow.camera.far = 1700;
  key.shadow.bias = -0.0015;
  scene.add(key);
  scene.add(key.target);

  const fill = new THREE.SpotLight(0x7fd8cc, 130, 1900, 0.7, 0.55, 1.6);
  fill.position.set(260, 640, -120);
  fill.target.position.set(0, 0, 120);
  scene.add(fill);
  scene.add(fill.target);

  const rim = new THREE.SpotLight(0xd8b552, 90, 1400, 0.5, 0.6, 1.4);
  rim.position.set(0, 420, -900);
  rim.target.position.set(0, 0, -300);
  scene.add(rim);
  scene.add(rim.target);

  // Two low lamps off the ends of the machine, so the floor and the cabinet
  // cheeks are not a black hole beside the table.
  for (const side of [-1, 1]) {
    const low = new THREE.SpotLight(side < 0 ? 0xffd9a0 : 0x86c9c2, 120, 1500, 0.9, 0.7, 1.2);
    low.position.set(side * 560, 190, 620);
    low.target.position.set(side * 300, -178, 120);
    scene.add(low);
    scene.add(low.target);
  }

  // Hanging work lamps: visible shades only, the lights above do the work.
  for (const side of [-1, 1]) {
    const shade = new THREE.Mesh(
      new THREE.ConeGeometry(58, 66, 24, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x1a2023, roughness: 0.55, metalness: 0.7, side: THREE.DoubleSide }),
    );
    shade.position.set(side * 250, 512, side * 120);
    shade.rotation.x = Math.PI;
    scene.add(shade);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(15, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xfff0cf }),
    );
    bulb.position.set(side * 250, 486, side * 120);
    scene.add(bulb);
  }

  const state = {
    time: 0,
    plateDrop: PLATES.map(() => 0),
  };

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function update(game, dt) {
    state.time += dt;
    const ball = game.ball;
    ballMesh.position.set(wx(ball.x), Math.max(11, ball.z), wz(ball.y));
    ballLight.position.copy(ballMesh.position);
    ballMesh.rotation.x += (ball.vx * dt) / 11;
    ballMesh.rotation.z -= (ball.vy * dt) / 11;

    for (let i = 0; i < flipperMeshes.length; i += 1) {
      const f = flipperMeshes[i];
      const live = game.flippers[i];
      f.group.rotation.y = -live.angle;
      f.mat.emissiveIntensity = 0.06 + live.flash * 0.5;
    }

    for (let i = 0; i < plateMeshes.length; i += 1) {
      const m = plateMeshes[i];
      const down = game.plateCooldowns[i] > 0;
      state.plateDrop[i] += ((down ? 1 : 0) - state.plateDrop[i]) * Math.min(1, dt * 14);
      const drop = state.plateDrop[i];
      m.group.position.y = -easeOut(drop) * 12;
      m.group.visible = drop < 0.94;
      m.mat.emissiveIntensity = down ? 0.05 : 0.55 + Math.sin(state.time * 3 + i) * 0.18;
      m.glow.material.opacity = down ? 0 : 0.2 + Math.sin(state.time * 2.4 + i * 1.3) * 0.08;
    }

    for (let i = 0; i < bumperMeshes.length; i += 1) {
      const b = bumperMeshes[i];
      const flash = game.bumperFlash[i];
      b.ringMat.emissiveIntensity = 0.55 + flash * 2.2;
      b.capMat.emissiveIntensity = 0.2 + flash * 1.4;
      const pulse = 1 + flash * 0.06;
      b.group.scale.set(pulse, 1, pulse);
    }

    // Plunger pull-back.
    const pull = game.phase === 'serve' ? game.charge : 0;
    plunger.position.y = -60 - pull * 34;

    const verdictGlow = game.verdict ? 1 : 0;
    rim.intensity = 90 + verdictGlow * 120;
  }

  function render() {
    renderer.render(scene, camera);
  }

  resize();
  return { scene, camera, renderer, resize, update, render };
}
