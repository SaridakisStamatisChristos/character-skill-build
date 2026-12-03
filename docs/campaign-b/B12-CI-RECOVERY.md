# Owner-requested scoped CI recovery

The full upstream run at `1187f6e3e6a2b5fa70f122dd123749badcd75b99`
[completed successfully](https://github.com/SaridakisStamatisChristos/character-skill-build/actions/runs/47128338555):
149 scene cases, the native character/action sweep, deterministic dist and
HyperFrames example lint/check. Historical branch-specific B6–B11 steps were
skipped; the separate component workflow executes those cumulative components.
That component run retained a Linux speech-provisioning failure and a Windows
catalog-fetch failure. Do not equate the upstream success with all gates green.

Linux now provisions and reports the local `espeak-ng` executable before actual
speech qualification. The missing engine remains a failure if provisioning fails;
no speech test is skipped or replaced with synthetic audio.

The loopback server formerly inherited a five-entry TCP listen queue. Foundry
initialization requests six catalogs in parallel. On Windows, holding acceptance
paused reproduces a sixth-connection timeout with the former queue; the bounded
64-entry queue accepts all six and serves their actual requests. Production and
isolated authoring tests use the same server class. The real browser publication,
failure/retry and immutable-revision workflow passes locally afterward. The
original hosted failure recorded only `Failed to fetch`, without its socket
error; queue overflow is a reproduced matching mechanism, not independently
confirmed as that original run's cause. Wait failures now retain CDP network
failure URLs/reasons and browser errors. No automatic retry or timeout increase
is used to erase an initial failure.

The owner asked to wait for the full run, fix both repositories, then use scoped
CI. `tools/b12_recovery_scope.py` anchors recovery at that exact successful SHA
and accepts only explicit server, diagnostic, test, workflow and checkpoint paths.
Compiler, runtime, catalog or distribution changes fall back to full upstream
qualification. Empty/unknown/path-traversal inputs are rejected by regression
tests. This scope decision avoids repeating the completed hour-long upstream
sweep; it is not evidence that the final SHA ran that sweep again.

The current recovery still runs all Python/Node tests, deterministic byte/build
and ancestry checks, and **all 18 components on Windows and Linux**. The redundant
feature-branch push trigger is removed; PR qualification remains enabled. Full
Campaign B, artistic, English and release acceptance remain UNVERIFIED. Rollback:
revert this recovery and restore full qualification. Preserve all prior FAIL/PASS
logs and artifacts.
