// The sounds of the beat machine, made in the browser. No samples and no libraries.
//
//   const kit = makeKit(audioContext, beat, output);
//   kit.play(drum, time, loudness, step, bar);

const hertz = (midi) => 440 * 2 ** ((midi - 69) / 12);

// How each style sounds. "wet" is the amount of echo from the room.
const SOUND = {
  'lo-fi': { kick: [120, 46, 0.24, 0.6], snare: [1500, 0.13, 0.72], hat: [6500, 0.035, 0.24], bass: 'soft', chords: 'keys', lead: 'flute', wet: 0.24, drive: 0, dust: true },
  trap: { kick: [150, 44, 0.3, 0.62], snare: [1900, 0.17, 0.82], hat: [8500, 0.03, 0.3], bass: '808', chords: 'pad', lead: 'bell', wet: 0.3, drive: 0 },
  brass: { kick: [160, 46, 0.28, 0.62], snare: [1900, 0.16, 0.82], hat: [8500, 0.03, 0.28], bass: '808', chords: 'horns', lead: 'horn', wet: 0.18, drive: 0 },
  phonk: { kick: [170, 42, 0.32, 0.6], snare: [1700, 0.16, 0.82], hat: [8000, 0.03, 0.3], bass: '808', chords: 'pad', lead: 'cowbell', wet: 0.2, drive: 6 },
  EDM: { kick: [190, 48, 0.26, 0.7], snare: [2000, 0.15, 0.72], hat: [8000, 0.05, 0.3], bass: 'saw', chords: 'stab', lead: 'pluck', wet: 0.24, drive: 0, duck: true },
};

const LEADS = { // waves with their pitch and loudness, then attack, decay, loudness and filter
  flute: { waves: [['triangle', 1, 1], ['sine', 2, 0.18]], attack: 0.02, decay: 0.5, level: 0.26, filter: 2400 },
  bell: { waves: [['sine', 1, 1], ['sine', 2.76, 0.3], ['sine', 5.4, 0.1]], attack: 0.003, decay: 0.9, level: 0.13, filter: 7000 },
  horn: { waves: [['sawtooth', 1, 0.6], ['sawtooth', 1.006, 0.6]], attack: 0.025, decay: 0.32, level: 0.3, filter: 2600 },
  cowbell: { waves: [['square', 1, 0.6], ['square', 1.48, 0.45]], attack: 0.002, decay: 0.26, level: 0.24, filter: 3800 },
  pluck: { waves: [['sawtooth', 1, 0.6], ['square', 1.004, 0.35]], attack: 0.003, decay: 0.24, level: 0.32, filter: 4200 },
};

const CHORDS = { // length is in steps
  keys: { waves: [['sine', 1, 1], ['triangle', 2, 0.14]], attack: 0.01, length: 9, level: 0.12, filter: 1500 },
  pad: { waves: [['sawtooth', 0.997, 0.5], ['sawtooth', 1.004, 0.5]], attack: 0.18, length: 15, level: 0.12, filter: 850 },
  horns: { waves: [['sawtooth', 0.996, 0.6], ['sawtooth', 1.005, 0.6]], attack: 0.02, length: 2.4, level: 0.17, filter: 2300 },
  stab: { waves: [['sawtooth', 0.994, 0.6], ['sawtooth', 1.006, 0.6]], attack: 0.004, length: 2, level: 0.17, filter: 3200 },
};

const noises = new WeakMap();
function noise(ctx) {
  if (!noises.has(ctx)) {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noises.set(ctx, buffer);
  }
  return noises.get(ctx);
}

function room(ctx) {
  const length = Math.floor(ctx.sampleRate * 1.6);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
  }
  return buffer;
}

function curve(amount) { // soft clipping
  const points = new Float32Array(1025);
  for (let i = 0; i < 1025; i++) points[i] = Math.tanh(((i - 512) / 512) * amount) / Math.tanh(amount);
  return points;
}

