# B1 English localization — focused implementation

Studio uses a central English-only semantic catalog (studio/messages.js). The editor retains the existing ID, action, DOM, config and draft-storage contracts. Display aliases are presentation-only. Unknown IDs fall back to an authored name or a humanized ID; missing message IDs fall back to the key or a caller-provided string. HTML templates use escaped text and static bindings use textContent or setAttribute. No user-authored speech is translated. Historical UI text is cataloged in the evidence JSON; a selectable legacy locale is not provided.

Use local vendor GSAP 3.15.1 and system fonts rather than CDN resources. No vendor, runtime or generated bundle changes. The font/GSAP change is a deliberate Studio-only resource change, not proof of equivalent rendering. Upstream tests remain intact.

From a checkout of this branch:
```sh
node --test tests/test_campaign_b_localization.mjs
python tools/check_locale.py --chrome /path/to/chrome
python tools/campaign_b_baseline.py --mode smoke --out ../ace-b0-smoke
```

The Node suite compares to the immutable B00 commit; fetch it first if using a shallow clone. The browser test uses a disposable copy of the Studio/runtime and isolated loopback server, including failed save injection, old config loading, slider/undo/redo/reset, export/reload, pet selection and request audit. It does not touch owner configs. It blocks HTTPS and known old CDN URLs; an observed nonlocal HTTP request fails the test. This is not a substitute for OS-enforced isolation or the B0 visual baseline. Browser test execution is pending.

Evidence: source-only 15 focused plus 9 additional assertions executed, exact source equality on all non-label parameter code, numeric mutation rejection, 39 static DOM identities unchanged. This does not certify layout, actual rendering, or full B1 acceptance. Preserve B0/B1 gates. Full tests and platform checks remain required before release. Comments, CLI diagnostics and maintained tool/skill documentation belong to B2–B4.
