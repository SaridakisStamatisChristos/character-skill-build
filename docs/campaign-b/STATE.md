# ACE Campaign B checkpoint

## Current recovery — 2026-12-03

Campaign ACE-B12-INTEGRATION is ACTIVE. The owner now requests finishing Campaign B and integrating it into
AetherCartoonStudio, including necessary pin changes. This supersedes historical read-only Studio restrictions;
HyperFrames and original upstream remain read-only. No new merge/release/rename/relicense or Campaign C authority.

Current repair branch: `campaign-b/B12-studio-integration`, parent/initial HEAD
`717aaaab9110643390c4b6f7c4f22c794297cd65` (`campaign-b/consolidated`). A separate worktree preserves the installed
dependency at `59e01db29626fd90a265a8d4b5b30b45a7c4f133`. Studio accepted baseline is
`573f37a71fc97befc45854223a56ce2272ba121a`, with adoption branch `campaign-b/ace-adoption`.
No prior milestone or original asset is newly accepted merely from narrative or inventory count.

Owner clarification: finalizing `campaign-b/consolidated` is explicitly part of this work. Repairs are prepared
as a reviewable successor branch/PR against that branch; no merge to it or main is inferred. Studio adoption
will select the qualified successor SHA, rather than silently promoting the historical consolidated candidate.

Observed initial checks: dist parity PASS; Python 27 tests, 2 skips; complete Node suite 64 tests, 62 passed,
2 failed, 0 skipped. The two failures were reproduced as CRLF/LF-only baseline comparisons. The frozen original
source stays unchanged; logical-text comparisons get a semantic negative control. Windows junction and descendant
cleanup coverage, complete baseline parity, English audit, all asset contracts and actual Studio films remain open.

Qualification repair observed on Windows / Python 3.11.9 / Node 22.17.0: all 65 Node tests pass (zero skips),
all 28 Python tests pass with one explicit file-symlink privilege skip. The actual NTFS directory-junction
read/write rejection and started-descendant timeout cleanup pass. Frozen source blobs remain unchanged;
CRLF normalization retains a deliberate semantic counterexample. See `B12-RECOVERY.json`.

At immutable `717aaaa`, the twelve real-browser baseline/candidate probes reproduced exactly across interfaces
and seeks. Versus fork baseline `8e4cfee`, exports, contract and sampled cases all match. Versus Studio pin
`59e01db`, sampled cases match; API inventory additions belong to the inherited upstream delta and are not
silently treated as exact inventory equality. Actual offline-mode Studio `hello` using `717aaaa`, Kokoro,
Rhubarb, HyperFrames 0.9.52 and FFmpeg passed verification and the frozen reference with zero timing differences.
This is observed offline mode, not a new OS network-isolation claim. Initial interaction failures reproduced on
the fork baseline with missing Pillow. Both handover29/combo37 pass with the provisioned Python. The incomplete
exploratory sweep was interrupted and is not qualification evidence.

Full Windows upstream check at `1dc791a558c33487d19943cdab85db2f47e108fb`: exit 0; all 149 scene cases passed,
and the complete unsharded browser check passed (29 rigs, 2,029 reported character/action executions). Exact dist
parity also passed. See `B12-WINDOWS-FULL.json`. No skipped scene cases or page shards. This does not close
HyperFrames lint/check, Linux, all new component browser galleries, English/content audit or final adoption gates.

The run included a reproduced Windows Git-sh completion-path defect: an embedded `/tmp` environment path was
not a native Python directory, so calm cases waited the full 1,800-second fallback despite page completion.
Passing that path through native Python first fixes the handshake (controlled directory test false -> true).
The older full result is retained at its exact revision; a final exact-head full gate must validate the repair.

Qualification follow-up: `tools/qualify_b12_components.py` and the consolidated workflow now run all added tests
and all 18 browser components on exact PR heads, rather than only three scoped test files. Required execution
identities (35 Python / 65 Node subtests) are inventoried; seven negative gate tests pass. No required component
is skipped by a branch-name condition. Full upstream/HyperFrames, offline Studio adoption, frozen visual/English/
asset/license review remain separate required gates. No final release verdict or merge authority is inferred.

