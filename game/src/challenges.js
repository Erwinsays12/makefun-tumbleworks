// TUMBLEWORKS — the three challenges: what each one sets up, how progress
// is measured live, and what counts as a win. A challenge is won once per
// setup; starting another challenge (or clearing the yard) resets it.

import { WORLD, CHALLENGES } from './config.js';
import { makeBox, makeCircle, topBodyAt } from './physics.js';
import { addBody, burstConfetti, clearYard } from './world.js';

export function challengeTitle(id) {
  return CHALLENGES[id] ? CHALLENGES[id].label : '';
}

export function challengePoints(id) {
  return CHALLENGES[id] ? CHALLENGES[id].points : 0;
}

// Each setup returns a small state object the progress check reads.
export function setupChallenge(world, id) {
  clearYard(world);
  world.challenge = id;
  if (id === 'tower') {
    const slabX = 640;
    addBody(world, makeBox(slabX, WORLD.groundY - 15, 260, 30, 'stone', { isStatic: true, fixture: true }));
    const crates = [];
    for (let row = 0; row < 3; row++) {
      const n = 3 - row;
      for (let i = 0; i < n; i++) {
        const x = slabX + (i - (n - 1) / 2) * 62;
        const crate = addBody(world, makeBox(x, WORLD.groundY - 60 - row * 62, 60, 60, 'wood'));
        crate.startX = x;
        crate.startY = WORLD.groundY - 60 - row * 62;
        crates.push(crate);
      }
    }
    const crown = addBody(world, makeBox(slabX, WORLD.groundY - 60 - 3 * 62, 54, 54, 'gold'));
    return { slabX, crates, crown };
  }
  if (id === 'basket') {
    const shelfX = 1020;
    const shelfY = WORLD.groundY - 200;
    addBody(world, makeBox(shelfX, shelfY + 15, 200, 30, 'stone', { isStatic: true, fixture: true }));
    addBody(world, makeBox(shelfX - 70, shelfY - 45, 14, 90, 'wood', { isStatic: true, fixture: true }));
    addBody(world, makeBox(shelfX + 70, shelfY - 45, 14, 90, 'wood', { isStatic: true, fixture: true }));
    addBody(world, makeBox(shelfX, shelfY - 7, 126, 14, 'wood', { isStatic: true, fixture: true }));
    const ball = addBody(world, makeCircle(220, WORLD.groundY - 22, 22, 'rubber'));
    return { shelfX, shelfY, ball };
  }
  if (id === 'domino') {
    const startX = 300;
    const dominoes = [];
    for (let i = 0; i < 10; i++) {
      const mat = i === 9 ? 'gold' : 'wood';
      // 40 px spacing: a falling domino meets the next one early in its
      // fall, while it still spins fast, so the chain keeps its energy
      // all the way to the heavy gold last one.
      dominoes.push(addBody(world, makeBox(startX + i * 40, WORLD.groundY - 32, 16, 64, mat)));
    }
    const ball = addBody(world, makeCircle(180, WORLD.groundY - 22, 22, 'rubber', { vx: 460 }));
    return { dominoes, ball };
  }
  return null;
}

function tipped(b) {
  // A domino counts as down past ~35 degrees, or lying on the ground.
  const tilt = Math.abs(Math.atan2(Math.sin(b.angle), Math.cos(b.angle)));
  return tilt > 0.61 || b.y > WORLD.groundY - 20;
}

export function challengeProgress(world, state) {
  if (!world.challenge || !state) return { text: '', done: false };
  if (world.challenge === 'tower') {
    const c = state.crown;
    if (!c) return { text: '', done: false };
    // The crown counts as toppled once it has fallen to the bottom row's
    // height or lower (the tower's upper rows are gone) or 260 px sideways
    // from the tower.
    const fallen = c.y > WORLD.groundY - 130 || Math.abs(c.x - state.slabX) > 260;
    const standing = state.crates.filter(
      (b) => Math.abs(b.y - b.startY) < 25 && Math.abs(b.angle) < 0.3,
    ).length;
    return {
      text: `Knock the gold crown off the tower — ${standing} crates still standing`,
      done: fallen,
    };
  }
  if (world.challenge === 'basket') {
    const b = state.ball;
    if (!b) return { text: '', done: false };
    const inside = b.x > state.shelfX - 62 && b.x < state.shelfX + 62
      && b.y > state.shelfY - 90 && b.y < state.shelfY;
    const slow = Math.abs(b.vx) < 60 && Math.abs(b.vy) < 60;
    const dist = Math.max(0, Math.round(Math.hypot(b.x - state.shelfX, b.y - state.shelfY)));
    return {
      text: inside ? 'Ball is in the basket — hold it steady…' : `Land a ball in the basket — ${dist}px away`,
      done: inside && slow,
    };
  }
  if (world.challenge === 'domino') {
    const down = state.dominoes.filter(tipped).length;
    return {
      text: `Topple every domino — ${down} / ${state.dominoes.length} down`,
      done: down >= state.dominoes.length,
    };
  }
  return { text: '', done: false };
}

export function awardChallenge(world, id, onWin) {
  if (world.challengeWon[id]) return 0;
  world.challengeWon[id] = true;
  const cx = WORLD.width / 2;
  burstConfetti(world, cx, 240);
  onWin(CHALLENGES[id].points, CHALLENGES[id].label);
  return CHALLENGES[id].points;
}

export function bodyAt(world, x, y) {
  return topBodyAt(world, x, y);
}
