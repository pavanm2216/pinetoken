import { DRAFT_RULES, validateRules } from "./statutory-config.ts";
import { money, type SalaryInput, type SalaryBreakup, type SalaryComponent } from "./types.ts";
import { calculateWages } from "./wage-compliance.service.ts";
import { calculatePF } from "./pf-calculator.service.ts";
import { calculateESI } from "./esi-calculator.service.ts";
import { gratuityProvision } from "./gratuity-calculator.service.ts";
import { professionalTax } from "./professional-tax.service.ts";
import { minimumWage } from "./minimum-wage.service.ts";
import { calculateIncomeTax, financialYear } from "./income-tax.service.ts";

export function calculateSalary(input: SalaryInput, manual?: SalaryComponent[]): SalaryBreakup {
  if (
    !Number.isFinite(input.annualCTC) ||
    input.annualCTC < 0.01 ||
    input.annualCTC > Number.MAX_SAFE_INTEGER / 100
  )
    throw new Error("CTC must be positive and within the supported currency range.");
  const rules = input.rules ?? DRAFT_RULES;
  const errors = validateRules(rules),
    warnings: string[] = [];
  if (errors.length) throw new Error(errors.join(" "));
  const date = input.effectiveDate ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)))
    errors.push("A valid salary effective date is required.");
  if (!rules.verified)
    errors.push("Statutory configuration is an unverified draft; approval is blocked.");
  if (date < rules.effectiveFrom || (rules.effectiveTo && date > rules.effectiveTo))
    errors.push("No statutory configuration covers this effective date.");
  const basicPct = input.basicPct ?? 0.4,
    hraPct = input.hraPct ?? 0.5,
    daPct = input.daPct ?? 0,
    conveyancePct = input.conveyancePct ?? 0.05;
  for (const n of [basicPct, hraPct, daPct, conveyancePct])
    if (!Number.isFinite(n) || n < 0 || n > 1)
      throw new Error("Salary percentages must be between 0 and 100.");
  if (
    [input.basicFixed, input.otherEmployerBenefits].some(
      (n) => n !== undefined && (!Number.isFinite(n) || n < 0),
    )
  )
    throw new Error("Fixed amounts must be finite and non-negative.");
  for (const value of [
    input.annualRent,
    input.taxDeductions80C,
    input.otherTaxDeductions,
    input.specialRateIncome,
  ])
    if (value !== undefined && (!Number.isFinite(value) || value < 0))
      throw new Error("Tax inputs must be finite and non-negative.");
  if (manual?.some((c) => !Number.isFinite(c.monthly) || !Number.isFinite(c.annual)))
    throw new Error("Manual salary amounts must be finite.");
  if (
    (input.policy === "pf_exempt" ||
      input.policy === "no_statutory" ||
      input.policy === "esi_exempt" ||
      input.pfCoverage === "not_covered") &&
    !input.exemptionReason?.trim()
  )
    errors.push("Record a legally valid coverage/exemption reason.");
  if (
    input.existingPFMember &&
    (input.policy === "pf_exempt" ||
      input.policy === "no_statutory" ||
      input.pfCoverage === "not_covered")
  )
    errors.push(
      "Existing EPF membership conflicts with excluded coverage; statutory review is required.",
    );
  if (!input.pfCoverage && input.policy !== "pf_exempt" && input.policy !== "no_statutory")
    errors.push("Confirm EPF coverage and existing membership.");
  if (
    input.epsEligible === undefined &&
    input.policy !== "pf_exempt" &&
    input.policy !== "no_statutory"
  )
    errors.push("Confirm EPS eligibility separately from EPF membership.");
  const annualCTC = money(input.annualCTC),
    budget = annualCTC / 12;
  const manualEarnings = manual?.filter((c) => c.type === "earning");
  const earning = (code: string, fallback: number) =>
    manualEarnings
      ? manualEarnings.filter((c) => c.code === code).reduce((s, c) => s + c.monthly, 0)
      : fallback;
  function evaluate(gross: number, esiEnabled: boolean) {
    const basic = earning("basic", input.basicFixed ?? gross * basicPct);
    const da = earning("da", basic * daPct);
    // Ordinary special/custom remuneration is wages unless a notified exclusion
    // is explicitly configured. Basic is never forced to a fixed wage ratio.
    const excludedCodes = new Set(rules.wages.excludedEarningCodes ?? ["hra", "conveyance"]);
    const provisional = manualEarnings ?? [
      { code: "basic", monthly: basic },
      { code: "da", monthly: da },
      { code: "hra", monthly: basic * hraPct },
      { code: "conveyance", monthly: gross * conveyancePct },
      { code: "special", monthly: gross - basic - da - basic * hraPct - gross * conveyancePct },
    ];
    const excluded = provisional
      .filter((c) => excludedCodes.has(c.code ?? ""))
      .reduce((s, c) => s + c.monthly, 0);
    const included = Math.max(0, gross - excluded);
    let pf = calculatePF(included, input, rules);
    let wage = calculateWages(included, excluded, pf.employer, 0, rules);
    for (let i = 0; i < 100; i++) {
      const next = calculatePF(wage.statutoryWages, input, rules);
      const nextWage = calculateWages(
        included,
        excluded,
        next.employer,
        esiEnabled ? gross * rules.esi.employerRate : 0,
        rules,
      );
      pf = next;
      if (Math.abs(nextWage.statutoryWages - wage.statutoryWages) < 0.000001) {
        wage = nextWage;
        break;
      }
      wage = nextWage;
    }
    const esi = calculateESI(
      gross,
      { ...input, policy: esiEnabled ? input.policy : "esi_exempt" },
      rules,
    );
    const gratuity =
      input.gratuityIncluded === false || input.policy === "no_statutory"
        ? 0
        : gratuityProvision(wage.statutoryWages, rules);
    const other = input.otherEmployerBenefits ?? 0;
    return {
      basic,
      da,
      wage,
      pf,
      esi,
      gratuity,
      other,
      total: gross + pf.employer + esi.employer + gratuity + other,
    };
  }
  function solve(esiEnabled: boolean) {
    let lo = 0,
      hi = budget;
    for (let i = 0; i < 100; i++) {
      const mid = (lo + hi) / 2;
      if (evaluate(mid, esiEnabled).total > budget) hi = mid;
      else lo = mid;
    }
    return lo;
  }
  const withoutESI = solve(false);
  const esiEnabled =
    input.policy !== "esi_exempt" &&
    input.policy !== "no_statutory" &&
    (input.esiContinuation === true || withoutESI <= rules.esi.ceiling);
  const gross = manualEarnings
    ? manualEarnings.reduce((s, c) => s + c.annual, 0) / 12
    : solve(esiEnabled);
  const calc = evaluate(gross, esiEnabled);
  const hra = gross >= 0 ? calc.basic * hraPct : 0,
    conveyance = gross * conveyancePct;
  const component = (
    code: string,
    label: string,
    annual: number,
    type: SalaryComponent["type"],
    editable = false,
  ): SalaryComponent => ({
    code,
    label,
    annual: money(annual),
    monthly: money(annual) / 12,
    type,
    editable,
    protected: !editable || code === "basic" || code === "da" || code === "special",
  });
  const components: SalaryComponent[] = manualEarnings
    ? manualEarnings.map((c) => ({ ...c }))
    : [
        component("basic", "Basic Salary", calc.basic * 12, "earning", true),
        component("da", "Dearness Allowance", calc.da * 12, "earning", true),
        component("hra", "House Rent Allowance (HRA)", hra * 12, "earning", true),
        component("conveyance", "Conveyance Allowance", conveyance * 12, "earning", true),
        component("special", "Special Allowance", 0, "earning", true),
      ];
  components.push(
    component(
      "employer_pf",
      "Employer Provident Fund (EPF)",
      calc.pf.employer * 12,
      "employer_contribution",
    ),
    component("employer_esi", "Employer ESI", calc.esi.employer * 12, "employer_contribution"),
    component("gratuity", "Gratuity Provision", calc.gratuity * 12, "employer_contribution"),
    component("benefits", "Other Employer Benefits", calc.other * 12, "employer_contribution"),
  );
  if (!manualEarnings) {
    const special = components.find((c) => c.code === "special")!;
    special.annual = money(annualCTC - components.reduce((s, c) => s + c.annual, 0));
    special.monthly = special.annual / 12;
  }
  const totalAnnual = money(components.reduce((s, c) => s + c.annual, 0));
  const grossMonthly =
    components.filter((c) => c.type === "earning").reduce((s, c) => s + c.annual, 0) / 12;
  if (Math.abs(totalAnnual - annualCTC) > 0.005)
    errors.push("CTC mismatch: earnings and employer benefits must equal the entered annual CTC.");
  const labels = new Set<string>(),
    codes = new Set<string>();
  for (const c of components) {
    if (
      !c.label.trim() ||
      labels.has(c.label.trim().toLowerCase()) ||
      (c.code && codes.has(c.code))
    )
      errors.push("Missing or duplicate salary component.");
    labels.add(c.label.trim().toLowerCase());
    if (c.code) codes.add(c.code);
    if (![c.monthly, c.annual].every(Number.isFinite) || c.monthly < 0 || c.annual < 0)
      errors.push("Negative or invalid salary component; policy allocations exceed available CTC.");
    if (Math.abs(c.monthly * 12 - c.annual) > 0.01)
      errors.push("Monthly and annual component values do not agree.");
  }
  if (
    manual &&
    manual.some(
      (c) =>
        c.type === "employer_contribution" &&
        Math.abs(c.annual - (components.find((x) => x.code === c.code)?.annual ?? -1)) > 0.01,
    )
  )
    errors.push(
      "Manual contributions differ from statutory calculations; review recalculated amounts.",
    );
  if (calc.total > budget + 0.01) errors.push("Employer benefits exceed available CTC.");
  const pt = professionalTax(input.state, grossMonthly, date, rules);
  if (pt === undefined)
    errors.push("Missing verified Professional Tax configuration for the selected work state.");
  const min = minimumWage(input, rules);
  if (!min)
    errors.push(
      "Missing minimum-wage notification matching state, industry, category, skill and zone.",
    );
  else if (calc.wage.statutoryWages + 0.005 < min.monthly)
    errors.push("Statutory wages are below the applicable notified minimum wage.");
  const taxRule = rules.tax.find(
    (t) => t.financialYear === financialYear(date) && t.regime === input.taxRegime,
  );
  if (!taxRule)
    errors.push("Select a tax regime with verified rules for the applicable financial year.");
  if (input.specialRateIncome)
    errors.push(
      "Special-rate income requires a separate tax assessment; automatic approval is unavailable.",
    );
  const annualBasicDA = (calc.basic + calc.da) * 12;
  const annualHRA = components.find((c) => c.code === "hra")?.annual ?? 0;
  const hraExemption = Math.max(
    0,
    Math.min(
      annualHRA,
      (input.annualRent ?? 0) - annualBasicDA * 0.1,
      annualBasicDA * (input.metro ? 0.5 : 0.4),
    ),
  );
  const tax = taxRule
    ? calculateIncomeTax(grossMonthly * 12, taxRule, {
        hra: hraExemption,
        section80C: (input.taxDeductions80C ?? 0) + calc.pf.employee * 12,
        other: input.otherTaxDeductions,
        professionalTax:
          pt === undefined
            ? 0
            : Array.from(
                { length: 12 },
                (_, i) =>
                  professionalTax(
                    input.state,
                    grossMonthly,
                    `${date.slice(0, 4)}-${String(i + 1).padStart(2, "0")}-01`,
                    rules,
                  ) ?? 0,
              ).reduce((a, b) => a + b, 0),
      })
    : { monthly: 0 };
  const netMonthly = money(
    grossMonthly - calc.pf.employee - calc.esi.employee - (pt ?? 0) - tax.monthly,
  );
  if (netMonthly < 0) errors.push("Employee deductions exceed gross salary.");
  if (calc.wage.addBack > 0)
    warnings.push(
      `Wage exclusion add-back: ₹${money(calc.wage.addBack)} monthly; Basic need not equal 50%.`,
    );
  if (!taxRule)
    warnings.push("Take-home excludes TDS until a financial-year tax configuration is supplied.");
  if (input.esiContinuation)
    warnings.push("ESI continuation must be confirmed for the applicable contribution period.");
  components.push(component("total", "Total CTC", totalAnnual, "total"));
  const employeeDeductions = [
    component("gross", "Gross Salary", grossMonthly * 12, "earning"),
    component("employee_pf", "Employee PF", calc.pf.employee * 12, "deduction"),
    component("employee_esi", "Employee ESI", calc.esi.employee * 12, "deduction"),
    component(
      "pt",
      `Professional Tax (${input.state ?? "missing state"})`,
      (pt ?? 0) * 12,
      "deduction",
    ),
    component("tds", "Estimated TDS", tax.monthly * 12, "deduction"),
    component("net", "Estimated Net Take-Home", netMonthly * 12, "total"),
  ];
  return {
    annualCTC,
    monthlyCTC: annualCTC / 12,
    components,
    employeeDeductions,
    grossMonthly,
    netMonthly,
    warnings,
    errors: [...new Set(errors)],
    approvable: errors.length === 0,
    epfWages: calc.pf.base,
    esiEligible: calc.esi.eligible,
    ptMonthly: pt ?? 0,
    tdsMonthly: tax.monthly,
    employerEPS: calc.pf.eps,
    employerEPF: calc.pf.epf,
    wageBreakdown: calc.wage,
    ruleVersion: rules.id,
    effectiveDate: date,
  };
}
