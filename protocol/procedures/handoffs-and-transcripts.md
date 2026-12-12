# Handoffs and provenance transcripts

## Inbound Handoff TBI Marker

`-TBI` is human ASK's **terminal outstanding-feed-obligation overlay**. It answers one operator question from a directory listing: *does this exact artifact still need to be fed into an active recipient-project thread?* It means **the current feed obligation remains unsatisfied** — no attempt has yet succeeded for *this* obligation, whether because none has occurred or one failed to produce ingestion. It says nothing about earlier successful feeds or prior ingestion history. It is not a statement about disposition, repo ownership, or pending repo work. Copy + suffix do not authorize implementation.

**The overlay is orthogonal, not a lifecycle step.** `-TBI` sits above whatever the artifact already is — a fresh routed handoff, a provenance transcript, an ordinary report, a canonical carrier, or an artifact already carrying a durable disposition — and importing it borrows no other class's lifecycle. It is always the final token before `.md`, because it is the flag ASK scans a directory for.

**Route on approval; feed/ingest later.** Once ASK approves a recipient-facing handoff memo's substance, the origin routes the recipient `-TBI` copy immediately unless ASK explicitly directs that routing itself be held. Routing is complete when the exact copy exists at the declared intake path. Routing is not feeding or ingestion: it places the artifact in ASK's logical outstanding feed-obligation queue, and ASK separately decides when to feed it into the recipient's active surface. Do not defer routing until the recipient is ready, its workload clears, or a later operator pass. This timing rule expands no write authority: use a declared ingress aperture where one exists; otherwise return the exact recipient artifact to ASK immediately for routing.

**Four events, not two.** The full first-ingest-and-classify path for a **fresh routed handoff** distinguishes four distinct events, each with its own actor and its own evidence:

```text
routing     the origin makes material durably available in the recipient's intake
            — candidate availability, nothing more
feeding     ASK hands the material to the recipient's active surface — the operator-side act
ingestion   the recipient surface reads the exact artifact into active context —
            the resulting state when a feed succeeds, recorded by renaming
            `-TBI` to `-ingested`
disposition the recipient classifies the material and records the resulting durable
            disposition — absorption is one of them, not the name for all of them
```

A fresh routed handoff may instead exit before ingestion through `-supersededA`, either before feeding or after a feed that did not result in ingestion; the four-event path is what a fresh handoff traverses when it *is* ingested and classified, not an inevitability of routing. Anything not currently in that state never enters it — including a routed instance whose first ingestion already occurred — and resolves the overlay under §Resolving the feed-obligation overlay instead. Collapsing any adjacent pair of the four is the failure this rule corrects.

**Feeding and ingestion are paired but not atomic.** Feeding is ASK's act; ingestion is the recipient-side state that results when the feed succeeds. **Ingestion is not a proactive election by the surface** — the surface does not decide to ingest, it ingests because it was fed. A feed can fail, be deferred, or be superseded before the recipient acts. Feeding therefore expresses the *intent* to have the material ingested and is never itself ingestion evidence — **queue exit occurs on recipient-side ingestion, not on the feed attempt.** Ingestion is likewise not disposition, and disposition is not implementation authority.

**Feeding by value or by reference.** ASK feeds either by attaching or pasting the content, or by supplying the exact path, which the recipient then resolves through a connector or by reading the filesystem. Both are valid feeds; a bare exact path addressed to an active surface is a feed. Ingestion still requires the recipient to retrieve and read the artifact:

```text
path resolves    ≠ content read
content read     ≠ exact-byte identity proven
```

A failed retrieval, or a path resolving only to metadata, has not produced ingestion. A lossy or normalized view may constitute content read under a bounded fidelity claim; where the omitted portion could affect classification, obtain an adequate representation first.

**The relay envelope governs force and scope.** Feeding is a relay that carries an external payload, and the envelope — not the payload — determines whether the recipient is to read, classify, review, execute, hold, or otherwise act. Mere inclusion of an artifact does not make every proposition inside it operative intent.

**The state machine.**

```text
-TBI  →  -ingested                 ingested — content read into active context;
                                   the rename records it, it does not cause it
-TBI  →  -supersededA              ASK-side PRE-ingestion retirement disposition:
                                   retired before ingestion, never consumed
-ingested  →  terminal disposition -absorbed · -held · -declined · -withdrawn ·
                                   -routed · -no-route · -closed · -supersededP
```

For a **fresh routed handoff**, the recipient's first lifecycle mutation after successful content read — before any classification work begins — is the in-place rename from `-TBI` to `-ingested`. Rename only; it records nothing about what was later absorbed, held, declined, routed, or superseded. For anything not currently in that state, the same read removes only `-TBI`: a feed-obligation filename mutation, not a routed-instance lifecycle mutation.

