---
name: codex-sidecar-subagents
description: Use when a user wants Codex to coordinate external model APIs, local LLM CLIs, sidecar advisors, multi-model review, or subagent-like helpers. Keeps Codex as final integrator and sends providers bounded read-only task packets with role, scope, evidence, prohibited actions, output format, and stop conditions.
---

# Codex Sidecar Subagents

## Purpose

Use external models as read-only sidecars, not as replacement operators.

Codex main thread owns:

- reading local truth and current files;
- deciding the critical path;
- editing files;
- running checks;
- integrating or rejecting sidecar output;
- final response and accountability.

Sidecars provide narrow advisory signal:

- engineering critique;
- architecture failure-mode review;
- UI or visual critique;
- writing and synthesis review;
- freshness or second-opinion checks;
- test and validation checklist suggestions.

## First decision

Before calling a sidecar, classify the task:

- `no_sidecar`: small enough for Codex to finish directly.
- `pressure_test`: sidecar critiques a plan, summary, or hypothesis.
- `raw_evidence_review`: sidecar receives enough raw evidence to judge an artifact.
- `intake_only`: sidecar organizes material but makes no content claims.
- `blocked_context_missing`: requested sidecar judgment would need evidence or secrets that are not available.

If the user asks for subagents generally, choose helpers by useful role. Do not launch helpers just for ceremony.

## Evidence rule

Use raw evidence for judgment tasks:

- file paths plus relevant excerpts;
- diffs;
- logs;
- screenshots or OCR anchors;
- user comments;
- current output;
- acceptance criteria.

Summary-only prompts are acceptable for `pressure_test`, but do not describe the result as an independent review.

## Invocation

Prefer `codex-sidecar` when it is available:

```bash
printf '%s\n' "$TASK" | codex-sidecar --provider <id> --role <role> --goal <goal>
```

Dry-run the packet before a sensitive call:

```bash
codex-sidecar --provider <id> --dry-run --task "Review this plan."
```

Check routes without making API calls:

```bash
codex-sidecar --doctor
```

If a project uses direct wrappers instead, still use the same packet shape and boundaries.

## Packet shape

Every sidecar task should include:

- provider route;
- role;
- goal;
- scope;
- delegation mode;
- raw evidence anchors or explicit omissions;
- read/write boundary;
- prohibited actions;
- expected output;
- stop condition.

Default packet:

```text
You are an external advisory sidecar for a Codex main thread.
Codex remains the final integrator, verifier, and file editor.
Role: <role>
Goal: <specific task>
Scope: <paths, files, or topic boundaries>
Delegation mode: <raw_evidence_review | pressure_test | intake_only>
Raw evidence anchors: <paths, excerpts, IDs, or explicit omissions>
Read/write boundary: Read-only advisory. Do not modify files.
Prohibited: secrets, credentials, tokens, cookies, destructive commands, unrelated files, silent model downgrade
Expected output: concise findings with evidence IDs, risks, limits, and recommended actions
Stop if: private data, write access, lower-tier fallback, or missing evidence is required
```

## Provider role map

Use local provider names when the project defines them. Otherwise choose by capability:

- engineering reviewer: code logic, tests, deterministic validation;
- architecture reviewer: system boundaries, failure modes, tradeoffs;
- UI reviewer: layout, interaction, visual clarity;
- writing reviewer: language, synthesis, audience fit;
- freshness checker: volatile facts from current sources, if the provider can browse or search.

Do not silently downgrade a provider route. If the intended model or route is unavailable, report a blocked or partial route.

## Failure labels

- `blocked_route`: wrapper missing, command unavailable, network path broken, or bad config.
- `blocked_auth`: missing or invalid credentials.
- `blocked_quota`: rate limit, balance, package, or payment failure.
- `blocked_model`: intended high-capability model unavailable.
- `blocked_empty`: provider returned no usable content.
- `blocked_context_missing`: the sidecar cannot judge without evidence not supplied.

Blocked advisory routes do not stop local Codex work unless the user made that sidecar a hard dependency.

## Output handling

Treat sidecar output as advisory.

Before acting on it:

1. Separate findings from assumptions.
2. Verify file, test, or source claims locally.
3. Keep useful criticism.
4. Discard unsupported authority claims.
5. Report blocked or partial routes honestly.
