import { money, type RuleVersion, type SalaryInput } from "./types.ts";
export function calculatePF(wages: number, input: SalaryInput, rules: RuleVersion) {
  const excluded =
    input.policy === "pf_exempt" ||
    input.policy === "no_statutory" ||
    input.pfCoverage === "not_covered";
  const covered =
    !excluded &&
    (input.existingPFMember || input.pfCoverage !== "new_member" || wages <= rules.pf.ceiling);
  const base = covered ? (input.higherPF ? wages : Math.min(wages, rules.pf.ceiling)) : 0;
  const employer = money(base * rules.pf.employerRate);
  const eps =
    input.epsEligible === true && covered
      ? Math.min(employer, money(Math.min(wages, rules.pf.epsCeiling) * rules.pf.epsRate))
      : 0;
  return {
    base,
    employer,
    employee: money(base * rules.pf.employeeRate),
    eps,
    epf: money(employer - eps),
  };
}
