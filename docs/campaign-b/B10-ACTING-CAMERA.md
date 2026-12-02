# B10 — Acting and Cinematographic Vocabulary

Authority: Campaign B §13 and owner-directed R7 execution. Exact green B9 commit `5a7c0c2475cf27f00a33a6417db593b1b3ede9a3`, run 46763255504. See [R7 contract](B10-CONTRACT.md). No merge, release or native runtime/vendor/dist changes.

## Original semantic vocabulary

100 authored composite candidates: 8 dialogue, 8 social, 8 emotional, 8 locomotion, 8 posture, 8 educational, 8 exploration, 8 object-handling, 8 teamwork and 8 genre-compatible human sequences; 20 dog/cat/rabbit sequences. Every composition has a distinct primitive/channel structure within its family, rather than only changed text/timing/color. Each includes semantic purpose, strict parameter bounds, native family support, required items/partner/mark clearance, pre/post state, measured duration and interruptibility, channel ownership and failure policy, deterministic seek, sample environment and provenance. The native registry extension installs trusted, frozen definitions transactionally, detects collisions and is idempotent. No overwrite of original COMBOS. Native sequence() runs single actors; native combo()/conversation() preserves coordinated partner actions and native handoff behavior. 92 single-actor recipes append to the existing tools/action-catalog.json; paired recipes retain full `with` choreography in the B10 catalog/preview instead of misrepresenting them as independent actions. The existing Python scene compiler does not yet load these additive JS definitions; B11/C integration remains open.

Precondition: visible standing mark, neutral x=0, supported rig family, specified minimum clearance and explicitly bound trusted held props. Props requiring a held object must be created with the B10 actor factory. Context clearance is an explicit scene declaration, not a general collision solver. Same rig cannot be owned by two concurrent controllers. Pause/resume or explicit seek is allowed throughout; release/replacement allowed only at start/end; start release restores the original state. Postconditions cover position, posture, visibility, resting mouth and required item visibility. All declared native timings measured at runtime, capped at 40 seconds.

## Cinematography

30 candidates: twenty native shot() framings/transitions, ten native B9 set camera paths. Static establishing, full, medium, close, listener reaction, two-shot, ensemble, pet cutaway; native framing transitions, editorial montage, bounded lateral/arc/dolly/tilt/parallax/reframe/inspection/follow-mark. Native shot targets are computed with explicit cast and avoid list in an offset-space flat stage, then the absolute transform is seekable; the world camera uses native set.look through B9 environment bounds. Tracking follows measured actor displacement, not a predetermined timer. Subject visibility is required at shot keys; world head/mark constraints are sampled throughout. Caption remains screen-space independent. Cropping during intended editorial transitions is not the same as subject visibility at the keys. Unsupported true rear/over-shoulder, arbitrary camera collision/volumetric occlusion and physically accurate views are not claimed. Existing B9 lit solid-box limitation remains documented.

## Natural local commands

```sh
node foundry/b10-cli.mjs list
node foundry/b10-cli.mjs preview acting.html
node --test tests/test_b10_acting.mjs
python tools/check_b10.py --chrome /path/to/chrome --out ../b10-evidence
```

Open acting.html locally. Select acting or cinematography, then recipe/preset, aspect, environment, play or scrub. The mixed educational example uses original B7 humans and B8 fox on a native B9 classroom/library/park/ancient/future set, native conversation, English captions and an explicit timed local mouth-cue fixture. No audio synthesis, LLM or network call, paid API, GPU or cloud rendering. Actual English speech audio/viseme alignment through A10 is not inferred from the synthetic cue check. Local Node 22/browser target. Existing browser assets remain pinned.

## Evidence contract

