// TUMBLEWORKS — world state: the body list, the ground and walls, spawn and
// remove, impact dust and confetti particles, the starter yard, and the four
// demo scenes the screenshots freeze mid-flight.

import { WORLD } from './config.js';
import { makeBox, makeCircle } from './physics.js';
import { makeRng } from './random.js';

export function createWorld() {
  const world = {
    bodies: [],
    particles: [],
    wind: 0,
    gravityOn: true,
    paused: false,
    shake: 0,
    time: 0,
    challenge: null,
    challengeWon: {},
  };
  // Invisible static ground and side walls (never drawn, never counted).
  world.bodies.push(makeBox(WORLD.width / 2, WORLD.groundY + 30, WORLD.width + 200, 60, 'stone', { isStatic: true }));
  world.bodies.push(makeBox(-30, WORLD.height / 2, 60, WORLD.height * 2, 'stone', { isStatic: true }));
  world.bodies.push(makeBox(WORLD.width + 30, WORLD.height / 2, 60, WORLD.height * 2, 'stone', { isStatic: true }));
  return world;
}

export function addBody(world, body) {
  if (world.bodies.length >= WORLD.maxBodies + 3) return null;
  world.bodies.push(body);
  return body;
}

export function removeBody(world, body) {
  body.dead = true;
  const i = world.bodies.indexOf(body);
  if (i >= 0) world.bodies.splice(i, 1);
}

export function countParts(world) {
  return world.bodies.filter((b) => !b.isStatic).length;
}

export function clearYard(world) {
  world.bodies = world.bodies.filter((b) => b.isStatic);
  world.particles = [];
  world.challenge = null;
  world.challengeWon = {};
  world.shake = 0;
}

export function spawnParticle(world, x, y, opts = {}) {
  world.particles.push({
    x, y,
    vx: opts.vx || 0,
    vy: opts.vy || 0,
    life: opts.life || 0.6,
    maxLife: opts.life || 0.6,
    size: opts.size || 4,
    color: opts.color || '#d8c9a3',
    gravity: opts.gravity ?? 900,
    shape: opts.shape || 'dot',
  });
}

export function burstDust(world, x, y, n, color) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 160;
    spawnParticle(world, x, y, {
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 60,
      life: 0.4 + Math.random() * 0.4,
      size: 2 + Math.random() * 4,
      color: color || '#cbb98f',
    });
  }
}

export function burstConfetti(world, x, y) {
  const colors = ['#f2c14e', '#d84a4a', '#4aa3d8', '#6fbf5a', '#e86aa8', '#8d6fd8'];
  for (let i = 0; i < 90; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.8;
    const sp = 200 + Math.random() * 420;
    spawnParticle(world, x, y, {
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 1.2 + Math.random() * 1.2,
      size: 4 + Math.random() * 5,
      color: colors[i % colors.length],
      gravity: 500,
      shape: 'rect',
    });
  }
}

export function updateParticles(world, dt) {
  for (const p of world.particles) {
    p.life -= dt;
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.max(0, 1 - 1.4 * dt);
  }
  world.particles = world.particles.filter((p) => p.life > 0 && p.y < WORLD.height + 40);
}

export function explosionFx(world, x, y) {
  burstDust(world, x, y, 26, '#ff9a3c');
  burstDust(world, x, y, 18, '#5a5a5a');
  burstDust(world, x, y, 10, '#ffd23c');
  world.shake = 14;
}

// A small starter yard so a fresh load already shows a built scene.
export function buildStarterYard(world) {
  clearYard(world);
  addBody(world, makeBox(300, WORLD.groundY - 28, 56, 56, 'wood'));
  addBody(world, makeBox(300, WORLD.groundY - 84, 56, 56, 'wood'));
  addBody(world, makeBox(370, WORLD.groundY - 28, 56, 56, 'steel'));
  addBody(world, makeBox(440, WORLD.groundY - 25, 50, 50, 'stone'));
  addBody(world, makeCircle(520, WORLD.groundY - 22, 22, 'rubber'));
  addBody(world, makeCircle(580, WORLD.groundY - 20, 20, 'gold'));
  addBody(world, makeBox(660, WORLD.groundY - 60, 150, 14, 'wood', { angle: -0.22 }));
  addBody(world, makeCircle(760, 300, 26, 'balloon'));
}

