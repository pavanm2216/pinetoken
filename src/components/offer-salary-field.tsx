import { Input } from "@/components/ui/input";

export const OFFER_SALARY_FIELDS = [
  { label: "Basic Salary", code: "basic" },
  { label: "Dearness Allowance", code: "da" },
  { label: "House Rent Allowance (HRA)", code: "hra" },
  { label: "Conveyance Allowance", code: "conveyance" },
  { label: "Special Allowance", code: "special" },
  { label: "Employer Provident Fund (EPF)", code: "employer_pf" },
  { label: "Employer ESI", code: "employer_esi" },
  { label: "Gratuity Provision", code: "gratuity" },
  { label: "Other Employer Benefits", code: "benefits" },
  { label: "Employee Provident Fund (EPF)", code: "employee_pf" },
  { label: "Employee ESI", code: "employee_esi" },
  { label: "Health Insurance", code: "health_insurance" },
  { label: "Variable Pay", code: "variable_pay" },
  { label: "Base Compensation", code: "gross" },
  { label: "Gross Compensation", code: "gross" },
  { label: "Total (CTC)", code: "total" },
];

export function OfferSalaryField({ label, custom, usedLabels, onSelect, onNameChange }: {
  label: string; custom?: boolean; usedLabels: string[];
  onSelect: (label: string) => void; onNameChange: (label: string) => void;
}) {
  const isCustom = custom || !OFFER_SALARY_FIELDS.some(f => f.label === label);
  return <div className="space-y-1.5 min-w-48">
    <select aria-label="Salary component" className="w-full rounded-md border bg-background px-2 py-1.5 text-sm" value={isCustom ? "custom" : label} onChange={e => onSelect(e.target.value)}>
      {OFFER_SALARY_FIELDS.map(f => <option key={f.label} value={f.label} disabled={f.label !== label && usedLabels.includes(f.label)}>{f.label}</option>)}
      <option value="custom">Custom Component</option>
    </select>
    {isCustom && <Input aria-label="Custom salary component name" className="h-8 text-sm" value={label} placeholder="Enter component name" onChange={e => onNameChange(e.target.value)} />}
  </div>;
}
