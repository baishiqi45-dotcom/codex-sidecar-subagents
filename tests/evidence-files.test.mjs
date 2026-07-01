import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { readEvidenceFiles } from "../src/evidence-files.mjs";

test("readEvidenceFiles returns stable capped excerpts for files inside cwd", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "sidecar-evidence-"));
  await mkdir(path.join(dir, "src"));
  await writeFile(path.join(dir, "src", "sample.txt"), "line one\nline two\n");

  const files = await readEvidenceFiles(["src/sample.txt"], { cwd: dir, maxBytes: 100 });

  assert.equal(files.length, 1);
  assert.equal(files[0].id, "FILE-001");
  assert.equal(files[0].path, "src/sample.txt");
  assert.equal(files[0].content, "line one\nline two\n");
  assert.equal(files[0].truncated, false);
});

test("readEvidenceFiles marks truncation explicitly", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "sidecar-evidence-"));
  await writeFile(path.join(dir, "long.txt"), "abcdef");

  const files = await readEvidenceFiles(["long.txt"], { cwd: dir, maxBytes: 3 });

  assert.equal(files[0].content, "abc");
  assert.equal(files[0].truncated, true);
  assert.equal(files[0].bytes, 6);
  assert.equal(files[0].maxBytes, 3);
});

test("readEvidenceFiles rejects outside-cwd, directories, and binary files", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "sidecar-evidence-"));
  const outside = await mkdtemp(path.join(os.tmpdir(), "sidecar-outside-"));
  await writeFile(path.join(outside, "secret.txt"), "do not leak");
  await mkdir(path.join(dir, "nested"));
  await writeFile(path.join(dir, "binary.bin"), Buffer.from([1, 0, 2]));

  await assert.rejects(
    () => readEvidenceFiles([path.join(outside, "secret.txt")], { cwd: dir }),
    /inside the current working directory/
  );
  await assert.rejects(
    () => readEvidenceFiles(["nested"], { cwd: dir }),
    /not a file/
  );
  await assert.rejects(
    () => readEvidenceFiles(["binary.bin"], { cwd: dir }),
    /binary/
  );
});
