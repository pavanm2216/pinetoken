import type { RuleVersion } from "./types.ts";
export function calculateWages(
  included: number,
  excluded: number,
  employerPF: number,
  employerESI: number,
  rules: RuleVersion,
) {
  const benefits =
    (rules.wages.includeEmployerPF ? employerPF : 0) +
    (rules.wages.includeEmployerESI ? employerESI : 0);
  const remuneration = included + excluded + benefits;
  const addBack = Math.max(0, excluded + benefits - remuneration * rules.wages.exclusionLimit);
  return {
    included,
    excluded: excluded + benefits,
    remuneration,
    addBack,
    statutoryWages: included + addBack,
  };
}
