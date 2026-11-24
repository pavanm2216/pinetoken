export type PayslipComponent = {
  label: string;
  monthly: number;
  type?: "earning" | "deduction";
};

export type PayslipDownloadData = {
  period: string;
  gross: number;
  deductions: number;
  net: number;
  components: PayslipComponent[] | string | null;
  payroll_mode?: "auto" | "manual";
  generated_at?: string;
  total_working_days?: number;
  effective_days?: number;
  present_days?: number;
  late_days?: number;
  half_days?: number;
  paid_leave_days?: number;
  lop_leave_days?: number;
  holiday_days?: number;
  lop_days?: number;
};

export type PayslipEmployee = {
  name: string;
  id?: string | null;
  department?: string | null;
  jobTitle?: string | null;
};

export async function downloadPayslipPDF(
  payslip: PayslipDownloadData,
  employee: PayslipEmployee,
): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  const components =
    typeof payslip.components === "string" ? JSON.parse(payslip.components) : payslip.components;
  if (components !== null && !Array.isArray(components))
    throw new Error("Payslip salary components are invalid.");

  const lines = (components ?? []) as PayslipComponent[];
  const explicitTypes = lines.some((line) => line.type === "earning" || line.type === "deduction");
  const details =
    payslip.payroll_mode === "manual"
      ? lines
      : lines.filter(
          (line) => !/^(base compensation|gross compensation|total)$/i.test(line.label.trim()),
        );
  const earnings = details.filter((line) =>
    explicitTypes
      ? line.type === "earning"
      : !/provident fund|insurance|gratuity|tax|deduction/i.test(line.label),
  );
  const deductions = details.filter((line) =>
    explicitTypes
      ? line.type === "deduction"
      : /provident fund|insurance|gratuity|tax|deduction/i.test(line.label),
  );
  const amount = (value: number) => `INR ${Number(value).toLocaleString("en-IN")}`;
  let y = 22;

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(18);
  pdf.text("PAYSLIP", 20, y);
  pdf.setFontSize(11);
  pdf.text(payslip.period, 190, y, { align: "right" });
  y += 14;

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  pdf.text(`Employee: ${employee.name}`, 20, y);
  y += 6;
  pdf.text(`Employee ID: ${employee.id || "N/A"}`, 20, y);
  y += 6;
  pdf.text(`Department: ${employee.department || "N/A"}`, 20, y);
  y += 6;
  pdf.text(`Designation: ${employee.jobTitle || "N/A"}`, 20, y);
  y += 6;
  pdf.text(
    `Generated: ${payslip.generated_at ? new Date(payslip.generated_at).toLocaleDateString("en-IN") : new Date().toLocaleDateString("en-IN")}`,
    20,
    y,
  );
  y += 12;

  const ensureSpace = () => {
    if (y > 270) {
      pdf.addPage();
      y = 20;
    }
  };
  const attendanceRows = [
    ["Total working days", payslip.total_working_days],
    ["Eligible working days", payslip.effective_days],
    ["Present days", payslip.present_days],
    ["Late days", payslip.late_days],
    ["Half days", payslip.half_days],
    ["Paid leave days", payslip.paid_leave_days],
    ["LOP leave days", payslip.lop_leave_days],
    ["Holiday days", payslip.holiday_days],
    ["Absent / LOP days", payslip.lop_days],
  ].filter((row): row is [string, number] => typeof row[1] === "number");
  if (attendanceRows.length) {
    ensureSpace();
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(11);
    pdf.text("Attendance and leave", 20, y);
    y += 7;
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    for (const [label, value] of attendanceRows) {
      ensureSpace();
      pdf.text(label, 20, y);
      pdf.text(String(value), 190, y, { align: "right" });
      y += 6;
    }
    y += 5;
  }
  const addSection = (title: string, rows: PayslipComponent[]) => {
    if (!rows.length) return;
    ensureSpace();
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(11);
    pdf.text(title, 20, y);
    y += 7;
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    for (const row of rows) {
      ensureSpace();
      const labelLines = pdf.splitTextToSize(row.label, 130) as string[];
      pdf.text(labelLines, 20, y);
      pdf.text(amount(row.monthly), 190, y, { align: "right" });
      y += Math.max(6, labelLines.length * 5);
    }
    y += 4;
  };

  if (payslip.payroll_mode === "manual") {
    addSection("Earnings", earnings);
    addSection("Deductions", deductions);
  } else {
    addSection("Monthly salary reference", [...earnings, ...deductions]);
  }
  ensureSpace();
  pdf.setDrawColor(180);
  pdf.line(20, y, 190, y);
  y += 9;
  pdf.setFont("helvetica", "normal");
  pdf.text("Gross earnings", 20, y);
  pdf.text(amount(payslip.gross), 190, y, { align: "right" });
  y += 7;
  pdf.text("Total deductions", 20, y);
  pdf.text(amount(payslip.deductions), 190, y, { align: "right" });
  y += 10;
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(12);
  pdf.text("Net pay", 20, y);
  pdf.text(amount(payslip.net), 190, y, { align: "right" });

  const safeName = employee.name.replace(/[^a-z0-9-]+/gi, "-").replace(/^-|-$/g, "");
  const safePeriod = payslip.period.replace(/[^a-z0-9-]+/gi, "-").replace(/^-|-$/g, "");
  await pdf.save(`Payslip-${safeName}-${safePeriod}.pdf`, { returnPromise: true });
}