Next executable action: close the reproduced qualification gaps, inventory all B0–B12 requirements, then qualify
legacy and new-content integration using real pinned tools. See Studio `docs/campaign-b/STATE.md` for the shared
execution plan. Preserve all history below; old ACTIVE/pending statements describe their original checkpoint only.
Rollback: installed pin `59e01db` and Studio `573f37a`; feature branches only, no destructive Git operations.

## Historical ledger (preserved)

Campaign: ACE-B-1.0; lifecycle ACTIVE; current milestone B6 candidate implementation; B0–B5 acceptance and B6 browser qualification remain pending.

Owner decision, 2026-12-01: independent fork development authorized before A10, with Studio integration deferred until A10 acceptance. Keep original specification's other invariants, milestone order, and release gates. No Studio/HyperFrames/upstream edits. No merge or release authorization inferred. No heavy hosted CI on intermediate pushes.

- Target: SaridakisStamatisChristos/character-skill-build
- Branch: campaign-b/B06-character-foundry (stacked on B05-qualification-gate and B04; original fork main unchanged)
- Studio compatibility baseline: 59e01db29626fd90a265a8d4b5b30b45a7c4f133
- Fork main at activation: 8e4cfee8e416d79d740202bf0e1d7aa8225b4be3
- Studio A7 merged: 2cc6dc2e1b823e3282900ead873e2b669dc0c2d8; A8 branch in progress; A10 unaccepted.
- Exact baseline is provisional for independent development; revalidate final accepted A10 pin before adoption.
- Verified ancestry: fork main is 37 commits ahead of pin, no divergence.
- B00-static-inventory.json records immutable source and blob inventory. Demo rows are not counts of unique actions or character assets.
- No intermediate hosted workflows requested; original upstream checks retained, B6 consolidated qualification added.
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
| B4 Python toolchain | PARTIAL | Prior pure builder; English audio/cue/compiler commentary; strict duration API and negative tests; full compiler and Windows parity pending |
| B5 qualification | ACTIVE / UNVERIFIED | Exact-revision qualification runner and consolidated CI gate; full parity, Windows, A10 and independent visual evidence remain required |
| B6 Character Foundry | IMPLEMENTED CANDIDATE / PARTIAL | Versioned core, schema, asset integrity, deterministic seed/composition, actual IIFE/slim registry tests, CLI, preload, pilots and browser test; hosted CI and visual acceptance pending |
| B7–B12 | PLANNED | No library expansion before B5/B6 acceptance |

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

## B4–B6 continuation checkpoint

- B4 head `ce02b00478141c26d125a69ae12c96c02b1e2462`: English comments and opt-in strict local audio duration API with regression tests; legacy duration API preserved. New Python tests are committed but not executed locally.
- B5 successor `campaign-b/B05-qualification-gate`, head `833593ba5a33b0636c8af16f3045ece724322248`: exact-clean-revision qualification runner. An earlier branch ref update was rejected by the connector; the successor was created from the verified B4 head rather than assuming it succeeded.
- B6: core, 48 logical asset references pinned by SHA-256, 65 existing runtime/character/config/distribution/vendor blob identities, four curated existing-rig pilots (adult, child, elder, dog), local CLI, offline preview, deterministic cast preload, JSON schema, adversarial regression suite and browser checks. Stable identity is independent of wardrobe; wardrobe-specific registry IDs are deterministic. No existing runtime/vendor assets altered by B6. The preload bridge is not automatic integration into the legacy Python screenplay compiler. Acting ranges are declarative metadata. Pilots are composed from existing assets, not original artwork.
- Connector V8 executed 215 initial assertions, then 554 assertions over 256 seed roundtrips/replays and the actual full and slim bundles, including legacy registry preservation (17 people, 12 pets), pilot registrations, distinct numerical geometry, wardrobe identity, malformed input, and digest checks. Final action/ID validation patch passed four pilot validations and three rejection controls. These are source/runtime checks, not Node CLI or rendered pixel evidence. SHA-256 standard vectors passed; independent Node crypto checks are committed for CI.
- Workflow source `2009933f50f768608e40db9fbb9f2d8a4534ff6e`: original checks retained; qualification and browser evidence consolidated at B6. No earlier hosted CI intentionally triggered. Local clone unavailable due to DNS; prior browser loopback blocked by sandbox administrator policy. Full English audit, exact baseline capture, frozen visual tolerances, Windows, HyperFrames/Studio A10 integration and actual rendered previews remain unverified. Do not equate hosted green with all specification gates accepted.
- OmO native fallback used; no exposed external OmO execution runtime. No merge, release, B7 expansion, or change to Studio dependency lock authorized. Next: one consolidated B6 qualification PR, inspect evidence, repair failures without weakening gates. Preserve all prior evidence.

