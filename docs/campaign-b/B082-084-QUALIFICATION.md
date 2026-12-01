# B8.2–B8.4 — Mechanical and mixed-species qualification

Authority: owner-directed B8 continuation. Refer to [contract and assumptions](B082-084-CONTRACT.md) and original Campaign B §11. Green predecessor B8.1 commit `c02475ac99d62eb05768f3456d0f00092dab25cc`, run 46746781790. This branch is stacked on that exact revision. No merge or release; the B7.1/2 visual and cumulative-library gates, B5 full parity, Windows, B12 and A10 remain open.

## Implemented

B8.2 introduces two separate mechanical designs (Atlas, a two-legged service automaton; Beacon, a tracked survey rover). Their declarative profiles declare joint topology, mechanical flex limits, grounded support or track rolling, motion capability and attachment metadata. They are original SVG geometry, not recolored people, not a new organic skeleton. The explicit two-link inverse-kinematics solver rejects unreachable and over-flexed endpoints. Legged travel has alternating support with fixed planted foot points; tracked travel couples angular and linear displacement. Motion is an absolute function of validated action, arguments and fraction. Reversible stylized turns, indicator moods, signal and reach are supported; no speech, flight, true rear view or general physics engine. The public renderer validates definitions/actions and never receives imported executable geometry.

B8.3 adds a validated planar mixed-cast stage with unit-aware world/local transforms, per-rig ground planes, scale, depth, deterministic stacking and bounded anchor transfer. Its offline demonstration uses the original human rig, all three B8.1 animals and both mechanical actors. Fern's native givePaw animation and Atlas's gripper follow a preflighted contact window; the human waves, lynx reacts, hare idles and rover signals. Target points derive from the animal's actual native attachment API; the browser oracle separately measures the real rendered paw and gripper via DOM matrices. Only this contact choreography and documented reach API are claimed; general arbitrary multi-body dynamics, freeform collision resolution, and automatic screenplay compiler integration are not implemented. Those are outside this bounded §11 pilot and remain later extensions. The stage is an additive adapter and does not change createSet or existing APIs.

B8.4 adds numerical, browser and mutation verification, a scoped legacy veterinary/animal scene run, exact B0 revision smoke comparison and an evidence manifest. The exact-revision result and full legacy runtime hashes are retained; actual frozen full B0 visual/contact oracle is incomplete, so no complete frozen-tolerance acceptance is claimed. The broader B12 full suite is not substituted by the scoped checks.

## Local use

```sh
node foundry/b84-cli.mjs list
node foundry/b84-cli.mjs preview mixed-species.html
node --test tests/test_b82_mechanics.mjs
python tools/check_b84.py --chrome /path/to/chrome --out ../b84-evidence
```

Open mixed-species.html from disk. Scrub or play the shared interaction; the two individual mechanical previews expose the action selectors and scrubbers. The generated self-contained HTML includes only verified local bundles and trusted module source with a network-denying CSP. No runtime network, API, model, GPU or paid dependency. Node 22 and a browser are the local target. Existing runtime/vendor/dist and prior presets are unchanged.

## R7 evidence ledger (pre-CI)

| Requirement | Evidence actually observed before CI | State |
|---|---|---|
| R82-1 original mechanical families | Two authored profiles, 1,616 executed pose/drawing samples, distinct topologies | PARTIAL |
| R82-2 geometry, motion and bounds | Independent length error < 5e-14 native units; 3,208 walk samples, zero planted sliding, rolling error < 2e-14; 400 turn continuity samples, max elbow change 0.509 per step; focused adversarial tests added | PARTIAL |
| R83-1 mixed stage, z-order and interaction | Source implementation, stage math and DOM oracle; actual browser contact pending | UNVERIFIED |
| R83-2 offline and bounded interfaces | Source/catalog digest, validation, self-contained preview implementation; natural invocation pending hosted execution | UNVERIFIED |
| R84-1 legacy preservation | B8.1 green; runtime/vendor/dist unchanged by this branch; focused legacy scenes and original B0 smoke pending | PARTIAL |
| R84-2 evidence closure and review | Evidence pack and mutation controls implemented; hosted evidence and manual visual inspection pending | PARTIAL |

No acceptance by file presence. CI explicitly uploads reports on failure and runs independent applicable gates. Its closure report may pass technical gates but never automatically certify manual art review, frozen full B0, Windows or A10/B12. If failed, record exact reproducer and repair earliest invalidated surface, then rerun scoped dependent checks. Roll back by dropping this branch, preserving B8.1 and earlier stacked PRs.

## Falsification performed before CI

F82-01 (generation): a mechanical turn initially switched the elbow bend sign at the midpoint. This could produce a discontinuous joint. Fixed to a consistent physical bend branch, rechecked 400 turn intervals (maximum elbow displacement 0.509 native units per 1/200 step), and added continuity regression. Public mechanical SVG rendering now accepts only validated definition/action/fraction inputs and uses an internal trusted drawing function. Actor-returned definition is detached from the private validated render data, preventing caller edits from injecting markup. Added impossible-reach, invalid numeric, schema, palette, unsupported-action, forward/reverse/repeated seek, support/rolling, stage transform and real DOM shift negative controls. Hosted execution remains the independent verification gate.
