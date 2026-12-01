# B7.2 — Visual Atelier asset batch

The Campaign B specification §10 requires new or explicitly enhanced, validated additions beyond frozen B0, not aliases or trivial recolors. This batch is deliberately small before broad library expansion. It uses trusted developer-authored SVG templates and the existing biped runtime, with a separate digest-pinned selection schema. The original B7.1 definitions and runtime/vendor/distribution bytes are unchanged.

## Candidate inventory

| Category | Candidates | Design |
|---|---:|---|
| Hairstyles | 8 | Sculpted quiff, scalloped crop, angular fringe, ribbon bob, crown braid, side braid, wave lob, twin coils |
| Clothing | 8 | New garment outlines, collar construction, sleeve dimensions and seams/panels/pockets |
| Accessories | 8 | Two eyewear forms, two ear ornaments, two chest pins, neckwear and belt |
| Facial detail | 4 | Freckles, healed cheek scar, dimples, nasolabial lines (not counted as expressions/accessories) |
| Expression | 6 | Skeptical, delighted, focused, uneasy, resolute, wistful, absolute reversible pose tracks |

All 34 are candidates, not an accepted visual target count. They have logical IDs, metadata, MIT provenance, supported skeleton, variation limits and SHA-256 specification digests. Source catalog records an independent source-file digest. Expression profiles are semantic, reusable pose curves, not replacement runtime actions.

## Design contract

- Only reviewed source templates execute. Imported selections contain logical IDs and digests, no path, markup, external URL or code. Schema version, known fields, reference digest and slots are checked. Eyewear conflicts with existing glasses; face overlays conflict with existing wrinkle treatment; headwear conflict with enhanced hairstyles is rejected.
- Morphology and base identity remain pinned. Hair and face details affect the layered appearance fingerprint; costume, removable accessory and expression selection do not. New registry IDs are deterministic and additive; old registrations remain untouched. Existing runtime action APIs remain unchanged.
- Hairstyles use the rig's front/bun anchor, scaled to declared face width/crown height; garment shoulder anchor and sleeve rig are preserved. Garments supply construction-specific outlines and clipped torso geometry. Facial marks and spectacles follow declared facial coordinates. True profile/back are not implemented. Existing runtime guarantees still apply; artistic fit, occlusion, contrast and wider pairwise matrices require visual review.
- Eight integrated pilot looks cover every new hair, clothing and accessory, and all face/expression profiles. No automatic application to existing B7.1 actors. New source module supports code-driven selection and additive compilation.

## Local usage

```sh
node foundry/b72-cli.mjs list
node foundry/b72-cli.mjs validate foundry/collections/b72-pilots.json
node foundry/b72-cli.mjs preview foundry/collections/b72-pilots.json atelier.html
node foundry/b72-cli.mjs compile foundry/collections/b72-pilots.json visual-cast.js
node --test tests/test_b72_assets.mjs
python tools/check_b72_assets.py --chrome /path/to/chrome --out ../b72-evidence
```

Open atelier.html locally. Select action or expression profile, scrub and play. Load visual-cast.js after the verified VGCharacter runtime and GSAP; ACEVisualCast.list() returns registry mappings and ACEVisualCast.create(host,index) creates a selected actor. The compiler does not change legacy scene grammar or the Studio dependency pin.

## Evidence contract and status

| Requirement | Evidence | State before hosted execution |
|---|---|---|
| 34 unique authored asset definitions, pinned source | catalog, tests | IMPLEMENTED |
| New drawing geometry, not only colors | actual slim registration of 8 integrated looks; tests compare SVG with colors removed across two bodies and both bundles | PARTIAL |
| Slot conflicts, unknown keys, digest attacks, unsupported inputs | negative Node suite | UNVERIFIED |
| Stable identity under costume/accessory/expression selection | adapter, runtime tests | UNVERIFIED |
| Repeatable pose tracks and action seeks | Node track tests, real Chrome tests | UNVERIFIED |
| Offline preview and compiled cast | natural CLI and real Chrome clean-page compiled cast | UNVERIFIED |
| Hair/torso attachment, motion, actual PNG contact sheets | Chrome checks, 7 retained sheets | UNVERIFIED |
| Artistic review, all fit/contact cases, true profile/back, broader B7–B11 targets | visual inspection and later campaigns | OPEN |

B7.1 scoped run 46719264104 is green and its 22 screenshot integrity hashes were reviewed. This does not certify full B7. B7.2 starts from exact B7.1 commit 25eb0ac294b0934c787962ad96251032700f9ca9; no merge to main or upstream changes. Scoped CI permits only the named new asset layer and docs. Rollback by dropping this branch. Full B5, Windows, HyperFrames and Studio A10 qualification remain outstanding.

## Repair evidence

Run 46729622579 failed the isolated drawing probe because its synthetic palette lacked internal aliases (`aoToi`, `vienNet`, `phuKien`) required by inherited legacy wardrobe functions. Actual RigSVG._suyMau supplies both internal/public aliases. The test fixture now supplies the documented dual-key palette; no production checks or invalid-SVG assertions were weakened. Browser checks additionally reject non-finite/undefined attribute values in the real SVG. Scoped rerun required.
