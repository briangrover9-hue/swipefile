---
name: verify
description: "Check Swipe File before saying any change is done, before a release, and before writing about it. Use after editing a skill, a script, the installer or the README, and whenever someone asks whether it works."
---

# verify

Three steps, in order. A change is not done until all three have run and their output is in your report.

## 1. Build

Run `npm run verify`. It runs the tests, packs the package, installs it from the packed file into an empty folder the way `npx` does, and tries to break it: the same post saved two ways, junk in the inbox, a second run while one is active, a wrong id, the playbook check, connecting three kinds of project, and installing twice. It must end in `VERIFY: PASS`. Paste that line and any FAIL lines.

## 2. Try to break it as a newcomer

The script cannot check the parts an agent does. Hand the public README, and nothing else, to a fresh agent with no knowledge of this repo. Have it:

1. Install into an empty folder and run setup, answering as an owner who is building two named things and saves through the inbox only.
2. File three saves: one X post with media, one web article, one image dropped in `inbox/`.
3. Check that the note, the playbook, the index, `library.csv` and `briefing.md` all exist and agree with each other.
4. Connect a second folder and pull from the library there.
5. List every sentence in the README or a skill that made it guess, quoting the sentence.

Fix every item it lists, or write down why not. Then run step 1 again.

Use odd inputs on purpose: a post with many videos, a screenshot cut off at "Show more", a page behind a login, an empty inbox.

## 3. Say what was run

Report three things, plainly: the `VERIFY` line, the newcomer agent's verdict with its list of rough spots and what was done about each, and what was not tested. Never write "tested" for something only read. Routes still untested as of version 0.1.2: saving by email, YouTube captions, a scheduled run, and Cursor and Codex.

## When writing about Swipe File

Every claim in the README, an essay or a post that says what Swipe File does must match something steps 1 or 2 showed. If a sentence describes a step nobody has watched work, test it or cut it.
