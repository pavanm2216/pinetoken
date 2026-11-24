import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useMemo } from "react";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Wallet, TrendingUp, Users, Search, Plus, Trash2 } from "lucide-react";
import { AreaChart, Area, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { useEmployeesList, usePayrollPeriodContext, fetchEmployeeAttendanceSummary } from "@/lib/queries";
import { supabaseAdmin } from "@/lib/supabase";
import { toast } from "sonner";
import { EmployeeMasterData } from "@/components/employee-master-data";
import { MANUAL_ATTENDANCE_FIELDS } from "@/lib/manual-payroll";

export const Route = createFileRoute("/admin/payroll")({ component: AdminPayroll });

// Parse deductions JSON string safely
function parseDeductions(raw: string | null): { label: string; monthly: number }[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// Get monthly net from deductions "Total" entry
function getMonthlyNet(deductions: { label: string; monthly: number }[]): number {
  const total = deductions.find((d) => d.label === "Total");
  return total?.monthly ?? 0;
}

// Annual CTC = monthly net Ã— 12
function getAnnualCTC(deductions: { label: string; monthly: number }[]): number {
  return getMonthlyNet(deductions) * 12;
}

function formatCTC(annual: number): string {
  if (!annual) return "â€”";
  const lakhs = annual / 100000;
  return `â‚¹${lakhs % 1 === 0 ? lakhs.toFixed(0) : lakhs.toFixed(2)}L`;
}

function formatMonthly(amount: number): string {
  if (!amount) return "â€”";
  return `â‚¹${amount.toLocaleString("en-IN")}`;
}

type EmpRow = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  department: string;
  job_title: string;
  location: string;
  join_date: string | null;
  manager: string | null;
  gross_salary: string | null;
  net_salary: string | null;
  deductions: string | null;
  status: string;
  emp_id: string | null;
  auth_user_id?: string | null;
};

function EmployeeDetailDialog({ emp, open, onClose }: { emp: EmpRow | null; open: boolean; onClose: () => void }) {
  const [section, setSection] = useState<"overview" | "components">("overview");
  if (!emp) return null;

  const deductions = parseDeductions(emp.deductions);
  const monthlyNet = getMonthlyNet(deductions);
  const annualCTC = getAnnualCTC(deductions);

  // Categorize deduction entries
  const earningLabels = ["Basic Salary", "Dearness Allowance (DA)", "Conveyance Allowance (CA)", "House Rent Allowance (HRA)", "Other Allowances", "Variable Pay"];
  const summaryLabels = ["Base Compensation", "Gross Compensation", "Total"];
  const deductionLabels = ["Employee Provident Fund (EPF)", "Health Insurance", "Gratuity Fund", "Employer Provident Fund"];

  const earnings = deductions.filter((d) => earningLabels.includes(d.label));
  const deductionItems = deductions.filter((d) => deductionLabels.includes(d.label));
  const summaryItems = deductions.filter((d) => summaryLabels.includes(d.label));

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 flex-wrap">
            <span>{emp.first_name} {emp.last_name}</span>
            <Badge variant="outline" className="text-xs">{emp.job_title}</Badge>
            <Badge className="text-xs">{emp.status}</Badge>
          </DialogTitle>
        </DialogHeader>

        <div className="flex gap-2 border-b pb-2">
          <Button size="sm" variant={section === "overview" ? "default" : "outline"} onClick={() => setSection("overview")}>Overview</Button>
          <Button size="sm" variant={section === "components" ? "default" : "outline"} onClick={() => setSection("components")}>Salary Components</Button>
        </div>

        {section === "overview" && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {[
                { label: "Annual CTC", value: formatCTC(annualCTC) },
                { label: "Monthly Net", value: formatMonthly(monthlyNet) },
                { label: "Department", value: emp.department || "â€”" },
                { label: "Location", value: emp.location || "â€”" },
                { label: "Manager", value: emp.manager || "â€”" },
                { label: "Joined", value: emp.join_date || "â€”" },
              ].map((s) => (
                <div key={s.label} className="rounded-lg border p-3">
                  <div className="text-xs text-muted-foreground">{s.label}</div>
                  <div className="text-base font-bold mt-1">{s.value}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {section === "components" && (
          <div className="rounded-lg border overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/30">
                  <th className="text-left px-4 py-3 text-xs font-semibold">Component</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold">Type</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold">Monthly (â‚¹)</th>
                </tr>
              </thead>
              <tbody>
                {earnings.map((c) => (
                  <tr key={c.label} className="border-b hover:bg-muted/20">
                    <td className="px-4 py-2 font-medium text-sm">{c.label}</td>
                    <td className="px-4 py-2"><Badge variant="outline" className="text-xs text-emerald-700 border-emerald-200">Earning</Badge></td>
                    <td className="px-4 py-2 text-right font-mono text-sm">{c.monthly.toLocaleString("en-IN")}</td>
                  </tr>
                ))}
                {deductionItems.map((c) => (
                  <tr key={c.label} className="border-b hover:bg-muted/20">
                    <td className="px-4 py-2 font-medium text-sm">{c.label}</td>
                    <td className="px-4 py-2"><Badge variant="outline" className="text-xs text-rose-700 border-rose-200">Deduction</Badge></td>
                    <td className="px-4 py-2 text-right font-mono text-sm text-rose-600">{c.monthly.toLocaleString("en-IN")}</td>
                  </tr>
                ))}
                {summaryItems.map((c) => (
                  <tr key={c.label} className={`border-b hover:bg-muted/20 ${c.label === "Total" ? "bg-muted/40 font-bold" : ""}`}>
                    <td className="px-4 py-2 font-semibold text-sm">{c.label}</td>
                    <td className="px-4 py-2"><Badge variant="secondary" className="text-xs">Summary</Badge></td>
                    <td className={`px-4 py-2 text-right font-mono text-sm ${c.label === "Total" ? "text-emerald-600 font-bold" : ""}`}>{c.monthly.toLocaleString("en-IN")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ─── Run Payroll Dialog ───────────────────────────────────────────────────────
type PayrollRow = { label: string; amount: string };
type AttendanceForm = Record<string, string>;

const MONTHS = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December",
];

function emptyAttendance(): AttendanceForm {
  return Object.fromEntries(MANUAL_ATTENDANCE_FIELDS.map(([k]) => [k, ""]));
}

function RunPayrollDialog({ employees, open, onClose, onSaved }: {
  employees: EmpRow[];
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const now = new Date();
  const [step, setStep] = useState(1);
  const [empId, setEmpId] = useState("");
  const [year, setYear] = useState(String(now.getFullYear()));
  const [month, setMonth] = useState(String(now.getMonth() + 1));
  const [mode, setMode] = useState<"auto" | "manual">("auto");
  const [attendance, setAttendance] = useState<AttendanceForm>(emptyAttendance());
  const [earnings, setEarnings] = useState<PayrollRow[]>([{ label: "", amount: "" }]);
  const [deductions, setDeductions] = useState<PayrollRow[]>([{ label: "", amount: "" }]);
  const [saving, setSaving] = useState(false);
  const [loadingAuto, setLoadingAuto] = useState(false);

  const selectedEmp = employees.find((e) => e.id === empId);

  // live calc
  const gross = useMemo(() =>
    earnings.reduce((s, r) => s + (Number(r.amount) || 0), 0), [earnings]);
  const totalDed = useMemo(() =>
    deductions.reduce((s, r) => s + (Number(r.amount) || 0), 0), [deductions]);
  const net = gross - totalDed;

  const { data: periodCtx } = usePayrollPeriodContext(Number(year), Number(month));

  function reset() {
    setStep(1); setEmpId(""); setMode("auto");
    setAttendance(emptyAttendance());
    setEarnings([{ label: "", amount: "" }]);
    setDeductions([{ label: "", amount: "" }]);
  }

  async function loadAutoData() {
    if (!selectedEmp?.auth_user_id || !periodCtx) return;
    setLoadingAuto(true);
    try {
      // attendance
      const summary = await fetchEmployeeAttendanceSummary(
        selectedEmp.auth_user_id,
        periodCtx.monthStart,
        periodCtx.monthEnd,
        "09:00",
      );
      const totalDays = new Date(Number(year), Number(month), 0).getDate();
      const holidayDays = periodCtx.holidayDates.length;
      const paidLeave = periodCtx.leaveMap[selectedEmp.auth_user_id] ?? 0;
      const effectiveDays = totalDays - holidayDays;
      const checkedIn = summary.present + summary.late + summary.halfDay;
      const lopDays = Math.max(0, effectiveDays - checkedIn - paidLeave);

      setAttendance({
        total_working_days: String(totalDays),
        effective_days: String(effectiveDays),
        present_days: String(summary.present),
        late_days: String(summary.late),
        half_days: String(summary.halfDay),
        paid_leave_days: String(paidLeave),
        lop_leave_days: String(Math.max(0, paidLeave - (periodCtx.monthlyQuota ?? 2))),
        holiday_days: String(holidayDays),
        lop_days: String(lopDays),
      });

      // salary components from employee deductions JSON
      const raw = selectedEmp.deductions;
      let comps: { label: string; monthly: number; type?: string }[] = [];
      try { comps = raw ? JSON.parse(raw) : []; } catch { comps = []; }
      const earningLabels = new Set(["Basic Salary","Dearness Allowance (DA)","Conveyance Allowance (CA)","House Rent Allowance (HRA)","Other Allowances","Variable Pay"]);
      const dedLabels = new Set(["Employee Provident Fund (EPF)","Health Insurance","Gratuity Fund","Employer Provident Fund"]);
      const summaryLabels = new Set(["Base Compensation","Gross Compensation","Total"]);
      const earnRows = comps.filter((c) => earningLabels.has(c.label) || c.type === "earning")
        .map((c) => ({ label: c.label, amount: String(c.monthly) }));
      const dedRows = comps.filter((c) => dedLabels.has(c.label) || c.type === "deduction")
        .filter((c) => !summaryLabels.has(c.label))
        .map((c) => ({ label: c.label, amount: String(c.monthly) }));
      setEarnings(earnRows.length ? earnRows : [{ label: "", amount: "" }]);
      setDeductions(dedRows.length ? dedRows : [{ label: "", amount: "" }]);
    } finally {
      setLoadingAuto(false);
    }
  }

  async function handleProceed() {
    if (!empId) { toast.error("Select an employee"); return; }
    if (mode === "auto") await loadAutoData();
    else {
      setAttendance(emptyAttendance());
      setEarnings([{ label: "", amount: "" }]);
      setDeductions([{ label: "", amount: "" }]);
    }
    setStep(2);
  }

  async function handleSave() {
    if (!selectedEmp?.auth_user_id) return;
    if (earnings.some((r) => !r.label.trim() || !r.amount.trim())) {
      toast.error("Fill all earning rows"); return;
    }
    if (gross <= 0) { toast.error("Total earnings must be > 0"); return; }
    if (totalDed > gross) { toast.error("Deductions cannot exceed earnings"); return; }

    const components = [
      ...earnings.filter((r) => r.label.trim()).map((r) => ({ label: r.label.trim(), monthly: Number(r.amount), type: "earning" })),
      ...deductions.filter((r) => r.label.trim()).map((r) => ({ label: r.label.trim(), monthly: Number(r.amount), type: "deduction" })),
    ];
    const attendanceTotals = Object.fromEntries(
      MANUAL_ATTENDANCE_FIELDS.map(([k]) => [k, Number(attendance[k]) || 0])
    );
    const periodDate = new Date(Number(year), Number(month) - 1, 1);
    const period = periodDate.toLocaleString("default", { month: "long", year: "numeric" });

    setSaving(true);
    try {
      const { error } = await supabaseAdmin.from("payslips").upsert({
        auth_user_id: selectedEmp.auth_user_id,
        period,
        period_year: Number(year),
        period_month: Number(month),
        gross,
        deductions: totalDed,
        net,
        components,
        payroll_mode: mode,
        status: "Paid",
        ...attendanceTotals,
      }, { onConflict: "auth_user_id,period_year,period_month" });
      if (error) throw error;
      toast.success(`Payslip saved for ${selectedEmp.first_name} ${selectedEmp.last_name}`);
      onSaved();
      reset();
      onClose();
    } catch (e: any) {
      toast.error(e.message ?? "Failed to save payslip");
    } finally {
      setSaving(false);
    }
  }

  function updateRow(list: PayrollRow[], setList: (v: PayrollRow[]) => void, idx: number, field: "label" | "amount", val: string) {
    const next = [...list];
    next[idx] = { ...next[idx], [field]: val };
    setList(next);
  }

  function addRow(list: PayrollRow[], setList: (v: PayrollRow[]) => void) {
    setList([...list, { label: "", amount: "" }]);
  }

  function removeRow(list: PayrollRow[], setList: (v: PayrollRow[]) => void, idx: number) {
    setList(list.filter((_, i) => i !== idx));
  }

  const years = Array.from({ length: 3 }, (_, i) => String(now.getFullYear() - 1 + i));

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) { reset(); onClose(); } }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Run Payroll</DialogTitle>
        </DialogHeader>

        {step === 1 && (
          <div className="space-y-4">
            <div className="space-y-1">
              <Label>Employee</Label>
              <Select value={empId} onValueChange={setEmpId}>
                <SelectTrigger><SelectValue placeholder="Select employee…" /></SelectTrigger>
                <SelectContent>
                  {employees.map((e) => (
                    <SelectItem key={e.id} value={e.id}>{e.first_name} {e.last_name} {e.emp_id ? `(${e.emp_id})` : ""}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Year</Label>
                <Select value={year} onValueChange={setYear}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{years.map((y) => <SelectItem key={y} value={y}>{y}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Month</Label>
                <Select value={month} onValueChange={setMonth}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{MONTHS.map((m, i) => <SelectItem key={i} value={String(i + 1)}>{m}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1">
              <Label>Payroll Mode</Label>
              <div className="flex gap-3">
                {(["auto", "manual"] as const).map((m) => (
                  <button key={m} onClick={() => setMode(m)}
                    className={`flex-1 rounded-lg border px-4 py-3 text-sm font-medium transition-colors ${
                      mode === m ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-muted/50"
                    }`}>
                    {m === "auto" ? "Auto (from attendance)" : "Manual (enter values)"}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={onClose}>Cancel</Button>
              <Button onClick={handleProceed} disabled={!empId || loadingAuto}>
                {loadingAuto ? "Loading…" : "Next"}
              </Button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground">
                <span className="font-medium text-foreground">{selectedEmp?.first_name} {selectedEmp?.last_name}</span>
                {" · "}{MONTHS[Number(month) - 1]} {year}
                {" · "}<Badge variant="outline" className="text-xs">{mode}</Badge>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setStep(1)}>← Back</Button>
            </div>

            {/* Attendance Section */}
            <div>
              <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Attendance</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {MANUAL_ATTENDANCE_FIELDS.map(([key, label]) => (
                  <div key={key} className="space-y-1">
                    <Label className="text-xs">{label}</Label>
                    <Input
                      type="number" min="0"
                      value={attendance[key]}
                      readOnly={mode === "auto"}
                      className={mode === "auto" ? "bg-muted/40 text-muted-foreground" : ""}
                      onChange={(e) => setAttendance((a) => ({ ...a, [key]: e.target.value }))}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Earnings Section */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Earnings</div>
                <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => addRow(earnings, setEarnings)}>
                  <Plus className="h-3 w-3 mr-1" />Add
                </Button>
              </div>
              <div className="space-y-2">
                {earnings.map((row, i) => (
                  <div key={i} className="flex gap-2 items-center">
                    <Input placeholder="Component name" value={row.label}
                      onChange={(e) => updateRow(earnings, setEarnings, i, "label", e.target.value)}
                      className="flex-1" />
                    <Input placeholder="Amount" type="number" min="0" value={row.amount}
                      onChange={(e) => updateRow(earnings, setEarnings, i, "amount", e.target.value)}
                      className="w-32" />
                    {earnings.length > 1 && (
                      <Button size="icon" variant="ghost" className="h-8 w-8 text-rose-500"
                        onClick={() => removeRow(earnings, setEarnings, i)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Deductions Section */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Deductions</div>
                <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => addRow(deductions, setDeductions)}>
                  <Plus className="h-3 w-3 mr-1" />Add
                </Button>
              </div>
              <div className="space-y-2">
                {deductions.map((row, i) => (
                  <div key={i} className="flex gap-2 items-center">
                    <Input placeholder="Deduction name" value={row.label}
                      onChange={(e) => updateRow(deductions, setDeductions, i, "label", e.target.value)}
                      className="flex-1" />
                    <Input placeholder="Amount" type="number" min="0" value={row.amount}
                      onChange={(e) => updateRow(deductions, setDeductions, i, "amount", e.target.value)}
                      className="w-32" />
                    {deductions.length > 1 && (
                      <Button size="icon" variant="ghost" className="h-8 w-8 text-rose-500"
                        onClick={() => removeRow(deductions, setDeductions, i)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Live Summary */}
            <div className="rounded-lg border bg-muted/20 p-3 space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Gross</span>
                <span className="font-mono font-semibold">₹{gross.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Deductions</span>
                <span className="font-mono text-rose-600">₹{totalDed.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between border-t pt-1 mt-1">
                <span className="font-semibold">Net Pay</span>
                <span className={`font-mono font-bold ${net < 0 ? "text-rose-600" : "text-emerald-600"}`}>
                  ₹{net.toLocaleString("en-IN")}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setStep(1)}>Back</Button>
              <Button onClick={handleSave} disabled={saving || gross <= 0 || net < 0}>
                {saving ? "Saving…" : "Save Payslip"}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
function AdminPayroll() {
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("all");
  const [selected, setSelected] = useState<EmpRow | null>(null);
  const [runPayrollOpen, setRunPayrollOpen] = useState(false);
  const { data: empData, isLoading } = useEmployeesList(0, 200);
  const [payslips, setPayslips] = useState<any[]>([]);
  const [loadingPayslips, setLoadingPayslips] = useState(true);

  function reloadPayslips() {
    supabaseAdmin.from("payslips").select("id,auth_user_id,period,period_year,period_month,gross,deductions,net,status,generated_at")
      .gte("period_year", new Date().getFullYear() - 1)
      .order("period_year", { ascending: true }).order("period_month", { ascending: true })
      .then(({ data, error }) => {
        if (error) toast.error(`Unable to load payroll records: ${error.message}`);
        setPayslips(data ?? []);
        setLoadingPayslips(false);
      });
  }

  useEffect(() => { reloadPayslips(); }, []);

  const employees: EmpRow[] = ((empData?.data ?? []) as any[]).filter(e => e.status === "Active" && e.onboarded && e.hr_approved) as EmpRow[];
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const currentSlips = payslips.filter(p => Number(p.period_year) === year && Number(p.period_month) === month);
  const grossTotal = currentSlips.reduce((sum, p) => sum + Number(p.gross || 0), 0);
  const netTotal = currentSlips.reduce((sum, p) => sum + Number(p.net || 0), 0);
  const payrollTrend = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(year, month - 1 - (6 - i), 1);
    const records = payslips.filter(p => Number(p.period_year) === d.getFullYear() && Number(p.period_month) === d.getMonth() + 1);
    return { month: d.toLocaleString("default", { month: "short" }), gross: records.reduce((sum, p) => sum + Number(p.gross || 0), 0) / 100000, net: records.reduce((sum, p) => sum + Number(p.net || 0), 0) / 100000 };
  });
  const currentPeriodLabel = now.toLocaleString("default", { month: "long", year: "numeric" });
  const breakdown = [
    { label: "Gross Salary", value: grossTotal, color: "text-foreground" },
    { label: "Deductions", value: currentSlips.reduce((sum, p) => sum + Number(p.deductions || 0), 0), color: "text-rose-600" },
    { label: "Net Salary", value: netTotal, color: "text-emerald-600 font-bold" },
  ];

  const depts = ["all", ...Array.from(new Set(employees.map((e) => e.department).filter(Boolean)))];

  const filtered = employees.filter((e) => {
    const deductions = parseDeductions(e.deductions);
    const hasPayroll = getMonthlyNet(deductions) > 0 || Number(e.net_salary) > 0 || Number(e.gross_salary) > 0;
    return hasPayroll &&
      (deptFilter === "all" || e.department === deptFilter) &&
      (`${e.first_name} ${e.last_name}`.toLowerCase().includes(search.toLowerCase()) ||
        (e.emp_id ?? "").toLowerCase().includes(search.toLowerCase()) ||
        e.email.toLowerCase().includes(search.toLowerCase()));
  });

  const activeCount = employees.filter((e) => getMonthlyNet(parseDeductions(e.deductions)) > 0 || Number(e.net_salary) > 0 || Number(e.gross_salary) > 0).length;

  return (
    <PortalShell
      role="admin"
      title="Payroll"
      subtitle="Salary components, payroll runs, and financial reports"
      actions={
        <div className="flex gap-2">
          <Button variant="outline" size="sm">Export</Button>
          <Button size="sm" onClick={() => setRunPayrollOpen(true)}>Run Payroll</Button>
        </div>
      }
    >
      <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
        <StatCard label={`${currentPeriodLabel} Gross`} value={loadingPayslips ? "…" : `\u20b9${grossTotal.toLocaleString("en-IN")}`} delta={`${currentSlips.length} payslips generated`} icon={Wallet} tone="up" color="bg-violet-100 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400" />
        <StatCard label={`${currentPeriodLabel} Net`} value={loadingPayslips ? "…" : `\u20b9${netTotal.toLocaleString("en-IN")}`} delta="From generated payslips" icon={TrendingUp} tone="up" color="bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400" />
        <StatCard label="Employees on Payroll" value={String(activeCount)} icon={Users} color="bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400" />
        <StatCard label="Payslips Generated" value={loadingPayslips ? "…" : String(currentSlips.length)} delta={`For ${currentPeriodLabel}`} icon={Wallet} color="bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400" />
      </div>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="employees">Employees</TabsTrigger>
          
        </TabsList>

        <TabsContent value="overview">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">Payroll Trend (â‚¹ Lakhs)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={payrollTrend}>
                      <defs>
                        <linearGradient id="gross2" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#1686D9" stopOpacity={0.4} />
                          <stop offset="100%" stopColor="#1686D9" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="net2" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#123B60" stopOpacity={0.4} />
                          <stop offset="100%" stopColor="#123B60" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                      <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                      <Area dataKey="gross" stroke="#1686D9" fill="url(#gross2)" strokeWidth={2} name="Gross (L)" />
                      <Area dataKey="net" stroke="#123B60" fill="url(#net2)" strokeWidth={2} name="Net (L)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">Payroll Breakdown ({currentPeriodLabel})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {breakdown.map((item) => (
                  <div key={item.label} className="flex justify-between items-center py-1 border-b last:border-0">
                    <span className="text-sm text-muted-foreground">{item.label}</span>
                    <span className={`text-sm font-medium ${item.color}`}>{`\u20b9${item.value.toLocaleString("en-IN")}`}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="employees">
          <Card>
            <CardHeader className="flex flex-col md:flex-row md:items-center gap-3 pb-3">
              <CardTitle className="text-sm font-semibold">Employees & Payroll</CardTitle>
              <div className="flex flex-wrap gap-2 md:ml-auto">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="Search name or emailâ€¦" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 w-52" />
                </div>
                <Select value={deptFilter} onValueChange={setDeptFilter}>
                  <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
                  <SelectContent>{depts.map((d) => <SelectItem key={d} value={d}>{d === "all" ? "All Departments" : d}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              {isLoading ? (
                <div className="p-8 text-center text-sm text-muted-foreground">Loading...</div>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/30">
                      <th className="text-left px-4 py-3 text-xs font-semibold">Employee</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold">Department</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold">DOJ</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold">Monthly Net</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold">Annual CTC</th>
                      <th className="px-4 py-3" />
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((e) => {
                      const deductions = parseDeductions(e.deductions);
                      const monthlyNet = getMonthlyNet(deductions);
                      const annualCTC = getAnnualCTC(deductions);
                      return (
                        <tr key={e.id} className="border-b last:border-0 hover:bg-muted/20">
                          <td className="px-4 py-3">
                            <EmployeeMasterData employeeId={e.id} authUserId={e.auth_user_id} name={`${e.first_name} ${e.last_name}`} defaultTab="payroll" />
                            <div className="text-xs text-muted-foreground">{e.email}</div>
                          </td>
                          <td className="px-4 py-3 text-sm">{e.department}</td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">{e.join_date ?? "â€”"}</td>
                          <td className="px-4 py-3 font-mono font-semibold text-sm text-emerald-600">{formatMonthly(monthlyNet)}</td>
                          <td className="px-4 py-3 font-mono font-semibold text-sm">{formatCTC(annualCTC)}</td>
                          <td className="px-4 py-3">
                            <Button variant="ghost" size="sm" onClick={() => setSelected(e)}>View</Button>
                          </td>
                        </tr>
                      );
                    })}
                    {filtered.length === 0 && (
                      <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-muted-foreground">No employees found</td></tr>
                    )}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <EmployeeDetailDialog emp={selected} open={!!selected} onClose={() => setSelected(null)} />
      <RunPayrollDialog
        employees={employees}
        open={runPayrollOpen}
        onClose={() => setRunPayrollOpen(false)}
        onSaved={() => reloadPayslips()}
      />
    </PortalShell>
  );
}
