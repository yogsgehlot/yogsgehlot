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

// ---------- 1. Hero: ask a question, and the points arrange themselves into the answer ----------

const SCENE = 6.4; // seconds per question
const FLY = 1.3; // seconds the points need to arrive, and to leave
const TURN = Math.PI;

// Every shape is a list of [x, y, z, options] around the middle of the picture; y is up, z is toward the reader.
// "n" is the way a surface looks (points on the far side are drawn small), "red" marks the accent points.
const ring = (r, count, y, more = () => ({})) => Array.from({ length: count }, (_, i) => {
  const a = (i / count) * 2 * TURN;
  return [r * Math.cos(a), y, r * Math.sin(a), more(a)];
});
const dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const line = (a, b, count, more = {}) => Array.from({ length: count }, (_, i) => {
  const t = count > 1 ? i / (count - 1) : 0;
  return [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t).concat(more);
});

// What do you build? A network, with one path lit from input to output.
function network() {
  const layers = [4, 7, 7, 3].map((count, l) => Array.from({ length: count }, (_, i) => {
    const a = (i / count) * 2 * TURN + [0.3, 0.75, 0.3, 0.9][l];
    const r = [0.52, 0.86, 0.86, 0.42][l];
    return [-1.05 + l * 0.7, r * Math.sin(a), r * Math.cos(a)];
  }));
  const lit = [0, 0, 1, 0];
  const out = [];
  layers.forEach((layer, l) => layer.forEach((node, i) => {
    const red = lit[l] === i;
    out.push([...node, { red, size: red ? 4.2 : 3.6 }]);
    const next = layers[l + 1];
    if (!next) return;
    const order = next.map((to, k) => [dist(node.slice(1), to.slice(1)), k]).sort((p, q) => p[0] - q[0]).slice(0, 3).map(([, k]) => k);
    if (red && !order.includes(lit[l + 1])) order[2] = lit[l + 1];
    for (const k of order) {
      const on = red && k === lit[l + 1];
      const steps = Math.round(dist3(node, next[k]) * (on ? 24 : 19));
      out.push(...line(node, next[k], steps, { red: on, size: on ? 0.95 : 0.56 }).slice(2, -2));
    }
  }));
  return { points: out, tilt: 0.16, swing: 0.42, from: 0.5, size: 0.94 };
}

// What's your day job? A database: three discs, one record lit.
function database() {
  const out = [];
  const R = 0.92;
  [0.62, 0, -0.62].forEach((y, d) => {
    for (let row = 0; row < 3; row++) out.push(...ring(R, 72, y + 0.12 - row * 0.115, (a) => ({ n: [Math.cos(a), 0, Math.sin(a)], red: d === 1 && row === 1, size: 1.05 })));
    const inner = d ? [] : [0.8, 0.68, 0.56, 0.44, 0.32, 0.2, 0.08];
    inner.forEach((r) => out.push(...ring(r, Math.round(r * 62), y + 0.12, () => ({ n: [0, 1, 0], size: 0.8 }))));
  });
  return { points: out, tilt: 0.44, swing: 0.42, from: 0, size: 0.92, shift: [0, 0.05] };
}

