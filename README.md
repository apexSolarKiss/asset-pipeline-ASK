![asset-pipeline-ASK banner](asset-pipeline-ASK-banner.jpg)

# asset-pipeline-ASK

## What this is

An open-source information architecture for commercial visual-asset workflows: it turns brand style guides, creative rules, and workflow constraints into machine-usable normative structure for AI-native visual asset production.

A promising candidate can become the starting image for an edit. An operator can direct an agent to preserve the parts that already meet the brief, change a specific detail and return a revision for review. A reference can also guide a new view of the same subject. The brief says which features should carry over.

Image models provide image-making capacity; this repo structures the production ask that directs it: what image is needed and why, what must remain true, which references govern which parts, what may vary, who may select, and who may accept the result. The aim is to carry creative intent through production, so acceptance rests on the governing brief rather than the persuasiveness of whatever was generated.

The reusable object is a **portable asset-definition package** — the definition layer for a commercial visual-asset workflow, **designed to be substrate-independent**: product truth, business and creative intent, constraints, required outputs, slot variation, visual references, decision ownership, approval boundaries, capture/governance rules, and reuse/family-coherence rules, carried as each workflow needs them. The repository is a current worked reference architecture — a prototype proof of that layer, refined as evidence accumulates, not a finished product spec.

## Airtable demo

The Airtable demo follows one production brief through candidate images to recorded acceptance: the brief and its shots, the candidates generated for each shot, and the images accepted for a named use, each with the standard it was judged against.

