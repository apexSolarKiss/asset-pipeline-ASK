# Deterministic Vs Agent Boundary

Choose how to carry out each operation within the production brief. An operator-directed agent can adapt the sequence and use repeatable tools for individual steps.

## Deterministic Default

Prefer explicit, testable rules for operations that can be specified reliably. For example, given a saved starting image, replacement material and mask, assembly code controls where pixels are taken from each source. A pixel comparison can check the protected area against the stated working image.

## Operator-directed adaptation

An operator may direct an agent to interpret a request, choose sources, inspect an intermediate result and refine the method within the authority granted by the brief. A model can propose missing material. The agent can then adjust the mask and reuse the saved proposal through several composites. Generating a fresh proposal is a separate operation. The [worked production example](architecture.md#operator-assisted-still-image-production) illustrates these choices.

## What Remains Out Of Scope

- runtime orchestration engines
- prompt packaging or control-surface logic
- workflow routing or scheduler design
- approval policy automation
- using agent-assisted behavior as a catch-all bucket for unresolved architecture

## Working Rule

As an operation recurs and its inputs, result and checks become clear, capture it in a reusable tool. The operator can change the method within the brief. Revising the creative direction or accepting an image requires the decision-maker authorized for that purpose.
