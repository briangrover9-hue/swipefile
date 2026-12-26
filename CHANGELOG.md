# Changelog

## 0.1.6

Fixes from running the sync with nobody watching, the way a scheduler does.

- **A scheduled run can save its notes.** The installer allowed the scripts and not the writing, so an unattended run in Claude Code read everything and filed nothing. It now also allows writing inside `library/`, and nowhere else.
- **Already installed?** Your settings file is never overwritten. Run `npx swipefile@latest init <folder> --overwrite`, then `npx swipefile doctor <folder>`, which names the one line to add.
- Setup asks whether scheduled runs may open web pages. Until you say yes, articles wait in the inbox and the briefing says so.
- Setup and the README say what a scheduler needs first: a signed-in command-line agent, and the folder opened and trusted once.

## 0.1.5

Fixes from testing saves by email, video, the one-file install and Windows.

- **Threads on X are read in full.** Saving any post in a thread now fetches every post in it by that author, with all their photos and video. Before this, only the one saved post was fetched. If the thread cannot be checked, the note says so and is marked `partial`.
- **A reply comes with the post it answers.**
- **Email rules for a real mailbox.** Conversations with other people are left out, and anything unclear is named in the briefing. Setup warns that a search for mail to yourself will also find work and private mail, and offers a label.
- **Video tools are checked properly.** `doctor` now says when `yt-dlp` is installed and cannot start, or is too old for YouTube. The sync skill has the exact download command and what to do when it fails.
- The index lists Adopt ideas ahead of Adapt ones.
- The checks run on Windows as well as macOS and Linux.

## 0.1.4

Fixes from a third newcomer run, which again scored 7 out of 10 with no blockers and confirmed every 0.1.3 fix held.

- **A note to yourself is filed.** A line of plain words in `inbox.txt` is now a save of its own, filed as written. It used to be left in place and reported as unreadable, while the README said notes were filed.
- **Two dates.** `date` is when the thing was published and may be `unknown`. `filed` is the day it went into the library. A screenshot with no date no longer shows today as if it were the publish date, and it sorts by the day it was filed. The spreadsheet and index have a Filed column.
- **Saving something twice is counted.** The sync says how many inbox lines were already in the library, so a shorter list is not a surprise.
- Setup suggests one save about each thing you are building, so the first pull has something to bring back.
- Setup and the README say how to open the folder in your agent, that connecting a project is run from the library folder, and that it writes two files there, `AGENTS.md` and `CLAUDE.md`.
- Pulling ignores the made-up notes in `examples/`.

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
