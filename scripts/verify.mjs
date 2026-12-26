#!/usr/bin/env node
// One command that checks Swipe File the way a newcomer would meet it. Run before every release:
//   npm run verify
// It builds the package, installs it from the packed file into an empty folder, and tries to break it.
// Exit 0 only if every check passes. Each line says what was run and what it showed.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'swipefile-verify-'));
let failed = 0;
const sh = (cmd, args, cwd = ROOT) => {
  // npm is a script file on Windows, which cannot be started directly. Under `npm run`, npm says where its own code is.
  if (cmd === 'npm' && process.env.npm_execpath) { args = [process.env.npm_execpath, ...args]; cmd = process.execPath; }
  const r = spawnSync(cmd, args, { cwd, encoding: 'utf8' });
  return r.error ? { status: 2, stdout: '', stderr: String(r.error.message) } : r;
};
const check = (name, ok, detail = '') => { if (!ok) failed += 1; console.log(`${ok ? 'pass' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`); };
const read = (f) => fs.readFileSync(f, 'utf8');

// 1. Build
const t = sh('npm', ['test']);
check('unit tests', t.status === 0, (t.stdout.match(/pass (\d+)/) || [])[0] || t.stderr.slice(0, 200));
const pack = sh('npm', ['pack', '--pack-destination', tmp]);
const tarball = fs.readdirSync(tmp).find((f) => f.endsWith('.tgz'));
check('npm pack', pack.status === 0 && Boolean(tarball), tarball || pack.stderr.slice(0, 120));
const listed = sh('tar', ['-tzf', tarball || 'x'], tmp).stdout;
for (const need of ['package/bin/install.mjs', 'package/skills/swipefile/SKILL.md', 'package/template/skills/swipe-setup/SKILL.md', 'package/template/skills/swipe-sync/SKILL.md', 'package/template/skills/swipe-pull/SKILL.md', 'package/template/scripts/state.mjs', 'package/README.md', 'package/LICENSE'])
  check(`package ships ${need.replace('package/', '')}`, listed.includes(need));
