# B9 — Environment and prop foundry

Authority: Campaign B §12; owner requested end-to-end implementation under UCS-Pro R7. Exact green B8.4 base `1f22153811df423c6f0be6da9df399cfdd5a169c` (run 46749831717). See [requirements](B09-CONTRACT.md). No merge or release authorization. No modification of native runtime, dist, vendor, legacy examples, scene compiler or parent Studio.

## Curated pilot

| Set | Composition | Original props |
|---|---|---|
| Willow House | Domestic room, timber floor, artwork, window | Bench, chest, lantern |
| Maple Classroom | Board, chart, tile, desks | Desk, shelf, chest |
| Cedar Reading Room | Reading arch, bookcases, timber | Shelves, bench, lantern |
| Juniper Market Street | Building facades and paving | Kiosk, planter, lantern |
| Saffron Cafe | Menu, storefront window, service area | Pastry counter, bench, lantern |
| Alder Garden Park | Tree silhouettes, outdoor paving | Bench and planters |
| Prism Research Lab | Instruments, display, window | Lab station, console, shelf |
| Copperline Workshop | Pegboard, tooling, timber | Rack, desk, chest |
| Helios Courtyard | Ancient-inspired arches and fluted columns | Columns, planter |
| Orion Observation Deck | Futuristic displays and grid floor | Consoles, lantern |

Ten original base compositions, twelve original SVG prop profiles. Three native lighting moods and two supported frame aspects yield 60 valid selections; these are variants, not 60 original sets. All twelve props are classified as environment props, not wearable/accessory count. Native reused chair is not counted. Fifty environments is the cumulative B11/B12 goal, subject to acceptance and reviewed expansion.

## Design

Trusted immutable logical catalog with SHA-256 profile references; rendering code is separate and included in the revision manifest. No imported CSS, SVG, external path, URL or executable data. Deterministic world placements, bounded camera controls and validated marks/prop anchors. Uses the existing createSet, floor, wall, panel, stand, place, project, native lighting and createProp APIs. Original drawn props use local SVG art and native billboard depth, not a second camera engine. Occlusion is native object-layer ordering, not per-pixel volumetric physics. Foreground prop contact and positions are measured in actual DOM, not merely metadata. Full room framing and safe actor marks are prioritized; scenery edges may be intentionally cropped in portrait. True rear views, general arbitrary collision solving, generic physics and screenplay/Studio adoption are not claimed.

Preview integrates two original humans, one B8 animal and (interaction demonstration) an original mechanical actor. Native enter/walk/sit/stand/exit actions; chair aligned to the selected actor's seat geometry. The mechanical gripper picks up, holds and returns a small version of the original chest using world-space native projection and absolute seekable IK. A deterministic fade-through-matte transition and bounded pan/zoom demonstrate camera and scene changes. High-contrast captions use a fixed safe region and accessible status role. Original content identity does not depend on camera or lighting.

## Run locally

```sh
node foundry/b9-cli.mjs list
node foundry/b9-cli.mjs preview library library.html
node foundry/b9-cli.mjs preview cafe portrait.html 9:16 evening
node --test tests/test_b9_environments.mjs
python tools/check_b9.py --chrome /path/to/chrome --out ../b9-evidence
```

Open the HTML from disk. Select environment, aspect and light, optionally turn on the interaction demo, and scrub/play. Node 22 + local browser; no paid AI, network, GPU requirement or cloud production service.

## Evidence and falsification

Before CI: executed validation of ten sets, all 60 selections and twelve prop definitions. Actual trusted SVG source evaluated for all twelve props; color-independent geometry digests unique. Initial out-of-range shelf anchor was rejected by validation before commit; fixed from 35 to 30 world units within half-depth 32.5. Seating mark aligned to walking plane. Camera height/zoom selected to keep actor marks and caption safe. Adversarial checks: malformed references/path/origin, profile tampering, duplicate props, numeric bounds, invalid cameras, unsafe palettes/markup, repeatable CLI, overwrite rejection, deterministic forward/backward camera and transition seeks, real SVG geometry and floor oracle, prop shift negative control, actual grasp and release, native action endpoints, foreground depth ordering, aspect and caption checks. Hosted evidence gate runs all 20 set/aspect previews, two additional light variants, five interaction samples (27 PNGs) and B8 mixed stage regression. Exact revision file and evidence hashes are retained.

