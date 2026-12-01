# ACE Campaign B checkpoint

Campaign: ACE-B-1.0; lifecycle ACTIVE; current milestone B4 (implementation partial; B0–B3 acceptance remains pending).

Owner decision, 2026-12-01: independent fork development authorized before A10, with Studio integration deferred until A10 acceptance. Keep original specification's other invariants, milestone order, and release gates. No Studio/HyperFrames/upstream edits. No merge or release authorization inferred. No heavy hosted CI on intermediate pushes.

- Target: SaridakisStamatisChristos/character-skill-build
- Branch: campaign-b/B04-english-toolchain (stacked on B03; original fork main unchanged)
- Studio compatibility baseline: 59e01db29626fd90a265a8d4b5b30b45a7c4f133
- Fork main at activation: 8e4cfee8e416d79d740202bf0e1d7aa8225b4be3
- Studio A7 merged: 2cc6dc2e1b823e3282900ead873e2b669dc0c2d8; A8 branch in progress; A10 unaccepted.
- Exact baseline is provisional for independent development; revalidate final accepted A10 pin before adoption.
- Verified ancestry: fork main is 37 commits ahead of pin, no divergence.
- B00-static-inventory.json records immutable source and blob inventory. Demo rows are not counts of unique actions or character assets.
- No hosted workflows requested; existing upstream workflow preserved.
- OmO native fallback used; external runtime unavailable.

## Gate ledger

| Gate | State | Evidence |
|---|---|---|
| B0 source/ancestry inventory | PARTIAL | Static tree manifests, exports, catalog, dependency hashes; browser-derived registries pending |
| B0 local capture tooling | PARTIAL | Collector unit tests executed on synthetic Git fixture; actual upstream toolchain/browser capture not yet executed |
| B0 full baseline/delta parity | UNVERIFIED | Run smoke and full capture on a local clone with pinned dependencies; capture screenshots, independent region comparisons, scene timings, and actual renderer evidence |
| A10 integration | DEFERRED | Owner-approved independent development; required for B5/B12 and adoption; do not claim Studio compatibility |
| B1 English UI | PARTIAL | Central 401-entry message catalog, localized Studio/params, local assets, focused V8 source checks; real browser workflow and B0 parity pending |
| B2 English tools/docs | PARTIAL | CLI diagnostics, English data examples and quickstart implemented; remaining audit and execution pending |
| B3 runtime modernization | PARTIAL | Drawing module refactor; 2,108 V8 assertions, including 1,575 exact SVG comparisons; browser and full rebuild pending |
| B4 Python toolchain | PARTIAL | Pure build function and read-only reproducibility gate; 4 local synthetic-fixture tests pass; actual checkout rebuild pending |
| B5–B12 | PLANNED | No gate promoted without evidence |

## Next executable action

Run the B0 harness on the exact pinned and fork-main revisions. Review cross-revision mismatches, measure visual tolerances and freeze fixtures. Full check and HyperFrames check remain mandatory before declaring parity. Actual A10 integration must be revalidated when available. Do not waive failed checks; do not modify the main branch or other repositories. Owner requested continuation to the next milestone on 2026-12-01; reversible B1 UI implementation is permitted on a stacked branch, but B0 and B1 cannot be accepted until evidence supports both.

Rollback: discard this isolated branch if desired. Neither main nor the pinned SHA was moved.

## Adversarial repair checkpoint

Initial tooling commit: 9abcf432156a067fc8c42cd66a0992a532f3f677. The subsequent repair adds timeout process-tree cleanup and loopback HTTP confinement. Eight Linux/Python unit tests passed (zero skips); positive HTTP read and negative Git metadata/outside-root symlink requests were observed, and a timed-out child could not create its delayed marker. Actual Chromium 144 launched but the sandbox rejected loopback navigation with net::ERR_BLOCKED_BY_ADMINISTRATOR even against a synthetic fixture. Git clone also failed because github.com could not be resolved. These are execution-environment limitations, not evidence of upstream failure. The browser probe, Windows process-tree behavior and actual animation parity remain UNVERIFIED. Existing upstream workflow unchanged. No hosted CI started.

