// The three suspects and the evidence maths that turns clue counts into
// certainty. A clue is a lab result that points at one suspect; because a
// guilty party leaves more traces, a clue names the culprit 82% of the time
// and an innocent 9% of the time. That single number is the whole mystery.
import { SUSPECT_TINT } from './config.js';

export const SUSPECTS = [
  {
    id: 'lune',
    key: '1',
    name: 'VESPER LUNE',
    role: 'THE UNDERSTUDY',
    payoff: 2400000,
    tint: SUSPECT_TINT[0],
    motive: 'inherits the role, the flat and the insurance',
    alibi: 'claims a late rehearsal nobody saw',
  },
  {
    id: 'vale',
    key: '2',
    name: 'DR. ORSON VALE',
    role: 'THE CORONER',
    payoff: 1800000,
    tint: SUSPECT_TINT[1],
    motive: 'signed the death certificate before the body arrived',
    alibi: 'claims the morgue clock was wrong',
  },
  {
    id: 'rhee',
    key: '3',
    name: 'TAMSIN RHEE',
    role: 'THE LANDLADY',
    payoff: 1200000,
    tint: SUSPECT_TINT[2],
    motive: 'held the lease the victim was about to break',
    alibi: 'claims she was mopping the third-floor landing',
  },
];

export const HIT_CULPRIT = 0.82;
export const HIT_INNOCENT = 0.09;
const PRIOR = 1 / SUSPECTS.length;

export function suspectByKey(key) {
  return SUSPECTS.find((s) => s.key === key) || null;
}

export function suspectIndex(id) {
  return SUSPECTS.findIndex((s) => s.id === id);
}

// Posterior over the roster for a given tally of clues per suspect. This never
// looks at who is actually guilty: it is the honest reading of the evidence.
export function certainty(counts) {
  const weights = counts.map((n) => PRIOR * Math.pow(HIT_CULPRIT, n) * Math.pow(HIT_INNOCENT, counts.reduce((a, b) => a + b, 0) - n));
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  return weights.map((w) => w / sum);
}

// The suspect the evidence leans on hardest; ties go to the bigger jackpot.
export function strongest(counts) {
  let best = 0;
  for (let i = 1; i < counts.length; i += 1) {
    if (counts[i] > counts[best]) best = i;
    else if (counts[i] === counts[best] && SUSPECTS[i].payoff > SUSPECTS[best].payoff) best = i;
  }
  return best;
}

export function formatScore(n) {
  return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