**Disposition is not absorption.** Absorption is one possible disposition; `-held`, `-declined`, `-withdrawn`, `-routed`, `-no-route`, `-closed`, and `-supersededP` record different outcomes. ASK may retire a fresh routed handoff before ingestion; the recipient owns **post-ingestion** disposition.

**Resolving the feed-obligation overlay.** A successful content read **of the marked payload, by the intended active recipient surface, under ASK's feed** satisfies the current feed obligation. A source-side inspection — reading a governing record, verifying bytes, or consulting an inspection copy — does not satisfy it, though it may supply the identification or verification evidence the preflight below requires. The filename resolves once governed role and prior lifecycle state are established; the read and the rename are distinct events:

```text
verified fresh routed handoff awaiting first ingestion
    -TBI becomes -ingested

anything else with established role and prior state
    remove only -TBI; the underlying role and durable disposition survive unchanged

role or prior state unresolved
    stop before feeding
```

**Establish governed role and prior lifecycle state; do not infer either from the filename.** Stripping `-TBI` and finding no other suffix does **not** establish a fresh routed handoff, and neither does inbox residency. Role alone is not enough: a known routed handoff whose prior ingestion state is unresolved leaves the branch unresolved, because the discriminator is the fresh-awaiting-first-ingestion **state**, not the artifact class — `topic-absorbed-TBI.md → topic-absorbed.md` is a routed instance by class and still takes the removal branch. **An unresolved role or prior state is a stop condition**, and removal-only is not a safe default there, because the unresolved artifact might *be* a fresh routed handoff — and one may never become bare and unmarked. *Identify* and *establish* are the verbs for this operation; **classification** is reserved for the later recipient-owned disposition decision.

**Truth preservation and contractual locators.** An **in-place** overlay is valid only where resolving it leaves an underlying filename whose claims remain true and no contractual locator breaks. Two cases fail that test, and their remedies differ by which operation does the damage: a historical `-supersededA` artifact is falsified by the **recipient-surface read**, so preserve the original untouched and feed an addressed copy or a reference-bearing derivative — source-side verification and the copying needed to build it are unaffected; a **fixed-path carrier** (`_INDEX`, `_STATE.md`, a grounding-note canonical, any locator another surface resolves by exact path) is broken by the **rename**, so feed the original by reference at its stable path and leave its name alone.

**Already-read recovery.** If an unidentified marked artifact was read into the intended recipient surface anyway, the feed obligation is already satisfied and a retained `-TBI` no longer states it truthfully — but removing it and appending `-ingested` are both still unavailable, because either would assert a role or prior state that has not been established. **Record the successful read and the unresolved-role/state exception**, treat **terminal `-TBI` alone** as temporarily non-authoritative feed-obligation evidence, and resolve the overlay immediately once role and prior state are established. The demotion is confined to that axis: the underlying artifact identity and any truthful durable-state marker remain authoritative under their own rules. This is bounded error recovery, not a second normal path.

**A re-feed is a genuine new ingestion event.** It does not reopen, reclassify, erase, or advance the underlying durable disposition, and it converts no artifact class into another. Removing a satisfied feed obligation is not a disposition change.

**Canceled feed obligation.** ASK may **cancel** an overlay without any content read, by removing terminal `-TBI` alone. Cancellation is ASK-side and touches nothing but the flag: it is **not** ingestion, **not** a disposition, and **not** a `decline` — `decline` is the recipient's classification verb and maps to `-declined`. It is available **only where the underlying artifact already has an independently complete identity or durable state**. **A fresh routed handoff may never become bare and unmarked this way** — it still requires an explicit pre-ingestion disposition, and `-supersededA` remains the named-successor displacement case.

**Closure and the terminal rename are one bounded operation.** Every transition from `-ingested` to a terminal disposition suffix requires a durable disposition record made in the same operation — a dated scratch memo or an appended terminal section in an explicitly maintained program or status record; do not create an artifact solely to satisfy form. A rename is not a disposition record, and a record without the rename leaves the filename lying. `-supersededA` is the one exit needing no absorption closure, because no recipient absorption occurred — but it still requires an explicit lineage or current-status record naming the successor.

**Marker grammar.** Terminal `-TBI` is always the final token before `.md`. Everything else belongs to the underlying filename and precedes it — stem, `_vN` version index, artifact-role marker (`-PTX`), addressee marker (`-4ASK`, `-4TMK`), and durable lifecycle state:

```text
<otherwise-complete-underlying-filename>-TBI.md

topic-PTX-TBI.md        →  topic-PTX.md        role survives resolution
topic-PTX_v2-TBI.md     →  topic-PTX_v2.md     role + version survive
topic-absorbed-TBI.md   →  topic-absorbed.md   disposition survives
topic-handoff-TBI.md    →  topic-handoff-ingested.md   fresh handoff only
```