// What do you write about? An open book, one sentence marked.
function book() {
  const out = [];
  const page = (side, u, v) => [side * (0.03 + u * 1.02), 0.3 * Math.sin(TURN * Math.min(1, 0.08 + u * 0.8)) - 0.12, v];
  const rows = 12;
  const short = { '-1': [4, 8], 1: [5, 11] }; // where a paragraph ends
  for (const side of [-1, 1]) {
    for (let r = 0; r < rows; r++) {
      const v = -0.6 + (r / (rows - 1)) * 1.2;
      const count = short[side].includes(r) ? 13 : 25;
      for (let k = 0; k < count; k++) {
        const u = 0.12 + (k / 24) * 0.76;
        out.push([...page(side, side < 0 ? 0.12 + 0.88 - u : u, v), { red: side > 0 && (r === 2 || r === 3) && k < 24, size: 0.78 }]);
      }
    }
    for (let k = 0; k < 24; k++) for (const v of [-0.74, 0.74]) out.push([...page(side, k / 23, v), { size: 0.6 }]);
    for (let k = 1; k < 22; k++) out.push([...page(side, 1, -0.74 + (k / 22) * 1.48), { size: 0.6 }]);
    for (let k = 0; k < 24; k++) { const p = page(side, k / 23, 0.74); out.push([p[0], p[1] - 0.08, p[2], { size: 0.6 }]); }
  }
  for (let k = 1; k < 20; k++) out.push([0, page(1, 0, 0)[1], -0.74 + (k / 20) * 1.48, { size: 0.6 }]);
  return { points: out, tilt: 0.92, swing: 0.24, from: 0.06, size: 0.95, shift: [0, -0.04] };
}

// And after hours? A record on the player.
function record() {
  const out = [];
  for (let r = 1; r > 0.37; r -= 0.078) out.push(...ring(r, Math.round(r * 82), 0, () => ({ shine: true })));
  for (const [r, count] of [[0.27, 24], [0.19, 17], [0.11, 9]]) out.push(...ring(r, count, 0, () => ({ red: true, size: 0.95 })));
  const [pivot, elbow, needle] = [[1.12, 0.16, -0.72], [1.02, 0.14, 0.12], [0.62, 0.05, 0.5]];
  for (const shift of [-0.018, 0.018]) {
    out.push(...line([pivot[0] + shift, pivot[1], pivot[2]], [elbow[0] + shift, elbow[1], elbow[2]], 24, { fixed: true, size: 0.9 }));
    out.push(...line([elbow[0] + shift, elbow[1], elbow[2]], [needle[0] + shift, needle[1], needle[2]], 15, { fixed: true, size: 0.9 }));
  }
  for (const [r, count] of [[0.13, 20], [0.075, 11], [0.02, 3]]) out.push(...ring(r, count, 0.16).map(([x, y, z]) => [x + pivot[0], y, z + pivot[2], { fixed: true, size: 0.9 }]));
  return { points: out, tilt: 0.86, swing: 0.4, from: 0, size: 0.98, shift: [-0.1, 0] };
}

const ANSWERS = [
  { ask: 'what do you build?', say: ['IntelliResearch AI', 'MusicMind', 'Architecture Generator'], shape: network() },
  { ask: "what's your day job?", say: ['Laravel APIs', 'MySQL schemas', 'Access control'], shape: database() },
  { ask: 'what do you write about?', say: ['How LLMs work', 'Linear algebra', 'Generative AI'], shape: book() },
  { ask: 'and after hours?', say: ['YogsBeatz', 'ESP32', 'Quantum computing'], shape: record() },
];

const HERO = {
  wide: {
    w: 846, h: 474, field: [420, 24, 826, 450], middle: [624, 238], size: 184, dot: 2.5,
    head: { x: 36, name: 60, lines: [130, 185, 240], size: 50, role: 281 },
    ask: { x: 36, rule: 316, y: 352, w: 340, say: [384, 409, 434], text: 17 },
  },
  narrow: {
    w: 400, h: 748, field: [18, 262, 382, 588], middle: [198, 424], size: 160, dot: 2.2,
    head: { x: 24, name: 48, lines: [108, 156, 204], size: 43, role: 240 },
    ask: { x: 24, rule: 608, y: 642, w: 352, say: [674, 699, 724], text: 18 },
  },
};

