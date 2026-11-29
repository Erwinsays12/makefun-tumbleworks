// TUMBLEWORKS — pointer and keyboard play: click to spawn, drag to draw
// planks, a grab spring that drags parts with velocity steering, pin
// toggle, bomb, erase, and the hotkeys. All coordinates are converted from
// page space into the canvas's 1280x720 world space.

import { WORLD } from './config.js';
import { applyExplosion, makeBox, makeCircle, pointInBody, setPinned, topBodyAt } from './physics.js';
import { addBody, burstDust, explosionFx, removeBody } from './world.js';
import { playBoom, playClick, playPop } from './audio.js';

const PLANK_MIN = 30;
const PLANK_MAX = 340;

export function createInput(canvas, game) {
  const ui = {
    mouse: { x: WORLD.width / 2, y: 200 },
    mouseSeen: false,
    tool: null,
    plankStart: null,
    grabbed: null,
    grabOffset: { x: 0, y: 0 },
    dragging: false,
  };

  function toWorld(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * WORLD.width,
      y: ((event.clientY - rect.top) / rect.height) * WORLD.height,
    };
  }

  function spawnFromTool(tool, p) {
    const world = game.world;
    if (tool.shape === 'circle') {
      return addBody(world, makeCircle(p.x, p.y, tool.r, tool.material));
    }
    return addBody(world, makeBox(p.x, p.y, tool.w, tool.h, tool.material));
  }

  function spawnPlank(from, to) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const len = Math.hypot(dx, dy);
    if (len < PLANK_MIN) return null;
    const clamped = Math.min(len, PLANK_MAX);
    const mx = from.x + (dx / len) * (clamped / 2);
    const my = from.y + (dy / len) * (clamped / 2);
    const angle = Math.atan2(dy, dx);
    return addBody(
      game.world,
      makeBox(mx, my, clamped, 14, 'wood', { angle }),
    );
  }

  function detonate(p) {
    explosionFx(game.world, p.x, p.y);
    applyExplosion(game.world, p.x, p.y, 260, 220);
    game.shakeBurst();
    playBoom();
  }

  canvas.addEventListener('pointerdown', (event) => {
    canvas.setPointerCapture(event.pointerId);
    const p = toWorld(event);
    ui.mouse = p;
    ui.mouseSeen = true;
    ui.dragging = true;
    const tool = ui.tool;
    if (!tool) return;
    const world = game.world;
    if (tool.kind === 'spawn') {
      const body = spawnFromTool(tool, p);
      if (body) {
        burstDust(world, p.x, p.y, 6, '#ffffff');
        playPop();
      }
    } else if (tool.kind === 'drag-line') {
      ui.plankStart = { ...p };
    } else if (tool.kind === 'grab') {
      const body = topBodyAt(world, p.x, p.y);
      if (body && !body.isStatic) {
        ui.grabbed = body;
        ui.grabOffset = { x: body.x - p.x, y: body.y - p.y };
        body.angVel *= 0.2;
      }
    } else if (tool.kind === 'pin') {
      const body = topBodyAt(world, p.x, p.y);
      if (body && !body.isStatic) {
        setPinned(body, !body.pinned);
        playClick();
      }
    } else if (tool.kind === 'bomb') {
      detonate(p);
    } else if (tool.kind === 'erase') {
      const body = topBodyAt(world, p.x, p.y);
      if (body && !body.isStatic) {
        burstDust(world, body.x, body.y, 10, '#bbbbbb');
        removeBody(world, body);
        playClick();
      }
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    const p = toWorld(event);
    ui.mouse = p;
    ui.mouseSeen = true;
    if (ui.grabbed) {
      // Velocity steering: the grabbed part chases the cursor, capped so a
      // fling still feels like a throw and never teleports through walls.
      const b = ui.grabbed;
      const tx = p.x + ui.grabOffset.x;
      const ty = p.y + ui.grabOffset.y;
      const k = 18;
      const maxSpeed = 1400;
      b.vx = Math.max(-maxSpeed, Math.min(maxSpeed, (tx - b.x) * k));
      b.vy = Math.max(-maxSpeed, Math.min(maxSpeed, (ty - b.y) * k));
      b.angVel *= 0.85;
    }
  });

  function endPointer(event) {
    const p = toWorld(event);
    if (ui.plankStart && ui.tool && ui.tool.kind === 'drag-line') {
      const plank = spawnPlank(ui.plankStart, p);
      if (plank) playPop();
    }
    ui.plankStart = null;
    ui.grabbed = null;
    ui.dragging = false;
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    if (event.target && (event.target.tagName === 'INPUT' || event.target.tagName === 'SELECT')) return;
    game.onKey(event.key, event);
  });

  return ui;
}

export function grabIsActive(ui) {
  return !!ui.grabbed;
}

export function bodyUnderCursor(world, x, y) {
  return topBodyAt(world, x, y);
}

export function cursorInsideBody(b, x, y) {
  return pointInBody(b, x, y);
}
