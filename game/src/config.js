// Button & Broom — sheet geometry, teams and tuning in one place.
// The sheet is drawn left (hack) to right (house) on a 1280x800 stage,
// seen from directly above, the way a skip reads the ice.

export const STAGE = { w: 1280, h: 800 };

export const SHEET = {
  left: 34,            // back of the delivery end
  right: 972,          // back line end of the sheet
  top: 118,
  bottom: 698,
  centreY: 408,
  hackX: 104,          // where every stone is released
  nearHogX: 292,
  farHogX: 612,        // a stone must cross this line to stay in play
  teeX: 812,           // centre of the house (the button)
  backLineX: 948,
  houseOuter: 148,     // 12-foot ring radius, in stage pixels
  houseMid: 99,        // 8-foot ring
  houseInner: 50,      // 4-foot ring
  button: 16,
  stoneR: 16,
};

export const MATCH = {
  ends: 4,
  stonesPerEnd: 6,     // per team; snappier than the full eight
};

export const TEAMS = [
  {
    id: 'you', name: 'YOU', club: 'Ember', human: true,
    handle: '#e8452c', handleDark: '#a52a17', glow: 'rgba(232,69,44,0.55)',
  },
  {
    id: 'ai', name: 'GLACIER', club: 'Glacier', human: false,
    handle: '#1f9fd0', handleDark: '#0f6390', glow: 'rgba(31,159,208,0.55)',
  },
];

export const PHYSICS = {
  friction: 104,       // px/s^2 of ice drag on a sliding stone
  sweepFriction: 0.52, // multiplier while the brooms are working
  sweepCurl: 0.42,     // sweeping also holds the stone straighter
  curlBase: 19,        // lateral px/s^2 from the turn, grows as speed dies
  restitution: 0.93,   // stone-on-stone bounce
  stopSpeed: 7,        // below this a stone is called at rest
  minWeight: 240,      // release speed at the bottom of the meter
  maxWeight: 620,      // release speed at the top (firm takeout)
};

// Named weights on the meter, so a player can call a shot like a skip.
export const WEIGHT_MARKS = [
  { at: 0.26, label: 'GUARD' },
  { at: 0.38, label: 'DRAW' },
  { at: 0.55, label: 'HIT & STAY' },
  { at: 0.78, label: 'TAKEOUT' },
];

export const DIFFICULTY = [
  { name: 'CLUB', aimError: 0.038, weightError: 32 },
  { name: 'LEAGUE', aimError: 0.025, weightError: 23 },
  { name: 'SKIP', aimError: 0.014, weightError: 13 },
];

export function weightToSpeed(weight) {
  return PHYSICS.minWeight + (PHYSICS.maxWeight - PHYSICS.minWeight) * weight;
}

export function speedToWeight(speed) {
  return (speed - PHYSICS.minWeight) / (PHYSICS.maxWeight - PHYSICS.minWeight);
}

// Release speed that lets a stone coast `distance` px and stop there.
export function drawSpeed(distance) {
  return Math.sqrt(2 * PHYSICS.friction * Math.max(0, distance));
}
