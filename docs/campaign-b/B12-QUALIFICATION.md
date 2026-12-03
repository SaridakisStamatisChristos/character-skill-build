# Executable component qualification

Run from a clean checkout, with evidence outside the checkout:

```
python -m pip install -r requirements-qualification.txt
python tools/qualify_b12_components.py --chrome /path/to/chrome --out /outside/ace-b12
```

The runner records the exact HEAD/tree, environment, tool identities, command
exits, timeouts, log hashes and per-test execution/skip inventory. It checks all
required test files, the committed 35 Python test IDs and 65 Node subtest names,
including the former scoped cast/look/acting tests. New test files are discovered
and executed too. Omitting a required case cannot pass merely because the remaining
tests are green. Node skips, cancellations and todos fail. Python permits only the
explicit Windows file-symlink privilege skip or the Linux Windows-junction skip;
their exact IDs/reasons remain visible in the report. These are platform limits,
not evidence that the skipped operation executed. Seven gate counterexamples cover
omission, duplicate/count mismatch, unapproved skip and expected-failure hiding.

All 18 browser component collectors execute, including editor workflows, every
expanded people/visual/expression/environment catalog, both non-human families,
acting/camera previews and native scene/audio/choreography/acting bridges. Failures
are retained and later components still run. A final clean-head check rejects
source changes during collection. Timeouts stop only the command's process tree.

The consolidation regression workflow runs this on Windows 2022 and Ubuntu 24.04,
at the actual PR head with Python 3.11.9 and Node 22.17.0. The original `check.yml`
still supplies the full upstream and HyperFrames gates; B12 repairs do not use its
historical scoped bypasses. The component report is deliberately not a final
Campaign B release verdict. English/content review, frozen visual parity, actual
Studio films, dependency/license review and the owner decision remain separate.
