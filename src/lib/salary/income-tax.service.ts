import { money, type TaxRules } from "./types.ts";
export function financialYear(date: string) {
  const year = Number(date.slice(0, 4)) - (Number(date.slice(5, 7)) < 4 ? 1 : 0);
  return `${year}-${String(year + 1).slice(-2)}`;
}
export function calculateIncomeTax(
  grossAnnual: number,
  rules: TaxRules,
  deductions: { hra?: number; section80C?: number; other?: number; professionalTax?: number } = {},
) {
  const allowed =
    rules.regime === "old"
      ? Math.max(0, deductions.hra ?? 0) +
        Math.min(rules.max80C, Math.max(0, deductions.section80C ?? 0)) +
        Math.max(0, deductions.other ?? 0) +
        Math.max(0, deductions.professionalTax ?? 0)
      : 0;
  const taxable = Math.max(0, grossAnnual - rules.standardDeduction - allowed);
  function slabTax(income: number) {
    let result = 0,
      previous = 0;
    for (const s of rules.slabs) {
      const top = s.upTo ?? Infinity;
      result += Math.max(0, Math.min(income, top) - previous) * s.rate;
      previous = top;
    }
    return result;
  }
  let tax = slabTax(taxable);
  if (taxable <= rules.rebateIncomeLimit) tax -= Math.min(tax, rules.rebateMaximum);
  else if (rules.marginalRebate) tax = Math.min(tax, taxable - rules.rebateIncomeLimit);
  const surcharge = [...rules.surcharge]
    .sort((a, b) => b.above - a.above)
    .find((s) => taxable > s.above);
  let withSurcharge = tax * (1 + (surcharge?.rate ?? 0));
  if (surcharge) {
    const previousRate =
      [...rules.surcharge]
        .filter((s) => s.above < surcharge.above)
        .sort((a, b) => b.above - a.above)[0]?.rate ?? 0;
    withSurcharge = Math.min(
      withSurcharge,
      slabTax(surcharge.above) * (1 + previousRate) + taxable - surcharge.above,
    );
  }
  return {
    taxable: money(taxable),
    annual: money(withSurcharge * (1 + rules.cess)),
    monthly: money((withSurcharge * (1 + rules.cess)) / 12),
  };
}