// ---- demo scenes (each returns the bodies it added, for the challenges) ----

function towerStack(world, cx, baseY, rows) {
  const crates = [];
  for (let row = 0; row < rows; row++) {
    const n = rows - row;
    for (let i = 0; i < n; i++) {
      const x = cx + (i - (n - 1) / 2) * 62;
      crates.push(addBody(world, makeBox(x, baseY - 31 - row * 62, 60, 60, 'wood')));
    }
  }
  return crates;
}

export function sceneCollapse(world) {
  clearYard(world);
  const rng = makeRng(7);
  const baseY = WORLD.groundY;
  towerStack(world, 700, baseY, 3);
  addBody(world, makeBox(700, baseY - 31 - 3 * 62, 54, 54, 'gold'));
  addBody(world, makeCircle(430, 420, 22, 'rubber', { vx: 520, vy: -40 }));
  addBody(world, makeCircle(380, 520, 22, 'rubber', { vx: 560, vy: -90 }));
  addBody(world, makeBox(560, 330, 150, 14, 'wood', { angle: 0.5, vx: 120, vy: 60, angVel: 2.2 }));
  addBody(world, makeCircle(980, 260, 26, 'balloon'));
  addBody(world, makeBox(1020, baseY - 25, 50, 50, 'stone'));
  void rng;
}

export function sceneBridge(world) {
  clearYard(world);
  const gapL = 430;
  const gapR = 850;
  const ledgeY = WORLD.groundY - 140;
  addBody(world, makeBox(gapL - 110, ledgeY + 20, 220, 40, 'stone', { isStatic: true, fixture: true }));
  addBody(world, makeBox(gapR + 110, ledgeY + 20, 220, 40, 'stone', { isStatic: true, fixture: true }));
  // Four pinned planks form the bridge across the gap. Their tops sit just
  // 5 px above the ledges, a step a rolling wheel can climb.
  for (let i = 0; i < 4; i++) {
    const x = gapL + 55 + i * 105;
    addBody(world, makeBox(x, ledgeY - 2, 110, 14, 'wood', { pinned: true }));
  }
  addBody(world, makeCircle(300, ledgeY - 30, 30, 'steel', { vx: 480 }));
  addBody(world, makeCircle(980, ledgeY - 22, 22, 'rubber'));
  addBody(world, makeBox(1040, ledgeY - 28, 56, 56, 'wood'));
  addBody(world, makeCircle(180, 300, 26, 'balloon'));
}

export function sceneDomino(world) {
  clearYard(world);
  const startX = 260;
  const baseY = WORLD.groundY;
  for (let i = 0; i < 9; i++) {
    const mat = i === 8 ? 'gold' : 'wood';
    const angle = i === 0 ? 0.35 : 0;
    addBody(world, makeBox(startX + i * 48, baseY - 32, 16, 64, mat, { angle }));
  }
  addBody(world, makeCircle(150, baseY - 22, 22, 'rubber', { vx: 460 }));
  addBody(world, makeBox(1020, baseY - 28, 56, 56, 'steel'));
}

export function sceneBasket(world) {
  clearYard(world);
  const shelfX = 1020;
  const shelfY = WORLD.groundY - 200;
  addBody(world, makeBox(shelfX, shelfY + 15, 200, 30, 'stone', { isStatic: true, fixture: true }));
  addBody(world, makeBox(shelfX - 70, shelfY - 45, 14, 90, 'wood', { isStatic: true, fixture: true }));
  addBody(world, makeBox(shelfX + 70, shelfY - 45, 14, 90, 'wood', { isStatic: true, fixture: true }));
  addBody(world, makeBox(shelfX, shelfY - 7, 126, 14, 'wood', { isStatic: true, fixture: true }));
  addBody(world, makeCircle(700, 260, 22, 'rubber', { vx: 380, vy: -520 }));
  addBody(world, makeBox(300, WORLD.groundY - 28, 56, 56, 'wood'));
  addBody(world, makeBox(300, WORLD.groundY - 84, 56, 56, 'wood'));
  addBody(world, makeCircle(420, WORLD.groundY - 20, 20, 'gold'));
}

export const SCENES = {
  collapse: sceneCollapse,
  bridge: sceneBridge,
  domino: sceneDomino,
  basket: sceneBasket,
};
