// Naming the killer. A correct accusation pays that suspect's jackpot and
// closes the case; a wrong one costs 200,000 and burns every clue gathered,
// because the case collapses and a fresh one opens with the same suspects.
import { CASE } from './config.js';
import { SUSPECTS, formatScore } from './suspects.js';
import { burnAll, certaintyOf } from './clues.js';
import { award, penalize, recordAccusation } from './scoring.js';

export function accuse(state, suspectIndex) {
  const caseState = state.caseState;
  const score = state.score;
  if (state.phase !== 'play' || suspectIndex < 0 || suspectIndex >= SUSPECTS.length) return null;
  const accused = SUSPECTS[suspectIndex];
  const culprit = SUSPECTS[caseState.culprit];
  const correct = suspectIndex === caseState.culprit;
  const odds = certaintyOf(caseState)[suspectIndex];
  const burned = correct ? 0 : burnAll(caseState);
  let delta = 0;
  if (correct) {
    delta = accused.payoff;
    award(score, delta);
  } else {
    // The cost is always the full 200,000: the score floors at zero, the bill does not.
    penalize(score, CASE.wrongPenalty);
    delta = -CASE.wrongPenalty;
  }
  const entry = recordAccusation(score, {
    caseNo: caseState.number,
    accused: accused.name,
    accusedIndex: suspectIndex,
    culprit: culprit.name,
    correct,
    delta,
    burned,
    odds,
  });
  return {
    correct,
    accused,
    culprit,
    delta,
    burned,
    odds,
    entry,
    jackpot: accused.payoff,
    penalty: CASE.wrongPenalty,
    scoreAfter: score.value,
  };
}

export function verdictText(verdict) {
  if (!verdict) return '';
  if (verdict.correct) {
    return `CASE CLOSED: ${verdict.accused.name} +${formatScore(verdict.jackpot)}`;
  }
  return `WRONG: ${verdict.accused.name} WALKS · ${formatScore(verdict.penalty)} GONE · ${verdict.burned} CLUES BURNED`;
}
