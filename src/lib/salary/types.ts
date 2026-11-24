export interface RuleVersion {
  id: string;
  effectiveFrom: string;
  effectiveTo?: string;
  verified: boolean;
  references: string[];
  pf: {
    employerRate: number;
    employeeRate: number;
    ceiling: number;
    epsRate: number;
    epsCeiling: number;
  };
  esi: {
    employerRate: number;
    employeeRate: number;
    ceiling: number;
    employeeDailyExemption: number;
  };
  gratuity: { days: number; divisor: number; minimumYears: number; ceiling: number };
  wages: {
    exclusionLimit: number;
    includeEmployerPF: boolean;
    includeEmployerESI: boolean;
    excludedEarningCodes?: string[];
  };
  professionalTax: Record<string, { upTo: number | null; monthly: number; february?: number }[]>;
  minimumWages: {
    state: string;
    category: string;
    industry: string;
    skill: string;
    zone: string;
    monthly: number;
    reference: string;
  }[];
  tax: TaxRules[];
}
export interface TaxRules {
  financialYear: string;
  regime: "old" | "new";
  standardDeduction: number;
  slabs: { upTo: number | null; rate: number }[];
  rebateIncomeLimit: number;
  rebateMaximum: number;
  marginalRebate: boolean;
  cess: number;
  surcharge: { above: number; rate: number }[];
  max80C: number;
}
export type SalaryPolicy = "standard" | "pf_exempt" | "esi_exempt" | "no_statutory";
export interface SalaryInput {
  annualCTC: number;
  effectiveDate?: string;
  state?: string;
  category?: string;
  industry?: string;
  skill?: string;
  zone?: string;
  policy?: SalaryPolicy;
  exemptionReason?: string;
  basicPct?: number;
  basicFixed?: number;
  hraPct?: number;
  daPct?: number;
  conveyancePct?: number;
  existingPFMember?: boolean;
  pfCoverage?: "covered" | "new_member" | "not_covered";
  higherPF?: boolean;
  epsEligible?: boolean;
  esiContinuation?: boolean;
  gratuityIncluded?: boolean;
  otherEmployerBenefits?: number;
  taxRegime?: "old" | "new";
  taxDeductions80C?: number;
  otherTaxDeductions?: number;
  annualRent?: number;
  metro?: boolean;
  specialRateIncome?: number;
  rules?: RuleVersion;
}
export interface SalaryComponent {
  code?: string;
  label: string;
  monthly: number;
  annual: number;
  type: "earning" | "employer_contribution" | "deduction" | "total";
  editable: boolean;
  protected: boolean;
}
export interface SalaryBreakup {
  annualCTC: number;
  monthlyCTC: number;
  components: SalaryComponent[];
  employeeDeductions: SalaryComponent[];
  grossMonthly: number;
  netMonthly: number;
  warnings: string[];
  errors: string[];
  approvable: boolean;
  epfWages: number;
  esiEligible: boolean;
  ptMonthly: number;
  tdsMonthly: number;
  employerEPS: number;
  employerEPF: number;
  wageBreakdown: {
    included: number;
    excluded: number;
    remuneration: number;
    addBack: number;
    statutoryWages: number;
  };
  ruleVersion: string;
  effectiveDate: string;
}
export const money = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
