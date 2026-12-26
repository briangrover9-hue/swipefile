# Changelog

## 0.1.3

Fixes from a second newcomer run, which scored the experience 7 out of 10 with no blockers.

- **One save under more spellings.** A post pasted as `x.com/i/web/status/...` or through a preview mirror such as fxtwitter, and a page pasted with and without its trailing slash or `www`, are now the same save.
- **The inbox stays honest.** Links filed before are cleared from `inbox.txt`. A bare `x.com/...` with no `https://` is read as a link. A line that is not a link is reported in the briefing and left in place.
- An empty pull says the library is thin and what to save to fix that.
- A screenshot that only shows a relative age such as "2d" is no longer given a guessed date.
- A page read from its text without its images is marked `viewed: partial`.
- The briefing lists a playbook entry that gained a source, not only new entries.
- The README says the notes written by `link` are the only files Swipe File writes outside its own folder, and that they hold a full path.
- "1 note" and "1 save", not "1 notes".

## 0.1.2

Fixes from a newcomer audit: a fresh agent followed only the public README from an empty folder and listed every place it had to guess.

- **Connecting a project now reaches Claude Code.** `swipefile link` used to write only `AGENTS.md`. It now also writes the section into an existing `CLAUDE.md` (at the root or in `.claude/`), and gives a project with neither a `CLAUDE.md` that imports `AGENTS.md`.
- The README spells out the clone route with its commands and says where the new folder lands.
- A file dropped in `inbox/` is linked to where it lives after filing, so the link in the note and the spreadsheet still opens.
- Setup says that `doctor` reports one item to fix on a fresh install, and steers the first save toward something light. A post with ten videos is a slow first impression.
- Pulling from the library never pads. If one idea applies, it gives one and says what the library has nothing on.
- A date shown as "2d" is counted back from today.
- `npm run verify` and a verify skill for anyone changing Swipe File: build, try to break it, say what was run.

## 0.1.1

- **Tags.** Every note records the people, handles and topics in it, so "everything I saved from one person" is a search. Tags appear in the index and the spreadsheet.

## 0.1.0

First release.

- `npx swipefile init <folder>` creates a library folder with three skills: `swipe-setup`, `swipe-sync` and `swipe-pull`.
- A sync opens each new save (a post on X, a web page, a newsletter, a video link, a dropped file), looks at the media, and writes one note with a rating.
- The best ideas go into a playbook. Each run also rebuilds an index, writes a spreadsheet file and a short morning briefing.
- `swipefile link <project>` points another project at the library.
- A single skill, `skills/swipefile/SKILL.md`, for people who would rather drop in one file.