export function makeKit(ctx, beat, output) {
  const S = SOUND[beat.style];
  const stepTime = 15 / beat.bpm;

  const mix = ctx.createGain();
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -12;
  limiter.ratio.value = 8;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.16;
  const master = ctx.createGain();
  master.gain.value = 0.72;
  const ceiling = ctx.createWaveShaper(); // rounds off the last peaks, so nothing crackles
  ceiling.curve = curve(1.2);
  mix.connect(limiter).connect(master).connect(ceiling).connect(output);

  const music = ctx.createGain(); // everything except the drums, so the kick can push it down
  music.connect(mix);
  const echo = ctx.createConvolver();
  echo.buffer = room(ctx);
  const wet = ctx.createGain();
  wet.gain.value = S.wet;
  music.connect(wet).connect(echo).connect(mix);

  const low = ctx.createGain(); // the bass gets no echo
  if (S.drive) {
    const shaper = ctx.createWaveShaper();
    shaper.curve = curve(S.drive);
    const level = ctx.createGain();
    level.gain.value = 0.2;
    low.connect(shaper).connect(level).connect(mix);
  } else low.connect(mix);

  const envelope = (at, attack, top, length) => {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(Math.max(top, 0.0002), at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + attack + length);
    return gain;
  };
  const wave = (type, freq, at, length, target) => {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    osc.connect(target);
    osc.start(at);
    osc.stop(at + length);
    return osc;
  };
  const hiss = (type, freq, q, at, length, top) => {
    const source = ctx.createBufferSource();
    source.buffer = noise(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    source.connect(filter).connect(envelope(at, 0.001, top, length)).connect(mix);
    source.start(at, Math.random());
    source.stop(at + length + 0.05);
  };
  const tone = (voice, midi, at, length, top, target) => {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(voice.filter, at);
    filter.frequency.exponentialRampToValueAtTime(voice.filter * 0.45, at + voice.attack + length);
    filter.connect(envelope(at, voice.attack, top, length)).connect(target);
    for (const [type, ratio, level] of voice.waves) {
      const gain = ctx.createGain();
      gain.gain.value = level;
      gain.connect(filter);
      wave(type, hertz(midi) * ratio, at, voice.attack + length + 0.05, gain);
    }
  };

  const drums = [
    function kick(at, v) {
      const [from, to, length, level] = S.kick;
      const gain = envelope(at, 0.002, level * v, length);
      gain.connect(mix);
      wave('sine', from, at, length + 0.05, gain).frequency.exponentialRampToValueAtTime(to, at + 0.07);
      if (S.duck) {
        music.gain.cancelScheduledValues(at);
        music.gain.setValueAtTime(0.25, at);
        music.gain.linearRampToValueAtTime(1, at + stepTime * 2.6);
      }
    },
    function snare(at, v) {
      const [freq, length, level] = S.snare;
      hiss('bandpass', freq, 0.7, at, length, level * v);
      hiss('highpass', 5200, 0.5, at, length * 0.7, level * 0.35 * v);
      const body = envelope(at, 0.002, level * 0.5 * v, 0.09);
      body.connect(mix);
      wave('triangle', 210, at, 0.15, body).frequency.exponentialRampToValueAtTime(150, at + 0.08);
    },
    function hats(at, v) {
      const [freq, length, level] = S.hat;
      hiss('highpass', freq, 0.8, at, length, level * v);
    },
    function bass(at, v, step, bar) {
      const freq = hertz(beat.bassNote(step, bar));
      if (S.bass === '808') {
        const length = stepTime * 6;
        const gain = envelope(at, 0.004, 0.4 * v, length);
        gain.connect(low);
        const osc = wave('sine', freq * 1.6, at, length + 0.05, gain);
        osc.frequency.exponentialRampToValueAtTime(freq, at + 0.05);
        const edge = ctx.createGain(); // a little of the octave above, so phone speakers play it too
        edge.gain.value = 0.16;
        edge.connect(gain);
        wave('triangle', freq * 2, at, length + 0.05, edge);
      } else {
        const saw = S.bass === 'saw';
        tone({ waves: saw ? [['sawtooth', 1, 0.7], ['sine', 1, 0.6]] : [['triangle', 1, 1], ['sine', 2, 0.15]], attack: 0.006, filter: saw ? 900 : 700 }, beat.bassNote(step, bar), at, stepTime * (saw ? 1.8 : 4), 0.42 * v, saw ? music : low);
      }
    },
    function chords(at, v, step, bar) {
      const voice = CHORDS[S.chords];
      beat.chordNotes(bar).forEach((midi, i) => {
        const strum = S.chords === 'keys' ? i * 0.014 : 0;
        tone(voice, midi, at + strum, stepTime * voice.length, voice.level * v, music);
      });
    },
    function lead(at, v, step, bar) {
      const voice = LEADS[S.lead];
      tone(voice, beat.leadNote(step, bar), at, voice.decay, voice.level * v, music);
    },
  ];

  let dust; // the crackle of an old record, only for lo-fi
  if (S.dust) {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (Math.random() < 0.0004 ? 0.5 : 0.006);
    dust = ctx.createBufferSource();
    dust.buffer = buffer;
    dust.loop = true;
  }

  return {
    play: (drum, at, v = 1, step = 0, bar = 0) => drums[drum](at, v, step, bar),
    startDust(at) {
      if (!dust) return;
      const gain = ctx.createGain();
      gain.gain.value = 0.16;
      dust.connect(gain).connect(mix);
      dust.start(at);
    },
    // Fades out quickly, so a beat can be swapped without a click.
    stop(at) {
      ceiling.disconnect();
      const fade = ctx.createGain();
      fade.gain.setValueAtTime(1, at);
      fade.gain.linearRampToValueAtTime(0, at + 0.06);
      ceiling.connect(fade).connect(output);
      setTimeout(() => { fade.disconnect(); dust?.disconnect(); }, 200);
    },
  };
}
