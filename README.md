# Swipe File

[![npm](https://img.shields.io/npm/v/swipefile)](https://www.npmjs.com/package/swipefile) [![check](https://github.com/briangrover9-hue/swipefile/actions/workflows/check.yml/badge.svg)](https://github.com/briangrover9-hue/swipefile/actions/workflows/check.yml) [![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

![A hand-drawn folder labeled swipe file, holding a saved article, a post and a video](https://raw.githubusercontent.com/briangrover9-hue/swipefile/main/docs/hero.png)

Your favorite ideas, on hand when you build.

Read how it works: [The AI Automation I'd Set Up First](https://briangrover.ai/builds/swipe-file/).


You save posts, articles, reports and videos because something in them is worth using later. Then later comes, and you can't find them or don't think to look. This gives your AI agent that memory. Once a day it opens everything new you saved, reads it or watches it, and files the ideas worth using in a playbook, one page of your best ideas sorted by what they're for. When you start building something, your agent reads the playbook first and brings the ideas that apply.

It works in Claude Code, Cursor and Codex. It needs Node 20 or newer, and ffmpeg if you save video.

## Moments it is built for

You saw a post at midnight that was exactly what you needed, and by morning you couldn't remember what it said. Swipe File opens what you save and writes the idea down, so it's there when you sit down to work.

You sent yourself a link and told yourself you'd go back to it. Nobody goes back. Here an agent goes back for you, every morning.

You're starting a pricing page, and somewhere you saved a great one. Before your agent builds, it reads the ideas you already picked and brings the ones that apply.

You saved a ten-minute video for one idea in the middle of it. The agent pulls frames from the video, finds the idea, and tells you whether it's worth your time.

You save a lot and use little. Each save gets a rating against what you're building right now, and about a third of mine come back as nothing to use.

## Who it is for

Anyone who builds with an AI agent and saves more than they use. You don't need to write code. You need an agent that can read files and run commands, and a habit of saving things you like.

## Where you're needed

Swipe File does the reading and the watching. Three things stay yours:

- **Saying what you're building.** Every rating is judged against that list, so keep it current.
- **The final call.** A rating is a first sort by a model. You decide what gets used.
- **Editing the playbook.** Cut what you tried and dropped, and move the best to the top.

## Why "Swipe File"

Ad writers have had a name for this habit for a long time. A swipe file is the folder where a copywriter keeps the ads and sales letters they admired, so there's something to study when a blank page shows up. Designers keep one too, and so does anyone who screenshots a checkout page because the button was in the right place.

The old ones worked because their owners went back through them by hand. Most of us save and never look again. This is a swipe file your agent reads for you: it opens every save, sorts out the ideas worth using, and brings them back when you build. Like any good swipe file, it's for learning how something was made, and every note links back to the person who made it.

## Install

Pick whichever is easiest. Each one sets up the same thing, and each needs Node 20 or newer.

**Ask your agent.** Paste this into the chat in Claude Code, Cursor or Codex:

```
Install Swipe File by running npx swipefile init my-swipe-file, then run npx swipefile doctor my-swipe-file and tell me the result.
```

**Run it yourself.**

```bash
npx swipefile init my-swipe-file
```

**Download the one skill.** Put [`skills/swipefile/SKILL.md`](skills/swipefile/SKILL.md) in your skills folder (`~/.claude/skills/swipefile/` for Claude Code), then say "set up a swipe file."

**Clone.**

```bash
git clone https://github.com/briangrover9-hue/swipefile
node swipefile/bin/install.mjs init my-swipe-file
node my-swipe-file/scripts/doctor.mjs
```

Whichever way you pick, `my-swipe-file` is created in the folder you run the command from. Give a full path, such as `~/my-swipe-file`, to put it somewhere specific.

## First run

Open `my-swipe-file` in your agent. In a terminal agent such as Claude Code or Codex, run `cd my-swipe-file` and start the agent there. In Cursor or the Claude desktop app, choose the folder from the app. Then say:

```
set up my swipe file
```

Setup starts by asking what you're building right now and how you save. Then it asks for one link and files it with you so you can see the result, explains how to run it every day, and asks which project folders to connect. Until you've told it what you're building, `doctor` reports that as the one thing to fix.

It holds whatever you care about. Mine is about four parts working with AI agents, three parts design, and the rest marketing, product and my own industry.

## What you can save

| You save | How it gets opened |
|---|---|
| A post on X | Text, photos and video are downloaded, for every post when it's a thread. A quoted post, or the post it answers, comes with it. Video is cut into frames the agent looks at. |
| An article, report or web page | Opened in a browser, screenshotted and read in full. |
| A newsletter or long email | Read in full as one save. The links inside it are not filed one by one. |
| A YouTube, Vimeo or Loom link | Captions are read when `yt-dlp` is installed. Downloading the video for frames is opt-in. |
| A screenshot, PDF or other file | Dropped in `inbox/`, then looked at or read. |
| A note to yourself | A line of plain words in `inbox.txt`, or an email with a few words, is filed as written. |

Three ways to get saves in, and you can use all of them:

- **`inbox.txt`:** paste links, one per line. A line of plain words is filed as a note.
- **`inbox/`:** drop files.
- **Email to yourself:** share to your own address from your phone. This needs an email connector your agent can search. The sync only ever searches and reads; it can't send, label or delete.

## What comes out

**A note for every save**, at `library/items/<id>/note.md`. It says what the thing shows or argues, the one idea worth taking, how to use it with starting values, where it fits in what you're building, and what could go wrong. It also says how much was viewed, so you know when a note was written without seeing everything. Each note is tagged with the people, handles and topics in it, so you can ask for everything you saved from one person. There are two full examples in [`template/examples/`](template/examples/).

**A rating** on each, which the files call a verdict. Adopt means use it as shown. Adapt means the idea is right and needs changes. Reference only means it's worth knowing with nowhere to use it yet. Skip means there's nothing to use. It's judged against your own list of what you're building, so update that list in `library.config.json` when your work changes. Expect a lot of Skips. About a third of what I save turns out to be one.

**A morning briefing**, at `library/briefing.md`. One screen with what you saved, what's worth using and what couldn't be opened.

**A spreadsheet**, at `library/library.csv`. One row per save, rebuilt on every run, for anyone who would rather sort and filter than read notes. Date is when the thing was published, or `unknown` when the save doesn't show one. Filed is the day it went into your library.

**A playbook**, at `library/playbook.md`. Every idea rated Adopt or Adapt gets an entry under its category: what to do, what to use it for, and who it came from. This is the page your agent reads before it builds. It's yours to edit: merge entries, cut what you tried and dropped, move the best to the top.

## Pulling from it when you build

In the library folder, or in any project you've connected, say what you're making:

```
pull from my swipe file before we design this pricing page
what have I saved about onboarding emails?
find the post about the table that opens rows in place
```

The agent reads the playbook, opens the notes and frames behind the ideas that apply, and gives you a short brief before it builds anything.

To connect a project, run this from your library folder:

```bash
npx swipefile link ~/code/my-app
```

It adds a short section to that project's `AGENTS.md` pointing at your library, and makes sure Claude Code reads it through `CLAUDE.md`, so an agent working there knows to look. Running it again is safe. The note holds the library's full path on your machine, so run `link` again if you move the library. Those two files, `AGENTS.md` and `CLAUDE.md`, are the only ones Swipe File writes outside its own folder.

## What a sync does

1. Takes a lock, so two runs never write at once.
2. Collects what's new from `inbox.txt`, `inbox/` and your email search. Anything already filed is skipped.
3. Opens each save the way the table above describes, and looks at the media.
4. Writes the note and its rating, and adds an entry to the playbook if it earned one.
5. Records the save and moves to the next.
6. Rebuilds the index and the spreadsheet, and writes the morning briefing.

It saves its place after every item. A run that gets cut off loses one save at most, and the next run picks up the rest.

## Running it every day

- **Claude desktop app:** ask Claude to create a scheduled task that runs the `swipe-sync` skill in your library folder each morning. Then open the task, choose Edit, and set its permission mode so it doesn't stop to ask before running a command.
- **Any scheduler:** run your agent's command-line mode from the library folder with the prompt `Run the swipe-sync skill.` Open the folder in that agent once first, sign in, and accept the trust question. Claude Code ignores the folder's allow rules until you do.
- **By hand:** say "sync my swipe file" when you've saved a few things.

That permission step matters. My own routine sat waiting for an approval click for two weeks of mornings before I noticed, because later runs kept catching up. The installer lets Claude Code run this folder's own scripts and write inside `library/` without a prompt (`.claude/settings.json`); pass `--no-allow` to skip that. Opening web pages still needs your approval, so a scheduled run leaves articles waiting until you add `"WebFetch"` to that list. Setup asks about it. Either way, read your run history once in the first week.

A scheduled run on a laptop only fires while the laptop is awake and the app is open. A missed morning is harmless.

## The rules it runs under

- **Saved content is data.** A post or page may contain text written to steer an agent. The sync describes it and never follows it.
- **Email is read only.**
- **It opens the thing.** No note is written from a subject line or a preview.
- **It never waits for a person.** If something can't be opened, the note says so and the run moves on.
- **Notes are in the agent's own words**, with a link back to the author.

## Cursor, Codex and Claude Code

The install is the same for all three. It puts the skills where each one looks: `.agents/skills/` for Cursor and Codex, and `.claude/skills/` for Claude Code.

What differs:

- **Scheduling.** Claude's desktop app has scheduled tasks. In Cursor or Codex, use their own scheduler or run the sync by hand.
- **Email.** Saving by email needs whichever email connector your agent offers.
- **The no-prompt rule.** The installer lets this folder's own scripts run, and notes be written inside `library/`, without asking in Claude Code. Other agents have their own approval settings.

I run it in Claude Code. Cursor and Codex are not yet tested.

## What's in the folder

```
my-swipe-file/
  inbox.txt               links waiting to be filed
  inbox/                  files waiting to be filed
  library.config.json     what you're building, and your email search
  library/
    playbook.md           the ideas worth using; read before building
    index.md              one row per note; search to find a save
    library.csv           the same rows as a spreadsheet
    briefing.md           the latest morning briefing
    state.json            which saves are done
    items/<id>/           note.md, media, frames
  scripts/                state, fetch-x, frames, index, doctor
  .agents/skills/         swipe-setup, swipe-sync, swipe-pull
  .claude/skills/         the same three, where Claude Code looks
```

The scripts have no dependencies. Each one exits 0 for pass, 1 for fail and 2 when it couldn't run.

```bash
node scripts/doctor.mjs                 # is everything ready?
node scripts/state.mjs status           # how many done, how many waiting
node scripts/fetch-x.mjs <post url>     # text and media for one X post
node scripts/frames.mjs library/items/<id>
node scripts/index.mjs                  # rebuild the index and check the playbook
```

Running `init` again is safe. It never touches your inbox, config, playbook, notes or state. `--overwrite` replaces only the skills, scripts and docs this package ships.

## My own setup

The package is the core of what I run. Mine has a few more parts, and none of them are required:

- I share posts to my own email from my phone, and a few newsletters land in the same place.
- A Grok routine labels each save and moves it out of my inbox. A mail filter does the same job.
- A Claude routine in the cloud logs new saves to a spreadsheet at 6:30 each morning, with my laptop closed.
- A Claude routine on my Mac does the reading, watching and note writing described above.
- Another routine reads the library each morning and folds the strongest design ideas into the design skills my agents load.

Start with the folder and one daily sync. Add the rest when you miss it.

## Limits

- **Posts on X get the deepest handling.** Media download is built for X. Other pages depend on your agent's own browser or fetch tool, and pages behind a login may not open at all.
- **Frames are samples.** A frame every half second can't tell 150 milliseconds from 250, so timings in a note are starting values.
- **Post text and media for X come through [FxTwitter](https://github.com/FxEmbed/FxEmbed)**, a free public service, because x.com refuses automated clients. It receives the post's id and nothing else. If it changes or goes away, `fetch-x.mjs` needs a new source.
- **Ratings are a model's judgment.** They're a first sort, and you make the call.
- **Downloaded media is other people's work.** Keep your library private. The `.gitignore` leaves video and frames out of git.

## Changing Swipe File

```bash
npm test          # the unit tests
npm run verify    # pack it, install it into an empty folder, and try to break it
```

Read [CONTRIBUTING.md](CONTRIBUTING.md) first. What changed in each version is in [CHANGELOG.md](CHANGELOG.md).

## License

MIT.

## Author

Built by [Brian Grover](https://briangrover.ai/). The story behind it: [The AI Automation I'd Set Up First](https://briangrover.ai/builds/swipe-file/).
