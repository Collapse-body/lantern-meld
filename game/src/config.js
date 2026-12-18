// game/src/config.js
export const W = 1280;
export const H = 720;

export const SUITS = [
  {
    id: 'ember',
    name: 'Ember',
    color: '#e86a3c',
    deep: '#6e2514',
    soft: '#fcebe4',
  },
  {
    id: 'tide',
    name: 'Tide',
    color: '#3b98b8',
    deep: '#154257',
    soft: '#e3f3f8',
  },
  {
    id: 'leaf',
    name: 'Leaf',
    color: '#5ea86f',
    deep: '#1f4b2c',
    soft: '#e6f5ea',
  },
  {
    id: 'star',
    name: 'Star',
    color: '#dca642',
    deep: '#5e400e',
    soft: '#fcf4df',
  },
];

export const LEVELS = [
  {
    name: 'Pip the Gull',
    title: 'Harbor Rookie',
    target: 200,
    skill: 0.35,
    handSize: 7,
    blurb: 'Plays by dockside instinct and chases the brightest melds first.',
  },
  {
    name: 'Madame Brine',
    title: 'Tide Reader',
    target: 300,
    skill: 0.65,
    handSize: 7,
    blurb: 'Tracks every discard like a shifting swell and rarely wastes a draw.',
  },
  {
    name: 'The Ninth Keeper',
    title: 'Lantern Warden',
    target: 400,
    skill: 0.92,
    handSize: 8,
    blurb: 'Guards the lighthouse table with patient traps and ruthless knock timing.',
  },
];

export const PALETTE = {
  ink: '#f4ebd7',
  dim: '#96a6b8',
  panel: '#121d2b',
  gold: '#e6b85c',
  table: '#142736',
  tableEdge: '#273f52',
};
