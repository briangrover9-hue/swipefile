---
name: swipe-setup
description: "Set up Swipe File in this folder. Use when the owner first opens the folder, says \"set up my swipe file\", or when library.config.json has an empty \"building\" list. Asks how they save links and what they are building, checks the tools, and explains how to run the sync every day."
---

# swipe-setup

A swipe file is a collection of work someone admired, kept to learn from and borrow from. This folder is one an agent keeps for the owner: it opens what they save, files it, and brings the ideas back when they build.

Get this folder ready so `swipe-sync` can run without anyone watching. Ask only what the files cannot tell you, one question at a time.

## Step 1: check the folder

Run `node scripts/doctor.mjs`. On a fresh install it exits 1 with one item to fix, the empty "building" list. That is expected, and Step 2 fixes it. If it reports Node older than 20, stop and say so. A missing ffmpeg is fine for now: tell the owner that videos need it and give the install line doctor printed.

## Step 2: what are you building?

A verdict means nothing without something to judge against. Ask the owner what they are building right now: one to four things, a line each, specific enough to judge a fit ("the order history table in our admin app", "my weekly newsletter", "pitch decks for seed investors").

Write the answers to `"building"` in `library.config.json`. Tell them to change this list whenever their work changes, because old verdicts were judged against the old list.

## Step 3: how do you save?

Offer the ways below and set up what they pick. All of them can be on at once.

- **The inbox file (works for everyone).** They paste links into `inbox.txt`, one per line. A line of plain words is filed as a note to themselves. Nothing to connect.
- **The inbox folder.** They drop screenshots, PDFs and other files into `inbox/`.
- **Email to yourself.** They share a post to their own address, which is one tap on a phone, and newsletters they like can go to the same place. This needs an email connector the agent can search and read. Ask which search finds their saves and write it to `"email_query"` in the config. Two examples for Gmail: `from:me to:me` for anything sent to themselves, or `label:saved` for a label. Test the search once over the last 7 days, read only, and show how many threads it finds.

  If it is a work mailbox, or they email themselves more than saves, `from:me to:me` will also find private and work mail, and the notes would hold summaries of it. Say so, and offer a label instead: they label what they want filed, and `label:saved` finds only that.

Say plainly that the sync only ever searches and reads email. It will not tidy their mailbox. If they want saves kept out of the inbox, they can make a mail filter themselves; in Gmail that is a filter on `from:me to:me` set to "Skip the Inbox" and "Apply the label". Newsletters they want filed can get the same label.

If they save YouTube or Vimeo links, check what doctor said about `yt-dlp` and pass on any problem it named. Tell them `yt-dlp` lets the sync read captions, and ask whether it may also download those videos to cut frames. Write the answer to `"download_video"`.

## Step 4: file one link together

Ask for one link they saved recently, add it to `inbox.txt`, and run the `swipe-sync` skill while they watch. For this first run, steer them to a save with one image or one short clip. A post with many videos means a contact sheet for each one and several minutes of waiting, which is a poor first impression. Show them the note it wrote, the row in `library/index.md`, and the playbook entry if it earned one. Fix anything that surprised them before scheduling it.

Then say that a library with one save has little to offer yet, and suggest they add one save about each thing on their `building` list before the first real sync, so the first time they pull from it there is something to bring back.

## Step 5: run it every day

Explain the choices and let them pick. Do not create a schedule without a clear yes.

- **In the Claude desktop app:** ask Claude to create a scheduled task that runs the `swipe-sync` skill in this folder each morning. Then open the task, choose Edit, and set its permission mode so it does not stop to ask before running a command. A scheduled run that waits for a click will sit there until someone notices.
- **With cron or another scheduler:** run the agent's command-line mode from this folder with the prompt `Run the swipe-sync skill.` Two things have to be true first, or the run fails with nobody there to see it: the command-line agent is signed in (for Claude Code, `claude auth status` says so), and the owner has opened this folder in it once and accepted the trust question. Until then Claude Code ignores this folder's allow rules. Run it once by hand and check that `library/briefing.md` has today's date.
- **By hand:** type "sync my swipe file" whenever they have saved a few things.

The installer added allow rules to `.claude/settings.json`: Claude Code may run this folder's own scripts and write inside `library/` without asking. Say that it did, and that they can delete the rules if they would rather approve each run.

Opening web pages is not allowed by default, so a run with nobody watching files posts from X, notes and dropped files, and leaves articles waiting in `inbox.txt`. Ask whether they want articles opened in unattended runs too. The tradeoff to tell them: it lets a scheduled run open any web address without asking. On a yes, add `"WebFetch"` to the same allow list.

Before relying on a schedule, start one run the way the schedule will and read the "Could not open" part of the briefing.

A scheduled run on a laptop only fires while the laptop is awake and the app is open. A missed run is harmless: the next one picks up everything still waiting.

## Step 6: connect the projects where they build

The point of the library is to have these ideas on hand while building, and most building happens in other folders. Ask which project folders should pull from the library. For each one, show the command and run it on a yes. Run it from this folder, the library folder:

```
npx swipefile link <project folder>
```

It adds a short "Swipe File" section to that project's `AGENTS.md`, and to its `CLAUDE.md` so Claude Code reads it too. An agent working there then reads the playbook before it designs or builds. Tell the owner these two files are the only ones Swipe File writes outside the library folder. Running it again is safe.

## Step 7: say what happens next

Tell them, in two or three sentences: saves get filed on the next sync, and the morning briefing only appears on its own once a schedule is set; the ideas worth using collect in `library/playbook.md`; and before they build something they can say "pull from my swipe file", or ask "what have I saved about ...". After the first week, suggest they read the run history once to confirm runs are finishing.
