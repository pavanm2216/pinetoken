import { strict as assert } from "node:assert";
import { mkdtemp, readFile, writeFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";
const temp = await mkdtemp(join(tmpdir(), "salary-engine-"));
let count = 0;
function test(name, fn) {
  fn();
  count++;
  console.log(`PASS ${name}`);
}
try {
  for (const file of await readdir("src/lib/salary")) {
    if (!file.endsWith(".ts") || file === "salary-structure.service.ts") continue;
    const source = await readFile(resolve("src/lib/salary", file), "utf8");
    const js = ts
      .transpileModule(source, {
        compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
      })
      .outputText.replace(/(from\s+["']\.\/[^"']+)\.ts(["'])/g, "$1.mjs$2");
    await writeFile(join(temp, file.replace(/\.ts$/, ".mjs")), js);
  }
  const load = (name) => import(pathToFileURL(join(temp, `${name}.mjs`)).href);
  const { calculateSalary } = await load("ctc-calculator.service");
  const { DRAFT_RULES, selectRules } = await load("statutory-config");
  const { calculateWages } = await load("wage-compliance.service");
  const { calculatePF } = await load("pf-calculator.service");
  const { calculateESI } = await load("esi-calculator.service");
  const { gratuityBenefit } = await load("gratuity-calculator.service");
  const { calculateIncomeTax, financialYear } = await load("income-tax.service");
  const { salaryToPayroll, prorateSalary } = await load("payroll-adapter");
  // Synthetic fixtures exercise mechanics, never constitute production notifications.
  const tax = {
    financialYear: "2026-27",
    regime: "new",
    standardDeduction: 75000,
    slabs: [
      { upTo: 400000, rate: 0 },
      { upTo: 800000, rate: 0.05 },
      { upTo: 1200000, rate: 0.1 },
      { upTo: null, rate: 0.2 },
    ],
    rebateIncomeLimit: 1200000,
    rebateMaximum: 60000,
    marginalRebate: true,
    cess: 0.04,
    surcharge: [{ above: 5000000, rate: 0.1 }],
    max80C: 150000,
  };
  const rules = structuredClone(DRAFT_RULES);
  Object.assign(rules, {
    id: "synthetic-test",
    verified: true,
    effectiveFrom: "2026-04-01",
    effectiveTo: "2027-03-31",
    tax: [
      tax,
      {
        ...tax,
        regime: "old",
        standardDeduction: 50000,
        rebateIncomeLimit: 500000,
        rebateMaximum: 12500,
        marginalRebate: false,
      },
    ],
    minimumWages: [
      {
        state: "Telangana",
        category: "staff",
        industry: "IT",
        skill: "skilled",
        zone: "I",
        monthly: 5000,
        reference: "synthetic test",
      },
    ],
  });
  rules.professionalTax.Karnataka = [
    { upTo: 24999.99, monthly: 0 },
    { upTo: null, monthly: 200, february: 300 },
  ];
  const base = {
    annualCTC: 600000,
    effectiveDate: "2026-11-05",
    state: "Telangana",
    category: "staff",
    industry: "IT",
    skill: "skilled",
    zone: "I",
    pfCoverage: "covered",
    existingPFMember: true,
    epsEligible: true,
    taxRegime: "new",
    rules,
  };
  for (const ctc of [
    100000, 240000, 300000, 500000, 600000, 800000, 1000000, 1200000, 1500000, 2000000, 2500000,
    5000000, 10000000, 0.01, 123456.78,
  ])
    test(`CTC ${ctc} balances annually and monthly`, () => {
      const r = calculateSalary({ ...base, annualCTC: ctc });
      const rows = r.components.filter((c) => c.type !== "total");
      assert.ok(Math.abs(rows.reduce((s, c) => s + c.annual, 0) - ctc) < 0.01);
      assert.ok(Math.abs(rows.reduce((s, c) => s + c.monthly, 0) - ctc / 12) < 0.001);
      rows.forEach((c) => assert.ok(Math.abs(c.annual - c.monthly * 12) < 0.001));
      assert.ok(r.components.every((c) => c.annual >= 0));
    });
  test("complete synthetic configuration allows approval", () =>
    assert.equal(calculateSalary(base).approvable, true));
  test("server save recalculation preserves generated contribution totals", () => {
    for (const annualCTC of [100000, 240000, 300000, 500000, 600000, 10000000]) {
      const r = calculateSalary({ ...base, annualCTC });
      const saved = calculateSalary(
        { ...base, annualCTC },
        r.components.filter((c) => c.type !== "total"),
      );
      assert.equal(saved.approvable, true, `${annualCTC}: ${saved.errors.join("; ")}`);
      assert.equal(saved.components.find((c) => c.type === "total").annual, annualCTC);
    }
  });
  test("unverified historical rules block approval", () =>
    assert.equal(calculateSalary({ ...base, rules: undefined }).approvable, false));
  test("invalid numbers and percentages rejected", () => {
    for (const ctc of [NaN, Infinity, -1, 0])
      assert.throws(() => calculateSalary({ ...base, annualCTC: ctc }));
    assert.throws(() => calculateSalary({ ...base, basicPct: 1.1 }));
  });
  test("wage add-back includes configured employer benefits", () => {
    const w = calculateWages(4000, 6000, 480, 0, rules);
    assert.equal(w.addBack, 1240);
    assert.equal(w.statutoryWages, 5240);
  });
  test("existing PF continues above ceiling; EPS allocation sums once", () => {
    const pf = calculatePF(50000, base, rules);
    assert.equal(pf.employer, 1800);
    assert.equal(pf.eps + pf.epf, pf.employer);
    assert.equal(calculatePF(50000, { ...base, higherPF: true }, rules).employer, 6000);
  });
  test("new above-ceiling entrant and excluded coverage", () => {
    assert.equal(calculatePF(50000, { pfCoverage: "new_member" }, rules).base, 0);
    assert.equal(calculatePF(10000, { policy: "pf_exempt" }, rules).base, 0);
  });
  test("ESI eligibility, continuation and low daily-wage exemption", () => {
    assert.equal(calculateESI(21000, {}, rules).eligible, true);
    assert.equal(calculateESI(21001, {}, rules).eligible, false);
    assert.equal(calculateESI(25000, { esiContinuation: true }, rules).eligible, true);
    assert.equal(calculateESI(5000, {}, rules).employee, 0);
  });
  test("different PT states and February schedule", () => {
    assert.equal(
      calculateSalary({ ...base, state: "Karnataka", effectiveDate: "2027-02-01" }).ptMonthly,
      300,
    );
    assert.equal(calculateSalary(base).ptMonthly, 200);
    assert.ok(
      calculateSalary({ ...base, state: "Unknown" }).errors.some((e) =>
        e.includes("Professional Tax"),
      ),
    );
  });
  test("minimum wage blocks low CTC, missing dimensions block approval", () => {
    assert.equal(calculateSalary({ ...base, annualCTC: 10000 }).approvable, false);
    assert.equal(calculateSalary({ ...base, zone: "missing" }).approvable, false);
  });
  test("gratuity eligibility and exception", () => {
    assert.equal(gratuityBenefit(26000, 4, rules), 0);
    assert.equal(gratuityBenefit(26000, 5, rules), 75000);
    assert.equal(gratuityBenefit(26000, 1, rules, true), 15000);
  });
  test("financial year rollover", () => {
    assert.equal(financialYear("2026-03-31"), "2025-26");
    assert.equal(financialYear("2026-04-01"), "2026-27");
  });
  test("old/new deductions and rebate differ", () => {
    assert.equal(calculateIncomeTax(1275000, tax).annual, 0);
    assert.ok(
      calculateIncomeTax(2000000, { ...tax, regime: "old" }, { section80C: 150000 }).annual <
        calculateIncomeTax(2000000, { ...tax, regime: "old" }).annual,
    );
    assert.equal(
      calculateIncomeTax(2000000, tax, { section80C: 150000 }).annual,
      calculateIncomeTax(2000000, tax).annual,
    );
  });
  test("manual changes recalculate deductions and reject CTC mismatch", () => {
    const r = calculateSalary(base);
    const rows = structuredClone(r.components.filter((c) => c.type !== "total"));
    rows.find((c) => c.code === "basic").annual += 12000;
    rows.find((c) => c.code === "basic").monthly += 1000;
    const edited = calculateSalary(base, rows);
    assert.equal(edited.approvable, false);
    assert.ok(edited.errors.some((e) => e.includes("CTC mismatch")));
  });
  test("manual duplicate and negative components rejected", () => {
    const rows = structuredClone(calculateSalary(base).components);
    rows[1].label = rows[0].label;
    rows[1].annual = -1;
    rows[1].monthly = -1 / 12;
    assert.ok(calculateSalary(base, rows).errors.some((e) => e.includes("duplicate")));
  });
  test("salary snapshot survives recalculation and payroll excludes employer benefits", () => {
    const r = calculateSalary(base);
    const serialized = JSON.stringify(r);
    const payroll = salaryToPayroll(r);
    assert.equal(payroll.find((c) => c.label === "Total").monthly, r.netMonthly);
    assert.equal(payroll.filter((c) => /Employee PF/.test(c.label)).length, 1);
    assert.ok(!payroll.some((c) => /Employer/.test(c.label)));
    assert.equal(prorateSalary(r, 15, 30).net, Math.round(r.netMonthly * 50) / 100);
    calculateSalary({ ...base, annualCTC: 900000 });
    assert.equal(JSON.stringify(r), serialized);
  });
  test("dated revisions/configuration selection rejects overlap", () => {
    assert.equal(selectRules([rules], "2026-11-05").id, rules.id);
    assert.equal(selectRules([rules], "2028-01-01"), undefined);
    assert.throws(() => selectRules([rules, { ...rules, id: "overlap" }], "2026-11-05"));
  });
  console.log(`${count} salary-engine checks passed.`);
} finally {
  await rm(temp, { recursive: true, force: true });
}
