import { chatCompletionsUrl } from "./config.mjs";

function classifyStatus(status, message) {
  if (status === 401 || status === 403) return "blocked_auth";
  if (status === 404 && /model|not found/i.test(message)) return "blocked_model";
  if (status === 429) return "blocked_quota";
  if (status >= 500) return "blocked_route";
  return "blocked_route";
}

export async function callOpenAICompatible(provider, packet, options = {}) {
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  if (!fetchImpl) {
    const error = new Error("This command requires Node.js fetch support. Use Node 18 or newer.");
    error.label = "blocked_route";
    throw error;
  }

  const apiKey = process.env[provider.apiKeyEnv];
  if (!apiKey) {
    const error = new Error(`Missing API key env var ${provider.apiKeyEnv}`);
    error.label = "blocked_auth";
    throw error;
  }

  const body = {
    model: provider.model,
    messages: [
      {
        role: "system",
        content: "You are a read-only sidecar advisor. Never request secrets. Be concise and evidence-aware."
      },
      {
        role: "user",
        content: packet
      }
    ],
    temperature: provider.temperature ?? 0.2
  };

  if (Number.isFinite(provider.maxTokens) && provider.maxTokens > 0) {
    body.max_tokens = provider.maxTokens;
  }

  const response = await fetchImpl(chatCompletionsUrl(provider.baseUrl), {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify(body),
    signal: options.signal
  });

  const text = await response.text();
  let parsed;
  try {
    parsed = text ? JSON.parse(text) : {};
  } catch {
    parsed = { raw: text };
  }

  if (!response.ok) {
    const message = parsed?.error?.message || parsed?.message || text || response.statusText;
    const error = new Error(`Provider returned HTTP ${response.status}: ${message}`);
    error.label = classifyStatus(response.status, message);
    error.status = response.status;
    throw error;
  }

  const content = parsed?.choices?.[0]?.message?.content ?? parsed?.choices?.[0]?.text ?? "";
  if (!content.trim()) {
    const error = new Error("Provider returned no assistant content");
    error.label = "blocked_empty";
    throw error;
  }

  return {
    content,
    model: parsed.model || provider.model,
    providerType: "openai-compatible"
  };
}
