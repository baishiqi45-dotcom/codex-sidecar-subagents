import { readFile, stat } from "node:fs/promises";
import path from "node:path";

export const DEFAULT_MAX_EVIDENCE_FILE_BYTES = 6000;

function isInsideCwd(resolvedPath, cwd) {
  const relative = path.relative(cwd, resolvedPath);
  return relative && !relative.startsWith("..") && !path.isAbsolute(relative);
}

function evidenceFileError(message) {
  const error = new Error(message);
  error.exitCode = 2;
  error.label = "invalid_evidence_file";
  return error;
}

export async function readEvidenceFiles(filePaths, options = {}) {
  const cwd = path.resolve(options.cwd || process.cwd());
  const maxBytes = options.maxBytes || DEFAULT_MAX_EVIDENCE_FILE_BYTES;
  const paths = Array.isArray(filePaths) ? filePaths : [];
  const evidenceFiles = [];

  for (const [index, filePath] of paths.entries()) {
    const resolvedPath = path.resolve(cwd, filePath);
    if (!isInsideCwd(resolvedPath, cwd)) {
      throw evidenceFileError(`Evidence file must be inside the current working directory: ${filePath}`);
    }

    let fileStat;
    try {
      fileStat = await stat(resolvedPath);
    } catch {
      throw evidenceFileError(`Evidence file not found: ${filePath}`);
    }

    if (!fileStat.isFile()) {
      throw evidenceFileError(`Evidence path is not a file: ${filePath}`);
    }

    const buffer = await readFile(resolvedPath);
    if (buffer.includes(0)) {
      throw evidenceFileError(`Evidence file appears to be binary and was not included: ${filePath}`);
    }

    const truncated = buffer.length > maxBytes;
    const content = buffer.subarray(0, maxBytes).toString("utf8");
    const relativePath = path.relative(cwd, resolvedPath);

    evidenceFiles.push({
      id: `FILE-${String(index + 1).padStart(3, "0")}`,
      path: relativePath,
      bytes: buffer.length,
      truncated,
      maxBytes,
      content
    });
  }

  return evidenceFiles;
}
