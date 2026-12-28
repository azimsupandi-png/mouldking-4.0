# MK6 Console: guide for Claude

Android app that drives Mould King, LEGO and Xiaomi Mi hubs over Bluetooth. The screen is a web page in a WebView
(`app/src/main/assets/index.html` and `app.js`), with Java behind it. README.md has the layout; it is older than the app.
The owner doesn't read code and tests every build on real phones and hubs. Write to the owner in Malay, in plain words.
This repo is public: no personal details, keys or private links in files, commits or releases.

## Before you start
- `main` is old (build 270). Run `git fetch origin`, then start from the branch with the highest number in the file
  `BUILD` (`git show origin/<branch>:BUILD`). Then `git merge origin/main`, so this guide and the quick check come along.
- Other Claude sessions work here at the same time. Work on your own branch and never push to another one.

## Changing the app
- Edit `app/src/main/js/*.js`, never `app.js`. Then run `python3 tools/join_js.py`.
- Before you remove a CSS class, check that no script builds its name (`pkx-` is made by replacing text).
- Change or remove only what was asked for. Every change to how a widget looks or works needs the owner's yes first.
- Draw sketches with the real app screen, not an imitation. An approved sketch is the specification: compare it side by
  side with the built app before you deliver, and say first if something can't be built as drawn.
- Never add sound widgets. A Mould King 6.0 setup has at most 3 hubs.
- Text and buttons must fit at 413x924 and 393x873, upright and sideways, and at 300-320 px wide with wider letters
  than the test computer's.

## Working on a build
- Each build adds quality and never lowers it. It holds only what the owner agreed to, plus fixes.
- One branch owns the app code of a build at a time. Others hand their work over instead of building beside it.
- A bug: first a test that fails on the build that has it, using the app as a finger does (real touches, the phone turned, other settings), then the
  smallest fix, everywhere the same cause can be. Add it to `release/bugs.json`.
- A fault you see but don't fix goes to the owner in plain words and into `not_checked` in `release/plan.json`. Never leave it unsaid.
- Before every push: `python3 tools/quick_check.py` (about 10 seconds) and `python3 tools/gate.py plan`.
- One UI test: `python3 tests/ui/gate_ui.py --only t_name`. It needs Chromium; without it, run the gate as a trial.

## Publishing
- One way only: the workflow `pre-release.yml`, by hand on your branch, as `release/README.md` says. It refuses a build that lost or changed
  something it wasn't meant to. Never publish an APK by another way, and never weaken a check to get a build out.
- Raise `BUILD` to one above the highest on any branch, and add the build to `CHANGES` in `09-extras.js` and to `release/plan.json`.
- Don't make a workflow or check file for one build. Add to the tests that the gate runs.
- Never push or merge to `main`, or replace the release `latest`, unless the owner asks for it. A push to `main` builds
  an APK and replaces `latest`, unless the commit message has `[skip ci]`.
- Never publish to `mk6-console-releases`, and don't add the secret `RELEASES_TOKEN`.
- Report what was checked and what was not. Never say that it works on a phone or hub until the owner has tried it, and don't hand the
  owner a list of pages to test: name only what truly needs a hub or phone.
