// TUMBLEWORKS — the rigid-body engine. Circles and boxes only, no library:
// SAT collision (circle-circle, circle-box by closest point, box-box by
// separating axes with a contact manifold), an impulse solver with
// restitution and friction, and positional correction. Ten velocity passes
// per substep keep stacks calm at this scale.

import { WORLD, MATERIALS } from './config.js';

let nextId = 1;

export function makeCircle(x, y, r, materialName, opts = {}) {
  const mat = MATERIALS[materialName] || MATERIALS.wood;
  const area = Math.PI * r * r;
  const mass = area * mat.density;
  const immovable = opts.isStatic || opts.pinned;
  return {
    id: nextId++,
    shape: 'circle',
    x, y, angle: opts.angle || 0,
    vx: opts.vx || 0, vy: opts.vy || 0, angVel: opts.angVel || 0,
    r, w: 0, h: 0,
    mass,
    invMass: immovable ? 0 : 1 / mass,
    inertia: 0.5 * mass * r * r,
    invInertia: immovable ? 0 : 2 / (mass * r * r),
    baseInvMass: 1 / mass,
    baseInvInertia: 2 / (mass * r * r),
    restitution: mat.restitution,
    friction: mat.friction,
    material: materialName,
    isStatic: !!opts.isStatic,
    pinned: !!opts.pinned,
    fixture: !!opts.fixture,
    dead: false,
    seed: (x * 31 + y * 17) | 0,
  };
}

export function makeBox(x, y, w, h, materialName, opts = {}) {
  const mat = MATERIALS[materialName] || MATERIALS.wood;
  const mass = w * h * mat.density;
  const immovable = opts.isStatic || opts.pinned;
  return {
    id: nextId++,
    shape: 'box',
    x, y, angle: opts.angle || 0,
    vx: opts.vx || 0, vy: opts.vy || 0, angVel: opts.angVel || 0,
    r: 0, w, h,
    mass,
    invMass: immovable ? 0 : 1 / mass,
    inertia: (mass * (w * w + h * h)) / 12,
    invInertia: immovable ? 0 : 12 / (mass * (w * w + h * h)),
    baseInvMass: 1 / mass,
    baseInvInertia: 12 / (mass * (w * w + h * h)),
    restitution: mat.restitution,
    friction: mat.friction,
    material: materialName,
    isStatic: !!opts.isStatic,
    pinned: !!opts.pinned,
    fixture: !!opts.fixture,
    dead: false,
    seed: (x * 31 + y * 17) | 0,
  };
}

// Pinning freezes a body in mid-air: the solver must treat it as
// immovable, or a heavy wheel rolling over a pinned plank pushes the
// plank down through the gap instead of rolling over it.
export function setPinned(body, value) {
  body.pinned = value;
  if (value) {
    body.vx = 0;
    body.vy = 0;
    body.angVel = 0;
    body.invMass = 0;
    body.invInertia = 0;
  } else {
    body.invMass = body.baseInvMass;
    body.invInertia = body.baseInvInertia;
  }
}

export function bodyCorners(b) {
  const c = Math.cos(b.angle);
  const s = Math.sin(b.angle);
  const hw = b.w / 2;
  const hh = b.h / 2;
  const local = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]];
  return local.map(([lx, ly]) => ({
    x: b.x + lx * c - ly * s,
    y: b.y + lx * s + ly * c,
  }));
}

function boxAxes(b) {
  const c = Math.cos(b.angle);
  const s = Math.sin(b.angle);
  return [{ x: c, y: s }, { x: -s, y: c }];
}

function projectOnto(points, ax) {
  let min = Infinity;
  let max = -Infinity;
  for (const p of points) {
    const d = p.x * ax.x + p.y * ax.y;
    if (d < min) min = d;
    if (d > max) max = d;
  }
  return { min, max };
}

