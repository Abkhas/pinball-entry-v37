// The case loop: plunge, testify, gather clues, accuse, drain. This module owns
// the state the HUD and the renderer read, and nothing in it touches the DOM.
import { CASE, SCORING, BALL } from './config.js';
import { SUSPECTS } from './suspects.js';
import { createScore, award } from './scoring.js';
import { newCase, addClue, certaintyOf } from './clues.js';
import { accuse as resolveAccusation } from './accusation.js';
import { createBall, launch, speedOf } from './ball.js';
import { createFlippers, updateFlipper } from './flippers.js';
import { advance } from './physics.js';
import { captureRoute, enterRoute, advanceRoute } from './ramps.js';
import { serveBall, endBall, isDrained } from './drain.js';
import { PLATES, BUMPERS } from './table.js';
import { makeRng } from './random.js';

export function createGame(seed) {
  const rng = makeRng(seed);
  const state = {
    seed,
    rng,
    phase: 'title', // title | serve | play | over
    time: 0,
    ballNumber: 1,
    ballsLeft: CASE.balls,
    caseNumber: 1,
    caseState: newCase(rng, 1),
    score: createScore(),
    flippers: createFlippers(),
    ball: createBall(),
    testimony: 0,
    plateCooldowns: PLATES.map(() => 0),
    plateFlash: PLATES.map(() => 0),
    bumperFlash: BUMPERS.map(() => 0),
    charge: 0,
    plungerHeld: false,
    confessionAwarded: false,
    verdict: null,
    verdictT: 0,
    toast: { text: '', detail: '', t: 0 },
    events: [],
    stats: { clues: 0, accusations: 0 },
    stuckT: 0,
  };

  const ctx = {
    flippers: state.flippers,
    plateDown: (i) => state.plateCooldowns[i] > 0,
  };

  function say(text, detail = '') {
    state.toast = { text, detail, t: 2.4 };
  }

  function collectClue(source) {
    const who = addClue(state.caseState, rng);
    award(state.score, SCORING.clue);
    state.stats.clues += 1;
    const name = SUSPECTS[who].name;
    say(`+1 CLUE → ${name}`, `${source} · ${state.caseState.clues.length} OF ${CASE.cluesNeeded}`);
    state.events.push({ type: 'clue', index: who, name, source });
    if (state.caseState.solved && !state.confessionAwarded) {
      state.confessionAwarded = true;
      award(state.score, CASE.confessionBonus);
      say('FULL CONFESSION', `THE LAB NAMES ${SUSPECTS[state.caseState.culprit].name}`);
      state.events.push({ type: 'confession', index: state.caseState.culprit });
    }
    return who;
  }

  function handleEvent(e) {
    switch (e.type) {
      case 'bumper': {
        award(state.score, SCORING.bumper);
        const i = BUMPERS.findIndex((b) => b.id === e.id);
        if (i >= 0) state.bumperFlash[i] = 1;
        state.testimony += 1;
        if (state.testimony >= SCORING.bumperHitsPerClue) {
          state.testimony = 0;
          collectClue('INTERROGATION');
        }
        break;
      }
      case 'plate': {
        award(state.score, SCORING.plate);
        state.plateCooldowns[e.index] = 3.8;
        state.plateFlash[e.index] = 1;
        collectClue('HYPOTHESIS PLATE');
        break;
      }
      case 'sling':
        award(state.score, SCORING.sling);
        break;
      case 'ramp': {
        award(state.score, e.value);
        state.events.push({ type: 'ramp', id: e.id, name: e.name, value: e.value });
        if (e.clue) collectClue(e.name);
        break;
      }
      default:
        break;
    }
    if (e.type !== 'clue' && e.type !== 'confession') state.events.push(e);
  }

  function launchBall() {
    launch(state.ball, state.charge);
    state.phase = 'play';
    state.plungerHeld = false;
    state.charge = 0;
    state.events.push({ type: 'launch', power: 0.4 });
  }

  function openNextCase() {
    state.caseNumber += 1;
    state.caseState = newCase(rng, state.caseNumber);
    state.confessionAwarded = false;
    state.testimony = 0;
    state.plateCooldowns = state.plateCooldowns.map(() => 0);
  }

  function accuse(index) {
    if (state.phase !== 'play') return null;
    const verdict = resolveAccusation(state, index);
    if (!verdict) return null;
    state.verdict = verdict;
    state.verdictT = 3;
    state.events.push({ type: 'verdict', verdict });
    if (verdict.correct) {
      say(`CASE CLOSED · +${verdict.jackpot.toLocaleString('en-US')}`, `${verdict.accused.name} CONFESSES`);
    } else {
      say('WRONG ACCUSATION', `${verdict.burned} CLUES BURNED · −${verdict.penalty.toLocaleString('en-US')}`);
    }
    openNextCase();
    return verdict;
  }

  function start() {
    if (state.phase === 'title' || state.phase === 'over') {
      state.phase = 'serve';
      state.score = createScore();
      state.ballNumber = 1;
      state.ballsLeft = CASE.balls;
      state.caseNumber = 1;
      state.caseState = newCase(rng, 1);
      state.confessionAwarded = false;
      state.verdict = null;
      state.verdictT = 0;
      state.testimony = 0;
      state.plateCooldowns = state.plateCooldowns.map(() => 0);
      state.toast = { text: '', detail: '', t: 0 };
      serveBall(state, state.ball);
      state.events.push({ type: 'start' });
    }
  }

  function drain() {
    const report = endBall(state, state.ball);
    state.events.push({ type: 'drain', lost: report.lost, ballsLeft: report.ballsLeft, ended: report.ended });
    if (!report.ended) {
      say('DRAIN', report.lost > 0 ? `${report.lost} CLUES IN PROGRESS LOST` : 'NO CLUES TO LOSE');
    }
  }

  function stepBall(dt) {
    const ball = state.ball;
    if (ball.mode === 'ramp') {
      const exit = advanceRoute(ball, dt);
      if (exit) state.events.push(exit);
      return;
    }
    const prev = { x: ball.x, y: ball.y };
    const collisions = advance(ball, dt, ctx);
    for (const e of collisions) handleEvent(e);
    const route = captureRoute(ball, prev);
    if (route) handleEvent(enterRoute(ball, route));
    if (ball.mode === 'lane' && state.phase === 'play' && ball.y >= 899 && Math.abs(ball.vy) < 40) {
      state.phase = 'serve';
      state.charge = 0;
    }
    if (isDrained(ball) && state.phase === 'play') drain();
  }

  function handleTaps(taps) {
    for (const tap of taps) {
      if (tap === 'space') {
        if (state.phase === 'title' || state.phase === 'over') start();
      } else if (tap === '1' || tap === '2' || tap === '3') {
        accuse(Number(tap) - 1);
      }
    }
  }

  function update(dt, input) {
    const frame = Math.min(dt, 1 / 30);
    state.time += frame;

    const left = input.held.has('z') || input.held.has('arrowleft');
    const right = input.held.has('slash') || input.held.has('arrowright');
    updateFlipper(state.flippers[0], frame, left);
    updateFlipper(state.flippers[1], frame, right);

    if (state.phase === 'serve') {
      const pulling = input.held.has('space');
      if (pulling) state.charge = Math.min(1, state.charge + frame * 1.15);
      else if (state.charge > 0.03) launchBall();
      state.plungerHeld = pulling;
    }

    if (state.phase === 'play' || state.phase === 'serve') stepBall(frame);

    // Timers.
    for (let i = 0; i < state.plateCooldowns.length; i += 1) {
      state.plateCooldowns[i] = Math.max(0, state.plateCooldowns[i] - frame);
      state.plateFlash[i] = Math.max(0, state.plateFlash[i] - frame * 1.8);
    }
    for (let i = 0; i < state.bumperFlash.length; i += 1) {
      state.bumperFlash[i] = Math.max(0, state.bumperFlash[i] - frame * 2.6);
    }
    state.verdictT = Math.max(0, state.verdictT - frame);
    if (state.verdictT === 0) state.verdict = null;
    state.toast.t = Math.max(0, state.toast.t - frame);

    // A ball that stops dead up-table is nudged back into play.
    if (state.phase === 'play' && state.ball.mode === 'play' && speedOf(state.ball) < 14 && state.ball.y < 760) {
      state.stuckT += frame;
      if (state.stuckT > 2.5) {
        state.stuckT = 0;
        state.ball.vx += (state.rng() - 0.5) * 260;
        state.ball.vy -= 180;
        state.events.push({ type: 'nudge' });
      }
    } else {
      state.stuckT = 0;
    }
  }

  return {
    state,
    update,
    handleTaps,
    start,
    accuse,
    say,
    certainty: () => certaintyOf(state.caseState),
    ballRadius: BALL.r,
  };
}
