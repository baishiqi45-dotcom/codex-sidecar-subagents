# Codex Sidecar Subagents

![Codex 外部模型子智能体](assets/codex-sidecar-subagents-cn.png)

Use external model APIs as read-only sidecars for Codex.

> **Status:** reference slice. This is a bounded advisor pattern behind larger
> AI product-control workflows, not a multi-agent platform and not a substitute
> for Codex-owned local verification.

This project is a small, provider-neutral pattern:

- Codex stays the main operator: it reads files, edits code, runs checks, and decides what to trust.
- External models act as narrow sidecars: engineering review, UI critique, writing review, architecture risk, freshness check, or long-context synthesis.
- Every sidecar call gets a task packet with role, scope, evidence, prohibited actions, output format, and stop conditions.
- Sidecar output is advisory. It is not proof and it is not allowed to silently become project truth.

## Why this exists

The useful trick is not "call more models." The useful trick is giving each model a bounded job and making Codex integrate the result.

Bad pattern:

```text
Ask another model what to do.
Paste the whole answer back.
Treat it as truth.
```

Good pattern:

```text
Codex reads current state.
Codex sends a small evidence packet to a sidecar.
The sidecar returns risks or alternatives.
Codex verifies locally and owns the final action.
```

## What is included

```text
bin/codex-sidecar.mjs                 CLI entrypoint
src/                                  provider-neutral runtime
sidecars.example.json                 sample provider config
skills/codex-sidecar-subagents/       Codex skill to install or copy
examples/tasks/                       copyable task packets
scripts/check-no-private-paths.mjs    public-release leak scan
tests/                                no-secret local tests
```

## Quickstart

```bash
git clone https://github.com/baishiqi45-dotcom/codex-sidecar-subagents.git
cd codex-sidecar-subagents
npm install
cp sidecars.example.json sidecars.json
```

Edit `sidecars.json` so providers point to your own API routes or local CLIs.
Keep API keys in environment variables, not in config.

```bash
export DEEPSEEK_API_KEY
printf '%s\n' "Review this architecture plan for hidden failure modes." \
  | npx codex-sidecar --provider ds --role architecture-risk --goal "Find top risks"
```

No live API call:

```bash
npx codex-sidecar --provider ds --dry-run --task "Review this plan."
```

Package selected local evidence without giving the sidecar direct repo access:

```bash
npx codex-sidecar --provider ds --dry-run \
  --evidence-file README.md \
  --task "Review only the supplied local evidence excerpt."
```

`--evidence-file` only reads explicitly named files under the current working
directory, rejects directories and binary files, and includes capped excerpts in
the task packet. The sidecar still receives a prompt/API payload, not filesystem
authority.

Route check without API calls:

```bash
npx codex-sidecar --doctor
```

## For Another Codex

For direct install, give a fresh Codex this file:

```text
ONE_CLICK_CODEX_INSTALL_PROMPT.md
```

For a slower handoff and explanation, give it this file:

```text
CODEX_STARTUP_PROMPT.md
```

Both are Chinese copy-paste prompts. The one-click prompt installs and verifies the repo; the startup prompt explains the boundary and workflow in more detail.

## Install the Codex skill

Copy the skill folder into your Codex skills directory:

```bash
mkdir -p ~/.codex/skills
cp -R skills/codex-sidecar-subagents ~/.codex/skills/
```

Then ask Codex to use "sidecar subagents" or "external model advisors." The skill tells Codex to keep sidecars read-only and to use narrow evidence packets.

## Provider config

`codex-sidecar` supports two adapter types.

OpenAI-compatible HTTP:

```json
{
  "type": "openai-compatible",
  "baseUrl": "https://api.example.com/v1",
  "apiKeyEnv": "EXAMPLE_API_KEY",
  "model": "example-best-model"
}
```

Local command:

```json
{
  "type": "command",
  "command": ["gemini", "--model", "gemini-2.5-pro"]
}
```

Use command adapters for CLIs that already handle auth and provider-specific protocol details.

## Sidecar task modes

- `raw_evidence_review`: the sidecar receives enough raw evidence to judge the artifact.
- `pressure_test`: the sidecar receives a summary or plan and may only critique assumptions.
- `intake_only`: the sidecar helps organize material without making content claims.

If raw evidence is missing, do not call the result an independent review.

## Safety boundary

Do not send sidecars:

- API keys, cookies, tokens, or private credentials
- full proprietary repos unless explicitly authorized
- destructive commands or write authority
- private customer data unless the user explicitly permits that scope

Do not silently downgrade a provider route. If the intended high-capability route is unavailable, report it as blocked or partial.

## Verify before publishing

```bash
npm run verify
```

The verification suite uses mock providers only. It does not call paid APIs.

## Non-goals

- This is not a multi-agent framework.
- This is not a replacement for Codex.
- This does not manage provider accounts, billing, auth setup, or quotas.
- This does not claim that sidecar output is true without local verification.