- [**Airtable demo**](https://airtable.com/appAd5MxDJ7PnVBue/shrktCKpBa1RIVSqG): the read-only interface, starting from the candidates and their images
- [**Inspect and copy the base**](https://airtable.com/appAd5MxDJ7PnVBue/shrIkFkFoMOUMF9Mw): the tables, fields and relationships underneath; with an Airtable account, Copy base makes a copy in your own workspace to adapt the pattern (a copy made through this link has not been tested yet)
- the other interface pages: [the brief](https://airtable.com/appAd5MxDJ7PnVBue/shrizX0g203kyLwHK), [its shots](https://airtable.com/appAd5MxDJ7PnVBue/shra7JPGuJf35zhvP), [the accepted images](https://airtable.com/appAd5MxDJ7PnVBue/shrDRpvLgYlglqyMp) and [about this demo](https://airtable.com/appAd5MxDJ7PnVBue/shrtinuJhP58FLedl)

The demo is a working base and a work in progress, and it changes in public. The public demo is read-only: editing, and any generation, belong in your own copy, with your own configuration and AI credits. Its About table carries the license, the images' provenance and the setup a copy needs; the implementation is under the repository's Apache-2.0 license, and the images listed there are outside it, dedicated separately under CC0 1.0 to the extent of ASK's rights. Airtable is the platform this demo is built on, not the deliverable; Airtable is a trademark of Formagrid Inc., and this demo is not affiliated with or endorsed by it.

## What claim it makes

The wedge is whether style guides, approved references, and creative rules can be made legible as normative information structure that a repo-local pipeline can carry and verify without collapsing into vague creative direction.

Product and SKU data integration is expected, but it is not the wedge. The wedge is the normative structure that makes creative intent, constraints, references, outputs, and governance usable above it.

## What layer it operates at

The durable layer is the production definition. It governs both generating a candidate and editing one with the tools suited to the job. The repo articulates a layered information architecture across brand-system, category, mode-specific, packet, slot, candidate-generation, curation-seam, and governed-asset layers, and pressures that architecture against four worked-example workflow modes at uneven evidence depth:

- SKU-driven product imagery — operationally grounded at full-flow depth
- collection / merchandising — operationally grounded at full-flow depth
- brand campaign / editorial — bounded full-flow plus structural-proof depth
- marketing / message-driven — message-hero full-flow proven in-base; support slot held

Still-image first; video extension is downstream of the layered model stabilizing.

The 2c marketing hero now demonstrates the full bounded-generativity topology end to end inside the system: the definition layer drives generation, candidates accumulate, a human curator selects one, the selected candidate is captured into a governed asset with no external import, and the output slot is accepted. Across the other worked modes, the same definition-layer structure is pressured at uneven evidence depth. Airtable is the worked substrate that demonstrates this — one substrate, not the deliverable. The reusable deliverable illustrated by this demo is the portable asset-definition package.

**Package portability and machine use.** "Machine-usable" and "substrate-independent" name the *target*, not present-tense generality. Earned to date: one package re-expressed outside Airtable and recovered from a file-bundle second substrate; one bounded, model-mediated package-instantiation planning consumer calibrated on one known-achievable filesystem target; and that same package concretely instantiated in a materially different relational target (PostgreSQL), with its tested semantics preserved and recoverable and no target incompatibility established. Not yet earned: operational cross-substrate execution, a repeatable package consumer, a reusable consuming grammar, a general converter, a validator, or a runtime — the relational run exercised target diversity, not consumer repetition. "Machine-usable" here means model/advisor consumption of the definition layer to generate fit-for-purpose artifacts — not a validator or runtime orchestrator.

## What to read next

The strategic reader path — to the concrete object first, then depth:

1. [`docs/problem-and-approach.md`](docs/problem-and-approach.md) — the differentiated failure this repo addresses, and the object distinction it makes
2. [`docs/asset-definition-package-map-2c-marketing-hero-v1.md`](docs/asset-definition-package-map-2c-marketing-hero-v1.md) — the concrete package: one package carried end to end — its bounded-generativity topology read as a function-order projection (intent → discretion → variance → selection → governance)
3. [`docs/package-lifecycle-partition-v1.md`](docs/package-lifecycle-partition-v1.md) — the three lifecycle states a package spans (prospective definition / execution-run state / governed record) and how to read its statuses
4. [`docs/architecture.md`](docs/architecture.md) — current architecture front door
5. [`docs/method.md`](docs/method.md) — ontology / application split and working sequence
6. **structured IA + deeper artifacts** — [`docs/structured-ia-model-v2.md`](docs/structured-ia-model-v2.md) (canonical machine-readable IA; hybrid prose + YAML appendix), [`docs/layered-reference-and-discretion-architecture-v1.md`](docs/layered-reference-and-discretion-architecture-v1.md) (nine-fold reference-function taxonomy + nine-site discretion decomposition), and [`docs/brand-system-input-cross-category-synthesis-v1.md`](docs/brand-system-input-cross-category-synthesis-v1.md) (Phase 2 six-category cross-category synthesis)

## One concrete example

For a first reader, the simplest complete example is the 2c marketing hero — a single output slot carried end to end through the bounded-generativity topology, not the whole marketing mode:

- [`docs/asset-definition-package-map-2c-marketing-hero-v1.md`](docs/asset-definition-package-map-2c-marketing-hero-v1.md)

For the cleanest layered IA architecture case, see the SKU-driven mode, anchored against `PKT-SKU-009` and `PKT-SKU-010`:

- [`docs/ia-layered-content-sketch-sku-driven-mode-v1.md`](docs/ia-layered-content-sketch-sku-driven-mode-v1.md)

## Where the full evidence trail lives

- [`docs/index.md`](docs/index.md) — full navigation across all repo artifacts
- [`docs/milestones/`](docs/milestones/) — plateau markers
- [`AGENTS.md`](AGENTS.md) — repo-local execution guidance
- [`docs/diagrams/asset-pipeline-ASK_architecture-tree.html`](docs/diagrams/asset-pipeline-ASK_architecture-tree.html) — visual architecture tree at orientation depth; regenerated when a plateau milestone marker lands or an equivalent architecture-front-door shift makes the diagram materially stale, so its update cadence is slower than the prose docs; the prose docs are authoritative if the two diverge
- [`docs/index.md` § Airtable Proof Cycles](docs/index.md#airtable-proof-cycles-and-attachment-input-chain) — earlier prototype bases and preserved build/test evidence

Background article series, in chronological order:

- [From Brand Rules to Creative Discretion](https://atomicspacekitten.substack.com/p/from-brand-rules-to-creative-discretion)
- [From Normative Structure to Execution](https://atomicspacekitten.substack.com/p/from-normative-structure-to-execution)
- [The Beautiful Picture is Not the…](https://atomicspacekitten.substack.com/p/the-beautiful-picture-is-not-the)
- [The Creative Act of Selection](https://atomicspacekitten.substack.com/p/the-creative-act-of-selection)
- [From Execution Proof Back to Normative Structure](https://atomicspacekitten.substack.com/p/from-execution-proof-back-to-normative)
- [Creative Discretion Is Not Creative Intent](https://atomicspacekitten.substack.com/p/creative-discretion-is-not-creative)
- [The Missing Layer Is Not Generation](https://atomicspacekitten.substack.com/p/the-missing-layer-is-not-generation)
- [Selection Is Not Governance](https://atomicspacekitten.substack.com/p/selection-is-not-governance)
- [The Image Is Not One Thing](https://atomicspacekitten.substack.com/p/the-image-is-not-one-thing)
- [The Model Does Not Know What Image to Make](https://atomicspacekitten.substack.com/p/the-model-does-not-know-what-the)
- [A Reference Does Not Carry Its Own Instructions](https://atomicspacekitten.substack.com/p/a-reference-does-not-carry-its-own)
- [Synthesis Is Not Authorization](https://atomicspacekitten.substack.com/p/synthesis-is-not-authorization)
- [The Manual Barrier Was Never the Craft](https://atomicspacekitten.substack.com/p/the-manual-barrier-was-never-the)
- [The Hollow Middle Is Not Empty](https://atomicspacekitten.substack.com/p/the-hollow-middle-is-not-empty)
- [Provenance Is Not Authorship](https://atomicspacekitten.substack.com/p/provenance-is-not-authorship)
- [The Camera Was Not Welcomed](https://atomicspacekitten.substack.com/p/the-camera-was-not-welcomed)
- [The Middle Was Never Neutral](https://atomicspacekitten.substack.com/p/the-middle-was-never-neutral)
- [An Architecture for Creative Intent](https://atomicspacekitten.substack.com/p/an-architecture-for-creative-intent)

## License

Copyright 2026 Andrew S Klug // ASK

Licensed under the Apache License 2.0 // see [`LICENSE`](LICENSE)
