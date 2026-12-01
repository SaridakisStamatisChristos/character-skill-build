# ACE Campaign B checkpoint

Campaign: ACE-B-1.0; lifecycle ACTIVE; current milestone B0 (partial, not accepted).

Owner decision, 2026-12-01: independent fork development authorized before A10, with Studio integration deferred until A10 acceptance. Keep original specification's other invariants, milestone order, and release gates. No Studio/HyperFrames/upstream edits. No merge or release authorization inferred. No heavy hosted CI on intermediate pushes.

- Target: SaridakisStamatisChristos/character-skill-build
- Branch: campaign-b/B00-baseline (from fork main; no downgrade)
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
| B1–B12 | PLANNED | No parity-dependent production changes before B0 evidence |

## Next executable action

Run the B0 harness on the exact pinned and fork-main revisions. Review cross-revision mismatches, measure visual tolerances and freeze fixtures. Full check and HyperFrames check remain mandatory before declaring parity. Actual A10 integration must be revalidated when available. Do not waive failed checks; do not modify the main branch or other repositories. Continue B1 only after B0's independent parity gate is supported.

Rollback: discard this isolated branch if desired. Neither main nor the pinned SHA was moved.

## Adversarial repair checkpoint

Initial tooling commit: 9abcf432156a067fc8c42cd66a0992a532f3f677. The subsequent repair adds timeout process-tree cleanup and loopback HTTP confinement. Eight Linux/Python unit tests passed (zero skips); positive HTTP read and negative Git metadata/outside-root symlink requests were observed, and a timed-out child could not create its delayed marker. Actual Chromium 144 launched but the sandbox rejected loopback navigation with net::ERR_BLOCKED_BY_ADMINISTRATOR even against a synthetic fixture. Git clone also failed because github.com could not be resolved. These are execution-environment limitations, not evidence of upstream failure. The browser probe, Windows process-tree behavior and actual animation parity remain UNVERIFIED. Existing upstream workflow unchanged. No hosted CI started.

Static registration inspection of both pinned revisions identifies 17 people (2 base + 3 built-ins + 12 custom modules) and 12 pet species. Browser runtime enumeration remains required. Demo catalog rows increased from 201 to 234 people and 91 to 93 pets; those are demo rows, not unique action counts.