// Every collision returns a list of contacts: one for circle pairs, and up
// to four for box-box (every corner of one box that lies inside the other).
// A flat stack needs two contact points per pair or the single corner
// contact torques the box over on its own.
function collide(a, b) {
  if (a.shape === 'circle' && b.shape === 'circle') {
    const c = collideCircleCircle(a, b);
    return c ? [c] : [];
  }
  if (a.shape === 'circle' && b.shape === 'box') {
    const c = collideCircleBox(a, b, true);
    return c ? [c] : [];
  }
  if (a.shape === 'box' && b.shape === 'circle') {
    const c = collideCircleBox(b, a, false);
    return c ? [c] : [];
  }
  return collideBoxBox(a, b);
}

function collideCircleCircle(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const distSq = dx * dx + dy * dy;
  const rSum = a.r + b.r;
  if (distSq >= rSum * rSum || distSq === 0) return null;
  const dist = Math.sqrt(distSq);
  const nx = dx / dist;
  const ny = dy / dist;
  return {
    nx, ny,
    pen: rSum - dist,
    px: a.x + nx * a.r,
    py: a.y + ny * a.r,
  };
}

function collideCircleBox(circle, box, circleIsA) {
  const c = Math.cos(-box.angle);
  const s = Math.sin(-box.angle);
  const dx = circle.x - box.x;
  const dy = circle.y - box.y;
  // Circle centre in the box's local frame.
  const lx = dx * c - dy * s;
  const ly = dx * s + dy * c;
  const hw = box.w / 2;
  const hh = box.h / 2;
  const cx = Math.max(-hw, Math.min(hw, lx));
  const cy = Math.max(-hh, Math.min(hh, ly));
  const ox = lx - cx;
  const oy = ly - cy;
  const distSq = ox * ox + oy * oy;
  if (distSq > circle.r * circle.r) return null;
  let nx;
  let ny;
  let pen;
  let px;
  let py;
  if (distSq > 0.0001) {
    const dist = Math.sqrt(distSq);
    // Local normal, rotated back to world space.
    const lnx = ox / dist;
    const lny = oy / dist;
    const wc = Math.cos(box.angle);
    const ws = Math.sin(box.angle);
    nx = lnx * wc - lny * ws;
    ny = lnx * ws + lny * wc;
    pen = circle.r - dist;
    px = box.x + cx * wc - cy * ws;
    py = box.y + cx * ws + cy * wc;
  } else {
    // Centre inside the box: push out along the shallowest axis.
    const pushX = hw - Math.abs(lx);
    const pushY = hh - Math.abs(ly);
    const wc = Math.cos(box.angle);
    const ws = Math.sin(box.angle);
    if (pushX < pushY) {
      const sign = lx >= 0 ? 1 : -1;
      nx = sign * wc;
      ny = sign * ws;
      pen = pushX + circle.r;
    } else {
      const sign = ly >= 0 ? 1 : -1;
      nx = -sign * ws;
      ny = sign * wc;
      pen = pushY + circle.r;
    }
    px = circle.x;
    py = circle.y;
  }
  // The geometry above gives the normal from the box toward the circle.
  // The contact normal must point from A to B, so flip it only when the
  // circle is A (then A-to-B runs circle-to-box).
  if (circleIsA) {
    nx = -nx;
    ny = -ny;
  }
  return { nx, ny, pen, px, py };
}

