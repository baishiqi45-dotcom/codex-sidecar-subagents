import { spawn, spawnSync } from "node:child_process";

export function commandExists(command) {
  const result = spawnSync("command", ["-v", command], {
    shell: true,
    encoding: "utf8"
  });
  return result.status === 0;
}

export async function callCommandProvider(provider, packet) {
  const [command, ...args] = provider.command;

  return await new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      stdio: ["pipe", "pipe", "pipe"],
      env: process.env
    });

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    child.on("error", (error) => {
      error.label = error.code === "ENOENT" ? "blocked_route" : "blocked_route";
      reject(error);
    });
    child.on("close", (code) => {
      if (code !== 0) {
        const error = new Error(stderr.trim() || `Command provider exited with code ${code}`);
        error.label = "blocked_route";
        error.exitCode = code || 1;
        reject(error);
        return;
      }
      if (!stdout.trim()) {
        const error = new Error("Command provider returned no stdout content");
        error.label = "blocked_empty";
        reject(error);
        return;
      }
      resolve({
        content: stdout.trim(),
        model: provider.command.join(" "),
        providerType: "command"
      });
    });

    child.stdin.end(packet);
  });
}
