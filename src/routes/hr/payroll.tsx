import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, Search, DollarSign, Landmark, TrendingUp, Users, CheckCircle, AlertCircle, Play, ChevronRight, Zap, PenLine, X } from "lucide-react";
import { useEmployeesList, usePayslipsByPeriod, useInvalidatePayslips, usePayrollPeriodContext, fetchEmployeeAttendanceSummary, useWorkTimings } from "@/lib/queries";
import { calculateWorkingDays } from "@/lib/working-days";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { EmployeeMasterData } from "@/components/employee-master-data";
import { buildManualPayroll, MANUAL_ATTENDANCE_FIELDS, type ManualAttendanceInput, type ManualPayrollInput } from "@/lib/manual-payroll";
import { PayslipDownloadButton } from "@/components/payslip-download-button";

export const Route = createFileRoute("/hr/payroll")({ component: HRPayroll });

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

function parseDeductions(raw: string | null) {
  if (!raw) return [];
  try { const p = JSON.parse(raw); return Array.isArray(p) ? p : []; } catch { return []; }
}
function getNet(d: { label: string; monthly: number }[]) {
  return d.find(x => /total/i.test(x.label))?.monthly ?? 0;
}
function getGross(d: { label: string; monthly: number }[]) {
  return d.find(x => /gross/i.test(x.label))?.monthly ?? 0;
}

type Step = "mode" | "employee" | "form";
type Mode = "auto" | "manual";