Within the underlying filename the lifecycle suffix is last, and an addressee marker precedes it and is never stacked after it. A `-PTX` **may** carry the overlay: feeding a transcript does not make it a routed handoff, and resolving the overlay returns it to its role marker unchanged. Ordinary disposition words are lower-case; supersession uses the lower-case `superseded` stem plus the ruled uppercase phase qualifier `A` or `P`.

**Structural artifacts inside a declared intent inbox.** Within a declared intent inbox, an artifact is exempt from the routed-instance lifecycle **only when the surface's current structural contract explicitly names it as structural. A leading `_` alone confers no exemption.** Before ingesting a routed artifact, the recipient surface reads and honors any current inbox-state carrier that contract declares. Structural artifacts take no handoff lifecycle suffix and are excluded from routed-artifact queue counts.

**This lifecycle grammar is prospective.** Historical filenames retain the conventions in force when they were created and are not normalized; legacy tokens do not acquire the meanings defined here.

**The queue is logical, not a folder.** The one marked payload may sit in an ASK-side staging area, an origin scratch location, a transit surface, or the recipient's declared intake path. That describes where the **designated payload** may be located; it does not place a retained sender or provenance copy in the queue. The `-TBI` marker attaches when that payload **enters the queue**, wherever that is; relocation *within* the queue is not a lifecycle event and neither applies nor re-applies a marker. Arriving in the intake folder is a move within the queue, not an entry into it and not an exit from it. A fresh routed handoff leaves the queue by ingestion (`-TBI` → `-ingested`) or by pre-ingestion retirement (`-TBI` → `-supersededA`); any other artifact leaves it when the overlay is resolved or canceled, its underlying filename unchanged.

**One obligation, one marked payload.** `-TBI` attaches only to the exact artifact instance ASK intends to feed. In a two-copy handoff, the retained origin or provenance copy stays unsuffixed; only the recipient-bound copy carries the overlay. Byte-identical files at two paths are **two artifact instances**. Location alone never creates queue membership, and one outstanding feed obligation is represented by exactly one live marked artifact instance.

**Move is not copy.** A byte-preserving move or rename of the designated payload within the queue preserves the same marked instance and is not a lifecycle event. Copying creates another artifact instance and neither transfers nor duplicates designation by itself. If ASK designates the new copy as the payload, the same bounded operation must leave exactly one marked instance: a retained origin or provenance copy stays or becomes unsuffixed; any former temporary transport instance is removed or resolved according to its underlying role and prior state. A fresh routed handoff is never left bare merely to transfer designation. A file in origin scratch may carry `-TBI` only where that exact file is itself the designated payload — for example, a PTX, report, or other independently complete artifact ASK intends to feed — or a distinct temporary recipient-bound transport instance.

**Recipient lifecycle does not mirror onto provenance.** `-ingested`, `-supersededA`, `-supersededP`, and terminal routed-handoff dispositions belong to the recipient routed instance. A retained origin or provenance copy is not renamed to match them; the recipient outcome is recorded through the recipient artifact and any separate lineage or disposition record.

**Supersession has two phases, and the marker encodes which.** This applies to a **fresh routed handoff awaiting first ingestion**; anything not currently in that state exits the queue by overlay removal or cancellation, never by acquiring a supersession suffix. For such a handoff, ingestion is not the only exit: at any point before ingestion — including after a feed the recipient surface never ingested — ASK may instead retire it as `-supersededA`. A `-supersededA` artifact was never ingested and never absorbed; it carries no pending work and remains in the intake only as lineage, typically beside an active successor carrying its own `-TBI`. A `-supersededP` artifact *was* ingested — its lineage records that the recipient read it before a successor displaced it, which is a materially different history and is why the phase is encoded rather than flattened. Neither disposition authorizes implementation, and neither is reactivated, re-ingested, or renamed off merely because the file remains physically present in the intake.

**Historical body versus current disposition.** A received handoff body is byte-immutable: it is not edited on ingestion, on supersession, or at closure. A sender-authored in-body status line records the routing-time state and stays historical evidence; it is not rewritten because the recipient later ingested or superseded the artifact. Current evidence sits on two axes, and they are not interchangeable:

```text
underlying filename       artifact identity / role + PRIMARY durable-state marker
                          where the class has one — `-ingested` read-but-not-closed ·
                          terminal disposition suffix · `-supersededA`
                          retired-unconsumed · `-supersededP` ingested-then-displaced

terminal -TBI             INDEPENDENT, FASTER-AGING evidence of ASK's outstanding
                          feed obligation. Not a disposition; excluded from the
                          disposition-agreement check below

disposition / lineage     SECONDARY current evidence — must agree with the
record                    UNDERLYING DURABLE-STATE MARKER, never with terminal -TBI

received body             HISTORICAL — immutable, plus any sender routing-time status
```

