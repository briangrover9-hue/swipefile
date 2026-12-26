import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { cleanUrl, idFor, extractUrls, frontMatter, paths, kindOf } from '../template/scripts/lib.mjs';
import { pending, markDone, lock, loadState, tidyInbox } from '../template/scripts/state.mjs';
import { pickVariant, summarize, threadPosts, parentId } from '../template/scripts/fetch-x.mjs';
import { spacing, MAX_FRAMES } from '../template/scripts/frames.mjs';
import { build, toCsv } from '../template/scripts/index.mjs';
import { init, link } from '../bin/install.mjs';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'sll-'));
const INSTALL = path.resolve('bin/install.mjs');

test('one save gets one id however the link is spelled', () => {
  const a = 'https://x.com/someone/status/123456?s=43&t=abc';
  const b = 'https://twitter.com/someone/status/123456/photo/1';
  assert.equal(cleanUrl(a), 'https://x.com/someone/status/123456');
  assert.equal(idFor(a), 'x-123456');
  assert.equal(idFor(b), 'x-123456');
  assert.equal(idFor('https://example.com/a?utm_source=x&id=7#top'), idFor('https://example.com/a?id=7'));
  assert.notEqual(idFor('https://example.com/a?id=7'), idFor('https://example.com/a?id=8'));
  assert.deepEqual(extractUrls('see https://example.com/page). and more'), ['https://example.com/page']);
  for (const u of ['https://x.com/i/web/status/123456', 'https://fxtwitter.com/someone/status/123456', 'https://mobile.twitter.com/someone/status/123456', 'https://vxtwitter.com/someone/status/123456'])
    assert.equal(idFor(u), 'x-123456', u);
  assert.equal(idFor('https://Example.com/a/'), idFor('https://www.example.com/a'));
  assert.notEqual(idFor('https://example.com/a'), idFor('https://example.com/a/b'));
});

test('pending skips what is done, comments and repeats; done clears the inbox line', () => {
  const p = paths(tmp());
  fs.writeFileSync(p.inbox, '# note https://example.com/ignored\nhttps://x.com/a/status/1?s=20\nhttps://x.com/a/status/1\nhttps://example.com/two\n');
  let list = pending(p, ['https://example.com/three']);
  assert.deepEqual(list.map((i) => i.id), ['x-1', idFor('https://example.com/two'), idFor('https://example.com/three')]);
  assert.equal(list[0].kind, 'x');
  markDone(p, 'x-1', 'https://x.com/a/status/1');
  assert.ok(loadState(p).done['x-1']);
  list = pending(p);
  assert.deepEqual(list.map((i) => i.ref), ['https://example.com/two']);
  const inbox = fs.readFileSync(p.inbox, 'utf8');
  assert.ok(inbox.includes('# note') && !inbox.includes('status/1'));
});

test('the inbox reads bare links, files plain words as a note, and clears what is already filed', () => {
  const p = paths(tmp());
  fs.writeFileSync(p.inbox, '# header\nx.com/someone/status/55\nexample.com/page\njust some words\nhttps://example.com/done\n');
  const list = pending(p);
  const noteId = idFor('note:just some words');
  assert.deepEqual(list.map((i) => i.id), ['x-55', idFor('https://example.com/page'), noteId, idFor('https://example.com/done')]);
  assert.deepEqual(list[2], { id: noteId, ref: 'note:just some words', kind: 'note' });
  assert.match(noteId, /^n-[0-9a-f]{12}$/);
  assert.equal(idFor('note:Just  some WORDS'), noteId);
  markDone(p, idFor('https://example.com/done'), 'https://example.com/done');
  fs.appendFileSync(p.inbox, '\nhttps://www.example.com/done/\n');
  assert.equal(tidyInbox(p), 1);
  markDone(p, noteId, 'note:just some words');
  const left = fs.readFileSync(p.inbox, 'utf8');
  assert.ok(left.includes('# header') && !left.includes('just some words') && !left.includes('example.com/done') && left.includes('example.com/page'));
  fs.appendFileSync(p.inbox, '\njust some words\n');
  assert.equal(pending(p).some((i) => i.kind === 'note'), false);
});

test('a save with no published date is placed by the day it was filed', () => {
  const p = paths(tmp());
  const note = (id, fm) => { fs.mkdirSync(path.join(p.items, id), { recursive: true }); fs.writeFileSync(path.join(p.items, id, 'note.md'), `---\n${fm}\n---\nBody\n`); };
  note('x-1', 'title: Old\ndate: 2026-01-01\nfiled: 2026-03-01\nverdict: Skip');
  note('f-2', 'title: Screenshot\ndate: unknown\nfiled: 2026-02-01\nverdict: Skip');
  note('x-3', 'title: New\ndate: 2026-02-10\nfiled: 2026-02-11\nverdict: Skip');
  const { rows } = build(p);
  assert.deepEqual(rows.map((r) => r.id), ['x-3', 'f-2', 'x-1']);
  const csv = toCsv(rows).split('\n');
  assert.ok(csv[2].startsWith('"unknown","2026-02-01"'));
});

