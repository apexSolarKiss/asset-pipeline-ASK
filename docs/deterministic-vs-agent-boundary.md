# Deterministic and agent-assisted production

Choose how to carry out each operation within the production brief. An operator-directed agent can adapt the sequence and use repeatable tools for individual steps. The governing question is: **which choice has the agent been entrusted to settle?**

## Working vocabulary

| Term | Use |
|---|---|
| Agent-assisted production | The broader work of generating options, narrowing a set, finishing images, making another view and delivering the result. |
| Agent-assisted finishing | Developing an identified image into a revised version. This may use existing source pixels, generated material, masking, compositing, adjustment or another generative pass. |
| Image finishing | A plain audience-facing name for that work, where useful. |
| Request an edit | The user action for asking for a change to an identified image. |
| Revision | The returned version of that edit. A request for another standalone candidate creates a candidate; a model call inside an edit does not by itself change the revision’s role. |
| Generative patch + deterministic assembly | One technique: generate replacement material, admit selected pixels through a mask, assemble repeatably and inspect the result. |

These names introduce no new architecture layer, table or mandatory interface page. Finishing may return to generation or require no new model output. Use the audience’s working language under [Domain-Facing Vocabulary](method.md#domain-facing-vocabulary). “Agent-assisted” describes the operator relationship; it does not require manual approval at every covered step.

## Deterministic default

Prefer explicit, testable rules for operations that can be specified reliably. Given a saved starting image, replacement material and mask, assembly code controls where pixels are taken from each source. A pixel comparison can check protected pixels against the stated working image.

This repeatability belongs to the specified operation and inputs. It does not make a fresh model call repeatable or establish that the result looks right.

## Operator-directed adaptation

In agent-assisted finishing, the operator starts from an identified image and its brief. A grant may let the agent choose between source-photo recovery and a generated patch, adjust the mask, and decide whether an edge is convincing enough to return for review. Several composites can reuse one saved model proposal. The [worked production example](architecture.md#operator-assisted-still-image-production) illustrates these methods.

Choosing the repair, replaying its assembly and judging its quality are different acts. The full production definition remains the evaluation basis even when a tool receives only selected inputs. A source or working image supplies the features assigned to it; its incidental details do not automatically become constraints.

## Delegated production judgment

AP can carry a delegation conferred by an authorized role. Encoding the mandate does not create it, and reading an adopted brand synthesis does not grant every decision right.

The [creative-discretion doctrine](creative-discretion-doctrine-v1.md#why-the-distinctions-are-load-bearing) owns the test: an authorized human or computational decision-maker evaluates admissible alternatives against the governing standard and binds within scope.

- **Find a mismatch:** a conformance assessment. Excluding, repairing or advancing the candidate is a separate action under a rule or delegation. Applying an explicit rule can be deterministic.
- **Recommend three candidates:** advice. Where the agent has authority to settle which three advance, it can exercise delegated shortlisting judgment. Neither act automatically closes the aperture or accepts an image for use.
- **Choose a repair or judge an edge:** production or quality judgment where the functional test and scope are met. Applying a saved mask is repeatable execution.
- **Select or accept the finished version:** requires authority for that decision and, for acceptance, its intended use. A production-method grant does not supply it by implication.
- **Revise the governing direction:** requires authority covering that change. A delegate cannot enlarge its own mandate or silently promote a tactic or exception into a brand rule.

A standing grant can cover repeated cases. If a change would sacrifice something the brief protects and the grant does not cover that tradeoff, refer it through the authorized decision path. A grant may include bounded revision powers; where exercised, keep the changed standard and the decisions governed by it identifiable.

## Keep consequential choices reviewable

Keep enough to identify the governing standard, decision scope, actor, affected version and stated basis for a consequential choice. Provide a route for uncertainty and correction. The governing arrangement determines the record and review; this is not a separate approval or rationale for every mask adjustment.

When narrowing what a reviewer sees, identify that narrowing and its basis. Access to excluded alternatives is a workspace-design question; a shortlist must not be presented as the full field. A rationale does not by itself establish sound judgment.

The decision owner remains answerable. The [candidate workspace contract](application/candidate-workspace-ux-contract.md) owns exact starting-image and target-shot relationships, returns, feedback and version-specific decisions.

## What remains out of scope

- runtime orchestration engines
- prompt packaging or control-surface logic
- workflow routing or scheduler design
- approval policy automation
- using agent-assisted behavior as a catch-all bucket for unresolved architecture

## Working rule

As an operation recurs and its inputs, result and checks become clear, capture it in a reusable tool. Change the method within the brief; revise the direction or accept a result only under authority covering that act.

This note explains product semantics. It grants no operating permissions and establishes no general capability for autonomous creative evaluation or approval.
