// TUMBLEWORKS — everything the eye sees: sky gradient, sun, drifting
// clouds, hills, grassy ground, per-material body drawing, contact
// shadows, particles, the plank-drag preview, the spawn ghost and the
// grab spring line. No images: every pixel is drawn from code.

import { WORLD, MATERIALS } from './config.js';
import { bodyCorners } from './physics.js';
import { makeRng } from './random.js';

const rng = makeRng(20261129);
const CLOUDS = Array.from({ length: 6 }, (_, i) => ({
  x: rng() * WORLD.width,
  y: 50 + rng() * 140,
  scale: 0.7 + rng() * 0.9,
  speed: 6 + rng() * 10,
  seed: i,
}));
const HILLS = [
  { x: 120, y: WORLD.groundY, rx: 320, ry: 90, color: '#7fae6d' },
  { x: 620, y: WORLD.groundY, rx: 420, ry: 120, color: '#74a565' },
  { x: 1150, y: WORLD.groundY, rx: 360, ry: 100, color: '#7fae6d' },
];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, WORLD.groundY);
  sky.addColorStop(0, '#7ec3ee');
  sky.addColorStop(0.55, '#a8d8f2');
  sky.addColorStop(1, '#d9eefb');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WORLD.width, WORLD.groundY);
  // Sun with a soft halo.
  const sunX = 1120;
  const sunY = 92;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 90);
  halo.addColorStop(0, 'rgba(255, 236, 150, 0.9)');
  halo.addColorStop(1, 'rgba(255, 236, 150, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 90, sunY - 90, 180, 180);
  ctx.fillStyle = '#ffdf5e';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  for (const c of CLOUDS) {
    const cx = ((c.x + time * c.speed) % (WORLD.width + 220)) - 110;
    ctx.beginPath();
    ctx.ellipse(cx, c.y, 52 * c.scale, 20 * c.scale, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34 * c.scale, c.y + 6 * c.scale, 38 * c.scale, 16 * c.scale, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 36 * c.scale, c.y + 7 * c.scale, 34 * c.scale, 15 * c.scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Rolling hills behind the play field.
  for (const h of HILLS) {
    ctx.fillStyle = h.color;
    ctx.beginPath();
    ctx.ellipse(h.x, h.y + 30, h.rx, h.ry, 0, Math.PI, 0);
    ctx.fill();
  }
  // Grassy ground.
  const g = ctx.createLinearGradient(0, WORLD.groundY, 0, WORLD.height);
  g.addColorStop(0, '#69b455');
  g.addColorStop(1, '#4c8f3d');
  ctx.fillStyle = g;
  ctx.fillRect(0, WORLD.groundY, WORLD.width, WORLD.height - WORLD.groundY);
  ctx.fillStyle = '#7cc465';
  ctx.fillRect(0, WORLD.groundY, WORLD.width, 6);
  // Grass tufts, seeded so they never move.
  const grng = makeRng(99);
  ctx.strokeStyle = '#3f7d33';
  ctx.lineWidth = 2;
  for (let i = 0; i < 46; i++) {
    const x = grng() * WORLD.width;
    const y = WORLD.groundY + 8 + grng() * 60;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 3, y - 9);
    ctx.moveTo(x + 3, y);
    ctx.lineTo(x + 5, y - 8);
    ctx.stroke();
  }
}

function drawMaterialDetail(ctx, b) {
  const mat = MATERIALS[b.material];
  if (!mat) return;
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  const seed = b.seed || 0;
  if (b.shape === 'circle') {
    const r = b.r;
    if (mat.detail === 'ring') {
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (mat.detail === 'string' && b.material === 'balloon') {
      ctx.strokeStyle = '#5a4a52';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, r * 0.9);
      ctx.quadraticCurveTo(6, r * 1.6, -4, r * 2.1);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.35, -r * 0.4, r * 0.22, r * 0.32, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (b.material === 'steel') {
      // Wheel hub and spokes.
      ctx.fillStyle = '#3f4750';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#5b6673';
      ctx.lineWidth = 3;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + seed * 0.01;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.22, Math.sin(a) * r * 0.22);
        ctx.lineTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9);
        ctx.stroke();
      }
    }
    if (mat.detail === 'crown' || b.material === 'gold') {
      ctx.fillStyle = '#fff0b0';
      ctx.beginPath();
      const spikes = 5;
      for (let i = 0; i <= spikes * 2; i++) {
        const a = -Math.PI / 2 + (i / (spikes * 2)) * Math.PI * 1.5 - Math.PI * 0.25;
        const rr = i % 2 === 0 ? r * 0.62 : r * 0.34;
        const px = Math.cos(a) * rr;
        const py = Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
    if (b.material === 'glass') {
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-r * 0.4, -r * 0.1);
      ctx.lineTo(r * 0.1, -r * 0.55);
      ctx.stroke();
    }
  } else {
    const hw = b.w / 2;
    const hh = b.h / 2;
    if (mat.detail === 'grain') {
      ctx.strokeStyle = 'rgba(90, 55, 15, 0.5)';
      ctx.lineWidth = 1.5;
      const lines = Math.max(1, Math.floor(b.w / 34));
      for (let i = 0; i < lines; i++) {
        const y = -hh + ((i + 0.5) / lines) * b.h;
        ctx.beginPath();
        ctx.moveTo(-hw + 4, y);
        ctx.bezierCurveTo(-hw + b.w * 0.3, y + 3, hw - b.w * 0.3, y - 3, hw - 4, y);
        ctx.stroke();
      }
    }
    if (mat.detail === 'rivets') {
      ctx.fillStyle = '#3f4750';
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        ctx.beginPath();
        ctx.arc(sx * (hw - 7), sy * (hh - 7), 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (mat.detail === 'cracks') {
      ctx.strokeStyle = 'rgba(40, 40, 36, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-hw + 8, -hh + 6);
      ctx.lineTo(-hw + b.w * 0.4, -hh + b.h * 0.45);
      ctx.lineTo(-hw + b.w * 0.3, hh - 6);
      ctx.moveTo(hw - 10, -hh + 10);
      ctx.lineTo(hw - b.w * 0.45, 0);
      ctx.stroke();
    }
    if (mat.detail === 'shine') {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.moveTo(-hw + 6, -hh + 4);
      ctx.lineTo(-hw + b.w * 0.45, -hh + 4);
      ctx.lineTo(-hw + b.w * 0.3, hh - 4);
      ctx.lineTo(-hw + 6, hh - 4);
      ctx.closePath();
      ctx.fill();
    }
    if (b.material === 'gold') {
      ctx.fillStyle = '#a67c1a';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★', 0, 1);
    }
  }
  ctx.restore();
}

function drawBody(ctx, b) {
  const mat = MATERIALS[b.material];
  if (!mat) return;
  // Soft contact shadow on the ground.
  if (!b.isStatic && b.y + (b.shape === 'circle' ? b.r : b.h / 2) < WORLD.groundY + 2) {
    const groundGap = WORLD.groundY - (b.y + (b.shape === 'circle' ? b.r : b.h / 2));
    const alpha = Math.max(0, 0.22 - groundGap * 0.0009);
    if (alpha > 0.01) {
      const w = (b.shape === 'circle' ? b.r * 2 : b.w) * 0.9;
      ctx.fillStyle = `rgba(20, 40, 20, ${alpha})`;
      ctx.beginPath();
      ctx.ellipse(b.x, WORLD.groundY + 6, w / 2, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  ctx.fillStyle = mat.fill;
  ctx.strokeStyle = mat.edge;
  ctx.lineWidth = 2;
  if (b.shape === 'circle') {
    ctx.beginPath();
    ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    roundRect(ctx, -b.w / 2, -b.h / 2, b.w, b.h, 4);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
  drawMaterialDetail(ctx, b);
  if (b.pinned) {
    // A nail dot marks a pinned part.
    ctx.fillStyle = '#2b2b2b';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8e8e8';
    ctx.beginPath();
    ctx.arc(b.x - 1.5, b.y - 1.5, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  if (b.fixture) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 5]);
    if (b.shape === 'box') {
      const corners = bodyCorners(b);
      ctx.beginPath();
      ctx.moveTo(corners[0].x, corners[0].y);
      for (let i = 1; i < 4; i++) ctx.lineTo(corners[i].x, corners[i].y);
      ctx.closePath();
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    if (p.shape === 'rect') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.life * 6);
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

export function render(ctx, world, ui) {
  ctx.save();
  if (world.shake > 0.3) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawSky(ctx, world.time);
  for (const b of world.bodies) {
    if (b.isStatic && !b.fixture) continue;
    drawBody(ctx, b);
  }
  drawParticles(ctx, world.particles);
  // Plank-drag preview: a dashed line with end dots.
  if (ui.plankStart) {
    ctx.strokeStyle = '#5a3a12';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(ui.plankStart.x, ui.plankStart.y);
    ctx.lineTo(ui.mouse.x, ui.mouse.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#5a3a12';
    for (const p of [ui.plankStart, ui.mouse]) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Spawn ghost: only after the mouse has moved once, so screenshots stay clean.
  if (ui.mouseSeen && ui.tool && (ui.tool.kind === 'spawn' || ui.tool.kind === 'drag-line')) {
    const t = ui.tool;
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    if (t.shape === 'circle') {
      ctx.beginPath();
      ctx.arc(ui.mouse.x, ui.mouse.y, t.r, 0, Math.PI * 2);
      ctx.stroke();
    } else if (t.kind === 'drag-line') {
      ctx.beginPath();
      ctx.arc(ui.mouse.x, ui.mouse.y, 6, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.strokeRect(ui.mouse.x - t.w / 2, ui.mouse.y - t.h / 2, t.w, t.h);
    }
    ctx.restore();
    ctx.setLineDash([]);
  }
  // Grab spring line.
  if (ui.grabbed) {
    ctx.strokeStyle = 'rgba(40, 40, 40, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ui.grabbed.x, ui.grabbed.y);
    ctx.lineTo(ui.mouse.x, ui.mouse.y);
    ctx.stroke();
    ctx.fillStyle = '#2b2b2b';
    ctx.beginPath();
    ctx.arc(ui.mouse.x, ui.mouse.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Paused banner.
  if (world.paused) {
    ctx.fillStyle = 'rgba(20, 30, 45, 0.45)';
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⏸ PAUSED', WORLD.width / 2, WORLD.height / 2 - 10);
    ctx.font = '20px sans-serif';
    ctx.fillText('Press Space to resume', WORLD.width / 2, WORLD.height / 2 + 34);
  }
}