test('a second run cannot take a fresh lock, and a stale lock is replaced', () => {
  const p = paths(tmp());
  const t0 = Date.now();
  assert.equal(lock(p, t0).ok, true);
  assert.equal(lock(p, t0 + 60 * 1000).ok, false);
  assert.equal(lock(p, t0 + 4 * 3600 * 1000).ok, true);
});

test('state.mjs done refuses an id that does not match the link', () => {
  const root = tmp();
  init(root, {});
  const r = spawnSync(process.execPath, ['scripts/state.mjs', 'done', 'x-999', 'https://x.com/a/status/1'], { cwd: root, encoding: 'utf8' });
  assert.equal(r.status, 1);
});

test('video pick: largest size with a short side of 720 or less', () => {
  const f = (w, h) => ({ url: `https://v/vid/avc1/${w}x${h}/a.mp4`, container: 'mp4', bitrate: w * h });
  assert.match(pickVariant({ formats: [{ url: 'x.m3u8', container: 'm3u8' }, f(320, 320), f(720, 720), f(1080, 1080)] }).url, /720x720/);
  assert.match(pickVariant({ formats: [f(1280, 720), f(1920, 1080), f(640, 360)] }).url, /1280x720/);
  assert.match(pickVariant({ formats: [f(1080, 1920), f(2160, 3840)] }).url, /1080x1920/);
  assert.equal(pickVariant({ url: 'https://v/only.mp4' }).url, 'https://v/only.mp4');
  assert.equal(pickVariant({}), null);
});

test('post summary keeps the quoted post', () => {
  const s = summarize({ id: '5', url: 'u', text: 'hi', created_timestamp: 1798208012, author: { screen_name: 'a', name: 'A' }, quote: { url: 'q', text: 'inner', author: { screen_name: 'b', name: 'B' } } });
  assert.equal(s.author.handle, '@a');
  assert.equal(s.date, '2026-12-25');
  assert.equal(s.quote.text, 'inner');
});

test('frame spacing follows the clip length and caps long videos', () => {
  assert.equal(spacing(5), 0.5);
  assert.equal(spacing(20), 1);
  assert.equal(spacing(120), 2);
  const hour = spacing(3600);
  assert.ok(3600 / hour <= MAX_FRAMES);
});