function collideBoxBox(a, b) {
  const axes = [...boxAxes(a), ...boxAxes(b)];
  const ca = bodyCorners(a);
  const cb = bodyCorners(b);
  let bestOverlap = Infinity;
  let bestAxis = null;
  for (const ax of axes) {
    const pa = projectOnto(ca, ax);
    const pb = projectOnto(cb, ax);
    const overlap = Math.min(pa.max, pb.max) - Math.max(pa.min, pb.min);
    if (overlap <= 0) return [];
    if (overlap < bestOverlap) {
      bestOverlap = overlap;
      bestAxis = ax;
    }
  }
  // Normal points from A to B.
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let nx = bestAxis.x;
  let ny = bestAxis.y;
  if (dx * nx + dy * ny < 0) {
    nx = -nx;
    ny = -ny;
  }
  // Contact points: every corner of one box that lies inside the other,
  // each carrying the pair's penetration. Two corners on a flat face give
  // a symmetric pair of impulses, so a resting box does not torque over.
  const contacts = [];
  const inside = (p, box) => {
    const c = Math.cos(-box.angle);
    const s = Math.sin(-box.angle);
    const lx = (p.x - box.x) * c - (p.y - box.y) * s;
    const ly = (p.x - box.x) * s + (p.y - box.y) * c;
    return Math.abs(lx) <= box.w / 2 + 0.5 && Math.abs(ly) <= box.h / 2 + 0.5;
  };
  const add = (p) => {
    for (const c of contacts) {
      if (Math.abs(c.px - p.x) < 2 && Math.abs(c.py - p.y) < 2) return;
    }
    contacts.push({ nx, ny, pen: bestOverlap, px: p.x, py: p.y });
  };
  for (const p of ca) if (inside(p, b)) add(p);
  for (const p of cb) if (inside(p, a)) add(p);
  if (contacts.length === 0) {
    // Deep overlap with no corner inside (crossed boxes): fall back to the
    // midpoint of the two centres as a single contact.
    contacts.push({
      nx, ny, pen: bestOverlap,
      px: (a.x + b.x) / 2, py: (a.y + b.y) / 2,
    });
  }
  return contacts;
}

function applyImpulse(a, b, c) {
  const raX = c.px - a.x;
  const raY = c.py - a.y;
  const rbX = c.px - b.x;
  const rbY = c.py - b.y;
  const vaX = a.vx - a.angVel * raY;
  const vaY = a.vy + a.angVel * raX;
  const vbX = b.vx - b.angVel * rbY;
  const vbY = b.vy + b.angVel * rbX;
  const rvx = vbX - vaX;
  const rvy = vbY - vaY;
  const vn = rvx * c.nx + rvy * c.ny;
  if (vn > 0) return 0;
  const raCn = raX * c.ny - raY * c.nx;
  const rbCn = rbX * c.ny - rbY * c.nx;
  const massSum = a.invMass + b.invMass
    + raCn * raCn * a.invInertia + rbCn * rbCn * b.invInertia;
  if (massSum === 0) return 0;
  const restitution = vn < -60 ? Math.max(a.restitution, b.restitution) : 0;
  let jn = -(1 + restitution) * vn / massSum;
  const ix = jn * c.nx;
  const iy = jn * c.ny;
  a.vx -= ix * a.invMass;
  a.vy -= iy * a.invMass;
  a.angVel -= a.invInertia * (raX * iy - raY * ix);
  b.vx += ix * b.invMass;
  b.vy += iy * b.invMass;
  b.angVel += b.invInertia * (rbX * iy - rbY * ix);
  // Friction, from the same contact.
  const tx = -c.ny;
  const ty = c.nx;
  const vt = rvx * tx + rvy * ty;
  const mu = Math.sqrt(a.friction * b.friction);
  let jt = -vt / massSum;
  const maxFriction = jn * mu;
  jt = Math.max(-maxFriction, Math.min(maxFriction, jt));
  const fx = jt * tx;
  const fy = jt * ty;
  a.vx -= fx * a.invMass;
  a.vy -= fy * a.invMass;
  a.angVel -= a.invInertia * (raX * fy - raY * fx);
  b.vx += fx * b.invMass;
  b.vy += fy * b.invMass;
  b.angVel += b.invInertia * (rbX * fy - rbY * fx);
  return Math.abs(jn);
}

function positionalCorrection(a, b, c) {
  const percent = 0.4;
  const slop = 0.5;
  const totalInv = a.invMass + b.invMass;
  if (totalInv === 0) return;
  const mag = (Math.max(c.pen - slop, 0) / totalInv) * percent;
  const cx = c.nx * mag;
  const cy = c.ny * mag;
  a.x -= cx * a.invMass;
  a.y -= cy * a.invMass;
  b.x += cx * b.invMass;
  b.y += cy * b.invMass;
}

