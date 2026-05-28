import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");

const forbidden = [
  /\/Users\/qibaishi/i,
  /AI_KNOWLEDGE_BASE_NON_RUNTIME/i,
  /AI_PROJECT_WORKSPACE/i,
  /Desktop\/mess/i,
  /99ai/i,
  /aipro/i,
  /vip\.aipro/i,
  /CLAUDE_SIDECAR_BASE_URL/i,
  /DS_API_KEY\s*=/i,
  /DEEPSEEK_API_KEY\s*=[^.\n]+/i,
  /MOONSHOT_API_KEY\s*=[^.\n]+/i,
  /OPENAI_API_KEY\s*=[^.\n]+/i,
  /ANTHROPIC_API_KEY\s*=[^.\n]+/i
];

const allowedFiles = new Set([
  ".env.example",
  "scripts/check-no-private-paths.mjs"
]);

const skippedExtensions = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".gif",
  ".ico"
]);

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (entry.name === "node_modules" || entry.name === ".git") continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...await walk(fullPath));
    } else {
      files.push(fullPath);
    }
  }
  return files;
}

let failed = false;
for (const file of await walk(root)) {
  const rel = path.relative(root, file);
  if (allowedFiles.has(rel)) continue;
  if (skippedExtensions.has(path.extname(rel).toLowerCase())) continue;

  const text = await readFile(file, "utf8").catch(() => "");
  for (const pattern of forbidden) {
    if (pattern.test(text)) {
      console.error(`Forbidden public-release pattern ${pattern} in ${rel}`);
      failed = true;
    }
  }
}

if (failed) {
  process.exitCode = 1;
} else {
  console.log("No private path or secret-shaped pattern found.");
}