Before CI: actual slim native COMBOS installation accepted 100, idempotent reinstall added zero; 92 review rows appended without modifying earlier rows; camera trajectory numeric check executed 1,010 frames within B9 bounds. Independent reviewer identified spoofable item declarations and non-restoring start-release semantics before hosted run; repaired by trusted actor factory binding and explicit snapshot restoration. Deep-freeze new registry definitions, enforce invalid duration/progress, unknown IDs, unsafe speech, wrong family, missing partner, held item mismatch, overlap ownership, invalid release and repeated random/reverse seeks. Browser executes all 100 composites, thirty camera presets plus five portrait checks, actual geometry, actor/partner alignment, item transfer, caption safe region and cue timing; retains 13 contact screenshots. Existing full action page sweep and relevant native scene regressions run without modifying upstream assertions; inherited B9 browser gate reruns. R7 evidence closure checks exact candidate, append-only demo catalog and actual screenshots. File presence and generated counts are not accepted art counts.

| Requirement | State before hosted qualification |
|---|---|
| R101 | PARTIAL: 100 native registrations, actual rendering pending |
| R102 | PARTIAL: strict controller and metadata, actual post/interruption pending |
| R103 | PARTIAL: 30 camera contracts, 1,010 world pose evaluations; actual framing pending |
| R104 | UNVERIFIED: partner and mixed-scene runtime execution pending |
| R105 | UNVERIFIED: cue/subtitle and adversarial browser evidence pending |
| R106 | PARTIAL: original B9 exact green, original native bytes unchanged; full action sweep and new gates pending |

Manual visual/semantic acceptance, true audio A10, full frozen B0/B5, Windows and B12 remain open. R7 no automatic release or completion by counts alone. Rollback by dropping B10 branch. Original B7/B8/B9 PRs remain isolated. If any gate fails, retain exact reproducer and repair affected surfaces without weakening upstream tests.

### F10-01 — Browser failure diagnostics delayed by original sweep

Run 46771356077: Node/build and B9 browser regression passed; B10 browser gate failed; legacy action sweep still running and GitHub job logs not yet accessible. Exact browser reproducer is not yet available; do not infer root cause. The workflow now retains the new browser evidence immediately and only starts the expensive native sweep when B10 Node/browser gates pass. Existing sweep remains mandatory in the closure report; a skipped sweep cannot pass. This is a changed diagnostic evidence path, not a production or acceptance relaxation. Preserve the prior run and obtain the exact error report before any source repair.

### F10-02 — Actual browser failures (run 46772173860)

86/100 acting entries, all 20 flat cameras, three portrait flat cameras and the native cue example passed. Thirteen seated-rest species violated the standing-mark precondition; use private native standing-rest blueprints without changing the registered species. Pet reassurance missed contact by 61.95 px; stage an explicitly declared raised platform with native-compatible reach and independently check its floor alignment. Twelve world-camera cases diverged only at zero after reverse seeks; prime the native timeline before publishing the initial frame and report the first divergent state/geometry field if the invariant still fails. Original 12 px contact threshold, exact replay and posture gates retained. Requalification required.

### F10-03 — Diagnostic probe syntax corruption

Run 46772999431 did not execute the B10 browser: Python reported unmatched ')' at line 224. JavaScript replacement-string interpolation expanded a dollar/quote sequence into the untouched suffix of the probe. Restore the last syntactically valid probe, apply only the three intended diagnostic changes using literal callback replacements, and compile the embedded JavaScript before committing. Hosted Node qualification now also compiles both Python scripts and parses the actual extracted JavaScript. No source behavior or acceptance thresholds changed. Reverify the standing-rest, raised-platform and first-frame replay repairs on the exact new revision.

### F10-04 — Stale subtitle on silent first frame

Exact run 46774900442 at `8d5284f`: all 100 composites passed; 23/35 camera checks passed, 12 world checks failed exclusively at snapshot root.2 (caption text, first seek at zero versus reverse seek at zero). Native captions retain the previous text when no line is selected, despite zero opacity. Canonicalize silent gaps at the additive B10 preview boundary, including the acting preview, preserving native API and fade boundaries. Verify exact text, opacity and translation on repeated seeks and assert silent first-frame text is empty. No native bundle changes or threshold relaxation. New revision browser evidence pending.
