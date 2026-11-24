import type { RuleVersion } from "./types.ts";
export function professionalTax(
  state: string | undefined,
  gross: number,
  date: string,
  rules: RuleVersion,
): number | undefined {
  const slabs = state ? rules.professionalTax[state] : undefined;
  if (!slabs) return undefined; // Missing is never the same as a verified zero-tax state.
  const slab = slabs.find((s) => s.upTo === null || gross <= s.upTo);
  return date.slice(5, 7) === "02" ? (slab?.february ?? slab?.monthly) : slab?.monthly;
}
