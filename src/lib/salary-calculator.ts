export { calculateSalary } from "./salary/ctc-calculator.service";
export type { SalaryInput, SalaryBreakup, SalaryComponent, SalaryPolicy } from "./salary/types";
export { DRAFT_RULES as STATUTORY_CONFIG } from "./salary/statutory-config";
import type { SalaryBreakup, SalaryPolicy } from "./salary/types";
export function toFlatComponents(breakup: SalaryBreakup) {
  return breakup.components.map((c) => ({
    label: c.type === "total" ? "Total (CTC)" : c.label,
    monthly: c.monthly,
  }));
}
export const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Delhi",
  "Jammu & Kashmir",
  "Ladakh",
];

export const SALARY_POLICIES: { value: SalaryPolicy; label: string; description: string }[] = [
  {
    value: "standard",
    label: "Standard (PF + ESI + Gratuity)",
    description: "Full statutory coverage — EPF, ESI (if eligible), Gratuity",
  },
  {
    value: "pf_exempt",
    label: "PF not covered (review required)",
    description:
      "Requires a legally documented basis. Exempt establishments and international workers are not automatically excluded.",
  },
  {
    value: "esi_exempt",
    label: "ESI Exempt",
    description: "EPF + Gratuity only — no ESI (high-wage or exempted)",
  },
  {
    value: "no_statutory",
    label: "Outside statutory coverage (review required)",
    description:
      "Requires documented eligibility review. A contract label alone does not remove statutory coverage.",
  },
];
