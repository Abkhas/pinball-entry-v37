// The drain: the gap under the flippers. Sinking there ends the ball and
// costs every clue gathered since that ball was served. Two more balls remain.
import { BALL, FIELD } from './config.js';
import { dropBallClues } from './clues.js';
import { LANE } from './table.js';

export function isDrained(ball) {
  return ball.mode === 'play' && ball.y > FIELD.drainY;
}

// Put a fresh ball on the plunger at the bottom of the launch lane.
export function serveBall(state, ball) {
  ball.mode = 'lane';
  ball.x = LANE.x;
  ball.y = LANE.restY;
  ball.vx = 0;
  ball.vy = 0;
  ball.z = BALL.r;
  ball.spin = 0;
  state.phase = 'serve';
  state.charge = 0;
  state.plateCooldowns = state.plateCooldowns.map(() => 0);
  state.testimony = 0;
}

// One ball is gone. Returns what the HUD has to say about it.
export function endBall(state, ball) {
  const lost = dropBallClues(state.caseState);
  const left = Math.max(0, state.ballsLeft - 1);
  state.ballsLeft = left;
  if (left > 0) {
    state.ballNumber += 1;
    serveBall(state, ball);
    return { lost, ballNumber: state.ballNumber, ballsLeft: left, ended: false };
  }
  state.phase = 'over';
  ball.mode = 'gone';
  return { lost, ballNumber: state.ballNumber, ballsLeft: 0, ended: true };
}
