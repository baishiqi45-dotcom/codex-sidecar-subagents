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
  assert.match(packet, /Grounding state: repo_grounded_from_supplied_evidence/);
});

test("buildTaskPacket marks advisory-only packets when no evidence is supplied", () => {
  const packet = buildTaskPacket({
    providerId: "mock",
    provider: { displayName: "Mock sidecar" },
    input: "Pressure-test this idea."
  });

  assert.match(packet, /Grounding state: advisory_only_no_supplied_evidence/);
  assert.match(packet, /Local evidence file excerpts supplied by Codex:\n- not provided/);
});

test("buildTaskPacket includes local evidence file excerpts", () => {
  const packet = buildTaskPacket({
    providerId: "mock",
    provider: { displayName: "Mock sidecar" },
    evidenceFiles: [{
      id: "FILE-001",
      path: "src/example.js",
      bytes: 23,
      truncated: false,
      maxBytes: 6000,
      content: "export const ok = true;\n"
    }],
    input: "Review this file."
  });

  assert.match(packet, /FILE-001: src\/example\.js/);
  assert.match(packet, /export const ok = true/);
  assert.match(packet, /Grounding state: repo_grounded_from_supplied_evidence/);
});
