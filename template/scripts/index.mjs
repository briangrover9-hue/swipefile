#!/usr/bin/env node
// Rebuild library/index.md from the front matter of every note. The index is the file an agent searches first.
// Also writes library/library.csv, the same rows as a spreadsheet you can open in Sheets, Excel or Numbers.
//
//   node scripts/index.mjs [--root <folder>]
//
// Exit codes: 0 pass, 1 a note has a problem (listed), 2 could not run.
import fs from 'node:fs';
import path from 'node:path';
import { rootFrom, paths, frontMatter, isMain, VERDICTS } from './lib.mjs';

const cell = (v) => String(v || '').replace(/\|/g, '/').replace(/\s+/g, ' ').trim();

export function build(p) {
  const rows = [];
  const problems = [];
  const ids = fs.existsSync(p.items) ? fs.readdirSync(p.items).sort() : [];
  for (const id of ids) {
    const file = path.join(p.items, id, 'note.md');
    if (!fs.existsSync(file)) continue;
    const fm = frontMatter(fs.readFileSync(file, 'utf8'));
    if (!fm.title) problems.push(`${id}: note.md has no title`);
    if (!VERDICTS.includes(fm.verdict)) problems.push(`${id}: verdict "${fm.verdict || ''}" is not one of ${VERDICTS.join(', ')}`);
    rows.push({ id, ...fm });
  }
  // Newest first. A save whose own date is unknown is placed by the day it was filed.
  const when = (r) => (/^\d{4}-\d{2}/.test(String(r.date || '')) ? String(r.date) : String(r.filed || ''));
  rows.sort((a, b) => when(b).localeCompare(when(a)) || a.id.localeCompare(b.id));
  const counts = VERDICTS.map((v) => `${v} ${rows.filter((r) => r.verdict === v).length}`).join(', ');

  // Every idea rated Adopt or Adapt must have an entry in the playbook, the page agents pull from when building.
  const best = rows.filter((r) => r.verdict === 'Adopt' || r.verdict === 'Adapt');
  const playbook = fs.existsSync(p.playbook) ? fs.readFileSync(p.playbook, 'utf8') : '';
  for (const r of best) if (!playbook.includes(r.id)) problems.push(`${r.id}: rated ${r.verdict} but has no entry in library/playbook.md`);

  const byCategory = {};
  for (const r of best) (byCategory[cell(r.category) || 'uncategorized'] ||= []).push(r);
  const worth = Object.keys(byCategory).sort().flatMap((c) => [
    `### ${c}`,
    ...byCategory[c].sort((a, b) => VERDICTS.indexOf(a.verdict) - VERDICTS.indexOf(b.verdict)).map((r) => `- ${cell(r.title)} (${r.verdict}, ${r.id}): ${cell(r.idea || r.technique)}`),
    '',
  ]);

  const lines = [
    '# Library index',
    '',
    `${rows.length} note${rows.length === 1 ? '' : 's'}. ${counts}.`,
    '',
    'When building, start with library/playbook.md. To find one save, search this file, then open only the notes',
    'that match: library/items/<id>/note.md.',
    '',
    '## Worth using, by category',
    '',
    ...(worth.length ? worth : ['Nothing rated Adopt or Adapt yet.', '']),
    '## Every note',
    '',
    'ID | Date | Filed | Kind | Author | Title | Category | Tags | Idea | Fits | Verdict | Viewed',
    '---|---|---|---|---|---|---|---|---|---|---|---',
    ...rows.map((r) => [r.id, r.date, r.filed, r.kind, r.author, r.title, r.category, r.tags, r.idea || r.technique, r.fits, r.verdict, r.viewed].map(cell).join(' | ')),
    '',
  ];
  return { text: lines.join('\n'), rows, problems };
}

// The same rows as a spreadsheet file, for anyone who would rather sort and filter than read markdown.
export function toCsv(rows) {
  const q = (v) => '"' + String(v || '').replace(/"/g, '""').replace(/\s+/g, ' ').trim() + '"';
  const head = ['Date', 'Filed', 'Kind', 'Author', 'Title', 'Idea', 'Category', 'Tags', 'Fits', 'Verdict', 'Viewed', 'Link', 'Note'];
  const body = rows.map((r) => [r.date, r.filed, r.kind, r.author, r.title, r.idea || r.technique, r.category, r.tags, r.fits, r.verdict, r.viewed, r.link, `library/items/${r.id}/note.md`].map(q).join(','));
  return [head.join(','), ...body].join('\n') + '\n';
}

function main() {
  const p = paths(rootFrom());
  if (!fs.existsSync(p.lib)) { console.error('No library/ folder here. Run this from the library project folder.'); return 2; }
  const { text, rows, problems } = build(p);
  fs.writeFileSync(p.index, text);
  fs.writeFileSync(path.join(p.lib, 'library.csv'), toCsv(rows));
  console.log(`Index rebuilt: ${rows.length} note${rows.length === 1 ? '' : 's'}. Spreadsheet: library/library.csv`);
  problems.forEach((x) => console.log('problem  ' + x));
  return problems.length ? 1 : 0;
}

if (isMain(import.meta)) process.exit(main());
