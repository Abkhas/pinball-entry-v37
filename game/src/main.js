// Boot: build the stage, the case and the HUD, then run the table at a fixed
// 60 Hz step with the renderer free to draw as often as it likes.
import { createGame } from './game.js';
import { createStage } from './render3d.js';
import { createHud } from './hud.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { seedFromLocation } from './random.js';

const STEP = 1 / 60;
const canvas = document.getElementById('table');
const game = createGame(seedFromLocation());
const stage = createStage(canvas);
const hud = createHud();
const input = createInput(window);
const audio = createAudio();

let accumulator = 0;
let last = performance.now();
let rulesOpen = false;

function unlock() {
  audio.unlock();
}

window.addEventListener('pointerdown', unlock, { once: false });
window.addEventListener('keydown', unlock);

document.querySelectorAll('.suspect').forEach((node, index) => {
  node.addEventListener('pointerdown', (event) => {
    event.stopPropagation();
    if (game.state.phase === 'play') game.accuse(index);
  });
});

function handleMeta(taps) {
  for (const key of taps) {
    if (key === 'h' || key === 'escape') {
      rulesOpen = key === 'escape' ? false : !rulesOpen;
      hud.setRules(rulesOpen);
    } else if (key === 'm') {
      const muted = audio.toggleMute();
      game.say(muted ? 'MUSIC OFF' : 'MUSIC ON');
    }
  }
}

const recent = [];

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  const taps = input.takeTaps();
  handleMeta(taps);
  game.handleTaps(taps);
  accumulator += dt;
  let steps = 0;
  while (accumulator >= STEP && steps < 6) {
    game.update(STEP, input);
    accumulator -= STEP;
    steps += 1;
  }
  if (steps === 6) accumulator = 0;

  const events = game.state.events;
  if (events.length) {
    for (const event of events) {
      audio.play(event);
      recent.push({ t: Math.round(game.state.time * 10) / 10, type: event.type, value: event.value ?? 0 });
    }
    if (recent.length > 80) recent.splice(0, recent.length - 80);
    events.length = 0;
  }
  stage.update(game.state, dt);
  stage.render();
  hud.update(game.state, dt);
  audio.tick();
  requestAnimationFrame(frame);
}

window.addEventListener('resize', () => stage.resize());
document.addEventListener('visibilitychange', () => {
  last = performance.now();
  accumulator = 0;
});

// A read-only window for the automated play-through that captures screenshots;
// it exposes the live state, never a way to set it.
window.__alibi = {
  ready: true,
  state: game.state,
  game,
  stage,
  recent,
  snapshot() {
    const s = game.state;
    return {
      phase: s.phase,
      time: s.time,
      score: s.score.value,
      ball: { x: Math.round(s.ball.x), y: Math.round(s.ball.y), mode: s.ball.mode },
      clues: s.caseState.clues.length,
      ballClues: s.caseState.ballClues,
      solved: s.caseState.solved,
      counts: s.caseState.counts.slice(),
      certainty: game.certainty().map((p) => Math.round(p * 1000) / 1000),
      testimony: s.testimony,
      ballNumber: s.ballNumber,
      ballsLeft: s.ballsLeft,
      ledger: s.score.ledger.map((r) => ({ accused: r.accused, correct: r.correct, delta: r.delta, burned: r.burned })),
      verdict: s.verdict ? { correct: s.verdict.correct, accused: s.verdict.accused.name } : null,
      toast: { text: s.toast.text, detail: s.toast.detail, t: Math.round(s.toast.t * 100) / 100 },
      charge: Math.round(s.charge * 100) / 100,
      platedown: s.plateCooldowns.map((c) => c > 0),
    };
  },
};

requestAnimationFrame(frame);
