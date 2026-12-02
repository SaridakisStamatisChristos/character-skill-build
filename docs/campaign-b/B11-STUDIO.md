# B11 — Studio production work

B10 repair base: 050e282339387ea00b1132202db27f8731837bde; exact post-repair browser result pending.

- Existing config endpoint accepts public person/pet config schema. Custom color identifiers remain supported per native contract; literal hex values only. Numeric values bounded to ±1,000,000; unknown numeric keys, unknown groups, duplicate or unsafe keys and invalid JSON fail. Legacy files are read unchanged.
- Loopback Host and same-origin writes only, no CORS permission. Local CLI without Origin retained.
- Conditional GET/POST ETags prevent stale writes; legacy clients retain explicit save and rollback copy. Process synchronization, fsynced same-directory atomic replacement, no-follow regular-file checks, and pinned POSIX directory handles. Windows reparse points rejected; a concurrent malicious local OS user with write access to the checkout is outside the browser threat model.
- Local Foundry definitions use reserved ace_local_ namespace, sequential immutable revisions and atomic no-overwrite publication. Trusted Node validator checks native schema, registry and actual asset hashes.
- No main or downstream changes. Browser, OS and production qualification remain open.

## Authoring surface
The existing Studio opens a local Foundry dialog on demand; the original actor editor remains independent. B6/B7 character templates, B8 read-only species previews, and B9 environments are loaded only when opened. Local identities use `ace_local_` and immutable sequential revisions; comparison renders each revision in a new iframe runtime. New human appearance editing supports body, hair, face, outfit, head size, face width and top color. Native legacy config writes use ETags. The B8 species and B7.2 geometry adapters still require a unified authoring/film schema; they are not silently represented as core definitions. Browser film compilation, Windows, full parity, all original content counts and A10 adoption remain unverified. Scoped tests are separate from the final full gate.
