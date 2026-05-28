import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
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
