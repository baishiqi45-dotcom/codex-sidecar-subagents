import { readFile } from "node:fs/promises";
import { stdin as input, stdout as output } from "node:process";
import { loadConfig, getProvider } from "./config.mjs";
import { buildTaskPacket } from "./task-packet.mjs";
import { readEvidenceFiles } from "./evidence-files.mjs";
import { callOpenAICompatible } from "./openai-compatible.mjs";
import { callCommandProvider, commandExists } from "./command-adapter.mjs";

const HELP = `codex-sidecar

Use external model APIs or local CLIs as read-only Codex sidecars.

Usage:
  codex-sidecar --provider ds --role engineering-review --goal "Review this diff" < task.md
  codex-sidecar --provider opus --mode pressure_test --dry-run --task "Find plan risks"
  codex-sidecar --list-providers
  codex-sidecar --doctor

Options:
  --config <path>        JSON provider config. Defaults to ./sidecars.json
  --provider <id>        Provider id from config
  --role <text>          Sidecar role, e.g. architecture-review
  --goal <text>          Specific goal for the sidecar
  --scope <text>         Scope/path/topic boundary
  --mode <mode>          raw_evidence_review | pressure_test | intake_only
  --evidence <text>      Evidence anchor. Repeatable
  --evidence-file <path> Read a local evidence file and include a capped excerpt. Repeatable
  --task <text>          Task text when not using stdin
  --read-boundary <text> Read/write boundary
  --output <text>        Expected output format
  --stop-if <text>       Stop condition
  --dry-run              Print the generated task packet only
  --show-model           Print provider/model metadata before output
  --list-providers       Print configured providers
  --doctor               Check config shape, env vars, and command routes without API calls
  --help                 Show this help
`;

function parseArgs(argv) {
  const options = { evidence: [], evidenceFiles: [] };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = () => {
      if (i + 1 >= argv.length) throw new Error(`${arg} requires a value`);
      i += 1;
      return argv[i];
    };

    switch (arg) {
      case "--config":
        options.config = next();
        break;
      case "--provider":
        options.provider = next();
        break;
      case "--role":
        options.role = next();
        break;
      case "--goal":
        options.goal = next();
        break;
      case "--scope":
        options.scope = next();
        break;
      case "--mode":
        options.mode = next();
        break;
      case "--evidence":
        options.evidence.push(next());
        break;
      case "--evidence-file":
        options.evidenceFiles.push(next());
        break;
      case "--task":
        options.task = next();
        break;
      case "--read-boundary":
        options.readBoundary = next();
        break;
      case "--output":
        options.output = next();
        break;
      case "--stop-if":
        options.stopIf = next();
        break;
      case "--dry-run":
        options.dryRun = true;
        break;
      case "--show-model":
        options.showModel = true;
        break;
      case "--list-providers":
        options.listProviders = true;
        break;
      case "--doctor":
        options.doctor = true;
        break;
      case "--help":
      case "-h":
        options.help = true;
        break;
      default:
        throw new Error(`Unknown option: ${arg}`);
    }
  }

  return options;
}

async function readStdinIfAny() {
  if (input.isTTY) return "";
  const chunks = [];
  for await (const chunk of input) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8");
}

function writeLine(text = "") {
  output.write(`${text}\n`);
}

function providerSummary(id, provider) {
  if (provider.type === "openai-compatible") {
    return `${id}\t${provider.type}\t${provider.model}\t${provider.displayName || ""}`;
  }
  return `${id}\t${provider.type}\t${provider.command.join(" ")}\t${provider.displayName || ""}`;
}

function doctorProvider(id, provider) {
  const issues = [];

  if (provider.type === "openai-compatible") {
    if (!process.env[provider.apiKeyEnv]) {
      issues.push(`missing env ${provider.apiKeyEnv}`);
    }
    if (/example|replace-me/i.test(provider.baseUrl)) {
      issues.push("placeholder baseUrl");
    }
  }

  if (provider.type === "command") {
    const command = provider.command[0];
    if (!commandExists(command)) {
      issues.push(`missing command ${command}`);
    }
  }

  return {
    ok: issues.length === 0,
    issues
  };
}

async function listProviders(configPath) {
  const { config, path } = await loadConfig(configPath, { allowExample: true });
  writeLine(`# config: ${path}`);
  for (const [id, provider] of Object.entries(config.providers)) {
    writeLine(providerSummary(id, provider));
  }
}

async function doctor(configPath, providerId) {
  const { config, path } = await loadConfig(configPath, { allowExample: true });
  writeLine(`# config: ${path}`);
  const entries = providerId
    ? [[providerId, getProvider(config, providerId)]]
    : Object.entries(config.providers);

  let ok = true;
  for (const [id, provider] of entries) {
    const result = doctorProvider(id, provider);
    ok = ok && result.ok;
    writeLine(`${result.ok ? "OK" : "BLOCKED"}\t${providerSummary(id, provider)}${result.issues.length ? `\t${result.issues.join("; ")}` : ""}`);
  }
  if (!ok) {
    const error = new Error("One or more sidecar routes are blocked");
    error.label = "blocked_route";
    throw error;
  }
}

export async function main(argv) {
  const options = parseArgs(argv);

  if (options.help) {
    writeLine(HELP.trimEnd());
    return;
  }
  if (options.listProviders) {
    await listProviders(options.config);
    return;
  }
  if (options.doctor) {
    await doctor(options.config, options.provider);
    return;
  }

  if (!options.provider) {
    const error = new Error("Missing --provider. Use --list-providers to inspect config.");
    error.exitCode = 2;
    throw error;
  }

  const stdinText = await readStdinIfAny();
  const taskText = options.task || stdinText;
  const { config } = await loadConfig(options.config, { allowExample: options.dryRun });
  const provider = getProvider(config, options.provider);
  const evidenceFiles = await readEvidenceFiles(options.evidenceFiles);

  const packet = buildTaskPacket({
    providerId: options.provider,
    provider,
    defaults: config.defaults,
    role: options.role,
    goal: options.goal,
    scope: options.scope,
    mode: options.mode,
    evidence: options.evidence,
    evidenceFiles,
    input: taskText,
    readBoundary: options.readBoundary,
    output: options.output,
    stopIf: options.stopIf
  });

  if (options.dryRun) {
    writeLine(packet);
    return;
  }

  let result;
  if (provider.type === "openai-compatible") {
    result = await callOpenAICompatible(provider, packet);
  } else if (provider.type === "command") {
    result = await callCommandProvider(provider, packet);
  } else {
    const error = new Error(`Unsupported provider type: ${provider.type}`);
    error.label = "blocked_route";
    throw error;
  }

  if (options.showModel) {
    writeLine(`# provider=${options.provider} type=${result.providerType} model=${result.model}`);
  }
  writeLine(result.content.trim());
}

export async function readFixture(filePath) {
  return readFile(filePath, "utf8");
}