function stepBody(b, dt, wind, gravityOn) {
  if (b.isStatic || b.pinned) {
    b.vx = 0;
    b.vy = 0;
    b.angVel = 0;
    return;
  }
  const g = gravityOn ? WORLD.gravity : 0;
  let ax = wind;
  let ay = g;
  let drag = WORLD.airDrag;
  if (b.material === 'balloon') {
    ay -= WORLD.balloonLift;
    drag = WORLD.balloonDrag;
  }
  b.vx += ax * dt;
  b.vy += ay * dt;
  const damp = Math.max(0, 1 - drag * dt);
  b.vx *= damp;
  b.vy *= damp;
  b.angVel *= Math.max(0, 1 - 0.6 * dt);
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.angle += b.angVel * dt;
}

// One fixed step of dt seconds. Returns the strongest impact this step,
// so the game can play a thud scaled to how hard things hit.
export function stepWorld(world, dt) {
  const bodies = world.bodies;
  const wind = world.wind || 0;
  const gravityOn = world.gravityOn !== false;
  for (const b of bodies) stepBody(b, dt, wind, gravityOn);
  let hardest = 0;
  const contacts = [];
  for (let i = 0; i < bodies.length; i++) {
    const a = bodies[i];
    for (let j = i + 1; j < bodies.length; j++) {
      const b = bodies[j];
      if (a.isStatic && b.isStatic) continue;
      if (a.pinned && b.pinned) continue;
      const found = collide(a, b);
      for (const c of found) contacts.push([a, b, c]);
    }
  }
  // Ten velocity passes keep stacks calm: a single contact point per pair
  // needs the repetition to settle, and the cost is small at this scale.
  for (let pass = 0; pass < 10; pass++) {
    for (const [a, b, c] of contacts) {
      const hit = applyImpulse(a, b, c);
      if (hit > hardest) hardest = hit;
    }
  }
  for (const [a, b, c] of contacts) positionalCorrection(a, b, c);
  return hardest;
}

export function applyExplosion(world, x, y, radius, power) {
  for (const b of world.bodies) {
    if (b.isStatic || b.pinned) continue;
    const dx = b.x - x;
    const dy = b.y - y;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    if (dist > radius + (b.shape === 'circle' ? b.r : Math.max(b.w, b.h) / 2)) continue;
    const fall = Math.max(0, 1 - dist / radius);
    // Blast direction, biased upward so things fly up as well as out.
    let nx = dx / dist;
    let ny = dy / dist - 0.35;
    const nLen = Math.sqrt(nx * nx + ny * ny) || 1;
    nx /= nLen;
    ny /= nLen;
    // The kick is capped so a bomb throws parts across the yard instead of
    // launching them thousands of pixels off the top of the world.
    const speed = Math.min(power * fall * b.invMass * 60, 1200);
    b.vx += nx * speed;
    b.vy += ny * speed;
    b.angVel += (Math.random() - 0.5) * 8;
  }
}

export function pointInBody(b, x, y) {
  if (b.shape === 'circle') {
    const dx = x - b.x;
    const dy = y - b.y;
    return dx * dx + dy * dy <= b.r * b.r;
  }
  const c = Math.cos(-b.angle);
  const s = Math.sin(-b.angle);
  const dx = x - b.x;
  const dy = y - b.y;
  const lx = dx * c - dy * s;
  const ly = dx * s + dy * c;
  return Math.abs(lx) <= b.w / 2 && Math.abs(ly) <= b.h / 2;
}

export function topBodyAt(world, x, y) {
  for (let i = world.bodies.length - 1; i >= 0; i--) {
    const b = world.bodies[i];
    if (b.isStatic && !b.fixture) continue;
    if (pointInBody(b, x, y)) return b;
  }
  return null;
}
