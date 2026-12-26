#!/usr/bin/env node
// Turn each video in one item folder into frames an agent can look at, tiled 16 to a contact sheet.
//
//   node scripts/frames.mjs <item folder>
//
// Spacing: a frame every 0.5 s for clips under 10 s, every 1 s up to 30 s, every 2 s beyond that, widened on
// long videos so no clip yields more than 240 frames. Frames are 960 px wide; a sheet is 4 across and up to 4 down.
// Needs ffmpeg and ffprobe on the PATH. Exit codes: 0 pass, 1 fail, 2 could not run.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { isMain } from './lib.mjs';

export const MAX_FRAMES = 240;

export function spacing(seconds) {
  const base = seconds < 10 ? 0.5 : seconds <= 30 ? 1 : 2;
  return Math.max(base, Math.ceil((seconds / MAX_FRAMES) * 2) / 2);
}

function run(cmd, args, cwd) {
  return spawnSync(cmd, args, { cwd, encoding: 'utf8' });
}

function main() {
  const dir = process.argv[2] && path.resolve(process.argv[2]);
  if (!dir || !fs.existsSync(dir)) { console.error('usage: frames.mjs <item folder>'); return 2; }
  if (run('ffmpeg', ['-version']).error || run('ffprobe', ['-version']).error) {
    console.error('ffmpeg and ffprobe are not installed. Install ffmpeg (macOS: brew install ffmpeg), then run this again.');
    return 2;
  }
  const videos = fs.readdirSync(dir).filter((f) => /\.(mp4|m4v|mov|webm|mkv)$/i.test(f)).sort();
  const report = [];
  for (const file of videos) {
    const probe = run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], dir);
    const seconds = Number(probe.stdout.trim());
    if (!seconds) { report.push({ file, error: 'could not read its length' }); continue; }
    const every = spacing(seconds);
    const out = path.join(dir, 'frames', path.parse(file).name);
    fs.rmSync(out, { recursive: true, force: true });
    fs.mkdirSync(out, { recursive: true });
    const a = run('ffmpeg', ['-v', 'error', '-i', path.join(dir, file), '-vf', `fps=1/${every},scale=960:-2`, '-q:v', '4', 'f_%03d.jpg'], out);
    const frames = fs.readdirSync(out).filter((f) => f.startsWith('f_')).length;
    if (a.status !== 0 || !frames) { report.push({ file, error: (a.stderr || 'no frames').trim().slice(0, 200) }); continue; }
    const b = run('ffmpeg', ['-v', 'error', '-framerate', '1', '-start_number', '1', '-i', 'f_%03d.jpg', '-vf', `scale=480:-2,tile=4x${Math.min(4, Math.ceil(frames / 4))}:padding=4:color=white`, '-q:v', '4', 'sheet_%02d.jpg'], out);
    const sheets = fs.readdirSync(out).filter((f) => f.startsWith('sheet_')).sort();
    report.push({ file, seconds: +seconds.toFixed(1), frame_every_s: every, frames, sheets: sheets.map((s) => path.join(out, s)), error: b.status !== 0 ? 'sheets failed' : undefined });
  }
  console.log(JSON.stringify({ videos: report }, null, 2));
  return report.some((r) => r.error) ? 1 : 0;
}

if (isMain(import.meta)) process.exit(main());
