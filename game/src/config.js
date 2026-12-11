// Tuning constants for THE ALIBI. Sim units are millimetres on a 560 x 1040
// playfield: y grows downward toward the drain, exactly like the drawn table.
export const FIELD = { w: 560, h: 1040, drainY: 990 };

export const BALL = {
  r: 11,
  maxSpeed: 2800,
  mass: 1,
};

export const PHYS = {
  gravity: 1180,          // component of gravity down the inclined playfield
  airDrag: 0.16,          // per second, proportional to speed
  wallRestitution: 0.46,
  wallFriction: 0.06,
  bumperRestitution: 0.9,
  bumperKick: 690,
  slingKick: 560,
  flipperOmega: 26,       // rad/s swing
  flipperRestitution: 0.5,
  flipperFriction: 0.22,
  subStep: 0.0012,        // seconds of travel per physics slice
  maxSlices: 14,
};

export const SCORING = {
  bumper: 18000,
  sling: 3000,
  plate: 25000,
  clue: 25000,
  ramp: 60000,
  orbit: 15000,
  wrongAccusation: 200000,
  bumperHitsPerClue: 3,
};

export const CASE = {
  cluesNeeded: 5,
  balls: 3,
  wrongPenalty: 200000,
  confessionBonus: 250000,
};

// Twelve rival sleuths and the score to beat for each rung. The live rank is
// computed from the player's score, so the top bar always shows a real duel.
export const LADDER = [
  { name: 'DET. MARLOWE', score: 3100000, title: 'CHIEF INSPECTOR' },
  { name: 'SGT. OKONKWO', score: 2500000, title: 'INSPECTOR' },
  { name: 'INSP. HALVORSEN', score: 2100000, title: 'SENIOR SLEUTH' },
  { name: 'DET. BAPTISTE', score: 1800000, title: 'SENIOR SLEUTH' },
  { name: 'DET. KOVAC', score: 1500000, title: 'DETECTIVE' },
  { name: 'SGT. ANAND', score: 1200000, title: 'DETECTIVE' },
  { name: 'DET. PIKE', score: 900000, title: 'SLEUTH' },
  { name: 'CADET NAKAMURA', score: 650000, title: 'SLEUTH' },
  { name: 'CADET ORTEGA', score: 450000, title: 'ROOKIE SLEUTH' },
  { name: 'CADET WYNNE', score: 280000, title: 'ROOKIE SLEUTH' },
  { name: 'CADET FOSS', score: 140000, title: 'CADET' },
  { name: 'CADET BELL', score: 0, title: 'CADET' },
];

export const PALETTE = {
  ink: 0x07090b,
  playfield: 0x101a1c,
  rail: 0x2b333a,
  brass: 0xd8b552,
  blood: 0xc0392f,
  teal: 0x57a89c,
  cream: 0xe8dfc9,
  steel: 0x8c97a3,
};

// Per-suspect theme colours, mirrored by the HUD cards via CSS variables.
export const SUSPECT_TINT = ['#e0b64d', '#6fa8c8', '#c2554f'];
