# B8.1 — Original non-human species pilot

Source contract: Campaign B specification §11 (Non-human and species-specific rigs). B7.2 scoped run 46729834134 passed at ba1dd7610aef3f2597a4f451e49b019812c53319. This is an isolated successor on the B7.2 branch, not a declaration that all B7 targets are accepted. The specification permits B7/B8/B9 to overlap on isolated resources after stable Foundry contracts; reconciliation before B10 is mandatory. The final B5/Windows/HyperFrames/A10 gates remain open.

## Actual design

Three individually authored original presets: Fern (red fox), Sable (tufted lynx), Willow (meadow hare). Each blueprint changes two-segment limb lengths, hip/shoulder position, body thickness, head outline, ear geometry and tail proportions. Fox and lynx use the existing diagonal-trot IK family; hare uses the existing synchronous hopping family. These are new morphologies using tested parent motion families, not new independent skeleton solvers or claims of anatomical realism. Fox: long brush tail, tapered cheeks, angular ears. Lynx: short tail, cheek ruff, tufted ears. Hare: long dark-tipped ears, narrow head, disproportionately long hind limbs. No robot, flight, or human lip-sync capability is claimed.

The actual runtime audit enumerates all 12 legacy species, their motion families and full action registries. A trusted additive adapter invokes the already exported RigThu constructor with a private species blueprint, retaining the native IK, rendering and GSAP sequence implementation. It does not write RigThu.LOAI, mutate original species or replace public createPet/createCharacter APIs. Existing registry IDs, public assets and dist bytes remain unchanged.

Species preset schema v1 pins profile digest, identity, revision, source/provenance, palette, display scale and seed. Unsupported/malformed actions fail closed. Action tuples have explicit parameter counts/bounds and species checks. No importable SVG, file path, script or URL. Natural mouth behavior is species-dependent: fox howl, lynx meow and hare nose twitch; these are stylized non-verbal animation channels, not synthesized audio or speech. Object interaction uses native givePaw, batToy, eatCarrot. Scale is a scene factor separate from visual identity. Attachment points use native paw, eyes, ears, chin, crown, scruff, back. Only stylized side views with frontal faces and opposite facing are supported, not physically correct rear views.

## Local workflow

```sh
node foundry/b8-cli.mjs list
node foundry/b8-cli.mjs validate foundry/collections/b8-pilots.json
node foundry/b8-cli.mjs preview foundry/collections/b8-pilots.json species.html
node --test tests/test_b8_species.mjs
python tools/check_b8_species.py --chrome /path/to/chrome --out ../b8-evidence
```

Open species.html locally. Each actor has motion controls; the shared environment stages one original B7 human and all three species on the same ground plane. The public additive adapter accepts the trusted preset and returns a native rig plus restricted sequence interface. Existing screenplay grammar and Studio integration are unchanged.

## Evidence and bounds

| Requirement | Evidence path | Initial state |
|---|---|---|
| Baseline species/action audit | catalog; actual IIFE/slim inspection | VERIFIED: 12 existing species |
| New morphologies and preserved legacy registry | both bundle head-renderer/blueprint checks; Node tests | PARTIAL: 3 distinct numerical/structural morphologies, real browser pending |
| Species-specific action contracts, rejection of invalid input | test_b8_species.mjs | IMPLEMENTED; hosted test pending |
| Rest/locomotion/turn/mood/object interaction/natural mouth motion | real-browser check for every advertised action | UNVERIFIED |
| Limb continuity and planted contacts | native path segment lengths, measured actual paw bounds and consecutive planted world positions | UNVERIFIED |
| Mixed human/non-human scale, shared floor, scene bounds | real browser shared stage | UNVERIFIED |
| Legacy reference pet actions | representative openMouth, shiverAtVet, sitDown, standUp and walk for dog/cat/rabbit | UNVERIFIED; full historic compositions remain open |
| Artistic review and cumulative accepted character count | six contact sheets and manual review | OPEN |

The contact oracle compares the candidate against the corresponding parent rig executing the same 80-unit walk at 61 samples, with a provisional +2 native-unit allowance for measured contact and sliding differences. Segment length error limit .04 units accounts for SVG coordinates rounded to hundredths; actual numerical lengths are checked, not simply visual appearance. This is a new bounded reference measurement, not a substituted full B0 frozen tolerance. Full B8 acceptance requires review of all rendered evidence, meaningful interaction and bounds, no unsupported action promotion, full veterinary composition evidence at final gates, and reconciliation with B7. No full campaign or count acceptance implied.

Scope guard permits only the additive B8 paths against the exact green B7.2 base; ordinary upstream scope remains for unrelated changes. Full qualification still required before B12. No merge or release authorization. Rollback by dropping B8 branch.

## Scoped repair 1

Run 46735991336 passed Foundry and B8/inherited visual-library regression suites but failed browser verification at `ace_b8_fern no change standUp`. All B8 presets intentionally rest standing. The preview reset to standing before building the stand-up action, so the native action correctly did nothing. The repaired preview initializes through a real native `sitDown` sequence, verifies seated state, then builds `standUp`. Browser checks now explicitly verify both seated/standing endpoints and distinct rendered posture for both transitions; existing seek, joint and contact gates are unchanged. Retain two additional posture screenshots (eight total). No native runtime change. Scoped qualification must pass on the repair revision.
