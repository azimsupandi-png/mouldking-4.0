# How a build of MK6 Console gets out

One way only: Actions > **Publish gate and pre-release** (`.github/workflows/pre-release.yml`), by hand on the work branch. It builds the
APK, tests what is inside that APK next to the last build the owner accepted, and publishes that same file only when every result is
there and green. `trial` does all of it without publishing. Each release page then says what was promised, what was checked and what was not.

| File | What it holds |
|---|---|
| `plan.json` | This build: every line of What's new since the build before with the owner's yes, in the owner's words; `looks`, the differences that are meant; `retired`, a test or promise that goes, with a yes; `not_checked`, what this build could not have checked |
| `bugs.json` | Every bug the owner reported: what was said, the cause, and the tests that keep it away. `seen`: only when a rejected build brought the bug; its test then has to fail on that one. Nothing is ever taken out |
| `explored.json` | What the explorer could not reach, or finds and may stay, each with an honest reason: `faults`, `controls`, `messages`. Without a reason the build is refused |
| `rejected.json` | Builds the owner turned down. The next build is measured against the one before them |

## What refuses a build
1. **plan**: something in What's new without a yes, a fix without its bug, an older promise or a test that disappeared.
2. **ui, code**: all UI tests, hub protocol, memory leak, programs, spacing. Every bug fixed now has a test that fails on the build before.
   The build before's own tests still pass if they were changed since.
3. **compare**: every page, sheet and menu next to the build before: pixels, what a finger hits, scrolling. 9 sizes, 3 of them with a front camera hole, 5 kinds of hub, Dark, Light,
   Outdoor, colour-blind; and Animations On next to Off and Auto.
4. **audit**: every page at every size: errors, things past the edge, lists that update late.
5. **phone** (Android 11 emulator): the phone turned, a 3 MB backup, ordinary driving next to the build before, Ask Claude with the real clipboard, the front camera hole with Android's own pretend holes.

6. **explore**: a finger that nobody told where to go (`tests/ui/explore.py`). It finds every button, slider and window by itself, on Drive, Home, Models, Settings and the
   block editor, with every kind of hub, upright and sideways, and touches them for real. It refuses: a control past the edge or under another one, a window without a way out, a
   button that does nothing, one tap that stops the hub without saying so, × that throws a change away, a message that names a button its page hasn't got, the same message again and
   again, cut words, an error. The inventory comes from the app's own code: every place that listens to a finger. What no finger reached is named, and refuses the build until it
   is reached or has a reason in `explored.json`. What it can't judge: whether something is beautiful, clear or right; that still needs a test or a person.

A test that fails runs once more by itself; one that passes only then is named on the release page.

## For a new build
1. Raise `BUILD`, write the What's new entry, and fill `plan.json` (empty `items`, `looks`, `retired` and `not_checked` first).
2. A bug: write its test first and see it fail on the build before (`python3 tests/ui/gate_ui.py --only t_name --app <copy of the build before>`),
   then fix it, everywhere the same cause can be. Add it to `bugs.json`.
3. `python3 tools/quick_check.py` and `python3 tools/gate.py plan`, push, run the workflow with `trial`.
4. Look at the pictures of every difference it found (`python3 tools/gate.py pictures <run id>`). Not meant: fix the app. Meant: add it to `looks` with the item it belongs to.
5. Run it without `trial`.

## What is not run a second time
No check is ever left out. One that passed already on exactly the same thing counts again, so a trial that is green can be published without
running it all once more, and after a failure only what failed or changed runs (`tools/reuse.py`). Exactly the same thing means: the same app
code, build number and build it is measured against, and the very same APK file; the same code of that check; the same list of meant
differences. Change one of these and the checks it touches run again: all of them for the app, one for a fix in one check. Something the script
doesn't know counts for all. A result never counts from a cancelled or unfinished run, a proof run with an old bug, another branch, after a
later failure, or after 48 hours. The verdict works all of it out again, and the release page names what was used again and from which run.
- Which checks will a change make run again: `python3 tools/reuse.py why <commit>`. Fix a check in its own file or function, and only that one runs.
- Everything from the start: run the workflow with `fresh`.
- The proof is `tests/gate_reuse.py`; it runs before every build.

Never weaken a check to get a build out. Proof that the gate works: run it with `fault` = `all`, `367` or `promise` (tests/gate_faults.py).
