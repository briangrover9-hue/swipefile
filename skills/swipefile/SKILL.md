---
name: swipefile
description: "Set up Swipe File and hand off to its setup. Use when the human wants their saved posts, articles, newsletters and videos turned into a library their agent reads before building, or says \"set up a swipe file\", \"file my saved links\" or \"I want my saves organized\"."
---

# swipefile

A swipe file is a collection of work someone admired, kept to learn from and borrow from. Swipe File is one an agent keeps for the human: once a day it opens everything they saved, files a note on each, sorts the ideas worth using into a playbook, and writes a short morning briefing. Other projects can then pull from the playbook before building.

This skill is the front door. It installs Swipe File into a folder and points the human to setup. It files nothing itself.

## Step 1: check for an install

Ask which folder should hold the library if the human has not said. A new folder such as `~/swipe-file` is a good default. Look there for both of these:

- `library.config.json`
- `.agents/skills/swipe-sync/SKILL.md`

If both exist, Swipe File is installed. Go to Step 3.

## Step 2: install, only with a yes

Ask the human once whether to install Swipe File in that folder, and show the exact command:

```
npx swipefile init <folder>
```

Say that it needs Node 20 or newer, that it creates the folder with three skills and a few small scripts, and that it leaves any file they already have alone. Mention that it lets Claude Code run its own scripts and write inside `library/` without a prompt in that folder, and that `--no-allow` turns that off. Never install without a clear yes. If the answer is no, stop.

If `npx` or Node is missing, say so plainly and give the link to install Node: https://nodejs.org. Do not try another way to install.

## Step 3: hand off

Tell the human to open the library folder in their agent and say "set up my swipe file", which runs the `swipe-setup` skill there. If you are already working in that folder, read `.agents/skills/swipe-setup/SKILL.md` and follow it.
