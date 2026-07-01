import test from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const cliPath = path.join(repoRoot, "bin", "codex-sidecar.mjs");

test("CLI dry-run does not require API keys", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "sidecar-cli-"));
  const configPath = path.join(dir, "sidecars.json");
  await writeFile(configPath, JSON.stringify({
    providers: {
      mock: {
        type: "openai-compatible",
        displayName: "Mock provider",
        baseUrl: "http://127.0.0.1:1/v1",
        apiKeyEnv: "NO_KEY_NEEDED_FOR_DRY_RUN",
        model: "mock"
      }
    }
  }));

  const result = spawnSync(process.execPath, [
    cliPath,
    "--config",
    configPath,
    "--provider",
    "mock",
    "--dry-run",
    "--role",
    "test reviewer",
    "--goal",
    "Check packet shape",
    "--evidence",
    "EVID-001"
  ], {
    input: "Input body",
    encoding: "utf8"
  });

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Role: test reviewer/);
  assert.match(result.stdout, /EVID-001/);
  assert.match(result.stdout, /Input body/);
});

test("CLI dry-run includes capped local evidence file excerpts", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "sidecar-cli-"));
  const configPath = path.join(dir, "sidecars.json");
  await mkdir(path.join(dir, "docs"));
  await writeFile(path.join(dir, "docs", "evidence.txt"), "important local evidence\n");
  await writeFile(configPath, JSON.stringify({
    providers: {
      mock: {
        type: "openai-compatible",
        displayName: "Mock provider",
        baseUrl: "http://127.0.0.1:1/v1",
        apiKeyEnv: "NO_KEY_NEEDED_FOR_DRY_RUN",
        model: "mock"
      }
    }
  }));

  const result = spawnSync(process.execPath, [
    cliPath,
    "--config",
    configPath,
    "--provider",
    "mock",
    "--dry-run",
    "--evidence-file",
    "docs/evidence.txt",
    "--task",
    "Review local evidence"
  ], {
    cwd: dir,
    encoding: "utf8"
  });

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Grounding state: repo_grounded_from_supplied_evidence/);
  assert.match(result.stdout, /FILE-001: docs\/evidence\.txt/);
  assert.match(result.stdout, /important local evidence/);
  assert.match(result.stdout, /Review local evidence/);
});

test("CLI dry-run rejects outside-cwd evidence files without leaking content", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "sidecar-cli-"));
  const outside = await mkdtemp(path.join(os.tmpdir(), "sidecar-cli-outside-"));
  const configPath = path.join(dir, "sidecars.json");
  const secret = path.join(outside, "secret.txt");
  await writeFile(secret, "do not print this secret");
  await writeFile(configPath, JSON.stringify({
    providers: {
      mock: {
        type: "openai-compatible",
        displayName: "Mock provider",
        baseUrl: "http://127.0.0.1:1/v1",
        apiKeyEnv: "NO_KEY_NEEDED_FOR_DRY_RUN",
        model: "mock"
      }
    }
  }));

  const result = spawnSync(process.execPath, [
    cliPath,
    "--config",
    configPath,
    "--provider",
    "mock",
    "--dry-run",
    "--evidence-file",
    secret,
    "--task",
    "Review local evidence"
  ], {
    cwd: dir,
    encoding: "utf8"
  });

  assert.notEqual(result.status, 0);
  assert.doesNotMatch(`${result.stdout}\n${result.stderr}`, /do not print this secret/);
});