test('index lists notes newest first and flags a bad verdict', () => {
  const p = paths(tmp());
  const note = (id, fm) => { fs.mkdirSync(path.join(p.items, id), { recursive: true }); fs.writeFileSync(path.join(p.items, id, 'note.md'), `---\n${fm}\n---\nbody`); };
  note('x-1', 'title: Old | one\ndate: 2026-01-01\nverdict: Skip\nviewed: yes');
  note('x-2', 'title: "New one"\ndate: 2026-02-01\nverdict: Adopt\nviewed: no media');
  note('l-3', 'title: Odd\ndate: 2025-01-01\nverdict: Maybe');
  const { text, rows, problems } = build(p);
  assert.deepEqual(rows.map((r) => r.id), ['x-2', 'x-1', 'l-3']);
  assert.match(text, /3 notes\. Adopt 1, Adapt 0, Reference only 0, Skip 1\./);
  assert.ok(text.includes('Old / one') && text.includes('| New one |'));
  assert.deepEqual(problems.map((x) => x.split(':')[0]).sort(), ['l-3', 'x-2']);
  assert.match(problems.join(' '), /x-2: rated Adopt but has no entry in library\/playbook\.md/);
  fs.writeFileSync(p.playbook, '### New one (Adopt)\nNote: x-2\n');
  const again = build(p);
  assert.equal(again.problems.length, 1);
  assert.match(again.text, /## Worth using, by category[\s\S]*New one \(Adopt, x-2\)/);
  const csv = toCsv([{ id: 'x-1', date: '2026-01-01', title: 'A "quoted", title', tags: 'Nate Rosen, @RosenZone, beverages', verdict: 'Skip', link: 'https://x.com/a/status/1' }]);
  assert.ok(csv.includes('"Nate Rosen, @RosenZone, beverages"'));
  assert.equal(csv.split('\n')[0], 'Date,Filed,Kind,Author,Title,Idea,Category,Tags,Fits,Verdict,Viewed,Link,Note');
  assert.ok(csv.includes('"A ""quoted"", title"') && csv.includes('"library/items/x-1/note.md"'));
  assert.equal(frontMatter('no front matter').title, undefined);
});

test('init installs every piece, and a second init never touches your files', () => {
  const root = tmp();
  init(root, {});
  for (const f of ['AGENTS.md', 'CLAUDE.md', 'inbox.txt', 'library.config.json', 'scripts/state.mjs', '.agents/skills/swipe-sync/SKILL.md', '.claude/skills/swipe-pull/SKILL.md', '.claude/settings.json', 'examples/note-example-show.md', 'examples/note-example-read.md', 'library/playbook.md', '.gitignore'])
    assert.ok(fs.existsSync(path.join(root, f)), f);
  assert.ok(fs.statSync(path.join(root, 'inbox')).isDirectory());
  fs.writeFileSync(path.join(root, 'library/playbook.md'), 'my playbook');
  fs.writeFileSync(path.join(root, 'inbox.txt'), 'https://example.com/mine\n');
  fs.writeFileSync(path.join(root, 'library.config.json'), '{"building":["my app"]}');
  fs.writeFileSync(path.join(root, 'AGENTS.md'), 'edited');
  init(root, {});
  assert.equal(fs.readFileSync(path.join(root, 'AGENTS.md'), 'utf8'), 'edited');
  const log = init(root, { overwrite: true });
  assert.notEqual(fs.readFileSync(path.join(root, 'AGENTS.md'), 'utf8'), 'edited');
  assert.equal(fs.readFileSync(path.join(root, 'inbox.txt'), 'utf8'), 'https://example.com/mine\n');
  assert.equal(fs.readFileSync(path.join(root, 'library.config.json'), 'utf8'), '{"building":["my app"]}');
  assert.equal(fs.readFileSync(path.join(root, 'library/playbook.md'), 'utf8'), 'my playbook');
  assert.ok(log.some((l) => l.startsWith('kept') && l.includes('inbox.txt')));
});

test('the installed rules let a run with nobody watching write notes, and doctor spots a library without that rule', () => {
  const root = path.join(tmp(), 'lib');
  init(root, {});
  const file = path.join(root, '.claude/settings.json');
  const s = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.ok(s.permissions.allow.includes('Edit(library/**)'));
  assert.ok(!s.permissions.allow.some((r) => /^(Edit|Write|Bash|WebFetch)$/.test(r)));
  const doctor = () => spawnSync(process.execPath, [INSTALL, 'doctor', root], { encoding: 'utf8' }).stdout;
  assert.doesNotMatch(doctor(), /cannot save notes/);
  s.permissions.allow = s.permissions.allow.filter((r) => !r.startsWith('Edit'));
  fs.writeFileSync(file, JSON.stringify(s));
  assert.match(doctor(), /cannot save notes yet/);
});

test('--no-allow writes no settings file, --dry-run writes nothing, and the example note passes the index check', () => {
  const a = tmp();
  init(a, { allow: false });
  assert.equal(fs.existsSync(path.join(a, '.claude/settings.json')), false);
  const b = path.join(tmp(), 'new');
  init(b, { dryRun: true });
  assert.equal(fs.existsSync(b), false);
  const p = paths(a);
  for (const [id, ex] of [['x-1234567890123456789', 'show'], ['m-example-thread-id', 'read']]) {
    fs.mkdirSync(path.join(p.items, id), { recursive: true });
    fs.copyFileSync(path.join(a, `examples/note-example-${ex}.md`), path.join(p.items, id, 'note.md'));
  }
  fs.appendFileSync(p.playbook, '\nNote: x-1234567890123456789\nNote: m-example-thread-id\n');
  assert.deepEqual(build(p).problems, []);
});

test('emails, dropped files and video links are saves too', () => {
  const root = tmp();
  init(root, {});
  const p = paths(root);
  assert.equal(kindOf('https://youtu.be/abc'), 'video');
  assert.equal(kindOf('https://www.youtube.com/watch?v=abc'), 'video');
  assert.equal(kindOf('https://example.com/post'), 'link');
  assert.equal(idFor('mail:18c2f/ab'), 'm-18c2fab');
  fs.writeFileSync(path.join(p.drop, 'shot.png'), 'png');
  fs.writeFileSync(path.join(p.drop, '.DS_Store'), '');
  const list = pending(p, ['mail:18c2fab', 'https://youtu.be/abc']);
  assert.deepEqual(list.map((i) => i.kind), ['file', 'mail', 'video']);
  const file = list[0];
  markDone(p, file.id, file.ref);
  assert.ok(fs.existsSync(path.join(p.items, file.id, 'shot.png')));
  assert.equal(fs.existsSync(path.join(p.drop, 'shot.png')), false);
  markDone(p, 'm-18c2fab', 'mail:18c2fab');
  assert.deepEqual(pending(p, ['mail:18c2fab']).map((i) => i.kind), []);
  const r = spawnSync(process.execPath, ['scripts/state.mjs', 'done', idFor('https://youtu.be/abc'), 'https://youtu.be/abc'], { cwd: root, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
});

test('link points another project at the library and can run twice', () => {
  const lib = tmp();
  init(lib, {});
  const proj = tmp();
  fs.writeFileSync(path.join(proj, 'AGENTS.md'), '# My app\n\nRules here.\n');
  fs.writeFileSync(path.join(proj, 'CLAUDE.md'), 'Claude notes.\n');
  link(proj, lib);
  const first = fs.readFileSync(path.join(proj, 'AGENTS.md'), 'utf8');
  assert.ok(first.startsWith('# My app') && first.includes(`${lib}/library/playbook.md`));
  assert.ok(fs.readFileSync(path.join(proj, 'CLAUDE.md'), 'utf8').includes('Swipe File'));
  assert.deepEqual(link(proj, lib).map((l) => l.split(/\s+/)[0]), ['same', 'same']);
  link(proj, '/somewhere/else');
  const moved = fs.readFileSync(path.join(proj, 'AGENTS.md'), 'utf8');
  assert.equal(moved.split('swipefile:start').length, 2);
  assert.ok(moved.includes('/somewhere/else/library/playbook.md') && !moved.includes(lib));
  const fresh = tmp();
  fs.writeFileSync(path.join(fresh, 'CLAUDE.md'), '@AGENTS.md\n');
  link(fresh, lib);
  assert.equal(fs.readFileSync(path.join(fresh, 'CLAUDE.md'), 'utf8'), '@AGENTS.md\n');
  const bare = tmp();
  link(bare, lib);
  assert.equal(fs.readFileSync(path.join(bare, 'CLAUDE.md'), 'utf8'), '@AGENTS.md\n');
  const nested = tmp();
  fs.mkdirSync(path.join(nested, '.claude'));
  fs.writeFileSync(path.join(nested, '.claude', 'CLAUDE.md'), 'House rules.\n');
  link(nested, lib);
  assert.ok(fs.readFileSync(path.join(nested, '.claude', 'CLAUDE.md'), 'utf8').includes('library/playbook.md'));
  assert.equal(fs.existsSync(path.join(nested, 'CLAUDE.md')), false);
  const cli = spawnSync(process.execPath, [INSTALL, 'link', tmp()], { cwd: lib, encoding: 'utf8' });
  assert.equal(cli.status, 0, cli.stderr + cli.stdout);
  assert.equal(spawnSync(process.execPath, [INSTALL, 'link', tmp()], { cwd: tmp(), encoding: 'utf8' }).status, 2);
});

test('the command line: init then doctor', () => {
  const root = path.join(tmp(), 'lib');
  const r = spawnSync(process.execPath, [INSTALL, 'init', root], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /set up my swipe file/);
  const d = spawnSync(process.execPath, [INSTALL, 'doctor', root], { encoding: 'utf8' });
  assert.equal(d.status, 1);
  assert.match(d.stdout, /swipe-setup/);
  fs.writeFileSync(path.join(root, 'library.config.json'), JSON.stringify({ building: ['a table'] }));
  assert.equal(spawnSync(process.execPath, [INSTALL, 'doctor', root], { encoding: 'utf8' }).status, 0);
  assert.equal(spawnSync(process.execPath, [INSTALL, 'bogus'], { encoding: 'utf8' }).status, 2);
});

test('a saved post brings its whole thread by the same author, and the post it answers', () => {
  const by = (id, who, extra = {}) => ({ id, author: { screen_name: who }, ...extra });
  const thread = [by('1', 'Ann'), by('2', 'ann'), by('9', 'someone'), by('3', 'Ann')];
  assert.deepEqual(threadPosts({ status: thread[1], thread }).map((t) => t.id), ['1', '2', '3']);
  assert.deepEqual(threadPosts({ status: thread[0], thread: [thread[0]] }).map((t) => t.id), ['1']);
  assert.deepEqual(threadPosts({ tweet: thread[0] }).map((t) => t.id), ['1']);
  assert.deepEqual(threadPosts({}), []);
  assert.equal(parentId(by('5', 'Ann', { replying_to: { screen_name: 'Bo', status: '4' } })), '4');
  assert.equal(parentId(by('5', 'Ann', { replying_to: { screen_name: 'ann', status: '4' } })), null);
  assert.equal(parentId(by('5', 'Ann', { replying_to: null })), null);
});
