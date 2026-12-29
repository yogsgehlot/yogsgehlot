// The beat machine, shared by the README picture (scripts/beat.mjs) and the page with sound (docs/index.html).
// Three words and a number always give the same beat, so a beat is small enough to fit in an issue title.

export const WORDS = [
  ['calm', 'happy', 'sad', 'romantic', 'dreamy', 'hopeful', 'restless', 'fierce'],
  ['morning', 'monsoon', 'midnight', 'sunset', 'highway', 'desert', 'festival', 'deadline'],
  ['lo-fi', 'trap', 'brass', 'phonk', 'EDM'],
];
export const STEPS = 32; // two bars of sixteenth notes
export const LETTERS = ['Y', 'O', 'G', 'E', 'S', 'H'];
export const DRUMS = ['kick', 'snare', 'hats', 'bass', 'chords', 'lead'];

const MOODS = { // scale, chord roots for four bars, tempo change, how busy
  calm: [[0, 2, 3, 5, 7, 9, 10], [0, 3, 0, 6], -6, 0.15],
  happy: [[0, 2, 4, 5, 7, 9, 11], [0, 4, 5, 3], 2, 0.45],
  sad: [[0, 2, 3, 5, 7, 8, 10], [0, 5, 2, 6], -6, 0.2],
  romantic: [[0, 2, 3, 5, 7, 8, 10], [5, 6, 0, 2], -4, 0.25],
  dreamy: [[0, 2, 4, 6, 7, 9, 11], [0, 1, 0, 1], -4, 0.2],
  hopeful: [[0, 2, 4, 5, 7, 9, 11], [3, 4, 5, 0], 0, 0.35],
  restless: [[0, 1, 3, 5, 7, 8, 10], [0, 1, 0, 6], 6, 0.6],
  fierce: [[0, 2, 3, 5, 7, 8, 11], [0, 5, 0, 4], 6, 0.7],
};
const ROOTS = { morning: 50, monsoon: 45, midnight: 47, sunset: 48, highway: 52, desert: 51, festival: 53, deadline: 49 };
const STYLES = { // tempo, swing, then the fixed steps of each part; "maybe" steps depend on the mood and the number
  'lo-fi': { bpm: 82, swing: 0.16, kick: [0, 10, 16, 26], kickMaybe: [7, 19, 23], snare: [4, 12, 20, 28], snareMaybe: [15, 31], hats: 2, chords: [0, 16], chordsMaybe: [6, 11, 22, 27], lead: [0, 3, 6, 8, 11, 14] },
  trap: { bpm: 140, swing: 0, kick: [0, 10, 16, 27], kickMaybe: [3, 6, 14, 19, 22], snare: [8, 24], snareMaybe: [30], hats: 2, rolls: [6, 14, 22, 28], chords: [0, 16], chordsMaybe: [12, 28], lead: [0, 3, 6, 10, 12, 14] },
  brass: { bpm: 134, swing: 0, kick: [0, 6, 16, 22], kickMaybe: [3, 11, 14, 27, 30], snare: [8, 24], snareMaybe: [15, 31], hats: 2, rolls: [14, 28], chords: [0, 3, 6, 16, 19, 22], chordsMaybe: [10, 12, 26, 28], lead: [0, 3, 6, 8, 11, 14] },
  phonk: { bpm: 132, swing: 0, kick: [0, 6, 12, 16, 22, 28], kickMaybe: [3, 10, 19, 26], snare: [8, 24], snareMaybe: [14, 30], hats: 2, rolls: [30], chords: [0, 16], chordsMaybe: [8, 24], lead: [0, 3, 6, 8, 10, 12, 14] },
  EDM: { bpm: 126, swing: 0, kick: [0, 4, 8, 12, 16, 20, 24, 28], kickMaybe: [30], snare: [4, 12, 20, 28], snareMaybe: [31], hats: 4, chords: [2, 5, 10, 13, 18, 21, 26, 29], chordsMaybe: [8, 24], lead: [0, 2, 4, 6, 8, 11, 14] },
};

