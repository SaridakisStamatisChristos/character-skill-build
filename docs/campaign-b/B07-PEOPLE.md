# B7.1 — Original people pilot (review candidate)

Authority: owner requested continuation after green scoped B6 CI on 2026-12-01. Exact predecessor `c0ad5c4b996be7e73a206cb0a0b51134ee63d469`. B6 PR #1 remains unmerged; B7 is a reversible, stacked pilot, not an accepted successor or release. B5 full modernization, A10 adoption and specification-level qualification remain open. No changes to upstream, Studio, HyperFrames, rig source or vendor bytes.

## Pilot designs

Twelve fictional, individually authored designs: Lina Moss (child explorer), Tavi Brook (child builder), Rhea Bell (teen artist), Milo Ash (teen athlete), Amira Sable (medic), Oren Finch (craftsperson), Sora Vale (librarian), Dario Stone (engineer), Nelly Ember (baker), Yasmin Reed (scientist), Iris Thorn (elder gardener), Basil Quill (retired sailor). Each has distinct numerical silhouette and face geometry, wardrobe construction and acting metadata, not random seed selection or a palette-only permutation. Existing SVG rig assets retain their upstream MIT provenance. No external reference or licensed third-party character design was used.

The 12 reusable enhanced body profiles are curated parameter combinations of the existing five base body templates, not twelve new skeletons. They are candidate asset additions, not accepted counts. Existing hairstyles, outfits, accessories and expressions are reused rather than relabeled as original artwork. The 100-character and 50/100/100/30/20 asset targets are cumulative through B11/B12, not achieved here. No expansion before pilot review.

## Commands

From the repository root with Node 22, Python 3 and installed Chrome:

```sh
node foundry/b7-library.mjs list
node foundry/b7-library.mjs profiles
node foundry/b7-library.mjs alternate alternate.json
node foundry/cli.mjs preview foundry/collections/b7-people.json people.html
node foundry/cli.mjs preview alternate.json alternate.html
node --test tests/test_foundry.mjs tests/test_b7_people.mjs
python tools/check_b7_people.py --chrome /path/to/chrome --out ../b7-evidence
```

Open the HTML locally. The browser test produces front and stylized left/right turn sheets (not true profile or rear), wave/walk/sit samples and five expression sheets for each costume. Motion comparisons use exact public-state equality and color-independent visible SVG geometry at repeated seek fractions, finite coordinates and nonempty rendered actors. Actual PNG evidence is mandatory, but visual review is separate from automated success. Alternate costumes preserve identity fingerprints and require different rendered geometry. Rig view bounds, contact and anchors, lighting/scene consistency, broader pairwise asset matrices and new hairstyle/clothing/accessory/expression construction remain expansion gates; no claim that the pilot certifies all of them.

## Requirement ledger

| Requirement | Evidence path | State at implementation |
|---|---|---|
| 12 curated identities, age/role diversity, distinct non-palette morphology | collections, test_b7_people.mjs, two actual bundle registration passes | PARTIAL: visual review pending |
| Body profile reuse and strict validation | b7-library.mjs, negative tests | IMPLEMENTED; hosted test pending |
| Stable identity under costume change | runtime registration and real browser checks | PARTIAL: both bundles registered all 24 variants, browser pending |
| Actor sheets, expression grid and motion samples | check_b7_people.py and CI artifact | UNVERIFIED until hosted execution and visual review |
| No legacy drift | unchanged legacy source, build check, B6 tests | PARTIAL: bundle registration verified |
| True profile/rear | no rig support demonstrated | UNSUPPORTED; labels explicitly avoid claim |
| Broader asset targets, full B7 qualification | later reviewed batches | OPEN |
| B5/Windows/HyperFrames/A10 | existing ledger | OPEN |

## Defect and repair

First real bundle registration of a closed-shoe actor failed because B6 supplied the `kit.closedShoes` factory as a renderer. Corrected to `kit.closedShoes()`. Both existing IIFE and slim bundles subsequently registered all twelve primary and twelve alternate outfits per bundle with distinct numerical geometry and preserved legacy registry entries. New tests directly exercise the returned shoe drawing function. No changes to rig/vendor/dist.

## Qualification and rollback

The scoped B7 PR is based on the exact green B6 revision and permits only this additive pilot's named paths; if other paths or the base change, the ordinary upstream scope logic applies. The scope does not waive the final campaign gates. Retain all reports and rendered images. Inspect them before counting candidates as accepted or expanding. Rollback by discarding B7 branch; B6 PR and main are unchanged.
