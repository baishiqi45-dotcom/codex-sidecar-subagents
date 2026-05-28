import { access, readFile } from "node:fs/promises";
import path from "node:path";

async function exists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

function repoRootFromModule() {
  return path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
}

export function resolveConfigCandidates(configPath, options = {}) {
  const cwd = options.cwd || process.cwd();
  const candidates = [];

  if (configPath) {
    candidates.push(path.resolve(cwd, configPath));
  } else if (process.env.CODEX_SIDECARS_CONFIG) {
    candidates.push(path.resolve(cwd, process.env.CODEX_SIDECARS_CONFIG));
  } else {
    candidates.push(path.join(cwd, "sidecars.json"));
  }

  if (options.allowExample) {
    candidates.push(path.join(cwd, "sidecars.example.json"));
    candidates.push(path.join(repoRootFromModule(), "sidecars.example.json"));
  }

  return [...new Set(candidates)];
}

export async function loadConfig(configPath, options = {}) {
  const candidates = resolveConfigCandidates(configPath, options);

  for (const candidate of candidates) {
    if (await exists(candidate)) {
      const raw = await readFile(candidate, "utf8");
      const parsed = JSON.parse(raw);
      validateConfig(parsed, candidate);
      return { config: parsed, path: candidate };
    }
  }

  const error = new Error(
    `No sidecar config found. Create sidecars.json from sidecars.example.json or pass --config. Checked: ${candidates.join(", ")}`
  );
  error.label = "blocked_route";
  throw error;
}

export function validateConfig(config, source = "config") {
  if (!config || typeof config !== "object") {
    throw new Error(`${source} must be a JSON object`);
  }
  if (!config.providers || typeof config.providers !== "object") {
    throw new Error(`${source} must contain a providers object`);
  }

  for (const [id, provider] of Object.entries(config.providers)) {
    if (!provider || typeof provider !== "object") {
      throw new Error(`Provider ${id} must be an object`);
    }
    if (!["openai-compatible", "command"].includes(provider.type)) {
      throw new Error(`Provider ${id} has unsupported type: ${provider.type}`);
    }
    if (provider.type === "openai-compatible") {
      for (const field of ["baseUrl", "apiKeyEnv", "model"]) {
        if (!provider[field] || typeof provider[field] !== "string") {
          throw new Error(`Provider ${id} missing ${field}`);
        }
      }
    }
    if (provider.type === "command") {
      if (!Array.isArray(provider.command) || provider.command.length === 0) {
        throw new Error(`Provider ${id} command must be a non-empty array`);
      }
    }
  }
}

export function getProvider(config, providerId) {
  const provider = config.providers[providerId];
  if (!provider) {
    const known = Object.keys(config.providers).join(", ") || "none";
    const error = new Error(`Unknown provider "${providerId}". Known providers: ${known}`);
    error.label = "blocked_route";
    throw error;
  }
  return provider;
}

export function chatCompletionsUrl(baseUrl) {
  const trimmed = baseUrl.replace(/\/+$/, "");
  if (trimmed.endsWith("/chat/completions")) return trimmed;
  return `${trimmed}/chat/completions`;
}
