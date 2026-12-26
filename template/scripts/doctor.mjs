#!/usr/bin/env node
// Check that this library can run: Node, ffmpeg, the config, the lock and the counts.
//
//   node scripts/doctor.mjs [--root <folder>]
//
// Exit codes: 0 ready, 1 something needs fixing (listed).
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { rootFrom, paths, readJSON, isMain, LOCK_HOURS } from './lib.mjs';
import { loadState, pending } from './state.mjs';

function main() {
  const p = paths(rootFrom());
  let bad = 0;
  const ok = (m) => console.log('ok       ' + m);
  const fix = (m) => { bad += 1; console.log('fix      ' + m); };
  const note = (m) => console.log('note     ' + m);

  const major = Number(process.versions.node.split('.')[0]);
  major >= 20 ? ok('Node ' + process.versions.node) : fix('Node 20 or newer is needed; this is ' + process.versions.node);
  spawnSync('ffmpeg', ['-version']).error
    ? note('ffmpeg is not installed. Photos and text still work; videos need it (macOS: brew install ffmpeg).')
    : ok('ffmpeg found');

  spawnSync('yt-dlp', ['--version']).error
    ? note('yt-dlp is not installed. It is optional: with it, YouTube and Vimeo saves get their captions read.')
    : ok('yt-dlp found');

  const cfg = readJSON(p.config, null);
  if (!cfg) fix('library.config.json is missing or is not valid JSON');
  else if (!Array.isArray(cfg.building) || !cfg.building.length) fix('library.config.json lists nothing under "building". Run the swipe-setup skill so verdicts have something to judge against.');
  else ok(`config: judging fit against ${cfg.building.length} thing(s) you are building`);

  if (fs.existsSync(p.lock)) {
    const hours = (Date.now() - fs.statSync(p.lock).mtimeMs) / 3600000;
    hours < LOCK_HOURS ? note(`a run holds the lock (${hours.toFixed(1)} h old)`) : note('a stale lock is present; the next run will replace it');
  }
  const nDone = Object.keys(loadState(p).done).length;
  ok(`${nDone} save${nDone === 1 ? '' : 's'} done, ${pending(p).length} waiting in inbox.txt and inbox/`);
  console.log(bad ? `\n${bad} thing(s) to fix.` : '\nReady.');
  return bad ? 1 : 0;
}

if (isMain(import.meta)) process.exit(main());