| ID | Evidence before hosted execution | Status |
|---|---|---|
| R91 | Ten validated unique layouts; browser views pending | PARTIAL |
| R92 | Twelve source-drawn unique prop geometries and validated anchors | PARTIAL |
| R93 | Native set integration and camera selection; actual projection pending | PARTIAL |
| R94 | Native actions, grip/put-down and transition implementation; real browser pending | UNVERIFIED |
| R95 | Logical references and strict local output contract; tests pending | PARTIAL |
| R96 | B8 green predecessor, isolated additive files; scoped regression pending | PARTIAL |

R7 technical closure requires observed passing gates and actual screenshot hashes. Visual quality requires independent review and is not inferred from automated success. Full frozen B0/B5, A10/B12 and cumulative target acceptance remain open. Roll back by discarding B9 branch, preserving all earlier revisions. No automatic merge.

### F9-01 — Shelf frame overflow

Scoped run 46755105496: Node/build and B8 browser gates passed, B9 browser correctly rejected shelf geometry (height 308.05 vs declared 305). Root cause: final normalized shelf rail extended to y=101. Repaired rail placement to stay within y=100; no bound or tolerance change. Reverify all B9 browser frames and dependent closure.

### F9-02 — Planter frame overflow and independent prop atlas

Run 46755313382 passed inherited tests and B8 browser, but rejected planter foliage at y=-2.84. The earliest leaf originated at normalized y=16 while its path reaches y-18. Raise the minimum origin to 20 without changing the existing geometry threshold. Independent DOM atlas now checks all twelve props for frame containment, nonempty geometry, and grounded bases. Storage chest lid is extended to its declared top grasp anchor (previously a blank margin); this prevents measuring contact against empty SVG space. Scene/aspect and interaction failures are retained together instead of stopping at the first composition. No legacy runtime changes or relaxed assertions.

### F9-03 — Portrait culling and foreground fixture

Scoped run 46762420497 passed the independent twelve-prop atlas, inherited Node and B8 browser gates. The aggregated scene probe identified culling of the street/future lantern and ancient plaza planter in portrait, plus the old interleaved-depth box fixture (layer 6 versus main actor layer 15). All other scene/aspect checks and the grasp/put-down and native action endpoint checks passed up to that fixture. Correct the portrait base camera zoom from .72 to .58 to retain edge scenery; keep original actor/head, prop bounds and ground assertions. Place the new foreground box strictly nearer than the entire normal cast, align to the rendered actor, and verify actual screen overlap, camera depth and native stacking. This is a foreground composition fixture correction, not a change to native layer-order semantics or a relaxed oracle. All dependent tests rerun.

### F9-04 — Legacy solid/lighting incompatibility and actual B9 prop occlusion

Run 46762785873: every landscape/portrait environment, lighting variant, prop atlas, native action endpoint and mechanical contact gate passed up to the single solid-box ordering failure. Source inspection of `runtime/set3d.js` confirms point lamps insert elevated glow and bloom actors through `stand`; the legacy solid-box `onTop` rule classifies any actor above the box as standing on it, including elevated glow sprites. The first such entry interrupts the layer insertion search. Moving the box nearer did not change this premise. Preserve runtime byte identity; B9's actual original SVG props are native stand billboards, so expose a validated reusable `placeProp` adapter with unique IDs, trusted profiles and bounded world placement. Verify a real overlapping SVG foreground prop under the existing indoor lighting using camera depth, native stacking and screen hit-test order. Keep a separate native solid box regression in an outdoor scene without elevated light sprites. Lit native solid-box occlusion remains a documented upstream limitation, not claimed repaired or silently waived. This changes the evidence path and supported composition surface, not the numerical tolerances. Full B9 dependent requalification required.
