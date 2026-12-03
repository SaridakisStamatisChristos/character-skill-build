# Authoring publication recovery

The first clean-head component qualification at `0d3092e59d7940aaf6df472d985ed3457f9a1c05`
failed the B11 second-revision workflow: revision 2 did not appear within the
existing 30-second bound. The other 17 browser collectors passed. One uninstrumented
diagnostic run and eight traced runs subsequently passed; they do not establish
the cause of that original intermittent failure or supersede its FAIL evidence.

A deterministic delayed-publication experiment exposed a related real defect:
the editor's operation guard silently ignored clicks while its controls remained
enabled. Holding an actual HTTP publication request at a server-side event gate
failed the new control-lock assertion on the original UI. The repair exposes
`aria-busy`, disables editing/import/publication controls throughout operations,
and recomputes availability on both success and failure. Close remains available.
Updating availability does not reload fields or discard the current draft.

The real-browser workflow now waits for operation readiness, tests a held request
and blocked duplicate clicks, forces an HTTP 503, verifies the draft and previous
revision remain intact, retries publication, and checks immutable revisions,
undo/redo, actual SVG previews and reload. The focused run passes after repair;
its assertions failed before repair. No timeout or immutable-content check was
relaxed. Wait failures now retain the actual UI status, busy state and revision
inventory in an external failure report. No automatic retry is used.

Raw before/after logs are local, ignored evidence. Complete clean-head component
qualification follows this commit. Full upstream, HyperFrames, platform CI and
the remaining Campaign B acceptance gates are still separate requirements.