check('package ships nothing private', !/article|\.claude\/|scripts\/verify|tests\//.test(listed.replace(/package\/template\/scripts\//g, '')));

// 2. Install from the packed file, the way npx does
const work = path.join(tmp, 'work'); fs.mkdirSync(work);
const ex = (args, cwd = work) => sh('npm', ['exec', '--yes', `--package=${path.join(tmp, tarball)}`, '--', 'swipefile', ...args], cwd);
const init = ex(['init', 'my-swipe-file']);
const lib = path.join(work, 'my-swipe-file');
check('install into an empty folder', init.status === 0 && fs.existsSync(path.join(lib, 'AGENTS.md')));
check('install says what to do next', /set up my swipe file/.test(init.stdout));
for (const f of ['inbox.txt', 'inbox', 'library.config.json', 'library/playbook.md', 'scripts/state.mjs', '.agents/skills/swipe-setup/SKILL.md', '.claude/skills/swipe-sync/SKILL.md', '.claude/skills/swipe-pull/SKILL.md', 'examples/note-example-show.md', 'examples/note-example-read.md'])
  check(`library has ${f}`, fs.existsSync(path.join(lib, f)));
const doc1 = ex(['doctor', 'my-swipe-file']);
check('doctor on a fresh install names the one thing to fix', doc1.status === 1 && /building/.test(doc1.stdout) && /1 thing/.test(doc1.stdout));

// 3. Try to break it
fs.writeFileSync(path.join(lib, 'library.config.json'), JSON.stringify({ building: ['a pricing page'], email_query: '', download_video: false, max_media_mb: 150 }));
check('doctor passes once the owner says what they are building', ex(['doctor', 'my-swipe-file']).status === 0);
const node = (args) => sh(process.execPath, args, lib);
fs.appendFileSync(path.join(lib, 'inbox.txt'), 'https://x.com/someone/status/123?s=43\nhttps://twitter.com/someone/status/123/photo/1\nhttps://x.com/i/web/status/123\nhttps://fxtwitter.com/someone/status/123\nnot a link at all\nhttps://example.com/a?utm_source=x\nhttps://www.example.com/a/\n');
fs.writeFileSync(path.join(lib, 'inbox', 'shot one.png'), 'png'); fs.writeFileSync(path.join(lib, 'inbox', '.DS_Store'), '');
const pend = JSON.parse(node(['scripts/state.mjs', 'pending', 'mail:abc123']).stdout || '[]');
check('one post saved four ways and one page saved two ways are one save each; hidden files are ignored', pend.length === 5, pend.map((p) => p.kind).join(','));
const words = pend.find((p) => p.kind === 'note');
check('a line of plain words is filed as a note to yourself', !!words && words.ref === 'note:not a link at all');
node(['scripts/state.mjs', 'done', words.id, words.ref]);
check('a filed note leaves the inbox', !/not a link at all/.test(read(path.join(lib, 'inbox.txt'))));
node(['scripts/state.mjs', 'done', 'x-123', 'https://x.com/someone/status/123']);
fs.appendFileSync(path.join(lib, 'inbox.txt'), '\nhttps://fxtwitter.com/someone/status/123\n');
const again = node(['scripts/state.mjs', 'pending']);
check('saving something twice is cleared and counted, not filed again', /already in the library.*1 line/.test(again.stderr) && !/x-123/.test(again.stdout));
check('a second run cannot take the lock', node(['scripts/state.mjs', 'lock']).status === 0 && node(['scripts/state.mjs', 'lock']).status === 1);
node(['scripts/state.mjs', 'unlock']);
check('a save cannot be recorded under the wrong id', node(['scripts/state.mjs', 'done', 'x-999', 'https://x.com/someone/status/123']).status === 1);
const file = pend.find((p) => p.kind === 'file');
node(['scripts/state.mjs', 'done', file.id, file.ref]);
check('a filed file moves out of the inbox and into its item folder', fs.existsSync(path.join(lib, 'library', 'items', file.id, 'shot one.png')) && !fs.existsSync(path.join(lib, 'inbox', 'shot one.png')));
check('frames tool refuses a folder that does not exist', node(['scripts/frames.mjs', 'nope']).status === 2);
check('post fetch refuses something that is not a post', node(['scripts/fetch-x.mjs', 'hello']).status === 2);
// notes: the two shipped examples must pass the index check once they are in the playbook
for (const [id, ex2] of [['x-1234567890123456789', 'show'], ['m-example-thread-id', 'read']]) {
  fs.mkdirSync(path.join(lib, 'library', 'items', id), { recursive: true });
  fs.copyFileSync(path.join(lib, 'examples', `note-example-${ex2}.md`), path.join(lib, 'library', 'items', id, 'note.md'));
}
const idx1 = node(['scripts/index.mjs']);
check('index fails when a top-rated idea is missing from the playbook', idx1.status === 1 && /playbook/.test(idx1.stdout));
fs.appendFileSync(path.join(lib, 'library', 'playbook.md'), '\nNote: x-1234567890123456789\nNote: m-example-thread-id\n');
check('index passes once the playbook has them', node(['scripts/index.mjs']).status === 0);
const csv = read(path.join(lib, 'library', 'library.csv')).trim().split('\n');
check('spreadsheet has a header and one row per note', csv[0] === 'Date,Filed,Kind,Author,Title,Idea,Category,Tags,Fits,Verdict,Viewed,Link,Note' && csv.length === 3, `${csv.length - 1} rows`);
check('every spreadsheet row has tags', csv.slice(1).every((r) => ((r.split('","')[7] || '').trim().length > 2)));
// connect another project: bare, with a root CLAUDE.md, and with only .claude/CLAUDE.md
const cases = { bare: () => {}, root: (d) => fs.writeFileSync(path.join(d, 'CLAUDE.md'), 'Rules.\n'), nested: (d) => { fs.mkdirSync(path.join(d, '.claude')); fs.writeFileSync(path.join(d, '.claude', 'CLAUDE.md'), 'Rules.\n'); } };
for (const [name, make] of Object.entries(cases)) {
  const proj = path.join(work, 'proj-' + name); fs.mkdirSync(proj); make(proj);
  const r1 = ex(['link', proj], lib); const r2 = ex(['link', proj], lib);
  const claude = ['CLAUDE.md', '.claude/CLAUDE.md'].map((f) => path.join(proj, f)).filter(fs.existsSync).map(read).join('\n');
  check(`connect a project (${name}): Claude Code can reach the library`, r1.status === 0 && (/@AGENTS\.md/.test(claude) || /library\/playbook\.md/.test(claude)) && read(path.join(proj, 'AGENTS.md')).includes('library/playbook.md'));
  check(`connect a project (${name}): running it twice changes nothing`, !/wrote|updated/.test(r2.stdout));
}
const before = read(path.join(lib, 'library', 'playbook.md')) + read(path.join(lib, 'library.config.json')) + read(path.join(lib, 'inbox.txt'));
ex(['init', 'my-swipe-file', '--overwrite']);
check('installing again, even with --overwrite, leaves the owner\'s files alone', before === read(path.join(lib, 'library', 'playbook.md')) + read(path.join(lib, 'library.config.json')) + read(path.join(lib, 'inbox.txt')));

// 4. What ships must not carry private names or banned punctuation
const shipped = ['README.md', 'skills/swipefile/SKILL.md', ...fs.readdirSync(path.join(ROOT, 'template'), { recursive: true }).filter((f) => /\.(md|mjs|json|txt)$/.test(f)).map((f) => path.join('template', f)), 'bin/install.mjs'];
const text = shipped.map((f) => read(path.join(ROOT, f))).join('\n');
check('no private names or local paths in what ships', !/harmonya|\/Users\/|brian\.g@/i.test(text));
check('no em or en dashes in what ships', !/[\u2014\u2013]/.test(text));

fs.rmSync(tmp, { recursive: true, force: true });
console.log(failed ? `\nVERIFY: FAIL (${failed})` : '\nVERIFY: PASS');
console.log('Not covered by this script, and needing a fresh agent: the setup conversation, a real sync of a post, an article and a file, and pulling from a connected project. See .claude/skills/verify/SKILL.md.');
process.exit(failed ? 1 : 0);
