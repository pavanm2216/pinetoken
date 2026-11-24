import type { RuleVersion, SalaryInput } from "./types.ts";
export function minimumWage(input: SalaryInput, rules: RuleVersion) {
  return rules.minimumWages.find(
    (w) =>
      w.state === input.state &&
      w.category === input.category &&
      w.industry === input.industry &&
      w.skill === input.skill &&
      w.zone === input.zone &&
      w.reference,
  );
}
