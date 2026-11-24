import { money, type RuleVersion } from "./types.ts";
export function gratuityProvision(wages: number, rules: RuleVersion) {
  return money((wages * rules.gratuity.days) / rules.gratuity.divisor / 12);
}
export function gratuityBenefit(
  wages: number,
  serviceYears: number,
  rules: RuleVersion,
  statutoryException = false,
) {
  if (wages < 0 || serviceYears < 0) throw new Error("Invalid gratuity inputs.");
  if (!statutoryException && serviceYears < rules.gratuity.minimumYears) return 0;
  return money(
    Math.min(
      rules.gratuity.ceiling,
      (wages * rules.gratuity.days * serviceYears) / rules.gratuity.divisor,
    ),
  );
}
