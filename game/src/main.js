// TUMBLEWORKS — the game loop and wiring: fixed-step simulation, HUD,
// toolbar and challenge buttons, demo-scene pre-stepping for screenshots,
// and challenge win handling. This file owns the page; the engine owns the
// physics, the renderer owns the pixels, input.js owns the pointer.

import { WORLD, TOOLS, CHALLENGES, SCENE_PRESTEPS } from './config.js';
import { stepWorld } from './physics.js';
import {
  buildStarterYard, clearYard, countParts, createWorld, SCENES,
  updateParticles,
} from './world.js';
import { render } from './render.js';
import { createInput } from './input.js';
import {
  awardChallenge, challengeProgress, setupChallenge,
} from './challenges.js';
import { isMuted, playClick, playThud, playWin, setMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const partsEl = document.getElementById('parts');
const goalEl = document.getElementById('goal');
const bannerEl = document.getElementById('banner');
const toolbarEl = document.getElementById('toolbar');
const challengeEl = document.getElementById('challenges');

const world = createWorld();
let score = 0;
let challengeState = null;
let currentTool = TOOLS[0];
let lastTime = performance.now();
let accumulator = 0;
let bannerTimer = null;

const game = {
  world,
  shakeBurst() {
    world.shake = 14;
  },
  onKey(key, event) {
    if (key === ' ') {
      event.preventDefault();
      togglePause();
      return;
    }
    const lower = key.toLowerCase();
    if (lower === 'c') {
      clearAll();
      return;
    }
    if (lower === 'g') {
      world.gravityOn = !world.gravityOn;
      document.getElementById('gravityBtn').textContent = world.gravityOn ? 'Gravity: On' : 'Gravity: Off';
      return;
    }
    const tool = TOOLS.find((t) => t.key === key);
    if (tool) selectTool(tool.id);
  },
};

const ui = createInput(canvas, game);
ui.tool = currentTool;

function selectTool(id) {
  const tool = TOOLS.find((t) => t.id === id);
  if (!tool) return;
  currentTool = tool;
  ui.tool = tool;
  for (const btn of toolbarEl.querySelectorAll('button[data-tool]')) {
    btn.classList.toggle('active', btn.dataset.tool === id);
  }
}

function buildToolbar() {
  for (const tool of TOOLS) {
    const btn = document.createElement('button');
    btn.dataset.tool = tool.id;
    btn.textContent = `${tool.label} ${tool.key}`;
    btn.title = `${tool.label} (hotkey ${tool.key})`;
    btn.addEventListener('click', () => {
      selectTool(tool.id);
      playClick();
    });
    toolbarEl.appendChild(btn);
  }
  selectTool('ball');
}

function buildChallengeButtons() {
  for (const def of Object.values(CHALLENGES)) {
    const btn = document.createElement('button');
    btn.dataset.challenge = def.id;
    btn.textContent = `${def.label} · ${def.points} pts`;
    btn.addEventListener('click', () => {
      challengeState = setupChallenge(world, def.id);
      goalEl.textContent = `${def.label} — ${def.points} points. ${challengeHint(def.id)}`;
      playClick();
    });
    challengeEl.appendChild(btn);
  }
}

function challengeHint(id) {
  if (id === 'tower') return 'Knock the gold crown off the tower!';
  if (id === 'basket') return 'Land a ball in the basket and keep it there!';
  return 'Topple every domino, gold one included!';
}

function showBanner(text) {
  bannerEl.textContent = text;
  bannerEl.classList.add('show');
  if (bannerTimer) clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => bannerEl.classList.remove('show'), 3200);
}

function onChallengeWin(points, label) {
  score += points;
  showBanner(`🏆 ${label} complete! +${points} points`);
  playWin();
}

function togglePause() {
  if (world.frozen) {
    // A demo scene frozen for a screenshot resumes on the first press.
    world.frozen = false;
    world.paused = false;
    document.getElementById('pauseBtn').textContent = '⏸ Pause';
    return;
  }
  world.paused = !world.paused;
  document.getElementById('pauseBtn').textContent = world.paused ? '▶ Resume' : '⏸ Pause';
}

function clearAll() {
  clearYard(world);
  challengeState = null;
  goalEl.textContent = 'Free play — build anything, then break it. Pick a challenge below for points.';
}

function wireControls() {
  document.getElementById('pauseBtn').addEventListener('click', () => {
    togglePause();
    playClick();
  });
  document.getElementById('clearBtn').addEventListener('click', () => {
    clearAll();
    playClick();
  });
  document.getElementById('gravityBtn').addEventListener('click', (event) => {
    world.gravityOn = !world.gravityOn;
    event.target.textContent = world.gravityOn ? 'Gravity: On' : 'Gravity: Off';
    playClick();
  });
  document.getElementById('soundBtn').addEventListener('click', (event) => {
    setMuted(!isMuted());
    event.target.textContent = isMuted() ? '🔇 Sound: Off' : '🔊 Sound: On';
    playClick();
  });
  const wind = document.getElementById('wind');
  const windVal = document.getElementById('windVal');
  wind.addEventListener('input', () => {
    world.wind = Number(wind.value);
    windVal.textContent = `${world.wind > 0 ? '+' : ''}${world.wind}`;
  });
}

function loadScene() {
  const params = new URLSearchParams(location.search);
  const scene = params.get('scene') || params.get('shot');
  const sceneMap = { start: 'collapse', play: 'bridge', end: 'domino' };
  const name = sceneMap[scene] || scene;
  if (name && SCENES[name]) {
    SCENES[name](world);
    const steps = SCENE_PRESTEPS[name] || 20;
    const dt = 1 / (WORLD.stepHz * WORLD.substeps);
    for (let i = 0; i < steps * WORLD.substeps; i++) {
      stepWorld(world, dt);
      world.time += dt;
    }
    // Freeze the action mid-flight for the screenshot, without the big
    // PAUSED overlay: a frozen demo scene still renders every frame.
    world.frozen = true;
    document.getElementById('pauseBtn').textContent = '▶ Resume';
    goalEl.textContent = 'TUMBLEWORKS — Build it. Break it. Build it better.';
  } else {
    buildStarterYard(world);
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  const elapsed = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  if (!world.paused && !world.frozen) {
    accumulator += elapsed;
    const dt = 1 / (WORLD.stepHz * WORLD.substeps);
    let guard = 0;
    let hardest = 0;
    while (accumulator >= dt && guard < 8) {
      hardest = Math.max(hardest, stepWorld(world, dt));
      updateParticles(world, dt);
      world.time += dt;
      accumulator -= dt;
      guard++;
    }
    if (hardest > 900) playThud(hardest / 4000);
    if (world.shake > 0) world.shake = Math.max(0, world.shake - elapsed * 30);
    if (world.challenge && challengeState && !world.challengeWon[world.challenge]) {
      const progress = challengeProgress(world, challengeState);
      if (progress.text) goalEl.textContent = progress.text;
      if (progress.done) {
        awardChallenge(world, world.challenge, onChallengeWin);
      }
    }
  }
  render(ctx, world, ui);
  scoreEl.textContent = String(score);
  partsEl.textContent = String(countParts(world));
}

buildToolbar();
buildChallengeButtons();
wireControls();
loadScene();
requestAnimationFrame(frame);