// Where a point of a shape is on the page, and how big, after turning the shape by some angle.
function project(shape, [x, y, z, more], turn, o) {
  const a = more.fixed ? 0 : shape.from + turn * shape.swing;
  const spin = ([px, py, pz]) => {
    const [qx, qz] = [px * Math.cos(a) + pz * Math.sin(a), pz * Math.cos(a) - px * Math.sin(a)];
    return [qx, py * Math.cos(shape.tilt) - qz * Math.sin(shape.tilt), qz * Math.cos(shape.tilt) + py * Math.sin(shape.tilt)];
  };
  const [X, Y, Z] = spin([x, y, z]);
  const near = 1 / (1 - Z * 0.16);
  let size = more.size ?? 1;
  if (more.n) size *= spin(more.n)[2] > 0.05 ? 0.62 + 0.38 * spin(more.n)[2] : 0.22;
  else if (more.shine) size *= 0.42 + 0.62 * Math.abs(Math.cos(Math.atan2(Y / Math.sin(shape.tilt), X) - 0.7)) ** 5;
  else size *= 0.78 + 0.34 * Z;
  const R = o.size * shape.size;
  const [dx, dy] = shape.shift || [0, 0];
  return [o.middle[0] + (X * near + dx) * R, o.middle[1] - (Y * near + dy) * R, Math.max(0.2, size * near)];
}

