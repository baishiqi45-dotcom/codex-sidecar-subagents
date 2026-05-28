# Open-Source Design

Status: public-ready design note

## Core decision

Open-source the reusable pattern, not the private workstation.

Publish:

- provider-neutral CLI wrapper
- Codex skill for orchestration discipline
- task packet schema
- example provider config
- no-secret mock tests
- leak scan for private paths and credentials

Do not publish:

- local shell aliases
- private API endpoints that are not public provider docs
- account, quota, package, coupon, or billing details
- proprietary project memory
- customer material
- absolute private workspace paths

## Product shape

The repo should be understandable in one minute:

1. Codex is the main operator.
2. Sidecars are read-only advisors.
3. Each sidecar receives a bounded evidence packet.
4. Codex verifies locally before writing, committing, or publishing.

The first public version should be a practical kit rather than a grand framework.

## Naming

Recommended repo name:

```text
codex-sidecar-subagents
```

The name is clear, searchable, and does not overclaim platform status.

Avoid names that imply:

- autonomous write access
- secret provider routing
- guaranteed quality
- a full agent framework

## Minimal release criteria

- `README.md` explains the problem, quickstart, safety boundary, and non-goals.
- `sidecars.example.json` contains placeholders and public provider-shaped examples only.
- `skills/codex-sidecar-subagents/SKILL.md` is installable.
- `npm run verify` passes without secrets or network calls.
- leak scan finds no private paths, account providers, tokens, or local-only wrapper names.

## Suggested public positioning

Short:

```text
Use external model APIs as read-only sidecars for Codex, with bounded evidence packets and Codex as final verifier.
```

Long:

```text
Codex Sidecar Subagents is a small open-source kit for routing narrow review tasks to external model APIs while keeping Codex in charge of local files, verification, and final decisions.
```

## Why this is worth open-sourcing

Many people know how to call another model. Fewer people have a disciplined pattern for deciding:

- what evidence to send
- what role each model should play
- what the sidecar is forbidden to do
- when a route is blocked
- how to stop advisory text from turning into false proof

That discipline is the reusable part.
