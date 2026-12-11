// Score, the accusation ledger, and the live rank against the twelve rival
// sleuths. Rank is recomputed every frame, so the top bar always names the next
// score to beat rather than a static rank.
import { LADDER } from './config.js';

export function createScore() {
  return { value: 0, ledger: [], accusations: 0, correct: 0, wrong: 0 };
}

export function award(score, amount) {
  score.value += amount;
  return score.value;
}

// The penalty can never push the score below zero.
export function penalize(score, amount) {
  const applied = Math.min(score.value, amount);
  score.value -= applied;
  return applied;
}

export function recordAccusation(score, entry) {
  score.accusations += 1;
  if (entry.correct) score.correct += 1;
  else score.wrong += 1;
  score.ledger.unshift(entry);
  if (score.ledger.length > 3) score.ledger.length = 3;
  return entry;
}

export function rankOf(value) {
  let above = 0;
  let next = null;
  for (const rival of LADDER) {
    if (rival.score > value) {
      above += 1;
      if (!next) next = rival;
    }
  }
  const rank = Math.min(LADDER.length, above + 1);
  const rung = LADDER[rank - 1];
  return {
    rank,
    of: LADDER.length,
    title: rung ? rung.title : 'CADET',
    next: next ? next : null,
    top: LADDER[0],
  };
}
