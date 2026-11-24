import type { RuleVersion } from "./types.ts";

// Historical reference values ONLY. Never activate this fixture without checking
// notifications for the employee's effective date and establishment coverage.
export const DRAFT_RULES: RuleVersion = {
  id: "historical-reference-draft-v1",
  effectiveFrom: "2025-11-21",
  verified: false,
  references: [
    "https://www.epfindia.gov.in/site_docs/PDFs/MiscPDFs/ContributionRate.pdf",
    "https://www.pib.gov.in/newsite/PrintRelease.aspx?lang=2&reg=48&relid=190452",
    "https://ptax.tgct.gov.in/tgportal/AllActs/APPT/APPTSchedule.aspx",
    "https://www.labour.gov.in/static/uploads/2026/01/de4758d5bfeffc456d7de97a801891b0.pdf",
  ],
  pf: {
    employerRate: 0.12,
    employeeRate: 0.12,
    ceiling: 15000,
    epsRate: 0.0833,
    epsCeiling: 15000,
  },
  esi: { employerRate: 0.0325, employeeRate: 0.0075, ceiling: 21000, employeeDailyExemption: 176 },
  gratuity: { days: 15, divisor: 26, minimumYears: 5, ceiling: 2000000 },
  wages: {
    exclusionLimit: 0.5,
    includeEmployerPF: true,
    includeEmployerESI: false,
    excludedEarningCodes: ["hra", "conveyance"],
  },
  professionalTax: {
    Telangana: [
      { upTo: 15000, monthly: 0 },
      { upTo: 20000, monthly: 150 },
      { upTo: null, monthly: 200 },
    ],
  },
  minimumWages: [],
  tax: [],
};

export function selectRules(versions: RuleVersion[], date: string): RuleVersion | undefined {
  const matches = versions.filter(
    (v) => v.verified && v.effectiveFrom <= date && (!v.effectiveTo || v.effectiveTo >= date),
  );
  if (matches.length > 1)
    throw new Error(
      "Overlapping statutory rule versions; resolve effective dates before approval.",
    );
  return matches[0];
}

export function validateRules(r: RuleVersion): string[] {
  const errors: string[] = [];
  if (!r || typeof r !== "object") return ["A statutory configuration object is required."];
  if (!r.id || !/^\d{4}-\d{2}-\d{2}$/.test(r.effectiveFrom) || !r.references?.length)
    errors.push("Rule ID, effective date and notification references are required.");
  if (r.effectiveTo && r.effectiveTo < r.effectiveFrom)
    errors.push("Invalid rule effective date range.");
  for (const rate of [
    r.pf?.employerRate,
    r.pf?.employeeRate,
    r.pf?.epsRate,
    r.esi?.employerRate,
    r.esi?.employeeRate,
    r.wages?.exclusionLimit,
  ]) {
    if (!Number.isFinite(rate) || rate < 0 || rate > 1)
      errors.push("Statutory rates must be between zero and one.");
  }
  for (const value of [
    r.pf?.ceiling,
    r.pf?.epsCeiling,
    r.esi?.ceiling,
    r.gratuity?.divisor,
    r.gratuity?.days,
  ]) {
    if (!Number.isFinite(value) || value <= 0)
      errors.push("Statutory ceilings and gratuity factors must be positive.");
  }
  for (const slabs of Object.values(r.professionalTax ?? {})) {
    if (
      !slabs.length ||
      slabs.at(-1)?.upTo !== null ||
      slabs.some(
        (s, i) =>
          s.monthly < 0 ||
          (i > 0 &&
            (slabs[i - 1].upTo === null || (s.upTo !== null && s.upTo <= slabs[i - 1].upTo!))),
      )
    )
      errors.push("Professional Tax slabs must be ordered and end with an open slab.");
  }
  if (!Array.isArray(r.minimumWages) || !Array.isArray(r.tax))
    errors.push("Minimum wage and income-tax configurations must be arrays.");
  for (const w of r.minimumWages ?? [])
    if (
      ![w.state, w.category, w.industry, w.skill, w.zone, w.reference].every(
        (v) => typeof v === "string" && v.trim(),
      ) ||
      !Number.isFinite(w.monthly) ||
      w.monthly <= 0
    )
      errors.push(
        "Minimum-wage rules require all location/industry dimensions, a positive wage and notification reference.",
      );
  const taxKeys = new Set<string>();
  for (const t of r.tax ?? []) {
    const key = `${t.financialYear}/${t.regime}`;
    if (taxKeys.has(key)) errors.push("Duplicate financial year and tax regime.");
    taxKeys.add(key);
    if (
      !/^\d{4}-\d{2}$/.test(t.financialYear) ||
      !["old", "new"].includes(t.regime) ||
      !Array.isArray(t.slabs) ||
      !t.slabs.length ||
      t.slabs.at(-1)?.upTo !== null
    )
      errors.push(
        "Tax rules require financial year, regime and ordered slabs ending with an open slab.",
      );
    for (const [i, s] of (t.slabs ?? []).entries())
      if (
        !Number.isFinite(s.rate) ||
        s.rate < 0 ||
        s.rate > 1 ||
        (s.upTo !== null && (!Number.isFinite(s.upTo) || s.upTo < 0)) ||
        (i > 0 &&
          (t.slabs[i - 1].upTo === null || (s.upTo !== null && s.upTo <= t.slabs[i - 1].upTo!)))
      )
        errors.push("Invalid income-tax slab.");
    for (const value of [
      t.standardDeduction,
      t.rebateIncomeLimit,
      t.rebateMaximum,
      t.max80C,
      t.cess,
    ])
      if (!Number.isFinite(value) || value < 0)
        errors.push("Invalid tax deduction, rebate or cess.");
    if (
      !Array.isArray(t.surcharge) ||
      t.surcharge.some(
        (s) =>
          !Number.isFinite(s.above) ||
          s.above < 0 ||
          !Number.isFinite(s.rate) ||
          s.rate < 0 ||
          s.rate > 1,
      )
    )
      errors.push("Invalid surcharge configuration.");
  }
  return errors;
}
