import { strict as assert } from "node:assert";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";

const temp = await mkdtemp(join(tmpdir(), "manual-payroll-"));
try {
  const source = await readFile(resolve("src/lib/manual-payroll.ts"), "utf8");
  const js = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  }).outputText;
  const modulePath = join(temp, "manual-payroll.mjs");
  await writeFile(modulePath, js);
  const { buildManualPayroll } = await import(pathToFileURL(modulePath).href);
  const attendance = {
    total_working_days: "22",
    effective_days: "22",
    present_days: "19",
    late_days: "1",
    half_days: "0",
    paid_leave_days: "1",
    lop_leave_days: "0",
    holiday_days: "1",
    lop_days: "1",
  };

  const payroll = buildManualPayroll(
    [
      { label: "Basic Salary", amount: "30000" },
      { label: "Bonus", amount: "5000" },
    ],
    [{ label: "Tax", amount: "2500" }],
    attendance,
  );
  assert.equal(payroll.gross, 35000);
  assert.equal(payroll.deductions, 2500);
  assert.equal(payroll.net, 32500);
  assert.deepEqual(
    payroll.components.map(({ type }) => type),
    ["earning", "earning", "deduction"],
  );
  assert.equal(payroll.attendance.present_days, 19);
  console.log("PASS manual earnings and deductions produce the payslip totals");

  assert.throws(() => buildManualPayroll([], [], attendance), /Add at least one earning/);
  assert.throws(
    () => buildManualPayroll([{ label: "Salary", amount: "" }], [], attendance),
    /valid non-negative amount/,
  );
  assert.throws(
    () => buildManualPayroll([{ label: "Salary", amount: "-1" }], [], attendance),
    /valid non-negative amount/,
  );
  assert.throws(
    () =>
      buildManualPayroll(
        [{ label: "Salary", amount: "100" }],
        [{ label: "Deduction", amount: "101" }],
        attendance,
      ),
    /cannot exceed total earnings/,
  );
  assert.throws(
    () =>
      buildManualPayroll([{ label: "Salary", amount: "100" }], [], {
        ...attendance,
        present_days: "",
      }),
    /valid non-negative value/,
  );
  console.log("PASS manual payroll rejects missing and invalid amounts");
} finally {
  await rm(temp, { recursive: true, force: true });
}
