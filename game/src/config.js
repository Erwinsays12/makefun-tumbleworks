// TUMBLEWORKS — world constants, material table, tool table, challenge points.
// One file, one job: every number the game balances on lives here so the
// physics, the world builder and the renderer all agree on the same values.

export const WORLD = {
  width: 1280,
  height: 720,
  groundY: 640,
  gravity: 1700, // px per second squared
  stepHz: 60,
  substeps: 2,
  maxBodies: 140,
  airDrag: 0.12, // per-second velocity damping for free bodies
  balloonLift: 1250, // upward acceleration applied to balloons
  balloonDrag: 1.6,
  windMax: 260,
};

// Density is mass per square pixel, scaled so a 60 px crate feels right.
export const MATERIALS = {
  wood: {
    label: 'Wood',
    density: 0.0009,
    restitution: 0.15,
    friction: 0.55,
    fill: '#b07a3e',
    edge: '#7d5222',
    detail: 'grain',
  },
  steel: {
    label: 'Steel',
    density: 0.0022,
    restitution: 0.08,
    friction: 0.35,
    fill: '#8d99a8',
    edge: '#5b6673',
    detail: 'rivets',
  },
  rubber: {
    label: 'Rubber',
    density: 0.0006,
    restitution: 0.82,
    friction: 0.85,
    fill: '#d84a4a',
    edge: '#8f2b2b',
    detail: 'ring',
  },
  stone: {
    label: 'Stone',
    density: 0.0026,
    restitution: 0.02,
    friction: 0.7,
    fill: '#9a9a92',
    edge: '#6d6d66',
    detail: 'cracks',
  },
  glass: {
    label: 'Glass',
    density: 0.0005,
    restitution: 0.3,
    friction: 0.08,
    fill: 'rgba(170, 220, 235, 0.55)',
    edge: '#cfeef7',
    detail: 'shine',
  },
  balloon: {
    label: 'Balloon',
    density: 0.00008,
    restitution: 0.4,
    friction: 0.2,
    fill: '#e86aa8',
    edge: '#a83a72',
    detail: 'string',
  },
  gold: {
    label: 'Gold',
    density: 0.0016,
    restitution: 0.25,
    friction: 0.4,
    fill: '#f2c14e',
    edge: '#a67c1a',
    detail: 'crown',
  },
};

// The toolbar, in order. key is the hotkey, kind tells input.js what a
// click-drag does, spawn describes the body a click creates.
export const TOOLS = [
  { id: 'ball', label: 'Ball', key: '1', kind: 'spawn', shape: 'circle', r: 22, material: 'rubber' },
  { id: 'crate', label: 'Crate', key: '2', kind: 'spawn', shape: 'box', w: 56, h: 56, material: 'wood' },
  { id: 'plank', label: 'Plank', key: '3', kind: 'drag-line', material: 'wood' },
  { id: 'wheel', label: 'Wheel', key: '4', kind: 'spawn', shape: 'circle', r: 30, material: 'steel' },
  { id: 'domino', label: 'Domino', key: '5', kind: 'spawn', shape: 'box', w: 16, h: 64, material: 'wood' },
  { id: 'balloon', label: 'Balloon', key: '6', kind: 'spawn', shape: 'circle', r: 26, material: 'balloon' },
  { id: 'grab', label: 'Grab', key: '7', kind: 'grab' },
  { id: 'pin', label: 'Pin', key: '8', kind: 'pin' },
  { id: 'bomb', label: 'Bomb', key: '9', kind: 'bomb' },
  { id: 'erase', label: 'Erase', key: '0', kind: 'erase' },
];

export const CHALLENGES = {
  tower: { id: 'tower', label: 'Topple the Tower', points: 100 },
  basket: { id: 'basket', label: 'Basket Shot', points: 150 },
  domino: { id: 'domino', label: 'Domino Run', points: 200 },
};

// Demo scenes: how many fixed frames each pre-steps at load so a screenshot
// freezes the action mid-flight instead of at rest.
export const SCENE_PRESTEPS = {
  collapse: 20,
  bridge: 90,
  domino: 70,
  basket: 50,
};
