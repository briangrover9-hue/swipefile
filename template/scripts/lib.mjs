// Shared helpers for the library scripts. Zero dependencies, Node 20 or newer.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const VERDICTS = ['Adopt', 'Adapt', 'Reference only', 'Skip'];
export const LOCK_HOURS = 3;

export function rootFrom(argv = process.argv) {
  const i = argv.indexOf('--root');
  return path.resolve(i > -1 && argv[i + 1] ? argv[i + 1] : process.cwd());
}

export function paths(root) {
  const lib = path.join(root, 'library');
  return {
    root,
    config: path.join(root, 'library.config.json'),
    inbox: path.join(root, 'inbox.txt'),
    drop: path.join(root, 'inbox'),
    playbook: path.join(root, 'library', 'playbook.md'),
    lib,
    items: path.join(lib, 'items'),
    state: path.join(lib, 'state.json'),
    lock: path.join(lib, 'run.lock'),
    index: path.join(lib, 'index.md'),
  };
}

export function readJSON(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}

// Write to a temp file and rename, so a run that is cut off never leaves half a file.
export function writeJSON(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp-' + process.pid;
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2) + '\n');
  fs.renameSync(tmp, file);
}

export function xStatusId(url) {
  const m = String(url).match(/(?:^|\/\/)(?:www\.|mobile\.)?(?:x|twitter)\.com\/[^/\s]+\/status(?:es)?\/(\d+)/i);
  return m ? m[1] : null;
}

const TRACKING = /^(utm_[a-z]+|s|t|ref|ref_src|fbclid|gclid|igshid|rcm|lipi|trk)$/i;

// One spelling per link, so the same save is never filed twice.
export function refKind(ref) {
  if (/^mail:/i.test(ref)) return 'mail';
  if (/^file:/i.test(ref)) return 'file';
  return 'url';
}

const VIDEO_HOST = /(?:^|\.)(youtube\.com|youtu\.be|vimeo\.com|loom\.com)$/i;

// What a save is, so the sync knows how to open it: an X post, a video page, any other link,
// an email whose body is the content, or a file dropped in inbox/.
export function kindOf(ref) {
  const k = refKind(ref);
  if (k !== 'url') return k;
  if (xStatusId(ref)) return 'x';
  try { if (VIDEO_HOST.test(new URL(ref).hostname)) return 'video'; } catch { /* not a url */ }
  return 'link';
}

export function cleanUrl(raw) {
  let u = String(raw).trim();
  if (refKind(u) !== 'url') return u;
  u = u.replace(/[)\].,;>'"]+$/, '');
  const id = xStatusId(u);
  if (id) {
    const user = u.match(/(?:x|twitter)\.com\/([^/\s]+)\/status/i)[1];
    return `https://x.com/${user}/status/${id}`;
  }
  try {
    const p = new URL(u);
    p.hash = '';
    for (const k of [...p.searchParams.keys()]) if (TRACKING.test(k)) p.searchParams.delete(k);
    return p.toString();
  } catch { return u; }
}

export function idFor(url) {
  const clean = cleanUrl(url);
  if (refKind(clean) === 'mail') return 'm-' + clean.slice(5).replace(/[^A-Za-z0-9_-]/g, '');
  if (refKind(clean) === 'file') return 'f-' + crypto.createHash('sha1').update(clean.slice(5)).digest('hex').slice(0, 12);
  const x = xStatusId(clean);
  if (x) return 'x-' + x;
  return 'l-' + crypto.createHash('sha1').update(clean).digest('hex').slice(0, 12);
}

export function extractUrls(text) {
  return (String(text).match(/https?:\/\/[^\s<>"'`]+/g) || []).map(cleanUrl);
}

export function isMain(meta) {
  // Compare real paths: a folder reached through a symlink (macOS /tmp, a linked drive) must still count.
  if (!process.argv[1]) return false;
  try { return fs.realpathSync(fileURLToPath(meta.url)) === fs.realpathSync(path.resolve(process.argv[1])); } catch { return false; }
}

// Front matter: plain "key: value" lines between two --- lines.
export function frontMatter(text) {
  const m = String(text).match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const out = {};
  if (!m) return out;
  for (const line of m[1].split(/\r?\n/)) {
    const i = line.indexOf(':');
    if (i < 1) continue;
    out[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^"(.*)"$/, '$1');
  }
  return out;
}