- Owner requested immediate hosted CI initiation; this documentation-only synchronization requests the consolidated B6 checks without modifying runtime code or weakening gates.

- After the owner enabled GitHub Actions, requested a fresh B6 qualification run via this documentation-only PR synchronization.

## B6 hosted recovery and B7 pilot continuation (2026-12-01)

- B6 scoped CI run 46700645359 passed Foundry regression, browser smoke and exact-revision parity on `c0ad5c4b996be7e73a206cb0a0b51134ee63d469`. Earlier full-check run 46681549711 passed 21 Python and 17 Node tests, upstream character/action check and dist consistency; the English browser workflow passed. Example lint/check skipped after failure and was not subsequently executed. Full B5/Windows/HyperFrames/A10 acceptance remains open. PR #1 is open; no merge or release authorized.
- Owner instructed next campaign after green B6. B7.1 is implemented on an isolated branch stacked on the exact B6 candidate, pending prerequisite acceptance and visual review. See B07-PEOPLE.md for the precise pilot contract and evidence ledger. Twelve individually authored fictional designs and 12 enhanced body-profile candidates, with 12 alternate wardrobe variants, no expansion or accepted original asset count yet. Closed-shoe factory bug discovered and repaired during actual IIFE/slim registration. Both bundles accepted all 24 registrations each and distinct numerical geometry for 12 identities; legacy registry retained. Hosted B7 tests and visual evidence pending.

## B7.2 — Visual Atelier implementation (2026-12-01)

- B7.1 hosted scoped run 46719264104 green at `25eb0ac294b0934c787962ad96251032700f9ca9`; 12 identities, 24 outfits, 120 action checks, 22 screenshot hashes. Visual review found refinement opportunities; owner authorized next asset stage. PR #2 remains unmerged.
- B7.2 isolated successor branch: 8 hair, 8 clothing, 8 removable accessories, 4 facial detail, 6 expression profile candidates (34 total). Trusted templates, digest-pinned selections, stable layered identity, offline preview/compile, two-bundle and adversarial tests and real browser evidence. Eight integrated slim registry registrations executed before commit; hosted evidence pending. No new runtime or vendor bytes; no full target-count claim. See B072-VISUAL-ASSETS.md. Broader B5/A10 gates remain open.

## B8 non-human pilot (2026-12-01)

- B7.2 scoped run 46729834134 verified green at `ba1dd7610aef3f2597a4f451e49b019812c53319`; catalog, inherited B7.1 tests, offline SVG and compiled-cast evidence passed. B7.2 PR #3 remains unmerged; visual acceptance and cumulative target expansion remain open.
- Original specification §11: B8 non-human rigs. Owner requested next campaign. Additive B8.1 pilot from exact B7.2 SHA: three new original species morphologies on native quadruped IK, two existing motion families, strict action contracts, actual IIFE/slim structural rendering and unchanged 12-species baseline registry. Offline preview, focused tests and real browser joint/contact/mixed-scene checks added. Hosted qualification and visual review pending. See B08-SPECIES.md. No legacy runtime/vendor/dist/Studio changes, no merge. Full B5/B12 and A10 qualification remain mandatory.

## B8.2–B8.4 continuation (2026-12-01)

