#!/usr/bin/env node
// Draws the README figures into assets/ as animated SVGs. No dependencies: node scripts/figures.mjs
//
// Every figure comes in four files: wide and narrow (phone), each for GitHub's light and dark theme.
// Animations are plain CSS, and people who ask for reduced motion get a finished still picture.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets');

const THEMES = {
  light: { plate: '#f5f0e6', shade: '#eae3d5', ink: '#141210', body: '#4a463f', quiet: '#6b6559', line: '#cdc6b8', blue: '#2a6a9c', red: '#c43b27' },
  dark: { plate: '#14110e', shade: '#211c17', ink: '#f3ede1', body: '#c9c1b3', quiet: '#a0978a', line: '#443d34', blue: '#4f93c4', red: '#f0633f' },
};

const SERIF = "Georgia,'Times New Roman',serif";
const SANS = "'Helvetica Neue',Arial,sans-serif";
const MONO = "ui-monospace,SFMono-Regular,Menlo,Consolas,monospace";

const n = (v) => String(Math.round(v * 10) / 10);
const pct = (v) => `${Math.round(v * 10000) / 100}%`;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const dots = (points) => `M${points.map(([x, y]) => `${n(x)} ${n(y)}h0`).join('M')}`;

function random(seed) { // mulberry32, so every build draws the same picture
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const svg = (w, h, c, title, css, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">
<title>${esc(title)}</title>
<style>${css.replace(/\n\s*/g, '')}</style>
<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" fill="${c.plate}" stroke="${c.line}"/>
${body}
</svg>
`;

// ---------- 1. Hero: a nearest-neighbour search over what I do ----------

const POINTS = 400;
const SCENE = 5; // seconds per question
const QUESTIONS = ['what do you build?', "what's your day job?", 'what do you write about?', 'and after hours?'];

// Per question: where the query lands, then its three nearest points as [x, y, label, label dx, label dy, anchor].
const HERO = {
  wide: {
    w: 846, h: 420, field: [412, 36, 818, 388], spread: 64,
    head: { x: 36, name: 58, lines: [126, 178, 230], size: 46, role: [272, 294] },
    ask: { x: 36, rule: 326, y: 358, found: 384, w: 300 },
    label: 14,
    scenes: [
      [[642, 124], [618, 100, 'IntelliResearch AI', -12, 3, 'end'], [672, 104, 'MusicMind', 12, 4, 'start'], [652, 157, 'Architecture Generator', 12, 6, 'start']],
      [[508, 214], [484, 190, 'Laravel APIs', 0, -13, 'middle'], [543, 206, 'MySQL schemas', 12, 5, 'start'], [518, 248, 'Access control', 12, 6, 'start']],
      [[532, 326], [508, 302, 'How LLMs work', 0, -13, 'middle'], [566, 314, 'Linear algebra', 12, 5, 'start'], [544, 359, 'Generative AI', 12, 6, 'start']],
      [[700, 292], [672, 272, 'YogsBeatz', -12, 4, 'end'], [730, 274, 'ESP32', 12, 4, 'start'], [706, 327, 'Quantum computing', 0, 23, 'middle']],
    ],
  },
  narrow: {
    w: 400, h: 620, field: [22, 262, 378, 520], spread: 50,
    head: { x: 24, name: 48, lines: [108, 156, 204], size: 43, role: [240] },
    ask: { x: 24, rule: 544, y: 576, found: 602, w: 352 },
    label: 16,
    scenes: [
      [[125, 330], [104, 302, 'IntelliResearch AI', 0, -14, 'middle'], [159, 322, 'MusicMind', 12, 5, 'start'], [132, 365, 'Architecture Generator', 0, 25, 'middle']],
      [[285, 335], [266, 306, 'Laravel APIs', 0, -14, 'middle'], [296, 369, 'MySQL schemas', 0, 25, 'middle'], [251, 343, 'Access control', -12, 5, 'end']],
      [[115, 455], [94, 428, 'How LLMs work', 0, -14, 'middle'], [149, 447, 'Linear algebra', 12, 5, 'start'], [124, 489, 'Generative AI', 12, 6, 'start']],
      [[285, 455], [252, 446, 'YogsBeatz', -12, 5, 'end'], [312, 434, 'ESP32', 12, 4, 'start'], [288, 490, 'Quantum computing', 0, 25, 'middle']],
    ],
  },
};

function heroPoints(o) {
  const rnd = random(20);
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
  const [x0, y0, x1, y1] = o.field;
  const reach = o.scenes.map(([q, ...hits]) => Math.max(...hits.map((h) => dist(q, h))));
  const named = o.scenes.flatMap(([, ...hits]) => hits);
  const cloud = [];
  while (cloud.length < POINTS - named.length) {
    const home = o.scenes[Math.floor(rnd() * 4)][0];
    const p = rnd() < 0.25
      ? [x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0)]
      : [home[0] + gauss() * o.spread, home[1] + gauss() * o.spread];
    if (p[0] < x0 || p[0] > x1 || p[1] < y0 || p[1] > y1) continue;
    if (o.scenes.some(([q], i) => dist(q, p) < reach[i] + 4)) continue;
    if ([...cloud, ...named].some((other) => dist(other, p) < 6.5)) continue;
    cloud.push(p);
  }
  // The caption says "3 nearest", so make sure the picture really shows that.
  o.scenes.forEach(([q, ...hits], i) => {
    const nearest = [...cloud, ...named].sort((a, b) => dist(q, a) - dist(q, b)).slice(0, 3);
    if (!hits.every((h) => nearest.includes(h))) throw new Error(`question ${i + 1}: the labelled points are not the 3 nearest`);
  });
  return { cloud, named, reach };
}

function hero(c, o) {
  const { cloud, named, reach } = heroPoints(o);
  const total = SCENE * QUESTIONS.length;
  const at = o.scenes.map(([q]) => `transform:translate(${q[0]}px,${q[1]}px)`);
  const css = `
    text{font-family:${SANS};fill:${c.body}}
    .h{font:700 ${o.head.size}px ${SERIF};fill:${c.ink};letter-spacing:-.5px}
    .m{font:16px ${MONO};fill:${c.ink}}
    .n{font-size:${o.label}px;font-weight:700;fill:${c.ink};stroke:${c.plate};stroke-width:6px;stroke-linejoin:round;paint-order:stroke}
    .s,.t{opacity:0}.a0{opacity:1}
    .l{stroke:${c.red};stroke-width:1.6;fill:none;stroke-dasharray:1}
    .r{stroke:${c.red};fill:${c.red};fill-opacity:.07;transform-box:fill-box;transform-origin:center}
    .q{${at[0]}}
    .k{fill:${c.plate};transform:scaleX(0);transform-box:fill-box;transform-origin:right}
    @media (prefers-reduced-motion:no-preference){
    .s{animation:s ${total}s infinite}.t{animation:t ${total}s infinite}.l{animation:l ${total}s infinite}.n,.d{animation:n ${total}s infinite}
    .r{animation:r ${total}s infinite}.q{animation:q ${total}s infinite ease-in-out}.k{animation:k ${total}s infinite steps(22)}
    ${QUESTIONS.map((_, i) => `.a${i},.a${i} *{animation-delay:${i * SCENE - total}s}`).join('')}
    }
    @keyframes s{0%{opacity:0}1%,24%{opacity:1}25%,100%{opacity:0}}
    @keyframes t{0%,24.9%{opacity:1}25%,100%{opacity:0}}
    @keyframes k{0%{transform:scaleX(1)}5%,100%{transform:scaleX(0)}}
    @keyframes r{0%,4%{transform:scale(0)}7%,100%{transform:scale(1)}}
    @keyframes l{0%,5%{stroke-dashoffset:1}8%,100%{stroke-dashoffset:0}}
    @keyframes n{0%,7%{opacity:0}9%,100%{opacity:1}}
    @keyframes q{0%{${at[3]}}3%,25%{${at[0]}}28%,50%{${at[1]}}53%,75%{${at[2]}}78%,100%{${at[3]}}}`;
  const { head, ask } = o;
  const near = cloud.filter((_, i) => i % 3 === 0);
  const far = cloud.filter((_, i) => i % 3 !== 0);
  const body = `<path d="${dots(far)}" stroke="${c.line}" stroke-width="4" stroke-linecap="round"/>
<path d="${dots([...near, ...named])}" stroke="${c.quiet}" stroke-width="4" stroke-linecap="round" opacity=".75"/>
<text x="${head.x}" y="${head.name}" font-size="17" font-weight="700" style="fill:${c.ink}">Yogesh Gehlot</text>
<text class="h" y="${head.lines[0]}"><tspan x="${head.x}">AI that ships.</tspan><tspan x="${head.x}" y="${head.lines[1]}" fill="${c.quiet}">Backends that</tspan><tspan x="${head.x}" y="${head.lines[2]}" fill="${c.quiet}">don’t blink.</tspan></text>
${head.role.length > 1
    ? `<text x="${head.x}" y="${head.role[0]}" font-size="16">AI/ML engineer and backend developer</text>\n<text x="${head.x}" y="${head.role[1]}" font-size="16">Jodhpur, India</text>`
    : `<text x="${head.x}" y="${head.role[0]}" font-size="16.5">AI/ML engineer and backend developer</text>`}
<path d="M${ask.x} ${ask.rule}h${ask.w}" stroke="${c.line}"/>
<circle cx="${ask.x + 6}" cy="${ask.y - 5}" r="6" fill="${c.red}"/>
${QUESTIONS.map((q, i) => `<g class="t a${i}"><text class="m" x="${ask.x + 24}" y="${ask.y}">${esc(q)}</text><rect class="k" x="${ask.x + 22}" y="${ask.y - 16}" width="250" height="22"/></g>`).join('\n')}
<text x="${ask.x + 24}" y="${ask.found}" font-size="14">3 nearest of ${POINTS} points</text>
${o.scenes.map(([q, ...hits], i) => `<g class="s a${i}"><circle class="r" cx="${q[0]}" cy="${q[1]}" r="${n(reach[i] + 9)}"/>${hits.map(([x, y]) => `<path class="l" pathLength="1" d="M${q[0]} ${q[1]}L${x} ${y}"/>`).join('')}${hits.map(([x, y, label, dx, dy, anchor]) => `<circle class="d" cx="${x}" cy="${y}" r="5" fill="${c.ink}"/><text class="n" x="${x + dx}" y="${y + dy}" text-anchor="${anchor}">${label}</text>`).join('')}</g>`).join('\n')}
<circle class="q" r="7" fill="${c.red}" stroke="${c.plate}" stroke-width="2.5"/>`;
  return svg(o.w, o.h, c, 'Yogesh Gehlot. AI that ships. Backends that don’t blink. An animated nearest-neighbour search over my projects, job, writing and hobbies.', css, body);
}

// ---------- 2. Workflow: the 18 LangGraph nodes of the Architecture Generator ----------

// Turns corner points into a line with round corners, plus evenly walked points for the moving dot.
function track(corners, radius) {
  const pts = [corners[0]];
  let d = `M${corners[0].join(' ')}`;
  for (let i = 1; i < corners.length - 1; i++) {
    const [a, b, z] = [corners[i - 1], corners[i], corners[i + 1]];
    const toward = (p) => { const k = Math.min(radius, dist(b, p) / 2) / dist(b, p); return [b[0] + (p[0] - b[0]) * k, b[1] + (p[1] - b[1]) * k]; };
    const [s, e] = [toward(a), toward(z)];
    d += `L${s.map(n).join(' ')}Q${b.join(' ')} ${e.map(n).join(' ')}`;
    for (let t = 0; t <= 1.001; t += 0.25) pts.push([0, 1].map((k) => (1 - t) ** 2 * s[k] + 2 * t * (1 - t) * b[k] + t * t * e[k]));
  }
  pts.push(corners.at(-1));
  d += `L${corners.at(-1).join(' ')}`;
  const walked = pts.map((p, i) => (i ? dist(p, pts[i - 1]) : 0));
  return { d, pts, walked, length: walked.reduce((a, b) => a + b, 0) };
}

const FLOW = {
  wide: {
    w: 846, h: 404, speed: 270, font: 15, zone: [140, 140, 638, 158],
    // [name, x, y, label dx, label dy, anchor]
    stations: [
      ...['Requirements', 'Clarification', 'Compare options', 'Pattern search', 'Architecture'].map((s, i) => [s, 78 + i * 164, 76, 0, -20, 'middle']),
      ['Security review', 720, 190, 0, -20, 'middle'], ['Performance', 556, 190, 0, -20, 'middle'], ['Cost review', 392, 190, 0, -20, 'middle'], ['Final review', 228, 190, 0, -20, 'middle'],
      ['Fix', 474, 268, 0, 24, 'middle'],
      ...['Database', 'API', 'Plan', 'Code', 'Roadmap', 'Report', 'Cost', 'Diagram'].map((s, i) => [s, 84 + i * 99, 356, 0, -20, 'middle']),
    ],
    main: [[78, 76], [806, 76], [806, 190], [228, 190]],
    loop: [[228, 190], [228, 268], [720, 268], [720, 190]],
    again: [[720, 190], [228, 190]],
    out: [[228, 190], [34, 190], [34, 356], [777, 356]],
    chevrons: [[324, 76, 0], [806, 134, 90], [638, 190, 180], [350, 268, 0, 1], [600, 268, 0, 1], [34, 272, 90], [430, 356, 0]],
    notes: [['Rejected', 242, 246, 'start', 1], ['Approved', 88, 176, 'middle', 0]],
  },
  narrow: {
    w: 400, h: 790, speed: 210, font: 18, zone: [22, 247, 356, 168],
    stations: [
      ...['Requirements', 'Clarification', 'Compare options', 'Pattern search', 'Architecture', 'Security review', 'Performance review', 'Cost review', 'Final review'].map((s, i) => [s, 158, 50 + i * 43 + (i > 4 ? 6 : 0), 24, 6, 'start']),
      ['Fix', 58, 335, 17, 6, 'start'],
      ...['Database', 'API contract', 'Engineering plan', 'Code', 'Roadmap', 'Report', 'Cost estimate', 'Diagram'].map((s, i) => [s, 158, 447 + i * 43, 24, 6, 'start']),
    ],
    main: [[158, 50], [158, 400]],
    loop: [[158, 400], [58, 400], [58, 271], [158, 271]],
    again: [[158, 271], [158, 400]],
    out: [[158, 400], [158, 748]],
    chevrons: [[158, 158, 90], [58, 370, -90, 1], [58, 302, -90, 1], [158, 598, 90]],
    notes: [['Rejected', 104, 389, 'middle', 1]],
  },
};

function workflow(c, o) {
  if (o.stations.length !== 18) throw new Error(`the graph has 18 nodes, the figure ${o.stations.length}`);
  const radius = 16;
  const pause = 0.8;
  const legs = [o.main, o.loop, o.again, o.out].map((corners) => track(corners, radius));
  // One clock for the dot and for the lines it draws.
  let clock = 0;
  const stops = [];
  legs.forEach((leg, i) => {
    leg.start = clock;
    leg.pts.forEach((p, k) => { clock += leg.walked[k] / o.speed; if (k || !i) stops.push([clock, p]); });
    leg.end = clock;
    if (i === 0 || i === 2) { clock += pause; stops.push([clock, leg.pts.at(-1)]); }
  });
  const total = clock + 2.6;
  const f = (t) => pct(t / total);
  const [main, loop, again, out] = legs;
  const draw = (name, leg) => `@keyframes ${name}{0%,${f(leg.start)}{stroke-dashoffset:1}${f(leg.end)},100%{stroke-dashoffset:0}}`;
  const flash = (name, from, to) => `@keyframes ${name}{0%,${f(from)}{opacity:.35}${f(from + 0.15)},${f(to)}{opacity:1}${f(to + 0.3)},100%{opacity:.35}}`;
  const css = `
    text{font:${o.font}px ${SANS};fill:${c.ink}}
    .b,.p{fill:none;stroke:${c.line};stroke-width:4}
    .p{stroke:${c.ink};stroke-dasharray:1}.x{stroke:${c.red}}
    .o{fill:${c.plate};stroke:${c.ink};stroke-width:3}
    .y{font-weight:700}
    .g{opacity:0;fill:${c.red};stroke:${c.plate};stroke-width:3}
    @media (prefers-reduced-motion:no-preference){
    .p,.g,.y{animation:0s linear infinite;animation-duration:${n(total)}s}
    .p1{animation-name:a}.p2{animation-name:b}.p4{animation-name:d}.g{animation-name:g}.y1{animation-name:e}.y0{animation-name:h}
    }
    ${draw('a', main)}${draw('b', loop)}${draw('d', out)}
    ${flash('e', main.end + 0.1, loop.end)}${flash('h', again.end + 0.1, total - 0.5)}
    @keyframes g{0%{opacity:1;transform:translate(${o.main[0].join('px,')}px)}${stops.map(([t, p]) => `${f(t)}{transform:translate(${p.map(n).join('px,')}px)}`).join('')}${f(clock + 1.6)}{opacity:1}${f(clock + 2)},100%{opacity:0;transform:translate(${o.out.at(-1).join('px,')}px)}}`;
  const [zx, zy, zw, zh] = o.zone;
  const body = `<rect x="${zx}" y="${zy}" width="${zw}" height="${zh}" fill="${c.shade}"/>
<path class="b" d="${main.d}"/><path class="b" d="${loop.d}"/><path class="b" d="${out.d}"/>
<path class="p p2 x" pathLength="1" d="${loop.d}"/><path class="p p1" pathLength="1" d="${main.d}"/><path class="p p4" pathLength="1" d="${out.d}"/>
${o.chevrons.map(([x, y, turn, red]) => `<path transform="translate(${x} ${y})rotate(${turn})" d="M-7 -8L8 0L-7 8z" fill="${red ? c.red : c.ink}" stroke="${o.zone[1] < y && y < o.zone[1] + o.zone[3] ? c.shade : c.plate}" stroke-width="2"/>`).join('\n')}
${o.stations.map(([name, x, y, dx, dy, anchor]) => `<circle class="o" cx="${x}" cy="${y}" r="${name === 'Final review' ? 10 : 7}"/><text x="${x + dx}" y="${y + dy}" text-anchor="${anchor}"${name === 'Final review' ? ' font-weight="700"' : ''}>${name}</text>`).join('\n')}
${o.notes.map(([text, x, y, anchor, red]) => `<text class="y y${red}" x="${x}" y="${y}" text-anchor="${anchor}">${text}</text>`).join('\n')}
<circle class="g" r="9"/>`;
  return svg(o.w, o.h, c, 'The 18 steps of the AI Software Architecture Generator. The final review sends a rejected design to a fix step and back through the reviews.', css, body);
}

// ---------- 3. Results: three numbers from my machine learning projects ----------

const FRAUD = 492;
const NORMAL = 284315;

const RESULTS = {
  wide: { w: 846, h: 304, foot: 254, panels: [[30, 0], [306, 0], [582, 0]], rules: ['M282 34v236', 'M558 34v236'], width: 234, title: 19, text: 14 },
  narrow: { w: 400, h: 992, panels: [[26, 0], [26, 318], [26, 636]], rules: ['M26 312h348', 'M26 630h348'], width: 348, title: 23, text: 16.5 },
};

function results(c, o) {
  const css = `
    text{font:${o.text}px ${SANS};fill:${c.body}}
    .h{font:700 ${o.title}px ${SERIF};fill:${c.ink}}
    .v{font-weight:700;fill:${c.ink}}
    .g{transform-box:fill-box;transform-origin:left}
    @media (prefers-reduced-motion:no-preference){.g{animation:g 1.1s cubic-bezier(.2,.7,.2,1) both}}
    @keyframes g{from{transform:scaleX(0)}}`;
  const lead = o.title * 1.28;
  const head = (x, y, lines) => lines.map((line, i) => `<text class="h" x="${x}" y="${n(y + 50 + i * lead)}">${line}</text>`).join('');
  const foot = (x, y, lines) => lines.map((line, i) => `<text x="${x}" y="${n(y + i * o.text * 1.4)}">${line}</text>`).join('');
  const room = o.width - 52; // space kept for the value after the longest bar
  const thick = Math.round(o.text * 1.08); // bars are as tall as their label, so the values never touch
  const bar = (x, y, share, value, fill) => {
    const w = room * share;
    return `<path class="g" d="M${x} ${n(y)}h${n(w - 4)}q4 0 4 4v${thick - 8}q0 4 -4 4h${n(4 - w)}z" fill="${fill}"/><text class="v" x="${n(x + w + 8)}" y="${n(y + thick * 0.82)}">${value}</text>`;
  };
  const top = 50 + lead + o.text; // first line under the title
  const step = o.text * 1.4;

  const churn = ([x, y]) => {
    let at = y + top + 8;
    const key = [[c.red, 'Chosen'], [c.blue, 'Passed over']].map(([fill, name], i) => `<rect x="${n(x + i * o.text * 5.6)}" y="${n(at)}" width="11" height="11" fill="${fill}"/><text x="${n(x + 17 + i * o.text * 5.6)}" y="${n(at + 10.5)}">${name}</text>`).join('');
    at += 16;
    const group = (name, chosen, other) => {
      at += step;
      const label = `<text x="${x}" y="${n(at)}">${name}</text>`;
      const bars = bar(x, at + 8, chosen / 100, `${chosen}%`, c.red) + bar(x, at + 10 + thick, other / 100, `${other}%`, c.blue);
      at += 16 + 2 * thick;
      return label + bars;
    };
    return head(x, y, ['The less accurate model', 'was the right one']) + key + group('Accuracy', 73.1, 80.4) + group('Leaving customers caught', 77.8, 57.2)
      + foot(x, o.foot || at + step * 0.8, ['Churn, 7,043 telecom customers']);
  };
  const loan = ([x, y]) => {
    let at = y + top;
    const row = (name, score) => {
      at += step;
      const out = `<text x="${x}" y="${n(at)}">${name}</text>${bar(x, at + 8, score, score.toFixed(3), c.blue)}`;
      at += 15 + thick;
      return out;
    };
    return head(x, y, ['XGBoost tied with', 'logistic regression']) + row('XGBoost', 0.727) + row('Logistic regression', 0.727) + row('Random forest', 0.717)
      + foot(x, o.foot || at + step * 0.8, ['Loan default, ROC-AUC (0 to 1)']);
  };
  const fraud = ([x, y]) => {
    const one = Math.round((FRAUD + NORMAL) / FRAUD); // 579
    const lazy = ((NORMAL / (FRAUD + NORMAL)) * 100).toFixed(2); // 99.83
    const across = 34;
    const gap = o.width / across;
    const y0 = y + top + 6;
    const grid = Array.from({ length: one }, (_, i) => [x + gap / 2 + (i % across) * gap, y0 + Math.floor(i / across) * gap]);
    const odd = grid.splice(across * 7 + 21, 1)[0];
    const end = y0 + Math.ceil(one / across) * gap;
    return head(x, y, ['One fraud in every', `${one} transactions`])
      + `<path d="${dots(grid)}" stroke="${c.blue}" stroke-width="${n(gap * 0.46)}" stroke-linecap="round" opacity=".6"/><circle cx="${n(odd[0])}" cy="${n(odd[1])}" r="${n(gap * 0.72)}" fill="${c.red}" stroke="${c.plate}" stroke-width="2"/>`
      + foot(x, o.foot || end + step, o.width > 300 ? [`Always answering “not fraud” would`, `score ${lazy}% accuracy`] : ['Always answering “not fraud”', `would score ${lazy}% accuracy`]);
  };
  const body = `<path d="${o.rules.join('')}" stroke="${c.line}"/>
${churn(o.panels[0])}
${loan(o.panels[1])}
${fraud(o.panels[2])}`;
  return svg(o.w, o.h, c, 'Three results: the churn model with 73.1% accuracy and 77.8% recall was chosen over 80.4% and 57.2%. XGBoost and logistic regression tied at 0.727 ROC-AUC. One in 579 card transactions is fraud.', css, body);
}

// ---------- write ----------

fs.mkdirSync(OUT, { recursive: true });
for (const [name, draw, layouts] of [['hero', hero, HERO], ['workflow', workflow, FLOW], ['results', results, RESULTS]]) {
  for (const [shape, layout] of Object.entries(layouts)) {
    for (const [theme, colours] of Object.entries(THEMES)) {
      const file = `${name}-${shape}-${theme}.svg`;
      const text = draw(colours, layout);
      fs.writeFileSync(path.join(OUT, file), text);
      console.log(`${file}  ${(text.length / 1024).toFixed(1)} KB`);
    }
  }
}
