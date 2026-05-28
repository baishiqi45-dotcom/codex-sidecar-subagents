import test from "node:test";
import assert from "node:assert/strict";
import { buildTaskPacket } from "../src/task-packet.mjs";

test("buildTaskPacket includes role, mode, evidence, and read-only boundary", () => {
  const packet = buildTaskPacket({
    providerId: "mock",
    provider: { displayName: "Mock sidecar" },
    role: "architecture reviewer",
    goal: "Find hidden risks",
    mode: "raw_evidence_review",
    evidence: ["DIFF-001: src/example.js", "TEST-001: npm test passed"],
    input: "Review the supplied plan."
  });

  assert.match(packet, /Mock sidecar/);
  assert.match(packet, /Role: architecture reviewer/);
  assert.match(packet, /Delegation mode: raw_evidence_review/);
  assert.match(packet, /DIFF-001/);
  assert.match(packet, /Read-only advisory/);
  assert.match(packet, /Codex remains the final integrator/);
});