- B8.1 green on `c02475ac99d62eb05768f3456d0f00092dab25cc` (run 46746781790), including native joint/gait and seated/standing repair. PR #4 remains open.
- Owner invoked UCS-Pro R7 and requested B8.2 through B8.4. Isolated successor branch implements Atlas and Beacon independent mechanical rig families, validated planar stage and a mixed-cast native paw/mechanical gripper contact sequence, and consolidated focused qualification. See B082-084-CONTRACT.md and B082-084-QUALIFICATION.md. Actual local connector-side numerical execution: 1,616 pose samples, 3,208 locomotion samples and 400 turn intervals. Technical/visual completion is evidence-gated; hosted checks and manual art review pending. No legacy runtime/vendor/dist/Studio changes or automatic merge. Broader frozen B0/B5, A10 and B12 gates remain open.

## B9 Environment and Prop Foundry

- B8.2–B8.4 run 46749831717 green at `1f22153811df423c6f0be6da9df399cfdd5a169c`. Owner requested B9 using UCS-Pro R7.
- Ten initial distinct curated environments, twelve original reusable prop profiles, 60 validated aspect/lighting selections (not asset count), native set3d/lighting/projection adapter, offline preview, actor entrance/seating/exit, mechanical prop grasp/release, transition, adversarial and browser evidence tooling. All original props produced distinct color-independent SVG geometry before hosted execution. B9 stacked isolated branch; CI and visual acceptance pending. See B09-CONTRACT.md and B09-ENVIRONMENTS.md. Full B7/B8/B9 reconciliation and B5/A10/B12 remain open. No legacy runtime/vendor/dist/Studio changes or automatic merge.

## B10 Acting and Cinematographic Vocabulary

- Exact B9 run 46763255504 green at `5a7c0c2475cf27f00a33a6417db593b1b3ede9a3`; owner requested next campaign with R7 and needed skills. Original §13 targets 100 composite acting sequences and 30 meaningful reusable camera presets by B12.
- Authored 100 semantic acting candidates, 30 camera candidates, additive immutable native COMBOS registration, 92 appended review recipes, bound native item/partner/controller contracts, offline acting/camera atelier, mixed B7/B8/B9 educational scene, native caption and local cue fixture, independent actual browser and full native action sweep. Local connector verified native slim registration of 100 and numeric 1,010 camera poses; hosted evidence pending. See B10-CONTRACT.md and B10-ACTING-CAMERA.md. Manual review, actual audio/Studio compilation, full frozen baseline and B12 outstanding. No legacy runtime/vendor/dist/Studio modifications or automatic merge.

