// Sound is synthesised at runtime: no files, no samples. A club bass line under
// the table, and short percussive answers for rails, bumpers, plates and the
// verdict. The context only starts after a player gesture, as browsers require.
const SCALE = [55, 65.41, 73.42, 82.41, 98, 110]; // A1 minor pentatonic-ish

export function createAudio() {
  let ctx = null;
  let master = null;
  let musicBus = null;
  let sfxBus = null;
  let muted = false;
  let started = false;
  let step = 0;
  let nextNote = 0;
  let bar = 0;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.7;
    master.connect(ctx.destination);

    sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.9;
    sfxBus.connect(master);

    musicBus = ctx.createGain();
    musicBus.gain.value = 0.22;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    musicBus.connect(comp);
    comp.connect(master);

    // A short, dark room so the clacks sit in a hall.
    const len = Math.floor(ctx.sampleRate * 1.4);
    const impulse = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch += 1) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    const verb = ctx.createConvolver();
    verb.buffer = impulse;
    const verbGain = ctx.createGain();
    verbGain.gain.value = 0.3;
    verb.connect(verbGain);
    verbGain.connect(master);
    sfxBus.connect(verb);

    nextNote = ctx.currentTime + 0.1;
    started = true;
    return ctx;
  }

  function noiseBuffer(seconds) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  function tone({ freq = 440, type = 'sine', dur = 0.12, gain = 0.3, when = 0, slideTo = null, bus = null }) {
    if (!ctx) return;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(gain, t + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(env);
    env.connect(bus || sfxBus);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise({ dur = 0.08, gain = 0.3, when = 0, type = 'highpass', freq = 1200, q = 0.8, bus = null }) {
    if (!ctx) return;
    const t = ctx.currentTime + when;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(dur + 0.02);
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const env = ctx.createGain();
    env.gain.setValueAtTime(gain, t);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(env);
    env.connect(bus || sfxBus);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  const sfx = {
    launch(power = 1) {
      noise({ dur: 0.16, gain: 0.16 * power, freq: 900, type: 'bandpass' });
      tone({ freq: 90, slideTo: 240, dur: 0.16, gain: 0.16, type: 'triangle' });
    },
    rail(power = 0.5) {
      const p = 0.05 + power * 0.16;
      noise({ dur: 0.04, gain: p, freq: 2600 });
      tone({ freq: 240 + power * 240, dur: 0.05, gain: p * 0.7, type: 'triangle' });
    },
    flipper(strength = 0.5) {
      tone({ freq: 150, slideTo: 70, dur: 0.07, gain: 0.1 + strength * 0.16, type: 'square' });
      noise({ dur: 0.03, gain: 0.06 + strength * 0.08, freq: 1800 });
    },
    bumper() {
      tone({ freq: 196, dur: 0.1, gain: 0.2, type: 'triangle' });
      tone({ freq: 98, dur: 0.14, gain: 0.16, type: 'sine' });
    },
    sling() {
      tone({ freq: 330, slideTo: 180, dur: 0.07, gain: 0.12, type: 'sawtooth' });
    },
    plate() {
      tone({ freq: 880, dur: 0.1, gain: 0.12 });
      tone({ freq: 1320, dur: 0.16, gain: 0.08, when: 0.02 });
    },
    ramp() {
      noise({ dur: 0.5, gain: 0.1, freq: 400, type: 'bandpass' });
      tone({ freq: 110, slideTo: 330, dur: 0.3, gain: 0.1, type: 'sawtooth' });
    },
    clue() {
      tone({ freq: 660, dur: 0.1, gain: 0.12 });
      tone({ freq: 990, dur: 0.12, gain: 0.1, when: 0.06 });
      tone({ freq: 1320, dur: 0.18, gain: 0.08, when: 0.12 });
    },
    confession() {
      for (let i = 0; i < 5; i += 1) tone({ freq: 440 * Math.pow(2, i / 6), dur: 0.18, gain: 0.09, when: i * 0.07 });
    },
    right() {
      const seq = [523.25, 659.25, 783.99, 1046.5];
      seq.forEach((f, i) => tone({ freq: f, dur: 0.24, gain: 0.13, when: i * 0.08, type: 'triangle' }));
    },
    wrong() {
      tone({ freq: 155, slideTo: 70, dur: 0.5, gain: 0.16, type: 'sawtooth' });
      noise({ dur: 0.3, gain: 0.1, freq: 240, type: 'lowpass' });
    },
    drain() {
      tone({ freq: 130, slideTo: 40, dur: 0.42, gain: 0.18, type: 'sine' });
      noise({ dur: 0.2, gain: 0.06, freq: 300, type: 'lowpass' });
    },
    start() {
      tone({ freq: 220, dur: 0.14, gain: 0.12, type: 'triangle' });
      tone({ freq: 330, dur: 0.2, gain: 0.1, type: 'triangle', when: 0.09 });
    },
  };

  // Music: a walking bass, a brushed hat every eighth, a chord on the bar line.
  function schedule() {
    if (!ctx || muted) return;
    const spb = 60 / 104;
    while (nextNote < ctx.currentTime + 0.4) {
      const s = step % 8;
      const root = SCALE[[0, 2, 3, 1][Math.floor(step / 8) % 4]];
      if (s % 2 === 0) {
        const note = [root, root * 1.5, root * 1.19, root * 1.33][s / 2];
        tone({ freq: note, dur: spb * 0.7, gain: 0.22, when: nextNote - ctx.currentTime, type: 'triangle', bus: musicBus });
      }
      if (s % 4 === 2) {
        noise({ dur: 0.05, gain: 0.05, freq: 5200, when: nextNote - ctx.currentTime, bus: musicBus });
      }
      if (s === 0) {
        tone({ freq: root * 4, dur: spb * 1.8, gain: 0.04, when: nextNote - ctx.currentTime, type: 'sine', bus: musicBus });
      }
      if (s === 6 && bar % 2 === 0) {
        tone({ freq: root * 6, dur: 0.1, gain: 0.035, when: nextNote - ctx.currentTime, type: 'sine', bus: musicBus });
      }
      step += 1;
      if (step % 8 === 0) bar += 1;
      nextNote += spb * 0.5;
    }
  }

  return {
    unlock() {
      ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume();
    },
    tick() {
      if (started) schedule();
    },
    play(event) {
      if (!ctx || muted || !event) return;
      switch (event.type) {
        case 'rail':
          sfx.rail(event.power || 0.4);
          break;
        case 'bumper':
          sfx.bumper();
          break;
        case 'plate':
          sfx.plate();
          break;
        case 'sling':
          sfx.sling();
          break;
        case 'flipper':
          sfx.flipper(event.power || 0.4);
          break;
        case 'ramp':
          sfx.ramp();
          break;
        case 'clue':
          sfx.clue();
          break;
        case 'confession':
          sfx.confession();
          break;
        case 'launch':
          sfx.launch(event.power || 0.8);
          break;
        case 'drain':
          sfx.drain();
          break;
        case 'start':
          sfx.start();
          break;
        case 'verdict':
          if (event.verdict && event.verdict.correct) sfx.right();
          else sfx.wrong();
          break;
        default:
          break;
      }
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.7;
      return muted;
    },
    get muted() {
      return muted;
    },
  };
}