function random(text) { // same text, same numbers, in every browser and in Node
  let a = 2166136261;
  for (const ch of text) a = Math.imul(a ^ ch.charCodeAt(0), 16777619);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const beatTitle = (beat) => `beat: ${beat.words.join(' ')} ${beat.seed}`;
export const beatLink = (beat) => `#${beat.words.join('-')}-${beat.seed}`;
export const readLink = (hash) => {
  const m = /^#([a-z]+)-([a-z]+)-([A-Za-z-]+)-(\d+)$/.exec(hash);
  return m && readTitle(`beat: ${m.slice(1).join(' ')}`);
};

// Reads "beat: calm midnight lo-fi 7". Returns null for anything else, so nobody can write free text on the README.
export function readTitle(title) {
  const m = /^beat: ([a-z]{1,12}) ([a-z]{1,12}) ([A-Za-z-]{1,12}) (\d{1,3})$/.exec(String(title).trim());
  if (!m || !WORDS.every((list, i) => list.includes(m[i + 1]))) return null;
  return makeBeat(m.slice(1, 4), Number(m[4]));
}

export function makeBeat(words, seed) {
  const [mood, scene, style] = words;
  const [scale, roots, tempo, busy] = MOODS[mood];
  const s = STYLES[style];
  const rnd = random(`${words.join(' ')} ${seed}`);
  const note = (degree, octave) => ROOTS[scene] + 12 * (octave + Math.floor(degree / 7)) + scale[((degree % 7) + 7) % 7];
  const part = () => Array(STEPS).fill(0);
  const [kick, snare, hats, bass, chords, lead] = DRUMS.map(part);

  const place = (row, always, maybe, chance, soft) => {
    for (const i of always) row[i] = 1;
    for (const i of maybe) if (rnd() < chance) row[i] = soft;
  };
  place(kick, s.kick, s.kickMaybe, 0.2 + busy * 0.6, 0.8);
  place(snare, s.snare, s.snareMaybe, busy * 0.7, 0.4);
  place(chords, s.chords, s.chordsMaybe, 0.25 + busy * 0.5, 0.7);
  for (let i = 0; i < STEPS; i++) {
    if (s.hats === 4 ? i % 4 === 2 : i % s.hats === 0) hats[i] = i % 4 === 0 ? 0.6 : 0.9;
    else if (rnd() < busy * 0.22) hats[i] = 0.35;
  }
  for (const at of s.rolls || []) if (rnd() < 0.35 + busy * 0.5) for (let i = at; i < Math.min(STEPS, at + 3); i++) hats[i] = Math.max(hats[i], 0.5 + (i - at) * 0.2);

  // The bass sits on the kick, and always starts a bar.
  const bassNotes = part();
  kick.forEach((v, i) => {
    if (!v && i % 16) return;
    if (style === 'EDM' ? i % 8 === 4 : i % 16 && rnd() < 0.25) return;
    bass[i] = i % 16 ? 0.8 : 1;
    bassNotes[i] = i % 16 > 9 && rnd() < 0.35 ? 4 : 0; // sometimes the fifth
  });

  // One short phrase. The second bar repeats it with a new ending, which is what makes it sound like a tune.
  const leadNotes = part();
  const rhythm = s.lead.filter((step) => step === 0 || rnd() < 0.5 + busy * 0.35);
  let degree = [0, 2, 4][Math.floor(rnd() * 3)];
  const phrase = rhythm.map((step) => {
    degree = Math.max(-2, Math.min(8, degree + [-2, -1, -1, 0, 1, 1, 2, 3][Math.floor(rnd() * 8)]));
    if (step % 8 === 0) degree = 2 * Math.round(degree / 2); // chord notes on the strong beats
    return [step, degree];
  });
  phrase.forEach(([step, d], i) => {
    const last = i >= phrase.length - 2;
    lead[step] = lead[step + 16] = step % 4 ? 0.75 : 1;
    leadNotes[step] = d;
    leadNotes[step + 16] = last ? d + (rnd() < 0.5 ? -1 : 2) : d;
  });

  return {
    words, seed, style, scene, mood,
    bpm: s.bpm + tempo,
    swing: s.swing,
    rows: [kick, snare, hats, bass, chords, lead],
    // Notes as MIDI numbers, for any of the four bars of the chord sequence.
    bassNote: (i, bar) => note(roots[bar % 4] + bassNotes[i], -1),
    chordNotes: (bar) => [0, 2, 4, 6].map((k) => { const m = note(roots[bar % 4] + k, 1); return m > 71 ? m - 12 : m; }),
    leadNote: (i, bar) => { // the tune follows the chords, and never gets shrill
      const root = roots[bar % 4];
      const m = note(leadNotes[i] + (root > 3 ? root - 7 : root), 2);
      return m > 84 ? m - 12 : m;
    },
  };
}

// ---------- drawing ----------

export const THEMES = {
  light: { page: '#ffffff', ink: '#1f2328', quiet: '#59636e', off: '#e4e8ec', pads: ['#f0a500', '#e5432d', '#2563eb', '#0f8f63', '#e86a9f', '#7a4fd0'] },
  dark: { page: '#0d1117', ink: '#f0f6fc', quiet: '#9198a1', off: '#232a33', pads: ['#ffb627', '#ff5c43', '#4c8dff', '#22b581', '#ff86b7', '#a27bf5'] },
};

// Each letter is one line, 120 wide and 160 high, drawn with a pen 40 wide.
export const SHAPES = [
  'M20 0V38A40 40 0 0 0 100 38V0M60 78V160',
  'M20 60A40 40 0 0 1 100 60V100A40 40 0 0 1 20 100Z',
  'M100 58A40 40 0 0 0 20 60V100A40 40 0 0 0 100 100V92H56',
  'M116 20H60A40 40 0 0 0 20 60V100A40 40 0 0 0 60 140H116M20 80H104',
  'M112 20H50A30 30 0 0 0 50 80H70A30 30 0 0 1 70 140H8',
  'M20 0V160M100 0V160M20 80H100',
];

// The grooves: the same line again and again with a thinner pen, in turn in the letter's colour and the page's.
export const letter = (i, c) => [40, 32, 24, 16, 8]
  .map((w, k) => `<path d="${SHAPES[i]}" fill="none" stroke="${k % 2 ? c.page : c.pads[i]}" stroke-width="${w}"/>`).join('');
// One row of blocks per instrument, 32 steps across the given width.
export function drawGrid(beat, c, { w, row, cell }) {
  const extra = 5; // a little more air after every beat
  const step = (w + extra - (STEPS / 4) * extra) / STEPS;
  const n = (v) => Math.round(v * 100) / 100;
  const x = (i) => n(i * step + Math.floor(i / 4) * extra);
  const wide = n(step - 3);
  const blocks = (hits, on) => hits.map((v, i) => (Boolean(v) === on ? `M${x(i)} ${on ? 0 : cell / 2 - 1}h${wide}v${on ? cell : 2}h${-wide}z` : '')).join('');
  const svg = beat.rows.map((hits, r) => `<g transform="translate(0 ${r * row})"><path d="${blocks(hits, false)}" fill="${c.off}"/><path d="${blocks(hits, true)}" fill="${c.pads[r]}"/></g>`).join('\n');
  return { svg, x, wide, height: 5 * row + cell };
}

export const solid = (i, c, more = '') => `<path ${more} d="${SHAPES[i]}" fill="none" stroke="${c.pads[i]}" stroke-width="40"/>`;