## Recovery 2026-12-02 — B10 and B11
- B10 head `050e282339387ea00b1132202db27f8731837bde`: scoped run [46778819740](https://github.com/SaridakisStamatisChristos/character-skill-build/actions/runs/46778819740) green (all composites/camera/legacy/evidence gates); full B12 remains deferred.
- B11 successor branch `campaign-b/B11-studio-production`: hardened server, immutable local Foundry revision storage, Studio authoring and isolated previews implemented; focused verification pending. No main merge or adoption.

- B11 head `35d2986ae5005c4eeffdd683cf620adec0707f7d`: [scoped run 46780875726](https://github.com/SaridakisStamatisChristos/character-skill-build/actions/runs/46780875726) green, including publication security and real-browser Studio. B11-02 successor adds native pinned scene compilation; qualification pending.

- B11.02 `b2e89ef70c86af7f969325684759530c42ef987e`: scoped run 46781919732 green, 22 JS, 5 HTTP, native landscape/portrait composition compile; B11.03 expands environment and expression libraries without changing legacy digests. Qualification pending.

- B11.03 exact run 46784336171 green at 35b1e09cac840c3c83cc92be5a62b3fc9a98d41c: 100 environment renders, 107 screenshots, 30 expression profiles, 18 JS tests. B11.04 adds 83 original core character candidates and 8 body profiles, bringing the cumulative inventory to 100 and 20 respectively. Real-browser motion and wardrobe qualification pending.

- B11.04 `1ed0bc634e3a81d699904326b5202240db97d869`: scoped run 46786016980 green (78 humans, 5 pets, 78 alternate outfits, 44 screenshots, actual Studio authoring). B11.05 authored expansion to 50 hair, 100 clothing, 100 accessories; previous 58 asset records preserved, two-body native geometry pass; scoped visual coverage pending. Manual review and production integration remain open.

- B11.05 exact `0c991a33e4e2e09954ac13310820226ed4588b53`: scoped run 46813034469 green, full candidate visual inventory and 400 action checks, artifact 15572217569. B11.06 adds native visual pin and profile compilation and Studio look editor. Scoped verification pending. No A10 acceptance inferred.

- B11.06 exact `318dc0df8af1d8ccd090087cb651113509d5c14e`: green 46813747384, pinned visual compiler and native profile reverse seeks both aspects. B11.07 adds native world and separate mechanical timeline bridge; scoped qualification pending.

- B11.07 exact `c31519603c6a43d68eb5e7282efd534f96e63abc`: scoped green 46814766516, 100 environment/aspect compiler combinations, both mechanical rigs actual Chrome ground and reverse seeks. B11.08 portability and local audio qualification candidate.

- B11.08 run 46815150014 Linux green (19 cues/poses per aspect, ten audio negatives, mechanical world smoke), Windows failed at bundle byte parity before speech. F118-01 fixes checkout byte preservation and adds independent Git blob check; scoped requalification pending.

- B11.08 exact d3c8c1c green on Linux and Windows run 46816582598; checkout 106/106, local speech 19 cues and poses per aspect, ten audio negatives per OS. B11.09 adds sequenced mechanical tracks, persistent pose context, digest-pinned native camera tracks including bounded follow, and local Studio editor; scoped qualification pending.

- B11.09 exact abf80dc66601c1b6f4e9b0b9ad65d35e276ddd48 green on both OS run 46820244977; persistent mechanical state, 10 native world camera presets, real Studio export/compiler and MIME verification. B11.10 baseline performance and scale qualification candidate; evidence pending.

- B11.10 exact f9b4b8a green run 46827014381, NO_TRIGGER and exact sampled ESM/IIFE/slim parity. Owner authorized consolidated branch from this exact tree; all 17 historical PRs preserved. B11.11 stationary production acting candidate on campaign-b/consolidated; branch-only qualification pending. No main merge or B12 full CI.

## B12 authoring recovery — 2026-12-03

Campaign B remains in qualification on `campaign-b/B12-studio-integration`, parent
`0d3092e59d7940aaf6df472d985ed3457f9a1c05`. The parent's clean-head component run
passed unit/build/inventory checks and 17/18 browser collectors; B11 revision-2
publication timed out. Its exact intermittent cause remains unconfirmed. A held
real HTTP request independently reproduced enabled controls silently ignoring
edits during publication. Busy-state control locking and deterministic delay,
503/draft-preservation/retry checks now pass locally. See `B12-AUTHORING.md`.
Next: commit this repair, collect exact-clean-head qualification, then continue
Studio adoption and remaining B12 gates. No remote writes or merge pending.
Rollback: revert this focused repair; preserve original FAIL and baseline evidence.

## Hosted CI recovery — 2026-12-03

Branch `campaign-b/B12-studio-integration`; parent `1187f6e3`; lifecycle RECOVERY.
Full upstream run `47128338555` finished SUCCESS, including 149 cases and
HyperFrames lint/check. Component run `47128338187` failed Linux missing eSpeak
and Windows initial catalog fetch. Linux speech provisioning is added. A real
Windows socket regression fails with queue size five and passes with 64; shared
production/test server capacity and failure diagnostics are repaired. Original
hosted socket errno was not recorded, so its exact cause is still unconfirmed.
See `B12-CI-RECOVERY.md` for evidence limits and owner-approved scoped gates.
Next: commit, collect local checks, push scoped both-platform component CI, then
update Studio's candidate pin and run units/offline production on both platforms.
Pending: no merge/release; preserve full-run evidence at its actual revision.
Rollback: revert recovery commits; installed baseline worktrees remain untouched.
