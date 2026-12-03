# Qualification environment

Use Python 3.11, Node 22, local Chrome, Git/sh, FFmpeg and the pinned image-test
dependency: `python -m pip install -r requirements-qualification.txt`.
Ensure `python3` in the shell resolves to that same provisioned Python. On
Windows, the Studio provisioning wrappers supply the Git-sh `python3` shim;
prepend the selected virtual environment's Scripts directory to PATH as well.
Record actual executable versions in the evidence. No install runs implicitly
inside a check or production render.

The original acting oracle can omit image measurements when Pillow is missing.
The full check now rejects this environment before starting, rather than doing
a long incomplete sweep. A missing-Pillow environment was observed during B12
recovery; its interrupted sweep is not qualification evidence. Provisioned
native Windows reproductions of handover29 and combo37 both pass, including
their image/contact checks. Raw local evidence is retained in the Studio's
ignored Campaign B report directory; final exact-head full gates remain open.

Worker counts are execution choices based on available resources. Timing is
reported per workload and machine; 6:38 is not an acceptance threshold or cap.
