# Character Foundry (B6, provisional)

A declarative authoring layer over the existing VGCharacter runtime. This is not a new rig or a replacement for existing custom JS characters. No Studio or upstream dependency has changed. The four pilot definitions are hand-curated combinations of existing licensed rig templates; they are not counted as new original artwork.

## Local commands

From the repository root with Node 22:

```sh
node foundry/cli.mjs verify-assets
node foundry/cli.mjs list
node foundry/cli.mjs search Mara
node foundry/cli.mjs validate foundry/pilots.json
node foundry/cli.mjs create 42 ace_demo "Demo Actor" demo.json
node foundry/cli.mjs export demo.json canonical-demo.json
node foundry/cli.mjs import canonical-demo.json imported-demo.json
node foundry/cli.mjs metadata foundry/pilots.json
node foundry/cli.mjs preview foundry/pilots.json pilot-preview.html
node foundry/cli.mjs compile foundry/pilots.json foundry-cast.js
node --test tests/test_foundry.mjs
python tools/check_foundry.py --chrome /path/to/chrome --out ../foundry-browser-evidence
```

Open the generated self-contained HTML in a local browser. Its controls choose actions, play/pause and scrub. No remote resource is necessary. Files are created exclusively, never overwritten.

## Data contract

`schemaVersion:1` is the canonical flattened representation. The JSON schema describes its structure; `foundry/core.mjs` enforces semantic checks, limits, supported slots, and digest validation. Version 0 migrates the explicit `id/version` identity keys to `characterId/revision`; unknown versions, duplicate keys and unsafe data fail closed. Input inheritance uses `extends:{characterId,revision}`, arrays replace and objects merge, child values win, missing/cyclic bases fail. Canonical export flattens inheritance and pins the resolved assets. The seed is a uint32; generation is deterministic and not curated artwork.

Identity is `characterId`, separate from display name, rig registry ID and voice identifier. A declared appearance fingerprint excludes wardrobe and scene state. It is not a proof of visual uniqueness; two pilots require actual geometric/visual comparison. `withWardrobe` validates an alternative outfit while preserving identity; runtime registration uses a deterministic wardrobe digest, so existing actors are never overwritten. The adapter rejects conflicting identity/revision content in one registry.

The trusted manifest maps logical asset IDs to SHA-256 digests of the reviewed source modules. The runtime integrity manifest additionally pins every runtime/character/config/dist/vendor blob. The local CLI verifies these before preview, metadata or compilation. Update the manifest only from a reviewed runtime revision. Import never accepts user URLs, raw SVG, executable modules or arbitrary asset paths. The original source/license notices remain in the fork. The pilot provenance identifies the existing templates.

Voice metadata is provider-neutral and does not synthesize audio. Acting profile ranges are metadata constraints on declared default pose and scene pose, not limits on the existing animation solver. Foundry v1 supports a bounded standalone-action subset, with explicit family/dependency metadata and runtime checks. Contextual interactions and additional animation contracts are later milestones. A pet is a configured existing species, not a new species rig.

## Existing compositions

Load the unchanged GSAP and VGCharacter bundle, then the generated cast preload script. Before creating actors, `window.ACEFoundryCast.mapping` maps each stable character ID to an existing registry ID or species/config. `ACEFoundryCast.create(host, "ace_pilot_adult")` invokes the existing rig API, not a separate renderer. You can also use the mapping with the existing `createCharacter` / `createPet` APIs. Legacy composition scripts that do not load this additive adapter are unchanged. Automatic screenplay-to-Foundry integration remains an adoption task, not a change to the Python scene schema.

B6 acceptance requires actual browser motion and pixel evidence, B5 modernization qualification, A10 compatibility evidence and the existing full upstream regression gates. Source-only and connector-V8 results are not a substitute.

## B7 pilot collection

See [B7 pilot contract](../docs/campaign-b/B07-PEOPLE.md). Browse twelve original design candidates with `node foundry/b7-library.mjs list`; preview with `node foundry/cli.mjs preview foundry/collections/b7-people.json people.html`. The catalog remains provisional until visual review and milestone acceptance.

## B7.2 Visual Atelier

See [asset batch and qualification](../docs/campaign-b/B072-VISUAL-ASSETS.md). Run `node foundry/b72-cli.mjs preview foundry/collections/b72-pilots.json atelier.html` for the offline actor preview.

## B8 species pilot

See [B8 species contracts and local preview](../docs/campaign-b/B08-SPECIES.md). Run `node foundry/b8-cli.mjs preview foundry/collections/b8-pilots.json species.html` for the native quadruped actor gallery.

## B8.2–B8.4 mechanical and mixed-cast stage

See [qualification and local commands](../docs/campaign-b/B082-084-QUALIFICATION.md). Generate a self-contained offline preview with `node foundry/b84-cli.mjs preview mixed-species.html`.

## B9 Environment and Prop Foundry

See [catalog and local preview](../docs/campaign-b/B09-ENVIRONMENTS.md). Run `node foundry/b9-cli.mjs preview library library.html` to explore the offline scene library.

## B10 acting and cinema

See [native choreography and cinematographic vocabulary](../docs/campaign-b/B10-ACTING-CAMERA.md). Generate the offline atelier with `node foundry/b10-cli.mjs preview acting.html`.

## Original character visual gallery

The read-only gallery uses the exact 100-character Foundry catalog (95 core human/pet definitions, three species rigs and two mechanical actors). It does not duplicate artwork or change the runtime. Search by name/ID, filter by category or family, page through native SVG thumbnails, and select any card for a supported motion preview. Expanded humans also offer their authored alternate wardrobe; the full Visual Atelier remains in the existing Studio.

From the character repository root:

```sh
python tools/serve.py 8300
````

Open <http://127.0.0.1:8300/studio/foundry-gallery.html>. Catalog art remains subject to human review. The gallery is a separate local tool; Cartoon Studio's accepted engine pin is not changed by it.
