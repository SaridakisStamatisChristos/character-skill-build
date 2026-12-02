# B11.05 — Visual Atelier expansion

Exact predecessor 1ed0bc634e3a81d699904326b5202240db97d869, scoped CI 46786016980 green (83 new core actors, 78 alternate costumes, 44 screenshots, authoring). R7 requirement ledger:

| Requirement | Implementation | Acceptance evidence | State |
|---|---|---|---|
| V1 50 distinct hairstyles | 42 new authored silhouette paths and internal strand details | native drawings on two different body geometries; turn/action gallery | PARTIAL |
| V2 100 clothing presets | 92 named cut, collar, sleeve, silhouette and garment-construction combinations with authored seam/trim paths | non-palette geometry checks, native motion gallery | PARTIAL |
| V3 100 accessories | 92 authored geometry designs on five existing attachment families; no duplicated identifiers | native slot conflicts, geometry, attachment gallery | PARTIAL |
| V4 preserve existing 58 asset contracts | unchanged canonical per-asset digests | prior digest comparison, original regression tests | VERIFIED (local native structural checks) |
| V5 actual preview and motion | check_b115_visual.py, 100 mixed selections, four actions and two facing samples each | actual Chrome contact sheets, coverage/digest report | UNVERIFIED pending scoped CI |
| V6 artistic review | no automatic promotion from candidate to accepted | review retained rendered contact sheets | UNVERIFIED |
| V7 production integration | B11 successor | digest-pinned native scene and local film | OPEN |

Existing geometry and trusted rig remain unchanged; new art uses deterministic SVG paths in source, not seeded enumeration. Garments reuse the existing silhouette/collar/sleeve construction vocabulary and are stylized rather than simulation-grade tailoring. Accessories use existing anchors, not new IK or unsupported held-object functionality. Explicitly no human artistic approval inferred. No full CI or downstream mutation. All previous per-asset digests were compared exactly before committing. Local two-body slim native drawing oracle executed 500 checks across hair, clothing and accessories; browser and IIFE qualification are separate.