function GeneratePayrollWizard({
  employees,
  generatedSet,
  selMonth: defaultMonth,
  selYear: defaultYear,
  workTimings,
  user,
  onDone,
}: {
  employees: any[];
  generatedSet: Set<string>;
  selMonth: number;
  selYear: number;
  workTimings: any;
  user: any;
  onDone: () => void;
}) {
  const now = new Date();
  const years = [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1];
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("mode");
  const [mode, setMode] = useState<Mode>("auto");
  const [selMonth, setSelMonth] = useState(defaultMonth);
  const [selYear, setSelYear] = useState(defaultYear);
  const [empSearch, setEmpSearch] = useState("");
  const [showGenerated, setShowGenerated] = useState(false);

  const periodLabel = `${MONTHS[selMonth - 1]} ${selYear}`;
  const period = new Date(selYear, selMonth - 1, 1).toLocaleString("default", { month: "long", year: "numeric" });
  const [selectedEmps, setSelectedEmps] = useState<any[]>([]);
  const [empIndex, setEmpIndex] = useState(0);
  const [generating, setGenerating] = useState(false);
  const [results, setResults] = useState<{ id: string; ok: boolean; msg: string }[]>([]);

  // Unified form state (used by both auto and manual)
  const [breakdown, setBreakdown] = useState<any>(null);
  const [breakdownLoading, setBreakdownLoading] = useState(false);
  const [attFields, setAttFields] = useState<ManualAttendanceInput>({
    total_working_days: "", effective_days: "", present_days: "", late_days: "",
    half_days: "", paid_leave_days: "", lop_leave_days: "", holiday_days: "", lop_days: "",
  });
  const [earnings, setEarnings] = useState<ManualPayrollInput[]>([{ label: "", amount: "" }]);
  const [deductions, setDeductions] = useState<ManualPayrollInput[]>([]);
  const [editComponents, setEditComponents] = useState<{ label: string; monthly: number }[]>([]);

  const invalidate = useInvalidatePayslips();
  const { data: periodCtxLocal } = usePayrollPeriodContext(selYear, selMonth);
  const resolvedCtx = periodCtxLocal;

  const selectedEmp = selectedEmps[empIndex] ?? null;

  function reset() {
    setStep("mode"); setMode("auto"); setEmpSearch(""); setSelectedEmps([]); setEmpIndex(0);
    setSelMonth(defaultMonth); setSelYear(defaultYear);
    setShowGenerated(false);
    setBreakdown(null); setBreakdownLoading(false); setResults([]);
    setAttFields({ total_working_days: "", effective_days: "", present_days: "", late_days: "",
      half_days: "", paid_leave_days: "", lop_leave_days: "", holiday_days: "", lop_days: "" });
    setEarnings([{ label: "", amount: "" }]); setDeductions([]);
    setEditComponents([]);
  }

  function toggleEmp(emp: any) {
    setSelectedEmps(prev =>
      prev.some(e => e.auth_user_id === emp.auth_user_id)
        ? prev.filter(e => e.auth_user_id !== emp.auth_user_id)
        : [...prev, emp]
    );
  }

  function populateForm(emp: any, bd: any) {
    // attendance
    setAttFields({
      total_working_days: String(bd.totalDays),
      effective_days: String(bd.effectiveDays),
      present_days: String(bd.presentDays),
      late_days: String(bd.lateDays),
      half_days: String(bd.halfDays),
      paid_leave_days: String(bd.paidLeaveDays),
      lop_leave_days: String(bd.lopLeaveDays),
      holiday_days: String(bd.holidayDays),
      lop_days: String(bd.lopDays),
    });
    // earnings & deductions from salary components
    const comps = parseDeductions(emp.deductions);
    const earningComps = comps.filter((c: any) => !/^(employer provident|employer edli|gratuity)/i.test(c.label));
    const dedComps = comps.filter((c: any) => /^(employer provident|employer edli|gratuity)/i.test(c.label));
    setEarnings(earningComps.length > 0
      ? earningComps.map((c: any) => ({ label: c.label, amount: String(c.monthly) }))
      : [{ label: "", amount: "" }]
    );
    setDeductions(dedComps.map((c: any) => ({ label: c.label, amount: String(c.monthly) })));
    setEditComponents(comps.map((c: any) => ({ label: c.label, monthly: Number(c.monthly) || 0 })));
  }

  async function proceedToForm() {
    setEmpIndex(0); setResults([]); setStep("form");
    setBreakdownLoading(true);
    try {
      const bd = await computeBreakdown(selectedEmps[0]);
      setBreakdown(bd);
      if (mode === "auto") populateForm(selectedEmps[0], bd);
    } finally { setBreakdownLoading(false); }
  }

  async function loadEmpForm(idx: number) {
    const emp = selectedEmps[idx];
    setEmpIndex(idx); setBreakdown(null);
    setResults(r => r.filter(x => x.id !== emp.auth_user_id));
    setAttFields({ total_working_days: "", effective_days: "", present_days: "", late_days: "",
      half_days: "", paid_leave_days: "", lop_leave_days: "", holiday_days: "", lop_days: "" });
    setEarnings([{ label: "", amount: "" }]); setDeductions([]);
    setEditComponents([]);
    setBreakdownLoading(true);
    try {
      const bd = await computeBreakdown(emp);
      setBreakdown(bd);
      if (mode === "auto") populateForm(emp, bd);
    } finally { setBreakdownLoading(false); }
  }

  function close() { setOpen(false); setTimeout(reset, 300); }

  function getProratedStartDate(emp: any): Date | null {
    const approvedAt: string | null = emp.hr_approved_at ?? emp.attendance_start_date ?? null;
    if (!approvedAt) return null;
    const approvedDate = new Date(approvedAt);
    const monthStart = new Date(selYear, selMonth - 1, 1);
    if (approvedDate <= monthStart) return null;
    return approvedDate;
  }

  async function computeBreakdown(emp: any) {
    const ctx = resolvedCtx;
    const workStart = workTimings?.start ?? "09:00";
    const holidayDates = ctx?.holidayDates ?? [];
    const monthlyQuota = ctx?.monthlyQuota ?? 2;
    const leaveMap = ctx?.leaveMap ?? {};
    const monthStart = ctx?.monthStart ?? `${selYear}-${String(selMonth).padStart(2,"0")}-01`;
    const monthEnd = ctx?.monthEnd ?? `${selYear}-${String(selMonth).padStart(2,"0")}-${String(new Date(selYear,selMonth,0).getDate()).padStart(2,"0")}`;
    const joinDate = getProratedStartDate(emp);
    const eligibleStart = joinDate ? joinDate.toISOString().slice(0,10) : monthStart;
    const totalDays = calculateWorkingDays(monthStart, monthEnd, holidayDates);
    const effectiveDays = calculateWorkingDays(eligibleStart, monthEnd, holidayDates);
    const holidayDays = holidayDates.filter((d: string) => d >= eligibleStart && d <= monthEnd).length;
    const att = await fetchEmployeeAttendanceSummary(emp.auth_user_id, eligibleStart, monthEnd, workStart);
    const totalLeaveDays = leaveMap[emp.auth_user_id] ?? 0;
    const paidLeaveDays = Math.min(totalLeaveDays, monthlyQuota);
    const lopLeaveDays = Math.max(0, totalLeaveDays - monthlyQuota);
    const paidDays = att.present + att.late + att.halfDay * 0.5 + paidLeaveDays + holidayDays;
    const checkedInDays = att.present + att.late + att.halfDay;
    const absentDays = Math.max(0, effectiveDays - checkedInDays - totalLeaveDays - holidayDays);
    const lopDays = absentDays + lopLeaveDays;
    const d = parseDeductions(emp.deductions);
    const fullGross = getGross(d) || Number(emp.gross_salary) || 0;
    const fullNet = getNet(d) || Number(emp.net_salary) || 0;
    const perDay = totalDays > 0 ? fullGross / totalDays : 0;
    const perDayNet = totalDays > 0 ? fullNet / totalDays : 0;
    return {
      earnedGross: Math.round(paidDays * perDay),
      earnedNet: Math.round(paidDays * perDayNet),
      totalDays, effectiveDays, holidayDays, lopDays,
      presentDays: att.present, lateDays: att.late, halfDays: att.halfDay,
      paidLeaveDays, lopLeaveDays,
    };
  }



  async function handleGenerate() {
    if (!selectedEmp) return;
    setGenerating(true);
    try {
      let row: any;
      if (mode === "manual") {
        const mp = buildManualPayroll(earnings, deductions, attFields);
        row = {
          auth_user_id: selectedEmp.auth_user_id, period, period_month: selMonth, period_year: selYear,
          gross: mp.gross, deductions: mp.deductions, net: mp.net,
          components: mp.components, payroll_mode: "manual", status: "Paid", generated_by: user.id,
          ...mp.attendance,
        };
      } else {
        const d = editComponents.length > 0 ? editComponents : parseDeductions(selectedEmp.deductions);
        const fullGross = getGross(d) || Number(selectedEmp.gross_salary) || 0;
        const fullNet = getNet(d) || Number(selectedEmp.net_salary) || 0;
        const bd = breakdown ?? await computeBreakdown(selectedEmp);
        row = {
          auth_user_id: selectedEmp.auth_user_id, period, period_month: selMonth, period_year: selYear,
          gross: bd.earnedGross, deductions: bd.earnedGross - bd.earnedNet, net: bd.earnedNet,
          components: d, payroll_mode: "auto", status: "Paid", generated_by: user.id,
          effective_days: bd.effectiveDays, total_working_days: bd.totalDays,
          present_days: bd.presentDays, late_days: bd.lateDays, half_days: bd.halfDays,
          paid_leave_days: bd.paidLeaveDays, lop_leave_days: bd.lopLeaveDays,
          holiday_days: bd.holidayDays, lop_days: bd.lopDays,
        };
      }
      const { error } = await supabase.from("payslips").upsert(row, { onConflict: "auth_user_id,period_year,period_month", ignoreDuplicates: false });
      if (error) throw new Error(error.message);
      invalidate();
      setResults(r => [...r, { id: selectedEmp.auth_user_id, ok: true, msg: `${selectedEmp.first_name} ${selectedEmp.last_name} — done` }]);
      onDone();
      // auto-advance
      if (empIndex < selectedEmps.length - 1) loadEmpForm(empIndex + 1);
    } catch (e: any) {
      setResults(r => [...r, { id: selectedEmp.auth_user_id, ok: false, msg: e.message ?? "Failed" }]);
    } finally {
      setGenerating(false);
    }
  }

  const filteredEmps = employees.filter(e =>
    `${e.first_name} ${e.last_name}`.toLowerCase().includes(empSearch.toLowerCase()) ||
    (e.emp_id ?? "").toLowerCase().includes(empSearch.toLowerCase())
  );

  const pending = filteredEmps.filter(e => !generatedSet.has(e.auth_user_id));
  const alreadyGenerated = filteredEmps.filter(e => generatedSet.has(e.auth_user_id));

  const renderEmpRow = (e: any) => {
    const checked = selectedEmps.some(x => x.auth_user_id === e.auth_user_id);
    return (
      <button key={e.id} onClick={() => toggleEmp(e)}
        className={`w-full flex items-center gap-3 px-3 py-2.5 hover:bg-muted/50 transition-colors text-left ${checked ? "bg-fuchsia-50 dark:bg-fuchsia-950/20" : ""}`}>
        <div className={`h-4 w-4 rounded border-2 shrink-0 flex items-center justify-center transition-colors ${checked ? "bg-fuchsia-600 border-fuchsia-600" : "border-muted-foreground/40"}`}>
          {checked && <svg viewBox="0 0 10 8" className="w-2.5 h-2.5 fill-white"><path d="M1 4l3 3 5-6"/></svg>}
        </div>
        <div className="h-8 w-8 rounded-full bg-primary/10 grid place-items-center text-primary font-semibold text-xs shrink-0">
          {e.first_name?.[0]}{e.last_name?.[0]}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium truncate">{e.first_name} {e.last_name}</div>
          <div className="text-xs text-muted-foreground">{e.emp_id ?? e.email} · {e.department ?? "—"}</div>
        </div>
        {generatedSet.has(e.auth_user_id) && (
          <Badge className="text-xs bg-emerald-100 text-emerald-700 border-emerald-200 shrink-0">Generated</Badge>
        )}
      </button>
    );
  };

  const manualGross = earnings.reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const manualDedTotal = deductions.reduce((s, r) => s + (Number(r.amount) || 0), 0);

  return (
    <>
      <Button onClick={() => { reset(); setOpen(true); }} className="gap-1.5">
        <Play className="h-4 w-4" /> Generate Payroll
      </Button>

      <Dialog open={open} onOpenChange={(v) => { if (!v) close(); }}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          {/* Step indicator */}
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              {step === "mode" && <><Zap className="h-4 w-4 text-fuchsia-600" /> Generate Payroll — {periodLabel}</>}
              {step === "employee" && <><Users className="h-4 w-4 text-fuchsia-600" /> Select Employees</>}
              {step === "form" && <><PenLine className="h-4 w-4 text-fuchsia-600" />
                Employee {empIndex + 1} of {selectedEmps.length} — {selectedEmp?.first_name} {selectedEmp?.last_name}
              </>}
            </DialogTitle>
            {(step === "employee" || step === "form") && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1">
                <span className={(step as string) === "mode" ? "text-foreground font-medium" : ""}>Mode</span>
                <ChevronRight className="h-3 w-3" />
                <span className={step === "employee" ? "text-foreground font-medium" : ""}>Employee</span>
                <ChevronRight className="h-3 w-3" />
                <span className={step === "form" ? "text-foreground font-medium" : ""}>Details</span>
              </div>
            )}
          </DialogHeader>

          <div className="space-y-4 py-1">

            {/* ── STEP 1: Mode ── */}
            {step === "mode" && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Payroll Period</Label>
                  <div className="flex gap-2">
                    <Select value={String(selMonth)} onValueChange={v => setSelMonth(Number(v))}>
                      <SelectTrigger className="flex-1"><SelectValue /></SelectTrigger>
                      <SelectContent>{MONTHS.map((m, i) => <SelectItem key={m} value={String(i + 1)}>{m}</SelectItem>)}</SelectContent>
                    </Select>
                    <Select value={String(selYear)} onValueChange={v => setSelYear(Number(v))}>
                      <SelectTrigger className="w-24"><SelectValue /></SelectTrigger>
                      <SelectContent>{years.map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">How do you want to generate this payslip?</p>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => { setMode("auto"); setStep("employee"); }}
                    className="flex flex-col items-start gap-2 rounded-xl border-2 border-fuchsia-200 bg-fuchsia-50 dark:bg-fuchsia-950/20 dark:border-fuchsia-800 p-4 hover:border-fuchsia-500 transition-colors text-left"
                  >
                    <Zap className="h-5 w-5 text-fuchsia-600" />
                    <div>
                      <div className="font-semibold text-sm">Automatic</div>
                      <div className="text-xs text-muted-foreground mt-0.5">Calculate from attendance, leaves and salary structure</div>
                    </div>
                  </button>
                  <button
                    onClick={() => { setMode("manual"); setStep("employee"); }}
                    className="flex flex-col items-start gap-2 rounded-xl border-2 border-border bg-muted/30 p-4 hover:border-foreground/30 transition-colors text-left"
                  >
                    <PenLine className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <div className="font-semibold text-sm">Manual</div>
                      <div className="text-xs text-muted-foreground mt-0.5">Enter earnings, deductions and attendance manually</div>
                    </div>
                  </button>
                </div>
              </div>
            )}

            {/* ── STEP 2: Employee ── */}
            {step === "employee" && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 rounded-lg bg-muted/40 border px-3 py-2 text-xs">
                  <Badge variant="outline" className="text-xs">{mode === "auto" ? "Automatic" : "Manual"}</Badge>
                  <button className="ml-auto text-muted-foreground hover:text-foreground" onClick={() => setStep("mode")}>Change</button>
                </div>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input placeholder="Search by name or emp ID…" className="pl-9 h-9 text-sm" value={empSearch} onChange={e => setEmpSearch(e.target.value)} />
                </div>
                <div className="rounded-lg border overflow-hidden">
                  {pending.length === 0 && alreadyGenerated.length === 0 && (
                    <div className="py-6 text-center text-sm text-muted-foreground">No employees found.</div>
                  )}
                  {pending.length > 0 && (
                    <>
                      <div className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground bg-muted/40 border-b">
                        Pending — {pending.length}
                      </div>
                      <div className="max-h-48 overflow-y-auto divide-y">
                        {pending.map(e => renderEmpRow(e))}
                      </div>
                    </>
                  )}
                  {alreadyGenerated.length > 0 && (
                    <>
                      <button
                        onClick={() => setShowGenerated(v => !v)}
                        className="w-full flex items-center justify-between px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground bg-muted/20 hover:bg-muted/40 transition-colors border-t">
                        <span>Already Generated — {alreadyGenerated.length}</span>
                        <span className="normal-case font-normal">{showGenerated ? "Hide" : "Show to regenerate"}</span>
                      </button>
                      {showGenerated && (
                        <div className="max-h-36 overflow-y-auto divide-y bg-amber-50/40 dark:bg-amber-950/10">
                          {alreadyGenerated.map(e => renderEmpRow(e))}
                        </div>
                      )}
                    </>
                  )}
                </div>
                {selectedEmps.length > 0 && (
                  <p className="text-xs text-muted-foreground text-center">{selectedEmps.length} employee{selectedEmps.length > 1 ? "s" : ""} selected</p>
                )}
              </div>
            )}

            {/* ── STEP 3: Form ── */}
            {step === "form" && selectedEmp && (
              <div className="space-y-4">
                {/* Employee info bar */}
                <div className="rounded-lg bg-muted/40 border p-3 text-sm space-y-1">
                  <div className="flex justify-between"><span className="text-muted-foreground">Employee</span><span className="font-medium">{selectedEmp.first_name} {selectedEmp.last_name}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Emp ID</span><span className="font-mono text-xs">{selectedEmp.emp_id ?? "—"}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Department</span><span>{selectedEmp.department ?? "—"}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Period</span><span className="font-medium">{periodLabel}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Mode</span>
                    <Badge variant="outline" className="text-xs">{mode === "auto" ? "Automatic" : "Manual"}</Badge>
                  </div>
                </div>

                {generatedSet.has(selectedEmp.auth_user_id) && (
                  <p className="text-xs text-amber-600 bg-amber-50 dark:bg-amber-950/30 rounded-lg px-3 py-2">
                    A payslip already exists for this period — it will be overwritten.
                  </p>
                )}

                {/* AUTO form */}
                {mode === "auto" && (
                  <>
                    {breakdownLoading ? (
                      <div className="text-xs text-muted-foreground text-center py-4">Calculating attendance breakdown…</div>
                    ) : breakdown && (
                      <div className="rounded-lg border divide-y text-sm">
                        <div className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground bg-muted/30">Attendance Breakdown</div>
                        {([
                          ["Working Days (Month)", breakdown.totalDays, ""],
                          ["Eligible Days", breakdown.effectiveDays, ""],
                          ["Present", breakdown.presentDays, "text-emerald-600"],
                          ["Late", breakdown.lateDays, "text-amber-600"],
                          ["Half Days", `${breakdown.halfDays} (= ${breakdown.halfDays * 0.5}d)`, "text-amber-600"],
                          ["Public Holidays", breakdown.holidayDays, "text-blue-600"],
                          ["Paid Leaves", breakdown.paidLeaveDays, "text-emerald-600"],
                          ["LOP Leaves", breakdown.lopLeaveDays, "text-rose-600"],
                          ["Absent (LOP)", breakdown.lopDays, "text-rose-600"],
                        ] as [string, any, string][]).map(([label, val, cls]) => (
                          <div key={label} className="flex justify-between px-3 py-1.5">
                            <span className="text-muted-foreground">{label}</span>
                            <span className={`font-mono font-medium ${cls}`}>{val}</span>
                          </div>
                        ))}
                        <div className="flex justify-between px-3 py-2 bg-muted/20 font-semibold">
                          <span>Earned Gross</span>
                          <span className="font-mono text-emerald-600">₹{breakdown.earnedGross.toLocaleString("en-IN")}</span>
                        </div>
                        <div className="flex justify-between px-3 py-2 bg-muted/20 font-semibold">
                          <span>Earned Net</span>
                          <span className="font-mono text-emerald-600">₹{breakdown.earnedNet.toLocaleString("en-IN")}</span>
                        </div>
                      </div>
                    )}

                    <div className="space-y-2">
                      <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Salary Components (editable)</Label>
                      {editComponents.length === 0 ? (
                        <p className="text-xs text-muted-foreground">No salary components found for this employee.</p>
                      ) : (
                        <div className="rounded-lg border divide-y">
                          {editComponents.map((c, i) => (
                            <div key={i} className="flex items-center gap-3 px-3 py-2">
                              <span className="flex-1 text-sm">{c.label}</span>
                              <div className="flex items-center gap-1">
                                <span className="text-xs text-muted-foreground">₹</span>
                                <Input type="number" value={c.monthly}
                                  onChange={e => setEditComponents(prev => prev.map((x, j) => j === i ? { ...x, monthly: Number(e.target.value) } : x))}
                                  className="h-7 w-28 text-xs text-right font-mono" />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}

                {/* MANUAL form */}
                {mode === "manual" && (
                  <div className="space-y-4">
                    {/* Earnings */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label className="text-sm font-semibold">Earnings</Label>
                        <Button type="button" size="sm" variant="outline" className="h-7 text-xs gap-1"
                          onClick={() => setEarnings(r => [...r, { label: "", amount: "" }])}>
                          <Plus className="h-3 w-3" /> Add
                        </Button>
                      </div>
                      {earnings.map((row, i) => (
                        <div key={i} className="flex gap-2">
                          <Input placeholder="e.g. Basic Salary" value={row.label}
                            onChange={e => setEarnings(r => r.map((x, j) => j === i ? { ...x, label: e.target.value } : x))} />
                          <Input type="number" min="0" placeholder="Amount" value={row.amount} className="w-32"
                            onChange={e => setEarnings(r => r.map((x, j) => j === i ? { ...x, amount: e.target.value } : x))} />
                          <Button type="button" size="icon" variant="ghost" className="h-9 w-9 shrink-0"
                            onClick={() => setEarnings(r => r.filter((_, j) => j !== i))}>
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>

                    {/* Deductions */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label className="text-sm font-semibold">Deductions</Label>
                        <Button type="button" size="sm" variant="outline" className="h-7 text-xs gap-1"
                          onClick={() => setDeductions(r => [...r, { label: "", amount: "" }])}>
                          <Plus className="h-3 w-3" /> Add
                        </Button>
                      </div>
                      {deductions.length === 0 && (
                        <p className="text-xs text-muted-foreground">No deductions added.</p>
                      )}
                      {deductions.map((row, i) => (
                        <div key={i} className="flex gap-2">
                          <Input placeholder="e.g. PF" value={row.label}
                            onChange={e => setDeductions(r => r.map((x, j) => j === i ? { ...x, label: e.target.value } : x))} />
                          <Input type="number" min="0" placeholder="Amount" value={row.amount} className="w-32"
                            onChange={e => setDeductions(r => r.map((x, j) => j === i ? { ...x, amount: e.target.value } : x))} />
                          <Button type="button" size="icon" variant="ghost" className="h-9 w-9 shrink-0"
                            onClick={() => setDeductions(r => r.filter((_, j) => j !== i))}>
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>

                    {/* Attendance */}
                    <div className="space-y-2">
                      <Label className="text-sm font-semibold">Attendance & Leave</Label>
                      <div className="grid grid-cols-2 gap-3">
                        {MANUAL_ATTENDANCE_FIELDS.map(([field, label]) => (
                          <div key={field} className="space-y-1">
                            <Label htmlFor={`att-${field}`} className="text-xs text-muted-foreground">{label}</Label>
                            <Input id={`att-${field}`} type="number" min="0" step="0.5"
                              value={attFields[field as keyof ManualAttendanceInput]}
                              onChange={e => setAttFields(a => ({ ...a, [field]: e.target.value }))} />
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Summary */}
                    <div className="rounded-lg border bg-muted/30 p-3 text-sm space-y-1">
                      <div className="flex justify-between"><span className="text-muted-foreground">Gross Earnings</span><span className="font-mono">₹{manualGross.toLocaleString("en-IN")}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Total Deductions</span><span className="font-mono text-rose-600">₹{manualDedTotal.toLocaleString("en-IN")}</span></div>
                      <div className="flex justify-between border-t pt-1 font-semibold">
                        <span>Net Pay</span>
                        <span className="font-mono text-emerald-600">₹{(manualGross - manualDedTotal).toLocaleString("en-IN")}</span>
                      </div>
                    </div>
                  </div>
                )}

                {results.length > 0 && (
                  <div className="space-y-1">
                    {results.map(r => (
                      <div key={r.id} className={`flex items-center gap-2 rounded-lg border p-2.5 text-xs ${r.ok ? "border-emerald-300 bg-emerald-50 dark:bg-emerald-950/20" : "border-rose-300 bg-rose-50 dark:bg-rose-950/20"}`}>
                        {r.ok ? <CheckCircle className="h-3.5 w-3.5 text-emerald-600 shrink-0" /> : <AlertCircle className="h-3.5 w-3.5 text-rose-600 shrink-0" />}
                        <span>{r.msg}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={close}>Close</Button>
            {step === "employee" && (
              <Button disabled={selectedEmps.length === 0} onClick={proceedToForm} className="bg-fuchsia-600 hover:bg-fuchsia-700 gap-1.5">
                Continue <ChevronRight className="h-4 w-4" />
              </Button>
            )}
            {step === "form" && (
              <>
                {empIndex > 0 && (
                  <Button variant="outline" onClick={() => loadEmpForm(empIndex - 1)} disabled={generating}>← Prev</Button>
                )}
                {results.find(r => r.id === selectedEmp?.auth_user_id)?.ok ? (
                  empIndex < selectedEmps.length - 1
                    ? <Button variant="outline" onClick={() => loadEmpForm(empIndex + 1)}>Next →</Button>
                    : <Button variant="outline" onClick={() => { setStep("employee"); setSelectedEmps([]); setResults([]); }}>Done</Button>
                ) : (
                  <Button disabled={generating || breakdownLoading} onClick={handleGenerate} className="bg-fuchsia-600 hover:bg-fuchsia-700">
                    {generating ? "Generating…" : `Generate${selectedEmps.length > 1 ? ` (${empIndex + 1}/${selectedEmps.length})` : ""}`}
                  </Button>
                )}
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function HRPayroll() {
  const { user } = useAuth();
  const now = new Date();
  const [selYear, setSelYear] = useState(now.getFullYear());
  const [selMonth, setSelMonth] = useState(now.getMonth() + 1);
  const [search, setSearch] = useState("");

  const { data: empData, isLoading: empLoading } = useEmployeesList(0, 500);
  const { data: periodPayslips, isLoading: slipsLoading } = usePayslipsByPeriod(selYear, selMonth);
  const { data: periodCtx } = usePayrollPeriodContext(selYear, selMonth);
  const { data: workTimings } = useWorkTimings();
  const invalidate = useInvalidatePayslips();

  const employees = empData?.data ?? [];
  const activeEmployees = employees.filter((e: any) =>
    e.status === "Active" && e.onboarded === true && e.hr_approved === true
  );

  const periodLabel = `${MONTHS[selMonth - 1]} ${selYear}`;
  const generatedSet = new Set((periodPayslips ?? []).map((p: any) => p.auth_user_id));
  const empByAuthId = new Map(employees.map((e: any) => [e.auth_user_id, e]));
  const period = new Date(selYear, selMonth - 1, 1).toLocaleString("default", { month: "long", year: "numeric" });
  const years = [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1];

  const totalGross = (periodPayslips ?? []).reduce((s: number, p: any) => s + Number(p.gross), 0);
  const totalNet = (periodPayslips ?? []).reduce((s: number, p: any) => s + Number(p.net), 0);

  const filteredSlips = (periodPayslips ?? []).filter((p: any) => {
    const emp = empByAuthId.get(p.auth_user_id);
    const name = emp ? `${emp.first_name} ${emp.last_name}` : "";
    return name.toLowerCase().includes(search.toLowerCase()) ||
      (emp?.emp_id ?? "").toLowerCase().includes(search.toLowerCase());
  });

  return (
    <PortalShell
      role="hr"
      title="Payroll"
      subtitle="Generate and manage employee payslips"
      actions={
        <div className="flex gap-2 items-center flex-wrap">
          <Select value={String(selMonth)} onValueChange={v => setSelMonth(Number(v))}>
            <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
            <SelectContent>{MONTHS.map((m, i) => <SelectItem key={m} value={String(i + 1)}>{m}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={String(selYear)} onValueChange={v => setSelYear(Number(v))}>
            <SelectTrigger className="w-24"><SelectValue /></SelectTrigger>
            <SelectContent>{years.map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent>
          </Select>
          <GeneratePayrollWizard
            employees={activeEmployees}
            generatedSet={generatedSet}
            selMonth={selMonth}
            selYear={selYear}
            workTimings={workTimings}
            user={user}
            onDone={() => invalidate()}
          />
        </div>
      }
    >
      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <StatCard label="Monthly Gross" value={totalGross > 0 ? `₹${(totalGross / 100000).toFixed(2)}L` : "—"} delta="Generated payslips" icon={DollarSign} tone="up" />
        <StatCard label="Monthly Net" value={totalNet > 0 ? `₹${(totalNet / 100000).toFixed(2)}L` : "—"} delta="After deductions" icon={TrendingUp} tone="up" />
        <StatCard label="On Payroll" value={String(activeEmployees.length)} delta="Active employees" icon={Users} />
        <StatCard label="Payslips Generated" value={String(periodPayslips?.length ?? 0)} delta={periodLabel} icon={Landmark} />
      </div>

      {/* Payslips table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <CardTitle className="flex items-center gap-2">
              Payslips — {periodLabel}
              <Badge variant="secondary" className="text-xs">{periodPayslips?.length ?? 0} generated</Badge>
            </CardTitle>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input placeholder="Search…" value={search} onChange={e => setSearch(e.target.value)} className="pl-8 h-8 w-44 text-xs" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          {slipsLoading ? (
            <div className="p-8 text-center text-sm text-muted-foreground">Loading…</div>
          ) : filteredSlips.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              No payslips generated for {periodLabel} yet. Click "Generate Payroll" to start.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Gross (₹)</TableHead>
                  <TableHead>Deductions (₹)</TableHead>
                  <TableHead>Net (₹)</TableHead>
                  <TableHead>Mode</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Generated</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSlips.map((p: any) => {
                  const emp = empByAuthId.get(p.auth_user_id);
                  return (
                    <TableRow key={p.id}>
                      <TableCell>
                        {emp
                          ? <EmployeeMasterData authUserId={p.auth_user_id} name={`${emp.first_name} ${emp.last_name}`} defaultTab="payroll" />
                          : <span className="font-mono text-xs text-muted-foreground">{p.auth_user_id?.slice(0, 8)}…</span>}
                        <div className="text-xs text-muted-foreground">{emp?.emp_id ?? emp?.email ?? "—"}</div>
                      </TableCell>
                      <TableCell><Badge variant="outline">{emp?.department ?? "—"}</Badge></TableCell>
                      <TableCell className="font-mono">₹{Number(p.gross).toLocaleString("en-IN")}</TableCell>
                      <TableCell className="font-mono text-rose-600">₹{Number(p.deductions).toLocaleString("en-IN")}</TableCell>
                      <TableCell className="font-mono font-semibold text-emerald-600">₹{Number(p.net).toLocaleString("en-IN")}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={p.payroll_mode === "manual" ? "border-amber-300 text-amber-700" : "border-blue-300 text-blue-700"}>
                          {p.payroll_mode === "manual" ? "Manual" : "Auto"}
                        </Badge>
                      </TableCell>
                      <TableCell><Badge variant={p.status === "Paid" ? "default" : "secondary"}>{p.status}</Badge></TableCell>
                      <TableCell className="text-xs text-muted-foreground">{new Date(p.generated_at).toLocaleDateString("en-IN")}</TableCell>
                      <TableCell>
                        <PayslipDownloadButton
                          payslip={p}
                          employee={{
                            name: emp ? `${emp.first_name} ${emp.last_name}` : `Employee`,
                            id: emp?.emp_id,
                            department: emp?.department,
                            jobTitle: emp?.job_title,
                          }}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </PortalShell>
  );
}
