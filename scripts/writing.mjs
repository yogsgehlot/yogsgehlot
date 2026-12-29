#!/usr/bin/env node
// Puts my newest Medium articles into README.md, between the two "writing" markers.
// No dependencies: node scripts/writing.mjs
//
// If Medium does not answer, the README stays as it is and the run still passes.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const README = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'README.md');
const HOME = 'https://yogsgehlot.medium.com/';
const SHOW = 3;
const START = '<!-- writing:start -->';
const END = '<!-- writing:end -->';

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const tag = (xml, name) => (xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`)) || ['', ''])[1]
  .replace(/<!\[CDATA\[|\]\]>/g, '')
  .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
  .replace(/&(\w+);/g, (all, name_) => ENTITIES[name_] ?? all)
  .replace(/\s+/g, ' ')
  .trim();

// Titles come from the web, so nothing in them may act as Markdown or HTML.
const plain = (s) => s.replace(/[\\`*_[\]<>|]/g, '\\$&');

const day = (date) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(date);

async function articles() {
  const res = await fetch(`${HOME}feed`, { signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'Mozilla/5.0' } });
  if (!res.ok) throw new Error(`Medium answered ${res.status}`);
  return [...(await res.text()).matchAll(/<item>([\s\S]*?)<\/item>/g)]
    .map(([, item]) => ({ title: tag(item, 'title'), url: tag(item, 'link').split('?')[0], date: new Date(tag(item, 'pubDate')) }))
    .filter((a) => a.title && /^[\w./:-]+$/.test(a.url) && a.url.startsWith(HOME) && !Number.isNaN(a.date.getTime()))
    .sort((a, b) => b.date - a.date)
    .slice(0, SHOW);
}

const readme = fs.readFileSync(README, 'utf8');
const from = readme.indexOf(START);
const to = readme.indexOf(END);
if (from < 0 || to < from) {
  console.error(`README.md needs ${START} and ${END}`);
  process.exit(1);
}

try {
  const list = await articles();
  if (!list.length) throw new Error('the feed had no articles');
  const lines = list.map((a) => `- [${plain(a.title)}](${a.url}) · ${day(a.date)}`);
  const next = `${readme.slice(0, from)}${START}\n${lines.join('\n')}\n${readme.slice(to)}`;
  if (next !== readme) fs.writeFileSync(README, next);
  console.log(next === readme ? 'Already up to date.' : `Updated: ${list.length} articles, newest "${list[0].title}"`);
} catch (error) {
  console.log(`::warning::Article list not updated: ${error.message}`);
}
