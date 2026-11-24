import { strict as assert } from "node:assert";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";

const temp = await mkdtemp(join(tmpdir(), "attendance-date-"));
const originalTimezone = process.env.TZ;
try {
  const source = await readFile(resolve("src/lib/attendance-date.ts"), "utf8");
  const js = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  }).outputText;
  const modulePath = join(temp, "attendance-date.mjs");
  await writeFile(modulePath, js);
  const { getLocalDateKey } = await import(pathToFileURL(modulePath).href);

  process.env.TZ = "Asia/Kolkata";
  assert.equal(getLocalDateKey(new Date("2025-03-08T20:30:00Z")), "2025-03-09");
  console.log("PASS attendance date follows local date ahead of UTC");

  process.env.TZ = "America/Los_Angeles";
  assert.equal(getLocalDateKey(new Date("2025-03-09T01:00:00Z")), "2025-03-08");
  console.log("PASS attendance date follows local date behind UTC");
} finally {
  if (originalTimezone === undefined) delete process.env.TZ;
  else process.env.TZ = originalTimezone;
  await rm(temp, { recursive: true, force: true });
}
