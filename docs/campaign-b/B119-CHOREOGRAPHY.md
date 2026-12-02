# B11.09 — Native world choreography

Predecessor d3c8c1c899e2b447ba3be321b47f9423b27b69fb: B11.08 exact run 46816582598 green on Linux/Windows, 106 checkout files, 19 local speech cues per aspect, ten audio controls per OS, both mechanical rigs. This slice is additive; no downstream adoption, merge, or B12 full CI.

## Contract
A mechanicalCast member may retain the legacy {name,ref,mark,height,start,duration,action} form or use {name,ref,mark,height,steps}. Each step is {start,duration,action}, seconds on a millisecond grid, 1–32 ordered nonoverlapping actions with a 120-second maximum. Gaps hold the preceding final pose. Cumulative horizontal displacement (maximum ±200 rig units), orientation and wheel phase persist. Reach actions in sequences return to rest; legacy reach still ends at target. Mechanical action tuples and their previous validation remain intact. Conservative corridor checks reject overlapping new actor paths; they do not prove general physical collision freedom or arbitrary cross-rig grasping.

Optional cameraTrack entries {start,duration,preset:{id,digest}} use the ten B10 native-set camera presets. follow_mark additionally needs target naming a sequenced mechanical actor. Every preset makes an explicit cut to its initial view, then plays its native curve, and holds the last view in gaps. Follow is relative displacement, bounded to ±55 world units; no silent clamping. No general free-camera, flat-shot or arbitrary partner choreography claim. Times refer to the scene dialogue timeline, excluding any opening card.

CLI: node foundry/b117-world.mjs camera arc_reveal. Studio: open World choreography from the Foundry dialog, choose environment, mechanical actor, actions and camera moves, validate, scrub and export a pinned scene fragment. One mechanical actor in the editor; multi-actor scenes can be composed in JSON, subject to compiler validation. The fragment must be combined with a pinned native cast and script for scene.py.

## R7 evidence
| Requirement | Gate | State |
|---|---|---|
| Preserve prior B82 contracts and poses | 1212 exact legacy pose comparisons in connector, existing B82 and B117 regression suite | PARTIAL |
| Persistent mechanical state | independent endpoint/arc oracle, deterministic random/reverse seeks, actual mixed native browser scenes | PENDING |
| All ten world-camera presets | digest/physical follow oracle, malformed targets and timings, native mixed scene camera checks | PENDING |
| Authoring | actual browser Studio editor preview/invalid rejection and pinned export | PENDING |
| Cross-platform | scoped Windows and Linux execution; no full CI | PENDING |
| Artistic review and downstream A10/B12 | human review, adoption and final full qualification | OPEN |

No runtime/dist/vendor asset bytes changed. B82 sourceDigest updated because of the optional advanced context; original mechanical profile and definition digests are unchanged.

## Repair F119-01

Run 46819778960 Linux: legacy and new Node geometry/camera gates passed, native scene browser checks reached Studio. Studio invalidation test failed because a non-bubbling programmatic input event did not reach a delegated bubble listener, leaving a validated export accessible. Earliest invalidation: UI integration. Capture both input and change events, invalidate export and timeline scrub, independently recompile the actual Studio-exported fragment. Retain the original negative-control event and require stale output to be cleared; no lowered thresholds. Requalification pending.

## Repair F119-02

Initial Windows run 46819778960 passed 11 Node tests and reached Studio after both native compositions, but LocalPage initialization timed out. Hypothesis: platform-dependent static module MIME type while nosniff is enabled. Explicitly map trusted script, JSON, HTML, CSS and SVG extensions in the existing loopback handler; retain nosniff and existing path/write validation. Add actual HTTP response preflight on both OS for four script assets. This is a scoped portability repair, not a bypass or a claimed verified root cause until hosted evidence. Requalification pending.
