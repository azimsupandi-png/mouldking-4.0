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

## Checking
- Before every push: `python3 tools/quick_check.py` (about 10 seconds). Fix what it reports. It can't see the screen.
- One UI test: `MK6_ONLY=t_name python tests/ui/test_ui.py`. It needs Chromium; without it, run it in GitHub Actions.
- Every published build, small fixes too, passes all four checks, which the quick check never replaces: hub protocol
  tests, memory-leak test, all UI tests, and the pictures of every page at every size (`tests/ui/shot_audit321.py`).

## Publishing
- After every fix, publish an APK as a pre-release: put the next number in `BUILD` (one above the highest on any branch),
  add the build to `CHANGES` in `09-extras.js`, then run the workflow `pre-release.yml` by hand on your branch.
- Never push or merge to `main`, or replace the release `latest`, unless the owner asks for it. A push to `main` builds
  an APK and replaces `latest`, unless the commit message has `[skip ci]`.
- Never publish to `mk6-console-releases`, and don't add the secret `RELEASES_TOKEN`.
- Say what was tested only on a computer. Never say that it works on a phone or hub until the owner has tried it.
