import { money, type RuleVersion, type SalaryInput } from "./types.ts";
export function calculateESI(
  gross: number,
  input: SalaryInput,
  rules: RuleVersion,
  eligibilityWages = gross,
) {
  const eligible =
    input.policy !== "esi_exempt" &&
    input.policy !== "no_statutory" &&
    (input.esiContinuation === true || eligibilityWages <= rules.esi.ceiling);
  return {
    eligible,
    employer: eligible ? money(gross * rules.esi.employerRate) : 0,
    employee:
      eligible && gross / 30 > rules.esi.employeeDailyExemption
        ? money(gross * rules.esi.employeeRate)
        : 0,
  };
}
