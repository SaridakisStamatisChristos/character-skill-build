# B0 — Baseline capture

The owner fork main is 37 commits ahead of Studio's pin. Both report runtime 0.87.0, so version strings cannot substitute for commit IDs. The recorded static inventory is independent of future candidate code. It does not certify behavior.

From a local clone of the fork, after fetching both immutable revisions and provisioning the same trusted browser/Node/Python/HyperFrames versions, run:

    python -m unittest discover -s tests -p test_campaign_b_baseline.py -v
    python tools/campaign_b_baseline.py --out ../ace-b0-inventory
    python tools/campaign_b_baseline.py --mode smoke --out ../ace-b0-smoke
    python tools/campaign_b_baseline.py --mode full --jobs 2 --out ../ace-b0-full

Use fresh external output directories. Inventory is read-only and cheap. Smoke creates disposable detached worktrees, rebuilds bundles, enumerates scene cases, and captures registry and sampled state/SVG geometry through ESM, IIFE, and slim twice. It uses a loopback-only read server and a restrictive probe CSP (not OS-enforced offline evidence). Full additionally invokes the existing upstream suite and HyperFrames check; the latter can require provisioning via npx and is deliberately opt-in. No thresholds are lowered. Full local execution may be expensive. The harness is not a full B0 visual or A10 film oracle; actual screenshots/region metrics, complete event/timing fixtures, negative renderer controls and film qualification remain required. It never certifies B0 merely from a zero capture exit code.

Review report.json, individual probe JSON and hashed command logs. Cross-revision comparisons report rather than accept existing deltas; exact interface and repeat comparisons fail on differences. For expected legacy differences, record the reason and independent evidence instead of modifying the baseline. A nonzero command exit is FAIL; timeout or missing executable is UNVERIFIED and returns a nonzero overall exit. Logs are local, not committed media.

Local verification on the ChatGPT sandbox: eight Python unit tests passed using disposable synthetic Git repositories, including immutable revision checks, dirty worktree preservation, path confinement, no false qualification, failure/timeout, and mutations of timing/geometry/mouth state/action IDs. The additional tests passed for loopback read confinement and POSIX process-tree timeout cleanup. A synthetic browser probe attempt was blocked by the local Chromium administrator policy (net::ERR_BLOCKED_BY_ADMINISTRATOR); no browser pass is claimed. Actual upstream checkout unavailable in that sandbox (GitHub DNS failure); renderer capture and full upstream tests were not run. No GitHub Actions triggered.
