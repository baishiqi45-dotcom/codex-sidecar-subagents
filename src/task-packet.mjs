const DEFAULT_PROHIBITED = [
  "secrets",
  "credentials",
  "tokens",
  "cookies",
  "destructive commands",
  "unrelated files",
  "silent model downgrade"
];

function asLines(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value.filter(Boolean).map(String);
  return [String(value)];
}

function bulletList(items) {
  const lines = asLines(items);
  return lines.length ? lines.map((item) => `- ${item}`).join("\n") : "- not provided";
}

export function buildTaskPacket(options) {
  const provider = options.provider || {};
  const providerName = provider.displayName || options.providerId || "external sidecar";
  const defaults = options.defaults || {};
  const mode = options.mode || defaults.mode || "pressure_test";
  const role = options.role || "advisory reviewer";
  const goal = options.goal || "Review the supplied task and return useful findings.";
  const scope = options.scope || "Only the task packet and explicitly supplied input.";
  const readBoundary = options.readBoundary || defaults.readBoundary || "Read-only advisory. Do not modify files.";
  const prohibited = options.prohibited || defaults.prohibited || DEFAULT_PROHIBITED;
  const output = options.output || defaults.output || "Concise findings with evidence IDs, risks, limits, and recommended actions.";
  const stopIf = options.stopIf || "Stop if the task requires secrets, write access, private data, or context not supplied in this packet.";
  const evidence = asLines(options.evidence);
  const userInput = options.input?.trim() || "";

  return [
    "You are an external advisory sidecar for a Codex main thread.",
    "Codex remains the final integrator, verifier, and file editor.",
    "",
    `Provider route: ${providerName}`,
    `Role: ${role}`,
    `Goal: ${goal}`,
    `Scope: ${scope}`,
    `Delegation mode: ${mode}`,
    "",
    "Raw evidence anchors:",
    bulletList(evidence),
    "",
    `Read/write boundary: ${readBoundary}`,
    "",
    "Prohibited actions and content:",
    bulletList(prohibited),
    "",
    `Expected output: ${output}`,
    `Stop if: ${stopIf}`,
    "",
    "Rules:",
    "- Label assumptions as assumptions.",
    "- Do not claim you inspected files, ran tests, browsed pages, or executed tools unless that evidence is present in the packet.",
    "- Do not ask Codex to paste secrets or credentials.",
    "- If raw evidence is missing for a judgment task, say what is missing and give only a pressure-test opinion.",
    "",
    "Task input:",
    userInput || "(no additional stdin/task text supplied)"
  ].join("\n");
}
