#!/usr/bin/env node
// Run memory for the library: which saves are done, and whether another run is working.
//
//   node scripts/state.mjs lock              exit 0 = you hold the lock, 1 = another run is active
//   node scripts/state.mjs unlock
//   node scripts/state.mjs pending [ref...]  JSON list of saves not yet done: links and notes in inbox.txt, files in inbox/,
//                                            plus any refs given (a url, or mail:<thread id> for an email)
//   node scripts/state.mjs done <id> <ref>   record one finished save; its line leaves inbox.txt, or its file
//                                            moves from inbox/ into the item folder
//   node scripts/state.mjs status
//
// Exit codes: 0 pass, 1 fail, 2 could not run.
import fs from 'node:fs';
import path from 'node:path';
import { rootFrom, paths, readJSON, writeJSON, cleanUrl, idFor, readInboxLine, kindOf, refKind, isMain, LOCK_HOURS } from './lib.mjs';

export function loadState(p) {
  const s = readJSON(p.state, null);
  return s && s.done ? s : { version: 1, done: {} };
}

// What is waiting in inbox.txt, in order: each link, and each line of plain words as note:<the words>.
export function inboxRefs(p) {
  if (!fs.existsSync(p.inbox)) return [];
  return fs.readFileSync(p.inbox, 'utf8').split(/\r?\n/).flatMap((l) => { const r = readInboxLine(l); return r.note ? ['note:' + r.note] : r.urls; });
}

const lineRefs = (line) => { const r = readInboxLine(line); return r.note ? ['note:' + r.note] : r.urls; };

// Drop inbox lines that are filed already, so the list only ever shows what is waiting.
export function tidyInbox(p) {
  if (!fs.existsSync(p.inbox)) return 0;
  const done = loadState(p).done;
  const lines = fs.readFileSync(p.inbox, 'utf8').split(/\r?\n/);
  const kept = lines.filter((l) => { const refs = lineRefs(l); return !refs.length || refs.some((x) => !done[idFor(x)]); });
  if (kept.length !== lines.length) fs.writeFileSync(p.inbox, kept.join('\n'));
  return lines.length - kept.length;
}

export function dropFiles(p) {
  if (!fs.existsSync(p.drop)) return [];
  return fs.readdirSync(p.drop).filter((f) => !f.startsWith('.') && fs.statSync(path.join(p.drop, f)).isFile()).sort();
}

export function pending(p, extra = []) {
  const done = loadState(p).done;
  const seen = new Set();
  const out = [];
  const refs = [...inboxRefs(p), ...dropFiles(p).map((f) => 'file:' + f), ...extra.map(cleanUrl)];
  for (const ref of refs) {
    const id = idFor(ref);
    if (seen.has(id) || done[id]) continue;
    seen.add(id);
    out.push({ id, ref, kind: kindOf(ref) });
  }
  return out;
}

export function markDone(p, id, ref, now = new Date()) {
  const s = loadState(p);
  s.done[id] = { ref: cleanUrl(ref), at: now.toISOString() };
  writeJSON(p.state, s);
  if ((refKind(ref) === 'url' || refKind(ref) === 'note') && fs.existsSync(p.inbox)) {
    const kept = fs.readFileSync(p.inbox, 'utf8').split(/\r?\n/).filter((line) => {
      if (line.trim().startsWith('#')) return true;
      return !lineRefs(line).some((u) => idFor(u) === id);
    });
    fs.writeFileSync(p.inbox, kept.join('\n'));
  }
  if (refKind(ref) === 'file') {
    const name = ref.slice(5);
    const from = path.join(p.drop, name);
    if (fs.existsSync(from)) {
      fs.mkdirSync(path.join(p.items, id), { recursive: true });
      fs.renameSync(from, path.join(p.items, id, name));
    }
  }
  return s;
}

export function lock(p, now = Date.now()) {
  if (fs.existsSync(p.lock)) {
    const age = (now - fs.statSync(p.lock).mtimeMs) / 3600000;
    if (age < LOCK_HOURS) return { ok: false, since: fs.readFileSync(p.lock, 'utf8').trim() };
  }
  fs.mkdirSync(p.lib, { recursive: true });
  fs.writeFileSync(p.lock, new Date(now).toISOString() + '\n');
  return { ok: true };
}

function main() {
  const args = process.argv.slice(2).filter((a, i, all) => a !== '--root' && all[i - 1] !== '--root');
  const p = paths(rootFrom());
  const cmd = args[0];
  if (cmd === 'lock') {
    const r = lock(p);
    if (!r.ok) { console.log(`Another run is active (started ${r.since}). Stop here.`); return 1; }
    console.log('Lock taken.'); return 0;
  }
  if (cmd === 'unlock') { fs.rmSync(p.lock, { force: true }); console.log('Lock released.'); return 0; }
  if (cmd === 'pending') {
    const cleared = tidyInbox(p);
    if (cleared) console.error(`already in the library, cleared from inbox.txt: ${cleared} line${cleared === 1 ? '' : 's'}`);
    console.log(JSON.stringify(pending(p, args.slice(1)), null, 2));
    return 0;
  }
  if (cmd === 'done') {
    if (!args[1] || !args[2]) { console.error('usage: state.mjs done <id> <ref>'); return 2; }
    if (idFor(args[2]) !== args[1]) { console.error(`id ${args[1]} does not belong to ${args[2]} (expected ${idFor(args[2])})`); return 1; }
    const s = markDone(p, args[1], args[2]);
    const n = Object.keys(s.done).length;
    console.log(`Recorded ${args[1]}. ${n} save${n === 1 ? '' : 's'} done.`); return 0;
  }
  if (cmd === 'status') {
    const s = loadState(p);
    console.log(JSON.stringify({ done: Object.keys(s.done).length, pending: pending(p).length, locked: fs.existsSync(p.lock) }, null, 2));
    return 0;
  }
  console.error('usage: state.mjs lock | unlock | pending [ref...] | done <id> <ref> | status');
  return 2;
}

if (isMain(import.meta)) process.exit(main());
