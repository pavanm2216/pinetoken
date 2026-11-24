import { money, type SalaryBreakup } from "./types.ts";
export function salaryToPayroll(snapshot: SalaryBreakup) {
  if (!snapshot.approvable) throw new Error("An invalid salary structure cannot feed payroll.");
  // Legacy payroll reads these explicit subtotal labels. Employer benefits never
  // become employee deductions; PF/ESI are already reflected in Total exactly once.
  return [
    ...snapshot.components
      .filter((c) => c.type === "earning")
      .map((c) => ({ label: c.label, monthly: c.monthly })),
    { label: "Gross Compensation", monthly: snapshot.grossMonthly },
    ...snapshot.employeeDeductions
      .filter((c) => c.type === "deduction")
      .map((c) => ({ label: c.label, monthly: c.monthly })),
    { label: "Total", monthly: snapshot.netMonthly },
  ];
}
export function prorateSalary(snapshot: SalaryBreakup, paidDays: number, workingDays: number) {
  if (workingDays <= 0 || paidDays < 0 || paidDays > workingDays)
    throw new Error("Invalid attendance proration.");
  const ratio = paidDays / workingDays;
  return { gross: money(snapshot.grossMonthly * ratio), net: money(snapshot.netMonthly * ratio) };
}