function hero(c, o) {
  const rnd = random(20);
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
  const total = SCENE * ANSWERS.length;

  // The same points play every scene, so a shape with fewer points has some of them doubled.
  const split = ANSWERS.map(({ shape }) => [false, true].map((red) => shape.points.filter((p) => Boolean(p[3].red) === red)));
  const flights = [0, 1].map((kind) => {
    const count = Math.max(...split.map((s) => s[kind].length));
    const [x0, y0, x1, y1] = o.field;
    const nests = [[0.27, 0.27], [0.73, 0.2], [0.24, 0.72], [0.78, 0.68], [0.52, 0.48]].map(([u, v]) => [x0 + u * (x1 - x0), y0 + v * (y1 - y0)]);
    const homes = [];
    while (homes.length < count) {
      const nest = nests[Math.floor(rnd() * nests.length)];
      const spread = o.size * (rnd() < 0.7 ? 0.2 : 0.42);
      const p = [nest[0] + gauss() * spread, nest[1] + gauss() * spread];
      if (p[0] > x0 && p[0] < x1 && p[1] > y0 && p[1] < y1 && !homes.some((q) => dist(p, q) < (kind ? 9 : 4.6))) homes.push(p);
    }
    // Neighbours stay neighbours, so the cloud folds into a shape instead of crossing itself.
    const strips = Math.round(Math.sqrt(count) / 1.6);
    const tidy = (list, at) => {
      const sorted = [...list].sort((p, q) => at(p)[0] - at(q)[0]);
      const per = Math.ceil(count / strips);
      return Array.from({ length: strips }, (_, i) => sorted.slice(i * per, (i + 1) * per).sort((p, q) => at(p)[1] - at(q)[1])).flat();
    };
    const from = tidy(homes, (p) => p);
    const goals = ANSWERS.map(({ shape }, i) => {
      const own = split[i][kind];
      const full = Array.from({ length: count }, (_, k) => own[k < own.length ? k : Math.floor(rnd() * own.length)]);
      return tidy(full, (p) => project(shape, p, 0, o));
    });
    return from.map((home, k) => ({ home, goals: goals.map((g) => g[k]) }));
  });

  const place = ([x, y, s]) => `transform:translate(${n(x)}px,${n(y)}px)scale(${Math.round(s * 100) / 100})`;
  const f = (t) => pct(t / total);
  let count = 0;
  const frames = [];
  const circles = flights.map((list, kind) => list.map(({ home, goals }) => {
    const id = `${kind ? 'z' : 'd'}${count++}`;
    const rest = place([...home, kind ? 0.8 : 0.52]);
    const late = Math.floor(rnd() * 8) * 0.06; // points leave and arrive in small groups, but turn together
    frames.push(`@keyframes ${id}{0%,100%{${rest}}${goals.map((goal, i) => {
      const { shape } = ANSWERS[i];
      const start = i * SCENE;
      const middle = SCENE / 2;
      const [a, b, z] = [FLY - late, middle, SCENE - FLY + late].map((t) => [f(start + t), place(project(shape, goal, (t - middle) / (middle - FLY), o))]);
      return `${i ? `${f(start)}{${rest}}` : ''}${a[0]}{${a[1]};animation-timing-function:linear}${b[0]}{${b[1]};animation-timing-function:linear}${z[0]}{${z[1]}}`;
    }).join('')}}`);
    const still = project(ANSWERS[0].shape, goals[0], 0, o);
    return `<circle r="${n(o.dot * (kind ? 1.15 : 1))}" style="--a:${id}" transform="translate(${n(still[0])} ${n(still[1])})scale(${Math.round(still[2] * 100) / 100})"/>`;
  }).join(''));

  const css = `
    text{font-family:${SANS};fill:${c.body}}
    .h{font:700 ${o.head.size}px ${SERIF};fill:${c.ink};letter-spacing:-.5px}
    .m{font:16px ${MONO};fill:${c.ink}}
    .v{font:${o.ask.text}px ${SERIF};fill:${c.ink}}
    .t{opacity:0}.a0{opacity:1}
    .k{fill:${c.plate};transform:scaleX(0);transform-box:fill-box;transform-origin:right}
    @media (prefers-reduced-motion:no-preference){
    circle[style]{animation:var(--a) ${n(total)}s infinite ease-in-out}
    .t{animation:t ${n(total)}s infinite}.k{animation:k ${n(total)}s infinite steps(24)}
    ${[0, 1, 2].map((i) => `.v${i}{animation:v${i} ${n(total)}s infinite}`).join('')}
    ${ANSWERS.map((_, i) => `.a${i},.a${i} *{animation-delay:${n(i * SCENE - total)}s}`).join('')}
    }
    @keyframes t{0%,24.9%{opacity:1}25%,100%{opacity:0}}
    @keyframes k{0%{transform:scaleX(1)}${f(0.9)},100%{transform:scaleX(0)}}
    ${[0, 1, 2].map((i) => `@keyframes v${i}{0%,${f(FLY + i * 0.18)}{opacity:0}${f(FLY + 0.35 + i * 0.18)},100%{opacity:1}}`).join('')}
    ${frames.join('')}`;
  const { head, ask } = o;
  const body = `<g fill="${c.ink}">${circles[0]}</g>
<g fill="${c.red}">${circles[1]}</g>
<text x="${head.x}" y="${head.name}" font-size="17" font-weight="700" style="fill:${c.ink}">Yogesh Gehlot</text>
<text class="h" y="${head.lines[0]}"><tspan x="${head.x}">AI that ships.</tspan><tspan x="${head.x}" y="${head.lines[1]}" fill="${c.quiet}">Backends that</tspan><tspan x="${head.x}" y="${head.lines[2]}" fill="${c.quiet}">don’t blink.</tspan></text>
<text x="${head.x}" y="${head.role}" font-size="16.5">AI/ML engineer and backend developer</text>
<path d="M${ask.x} ${ask.rule}h${ask.w}" stroke="${c.line}"/>
<circle cx="${ask.x + 6}" cy="${ask.y - 5}" r="6" fill="${c.red}"/>
${ANSWERS.map(({ ask: q, say }, i) => `<g class="t a${i}"><text class="m" x="${ask.x + 24}" y="${ask.y}">${esc(q)}</text><rect class="k" x="${ask.x + 22}" y="${ask.y - 16}" width="250" height="22"/>${say.map((s, k) => `<text class="v v${k}" x="${ask.x + 24}" y="${ask.say[k]}">${s}</text>`).join('')}</g>`).join('\n')}`;
  return svg(o.w, o.h, c, 'Yogesh Gehlot. AI that ships. Backends that don’t blink. Hundreds of points answer four questions by turning into a neural network, a database, an open book and a record player.', css, body);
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
  wide: { w: 846, h: 308, foot: 259, panels: [[30, 0], [306, 0], [582, 0]], rules: ['M282 34v236', 'M558 34v236'], width: 234, title: 19, text: 14 },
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
