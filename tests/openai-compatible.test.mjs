import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { callOpenAICompatible } from "../src/openai-compatible.mjs";

function startMockServer(handler) {
  const server = http.createServer(handler);
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${address.port}/v1`
      });
    });
  });
}

test("callOpenAICompatible posts a bounded packet and returns content", async () => {
  let requestBody = "";
  const { server, baseUrl } = await startMockServer((request, response) => {
    assert.equal(request.url, "/v1/chat/completions");
    assert.equal(request.headers.authorization, "Bearer test-key");
    request.on("data", (chunk) => {
      requestBody += chunk.toString();
    });
    request.on("end", () => {
      response.setHeader("content-type", "application/json");
      response.end(JSON.stringify({
        model: "mock-best",
        choices: [{ message: { content: "MOCK_OK" } }]
      }));
    });
  });

  process.env.MOCK_API_KEY = "test-key";
  try {
    const result = await callOpenAICompatible({
      baseUrl,
      apiKeyEnv: "MOCK_API_KEY",
      model: "mock-best",
      temperature: 0.1
    }, "Role: reviewer\nProhibited: secrets");

    assert.equal(result.content, "MOCK_OK");
    assert.equal(result.model, "mock-best");
    const parsed = JSON.parse(requestBody);
    assert.equal(parsed.model, "mock-best");
    assert.match(parsed.messages[1].content, /Prohibited: secrets/);
  } finally {
    delete process.env.MOCK_API_KEY;
    server.close();
  }
});

test("callOpenAICompatible labels missing API key as blocked_auth", async () => {
  await assert.rejects(
    () => callOpenAICompatible({
      baseUrl: "http://127.0.0.1:1/v1",
      apiKeyEnv: "MISSING_KEY_FOR_TEST",
      model: "mock"
    }, "packet"),
    (error) => error.label === "blocked_auth"
  );
});