Static registration inspection of both pinned revisions identifies 17 people (2 base + 3 built-ins + 12 custom modules) and 12 pet species. Browser runtime enumeration remains required. Demo catalog rows increased from 201 to 234 people and 91 to 93 pets; those are demo rows, not unique action counts.

## B1 implementation checkpoint

- Decision B1-D01: English is the explicit default and only runtime locale for this slice; retain Vietnamese source labels in evidence, preserve legacy configs/IDs. Optional selectable Vietnamese UI is not implemented.
- Decision B1-D02: replace remote font with system UI fonts and Studio's old CDN GSAP with the existing vendored 3.15.1; vendor files, runtime, schemas, configs and generated bundles unchanged. Font/layout and GSAP behavioral parity require the browser gate.
- Source commit: ceafc99bb87913f1887bf5b29f38dcc949a53fbe; predecessor: 77448c935a344c82e5dc88bea319b3e11c22502f.
- 401 English semantic message entries; 15 focused assertions and nine additional source/parameter/escaping tests passed using V8 over exact repository source; tests are not browser evidence. Both corrected verification-oracle failures are recorded in B01-message-inventory.json.
- Added repeatable Node tests and a focused real-browser authoring probe in a temporary copy. Actual browser save/undo/export/reload, font layout, network-request audit, Windows smoke and full upstream tests remain unexecuted. Browser development tools' original diagnostics/fixture scripts and generated code comments are B2/B3 scope; tool startup titles are English.
- No hosted CI requested. No merge or release. Next: run `node --test tests/test_campaign_b_localization.mjs`, `python tools/check_locale.py --chrome <path>` and B0 smoke/full when the local browser environment permits. Then B2 can proceed while acceptance remains evidence-gated.
- Rollback: return to B00 at 77448c935a344c82e5dc88bea319b3e11c22502f; no runtime or Studio dependency lock change.

## B2 checkpoint

Translated all 43 ScriptError sites in the legacy shorthand compiler and its primary help/CLI text; exact control-flow/grammar source comparison passed after normalizing only diagnostic expressions. Added six English JSON siblings and an English-dialogue shorthand example; original fixtures untouched. Removed legacy automatic TTS and mismatched WAV from English examples, with explicit estimated durations. README/SKILL/reference corrections and Windows/Linux quickstart. 14 focused source/data assertions passed in connector execution; Python CLI and actual renders not executed. Other remaining Python/JS human-facing messages, tool pages, references and catalog review must be audited before B2 acceptance. No hosted CI or changes to main/Studio. Rollback: 26c3c6f90f358054cb1c90b692739617bcbb5997.

B2 adversarial repair: inspection of existing shorthand failure assertions identified six locale-dependent needles across four upstream test modules. Updated expected messages only (no input, exit-code or negative-test removal), translated remaining line context, and added a Python AST/CLI/differential fixture suite. Full test execution pending; this is a source review and implementation checkpoint. The original CLI behavior for valid shorthand inputs remains a hard gate. Run `python -m unittest discover -s tests -p test_campaign_b_tooling.py` from the repository root.

## B3 — first implementation slice

Scoped drawing-helper and private binding modernization, contextual symbol map, full/slim bundle execution, source-derived incremental generation and exact SVG-string differential checks. Full Python rebuild, browser visual parity, and remaining JS modules are pending. No legacy keys removed. B2 remains provisional pending local Python/renderer checks. B5 qualification remains mandatory before B6 expansion.

B3 repeatable regression: `node --test tests/test_campaign_b_runtime.mjs`. First-pass equivalent tests ran in connector V8, not Node CLI. The committed regression suite requires local execution. The original source wrapper and slim transformation were checked byte-for-byte before source-derived incremental generation; full build must be verified with `python tools/build.py` and `git diff --exit-code -- dist/`.

## B4 — first implementation slice

Refactored the Python builder into a side-effect-free generation function and explicit CLI. Added `python tools/build.py --check` (byte-for-byte comparison, no filesystem writes). The default command and historical generated banner are preserved, with explicit LF output across platforms. Four local Python unittest cases passed on synthetic temporary fixtures, including negative controls for malformed configs, unsupported imports and changed bundles. Full repository regeneration, Windows execution and remaining compiler modernization are pending. No hosted CI requested. Run `python -m unittest discover -s tests -p test_campaign_b_build.py -v` and `python tools/build.py --check` on the actual checkout.
