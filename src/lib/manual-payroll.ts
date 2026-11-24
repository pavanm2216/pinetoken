export type ManualPayrollInput = {
  label: string;
  amount: string;
};

export const MANUAL_ATTENDANCE_FIELDS = [
  ["total_working_days", "Total working days"],
  ["effective_days", "Eligible working days"],
  ["present_days", "Present days"],
  ["late_days", "Late days"],
  ["half_days", "Half days"],
  ["paid_leave_days", "Paid leave days"],
  ["lop_leave_days", "LOP leave days"],
  ["holiday_days", "Holiday days"],
  ["lop_days", "Absent / LOP days"],
] as const;

export type ManualAttendanceInput = Record<(typeof MANUAL_ATTENDANCE_FIELDS)[number][0], string>;
export type ManualAttendanceTotals = Record<(typeof MANUAL_ATTENDANCE_FIELDS)[number][0], number>;

export type PayrollComponent = {
  label: string;
  monthly: number;
  type: "earning" | "deduction";
};

export function buildManualPayroll(
  earnings: ManualPayrollInput[],
  deductions: ManualPayrollInput[],
  attendance: ManualAttendanceInput,
): {
  gross: number;
  deductions: number;
  net: number;
  components: PayrollComponent[];
  attendance: ManualAttendanceTotals;
} {
  if (earnings.length === 0) throw new Error("Add at least one earning.");

  const normalize = (
    rows: ManualPayrollInput[],
    type: PayrollComponent["type"],
  ): PayrollComponent[] =>
    rows.map((row) => {
      const label = row.label.trim();
      const amount = Number(row.amount);
      if (!label) throw new Error(`Enter a name for each ${type}.`);
      if (!row.amount.trim() || !Number.isFinite(amount) || amount < 0)
        throw new Error(`Enter a valid non-negative amount for ${label}.`);
      return { label, monthly: amount, type };
    });

  const components = [...normalize(earnings, "earning"), ...normalize(deductions, "deduction")];
  const attendanceTotals = {} as ManualAttendanceTotals;
  for (const [field] of MANUAL_ATTENDANCE_FIELDS) {
    const value = attendance[field];
    const total = Number(value);
    if (!value.trim() || !Number.isFinite(total) || total < 0)
      throw new Error(`Enter a valid non-negative value for ${field.replaceAll("_", " ")}.`);
    attendanceTotals[field] = total;
  }
  if (attendanceTotals.effective_days > attendanceTotals.total_working_days)
    throw new Error("Eligible working days cannot exceed total working days.");

  const gross = earnings.reduce((sum, row) => sum + Number(row.amount), 0);
  const totalDeductions = deductions.reduce((sum, row) => sum + Number(row.amount), 0);
  if (gross <= 0) throw new Error("Total earnings must be greater than zero.");
  if (totalDeductions > gross) throw new Error("Total deductions cannot exceed total earnings.");

  return {
    gross,
    deductions: totalDeductions,
    net: gross - totalDeductions,
    components,
    attendance: attendanceTotals,
  };
}
