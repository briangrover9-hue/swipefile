#!/usr/bin/env node
// Fetch one X post: its text, the rest of its thread, the post it quotes or answers, and all their media.
//
//   node scripts/fetch-x.mjs <url or status id> [--max-mb 150] [--root <folder>]
//
// x.com refuses automated clients, so the text and media links come from the public FxTwitter API
// (api.fxtwitter.com), which is sent the status id and nothing else. When the post is part of a thread by the same
// author, every post in the thread is fetched, whichever one was saved. Photos are saved at original size and
// videos at the largest size whose short side is 720 px or less. A file over --max-mb is skipped and listed.
// Writes library/items/x-<id>/post.json plus the media files. Exit codes: 0 pass, 1 fail, 2 could not run.
import fs from 'node:fs';
import path from 'node:path';
import { rootFrom, paths, writeJSON, xStatusId, isMain } from './lib.mjs';

const UA = 'swipefile';

// Largest mp4 whose short side is at most `cap`; if every size is larger, the smallest one.
export function pickVariant(video, cap = 720) {
  const list = (video.formats || video.variants || [])
    .filter((f) => (f.container || f.content_type || '').includes('mp4') && f.url)
    .map((f) => {
      const m = f.url.match(/\/(\d+)x(\d+)\//);
      return { url: f.url, short: m ? Math.min(+m[1], +m[2]) : null, bitrate: f.bitrate || 0 };
    });
  if (!list.length) return video.url ? { url: video.url, short: null } : null;
  const sized = list.filter((f) => f.short !== null);
  if (!sized.length) return list.sort((a, b) => a.bitrate - b.bitrate)[0];
  const fits = sized.filter((f) => f.short <= cap).sort((a, b) => b.short - a.short);
  return fits[0] || sized.sort((a, b) => a.short - b.short)[0];
}

export function summarize(tweet) {
  const person = (t) => (t && t.author ? { handle: '@' + t.author.screen_name, name: t.author.name } : null);
  const out = {
    id: tweet.id,
    url: tweet.url,
    author: person(tweet),
    date: tweet.created_timestamp ? new Date(tweet.created_timestamp * 1000).toISOString().slice(0, 10) : null,
    text: tweet.text || '',
    likes: tweet.likes,
    views: tweet.views,
    quote: tweet.quote ? { url: tweet.quote.url, author: person(tweet.quote), text: tweet.quote.text || '' } : null,
    replying_to: tweet.replying_to_status || null,
    media: [],
  };
  return out;
}

// The posts that belong to this save, in order: the author's whole thread, or just the one post.
export function threadPosts(data) {
  const main = data.status || data.tweet;
  if (!main) return [];
  const who = (x) => String((x.author && x.author.screen_name) || '').toLowerCase();
  const mine = (data.thread || []).filter((x) => x && x.id && who(x) === who(main));
  return mine.length > 1 && mine.some((x) => x.id === main.id) ? mine : [main];
}

// The post this one answers, when somebody else wrote it.
export function parentId(first) {
  const r = first.replying_to;
  const id = r && typeof r === 'object' ? r.status : first.replying_to_status;
  const handle = String((r && typeof r === 'object' ? r.screen_name : r) || '').toLowerCase();
  return id && handle !== String(first.author.screen_name).toLowerCase() ? String(id) : null;
}

async function api(route) {
  const res = await fetch('https://api.fxtwitter.com/' + route, { headers: { 'user-agent': UA } });
  return res.json().catch(() => null);
}

async function download(url, file, maxBytes) {
  const res = await fetch(url, { headers: { 'user-agent': UA } });
  if (!res.ok) return { ok: false, why: 'http ' + res.status };
  const declared = Number(res.headers.get('content-length') || 0);
  if (declared > maxBytes) return { ok: false, why: 'over the size limit' };
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > maxBytes) return { ok: false, why: 'over the size limit' };
  fs.writeFileSync(file, buf);
  return { ok: true, bytes: buf.length };
}

async function main() {
  const argv = process.argv.slice(2);
  const target = argv.find((a) => !a.startsWith('--') && argv[argv.indexOf(a) - 1] !== '--root' && argv[argv.indexOf(a) - 1] !== '--max-mb');
  const id = target && (xStatusId(target) || (/^\d+$/.test(target) ? target : null));
  if (!id) { console.error('usage: fetch-x.mjs <x.com post url or status id> [--max-mb 150]'); return 2; }
  const mi = argv.indexOf('--max-mb');
  const maxBytes = (mi > -1 ? Number(argv[mi + 1]) : 150) * 1024 * 1024;
  const p = paths(rootFrom());
  const dir = path.join(p.items, 'x-' + id);

  let data; let threadRead = true;
  try {
    data = await api(`2/thread/${id}`).catch(() => null);
    if (!data || !(data.status || data.tweet)) { threadRead = false; data = await api(`status/${id}`); }
  } catch (e) { console.error('Could not reach api.fxtwitter.com: ' + e.message); return 2; }
  const posts = data ? threadPosts(data) : [];
  if (!posts.length) { console.error(`No post came back for ${id} (${data && data.message ? data.message : 'unknown'}). It may be deleted or private.`); return 1; }

  fs.mkdirSync(dir, { recursive: true });
  const post = summarize(data.status || data.tweet);
  if (posts.length > 1) post.thread = posts.map((t, i) => ({ part: i + 1, id: t.id, url: t.url, text: t.text || '', quote: summarize(t).quote }));
  const pid = parentId(posts[0]);
  if (pid) {
    const parent = await api(`status/${pid}`).catch(() => null);
    if (parent && parent.tweet) { const s = summarize(parent.tweet); post.in_reply_to = { url: s.url, author: s.author, text: s.text }; }
  }

  let photos = 0; let videos = 0;
  for (const [i, t] of posts.entries()) {
    const media = t.media || {};
    const where = posts.length > 1 ? { part: i + 1 } : {};
    for (const photo of media.photos || []) {
      photos += 1;
      const ext = (photo.url.match(/\.(jpe?g|png|webp|gif)/i) || [, 'jpg'])[1].toLowerCase();
      const name = `photo_${String(photos).padStart(2, '0')}.${ext}`;
      const r = await download(photo.url, path.join(dir, name), maxBytes);
      post.media.push({ type: 'photo', ...where, file: r.ok ? name : null, width: photo.width, height: photo.height, skipped: r.ok ? undefined : r.why });
    }
    for (const video of media.videos || []) {
      videos += 1;
      const pick = pickVariant(video);
      const name = `video_${String(videos).padStart(2, '0')}.mp4`;
      const r = pick ? await download(pick.url, path.join(dir, name), maxBytes) : { ok: false, why: 'no mp4 offered' };
      post.media.push({ type: video.type === 'gif' ? 'gif' : 'video', ...where, file: r.ok ? name : null, seconds: video.duration, short_side: pick && pick.short, skipped: r.ok ? undefined : r.why });
    }
  }
  if (!threadRead) post.thread_checked = false;
  writeJSON(path.join(dir, 'post.json'), post);
  const bytes = post.media.filter((m) => m.file).reduce((sum, m) => sum + fs.statSync(path.join(dir, m.file)).size, 0);
  console.log(JSON.stringify({ dir, posts: posts.length, thread_checked: threadRead, photos, videos, skipped: post.media.filter((m) => m.skipped).length, mb: +(bytes / 1048576).toFixed(1), has_quote: posts.some((t) => t.quote), is_reply: Boolean(pid) }, null, 2));
  return 0;
}

if (isMain(import.meta)) main().then((c) => process.exit(c));