Every current disposition carrier must agree with the **underlying durable-state marker** and with every other current carrier. Terminal `-TBI` neither participates in nor overrides that check — `topic-absorbed-TBI.md` asserts two simultaneously true things on two axes: durable disposition *absorbed*, feed obligation *outstanding*. An immutable body's historical routing-status string is not required to match a later recipient disposition; successor linkage belongs in a disposition or explicit lineage record, never in a post-receipt edit to the received body.

**Do not create a `-TBI` addressed to a surface the acting surface already operates — as a handoff marker.** Moving between repos inside one operating surface is a hard repo-boundary reset — read that repo's grounding note and `AGENTS.md`, verify live state, work under its own branch, diff, review, and merge gates. A handoff addressed back to the surface that authored it tracks nothing: the destination already has the material, so **no cross-surface handoff boundary was crossed**.

**Two boundaries, not one.** That prohibition is about the handoff, not the overlay:

```text
cross-surface handoff boundary   crossed when material moves between separately
                                 operated surfaces — what -TBI-as-handoff tracks

active-context ingestion         crossed when a particular active thread reads a
boundary                         payload into its context — what a feed produces
```

Same-surface movement crosses the first not at all. It may still require a feed into a particular active thread, and when that thread reads the payload under ASK's feed, **ordinary active-context ingestion occurs** — creating no handoff, no candidate source-of-intent relation, and no repo authority. ASK may therefore apply the orthogonal terminal `-TBI` overlay to an eligible same-surface artifact, or to an addressed copy of one, when that exact artifact still needs to be fed or re-fed.

Separate repo authority is real and unaffected by this rule. **It does not create a separate cross-surface handoff boundary.** Pending owner classification or repo action is repo state — carried by the closure, the relay, or task state — not `-TBI` state.

Method-altitude articulation: `method-ASK/docs/source-of-intent.md` §Inbound handoff TBI marker.

---

## Provenance Transcript PTX Marker

A filename ending in `-PTX.md` or `-PTX_vN.md` identifies an ASK-assembled **Provenance Transcript**: a record of a source conversation or cross-surface exchange, retained for lineage and later verification.

The `-PTX` segment is the artifact-role marker. An optional `_vN` suffix records the version of the transcript artifact itself. It does not make the artifact a model draft or draft-zero, and it confers no lifecycle state or authority.

A `-PTX` artifact is not a canonical, a model draft or model draft-zero, a versioned canonical snapshot, a handoff, an approval or execution instruction, or an ingestion-state marker.

- `-PTX.md` is an unversioned singleton transcript.
- `-PTX_vN.md` is a numbered member of an explicit transcript version lineage. `_v0` means the first numbered PTX version, not draft-zero.
- Infer version precedence only from an explicit `_vN`, never from the `-PTX` marker itself.
- Neither `-PTX` nor `_vN` establishes whether the transcript is still being assembled, complete, closed, or frozen. PTX lifecycle and version progression are ASK-owned; do not edit, extend, rename, close, freeze, or advance a PTX unless ASK explicitly directs the exact operation.
- The PTX files are themselves the lineage; do not create a separate canonical-plus-snapshot chain for them.
- Do not absorb a PTX as project truth without classification.
- If the transcript creates work for another surface, route a separate handoff for that work. A `-PTX` **may** itself carry the terminal `-TBI` overlay when ASK still owes a feed of that exact transcript, but doing so flags a feed — it does not turn the transcript into a routed handoff, and resolving the overlay removes only `-TBI`.
- The convention is prospective. Historical transcripts are not renamed for conformance, so the absence of `-PTX` does not establish that a file is a model draft — classify an unmarked artifact from the file and its scratch context before versioning or superseding it.

Forms:

```text
YYYY-MM-DD_<surface-or-subject>_<topic>-PTX.md
YYYY-MM-DD_<surface-or-subject>_<topic>-PTX_vN.md
```

`-TBI`, `-PTX`, and `_vN` do not share an axis: **`-TBI` is a terminal feed-obligation overlay** — for a fresh routed handoff its resolution is `-ingested`, or `-supersededA` on pre-ingestion retirement, and for every other artifact it is simply removed; `-PTX` is an **artifact role**, retained throughout any version lineage and through overlay resolution; `_vN` is an optional version index for the transcript artifact. Because they are separate axes, `topic-PTX-TBI.md` and `topic-PTX_v2-TBI.md` are **valid** — a transcript with a feed owed, not a routed handoff. Neither `-PTX` nor `_vN` confers state, authority, or canonical status.

---

