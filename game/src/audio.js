// audio.js — a small WebAudio engine note, ring chime and harbour bell.
// One job: sound made in code, no files, started only after a user gesture.

export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let windGain = null;

  function ensureStarted() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return false;
    ctx = new AudioCtor();
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineGain = ctx.createGain();
    engineGain.gain.value = 0.0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
    const noise = ctx.createBufferSource();
    const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noise.buffer = buffer;
    noise.loop = true;
    windGain = ctx.createGain();
    windGain.gain.value = 0.0;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 900;
    noise.connect(windFilter).connect(windGain).connect(ctx.destination);
    noise.start();
    return true;
  }

  function setEngine(throttle, speedKt, running) {
    if (!ctx || !engineOsc) return;
    const t = ctx.currentTime;
    engineOsc.frequency.setTargetAtTime(52 + throttle * 88, t, 0.08);
    engineGain.gain.setTargetAtTime(running ? 0.018 + throttle * 0.035 : 0, t, 0.1);
    windGain.gain.setTargetAtTime(running ? Math.min(0.05, speedKt / 4200) : 0, t, 0.15);
  }

  function tone(freq, seconds, gainValue, type = 'sine', when = 0) {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = ctx.currentTime + when;
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(gainValue, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  return {
    ensureStarted,
    setEngine,
    ringChime() { tone(880, 0.5, 0.06); tone(1318, 0.7, 0.045, 'sine', 0.09); },
    dropWhistle() { tone(720, 0.35, 0.03, 'triangle'); },
    harbourBell() { tone(523, 1.1, 0.055); tone(784, 0.9, 0.03, 'sine', 0.16); },
    thud() { tone(72, 0.4, 0.09, 'sine'); },
    stallHorn() { tone(440, 0.22, 0.035, 'square'); },
  };
}
