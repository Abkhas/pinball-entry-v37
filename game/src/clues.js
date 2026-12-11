// An open case: who really did it, which clues have been gathered, and how
// many of them were found on the current ball. Five clues end the guessing:
// the lab report names the killer outright (the table calls it a confession).
import { CASE } from './config.js';
import { SUSPECTS, HIT_CULPRIT, certainty, strongest } from './suspects.js';

export function newCase(rng, number) {
  const culprit = rng.int(SUSPECTS.length);
  return {
    number,
    culprit,
    clues: [],
    counts: SUSPECTS.map(() => 0),
    ballClues: 0,
    solved: false,
  };
}

// Draw a clue. Most evidence points at the guilty party; the rest is noise on
// an innocent suspect. The player never chooses who a clue points at.
export function addClue(caseState, rng) {
  let who;
  if (rng() < HIT_CULPRIT) {
    who = caseState.culprit;
  } else {
    const others = SUSPECTS.map((_, i) => i).filter((i) => i !== caseState.culprit);
    who = rng.pick(others);
  }
  caseState.clues.push(who);
  caseState.counts[who] += 1;
  caseState.ballClues += 1;
  if (caseState.clues.length >= CASE.cluesNeeded) caseState.solved = true;
  return who;
}

export function recount(caseState) {
  caseState.counts = SUSPECTS.map(() => 0);
  for (const who of caseState.clues) caseState.counts[who] += 1;
  caseState.solved = caseState.clues.length >= CASE.cluesNeeded;
}

// Certainty shown on the cards. A confessed case is not a probability any more.
export function certaintyOf(caseState) {
  if (caseState.solved) {
    return SUSPECTS.map((_, i) => (i === caseState.culprit ? 1 : 0));
  }
  return certainty(caseState.counts);
}

export function strongestOf(caseState) {
  return caseState.solved ? caseState.culprit : strongest(caseState.counts);
}

export function cluesRemaining(caseState) {
  return Math.max(0, CASE.cluesNeeded - caseState.clues.length);
}

// Every clue in the case burns: a wrong accusation, or the end of a case.
export function burnAll(caseState) {
  const burned = caseState.clues.length;
  caseState.clues = [];
  caseState.ballClues = 0;
  recount(caseState);
  return burned;
}

// A drain only costs the clues found on the ball that drained.
export function dropBallClues(caseState) {
  const lost = Math.min(caseState.ballClues, caseState.clues.length);
  if (lost > 0) caseState.clues.splice(caseState.clues.length - lost, lost);
  caseState.ballClues = 0;
  recount(caseState);
  return lost;
}
