# Contributing

Open an issue before a large change. For a small one, open a pull request with a clear reason.

Before you push, run `npm run verify`. It runs the tests, packs the package, installs it from the packed file into an empty folder the way `npx` does, and tries to break it. It must end in `VERIFY: PASS`.

Rules for changes:

- A change to a skill, the installer or the README is not done until a fresh agent, given only the public README, has followed it from an empty folder. `.claude/skills/verify/SKILL.md` says how.
- Every claim in the README about what Swipe File does must match something a test or that fresh run showed. Say what was not tested.
- A new check in a script needs a test that fails without it and passes with it.
- Write plain American English with no dashes as punctuation. Explain a term where it first appears.
- Keep real people's saved posts, notes and media out of the repository. Examples use invented ones.
- The scripts stay free of dependencies.
