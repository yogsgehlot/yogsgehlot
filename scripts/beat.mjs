#!/usr/bin/env node
// Draws the beat in beat.json as animated SVGs in assets/, and puts it at the top of README.md. No dependencies.
//
//   node scripts/beat.mjs                                     draw the current beat again
//   BEAT_TITLE="beat: sad monsoon trap 7" BEAT_BY=octocat \
//   node scripts/beat.mjs                                     change the beat, then draw it
//
// The title comes from an issue that anyone can open, so only the known words and a number get through.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LETTERS, STEPS, THEMES, beatLink, drawGrid, letter, makeBeat, readTitle, solid } from '../docs/beat.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const STATE = path.join(ROOT, 'beat.json');
const README = path.join(ROOT, 'README.md');
const PAGE = 'https://yogsgehlot.github.io/yogsgehlot/';
const SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans',Helvetica,Arial,sans-serif";

const n = (v) => String(Math.round(v * 100) / 100);

const LAYOUTS = {
  wide: { w: 846, h: 398, name: [0, 24, 21], role: [846, 24, 'end'], letters: { y: 50, scale: 1.02, per: 6 }, grid: { y: 246, row: 17, cell: 11 }, words: [0, 384, 21], info: [846, 384, 'end'] },
  narrow: { w: 400, h: 632, name: [0, 24, 23], role: [0, 50, 'start'], letters: { y: 78, scale: 1.04, per: 3 }, grid: { y: 454, row: 19, cell: 13 }, words: [0, 600, 23], info: [0, 625, 'start'] },
};

function draw(beat, by, c, o) {
  const loop = (STEPS * 15) / beat.bpm; // seconds for two bars
  const at = (step) => (step / STEPS) * 100;
  // How bright a letter is: it lights up on a hit and fades. Hats stay dim, so nothing flashes hard many times a second.
  const strength = [1, 1, 0.45, 0.9, 0.85, 0.85];
  const glow = beat.rows.map((row, r) => {
    const frames = [];
    const hits = row.flatMap((v, i) => (v ? [i] : []));
    hits.forEach((i, k) => {
      const next = hits[k + 1] ?? STEPS;
      const fade = Math.min(next - 0.15, i + (r > 3 ? 5 : 3.2));
      const top = row[i] * strength[r];
      frames.push(`${n(at(i))}%{opacity:${n(top)}}`);
      frames.push(`${n(at(fade))}%{opacity:${n(fade < next - 0.2 ? 0 : top * 0.25)}}`);
      if (next < STEPS || k === hits.length - 1) frames.push(`${n(at(next - 0.1))}%{opacity:0}`);
    });
    if (hits[0] !== 0) frames.unshift('0%{opacity:0}');
    return `@keyframes k${r}{${frames.join('')}100%{opacity:0}}`;
  }).join('');

  const L = o.letters;
  const [lw, lh] = [120 * L.scale, 160 * L.scale];
  const gap = (o.w - L.per * lw) / (L.per - 1);
  const pads = LETTERS.map((_, i) => `<g transform="translate(${n((i % L.per) * (lw + gap))} ${n(L.y + Math.floor(i / L.per) * (lh + gap))})scale(${L.scale})">${letter(i, c)}${solid(i, c, `class="p p${i}"`)}</g>`).join('\n');

  const G = o.grid;
  const grid = drawGrid(beat, c, { w: o.w, ...G });
  const jumps = beat.rows[0].map((_, i) => `${n(at(i))}%{transform:translateX(${grid.x(i)}px)}`).join('');

  const css = `text{font-family:${SANS};fill:${c.ink}}.t{font-weight:600}.u{font-size:${o.w > 500 ? 16 : 17}px;fill:${c.quiet}}
.p{opacity:0}.h{opacity:0}
@media (prefers-reduced-motion:no-preference){.p{animation:${n(loop)}s linear infinite}${LETTERS.map((_, i) => `.p${i}{animation-name:k${i}}`).join('')}.h{opacity:.16;animation:h ${n(loop)}s step-end infinite}}
${glow}@keyframes h{${jumps}}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${o.w}" height="${o.h}" viewBox="0 0 ${o.w} ${o.h}" role="img">
<title>YOGESH as a drum machine, playing a ${beat.words.join(' ')} beat</title>
<style>${css}</style>
<rect width="${o.w}" height="${o.h}" fill="${c.page}"/>
<text class="t" x="${o.name[0]}" y="${o.name[1]}" font-size="${o.name[2]}">Yogesh Gehlot</text>
<text class="u" x="${o.role[0]}" y="${o.role[1]}" text-anchor="${o.role[2]}">AI/ML engineer and backend developer</text>
${pads}
<g transform="translate(0 ${G.y})">${grid.svg}</g>
<rect class="h" y="${G.y - 4}" width="${grid.wide}" height="${grid.height + 8}" fill="${c.ink}"/>
<text class="t" x="${o.words[0]}" y="${o.words[1]}" font-size="${o.words[2]}">${beat.words.join(' ')}</text>
<text class="u" x="${o.info[0]}" y="${o.info[1]}" text-anchor="${o.info[2]}">${beat.bpm} BPM, made by ${by}</text>
</svg>
`;
}

const state = JSON.parse(fs.readFileSync(STATE, 'utf8'));
if (process.env.BEAT_TITLE !== undefined) {
  const wanted = readTitle(process.env.BEAT_TITLE);
  const by = process.env.BEAT_BY || '';
  if (!wanted || !/^[A-Za-z0-9-]{1,39}$/.test(by)) {
    console.error('This is not a beat the machine knows.');
    process.exit(2);
  }
  Object.assign(state, { words: wanted.words, seed: wanted.seed, by });
  fs.writeFileSync(STATE, `${JSON.stringify(state, null, 2)}\n`);
}

const beat = makeBeat(state.words, state.seed);
fs.mkdirSync(path.join(ROOT, 'assets'), { recursive: true });
for (const [shape, layout] of Object.entries(LAYOUTS)) {
  for (const [theme, colours] of Object.entries(THEMES)) {
    const text = draw(beat, state.by, colours, layout);
    fs.writeFileSync(path.join(ROOT, 'assets', `beat-${shape}-${theme}.svg`), text);
    console.log(`beat-${shape}-${theme}.svg  ${(text.length / 1024).toFixed(1)} KB`);
  }
}

const block = `<!-- beat:start -->
<p>
<a href="${PAGE}${beatLink(beat)}">
<picture>
  <source media="(max-width: 640px) and (prefers-color-scheme: dark)" srcset="assets/beat-narrow-dark.svg">
  <source media="(max-width: 640px)" srcset="assets/beat-narrow-light.svg">
  <source media="(prefers-color-scheme: dark)" srcset="assets/beat-wide-dark.svg">
  <img src="assets/beat-wide-light.svg" width="100%" alt="Yogesh Gehlot, AI/ML engineer and backend developer. The letters of YOGESH are a drum machine, playing a ${state.words.join(' ')} beat made by ${state.by}.">
</picture>
</a>
</p>
<!-- beat:end -->`;
const readme = fs.readFileSync(README, 'utf8');
if (!/<!-- beat:start -->[\s\S]*<!-- beat:end -->/.test(readme)) throw new Error('README.md needs the two beat markers');
fs.writeFileSync(README, readme.replace(/<!-- beat:start -->[\s\S]*<!-- beat:end -->/, () => block));
console.log(`${state.words.join(' ')} ${state.seed}, ${beat.bpm} BPM, by ${state.by}`);
