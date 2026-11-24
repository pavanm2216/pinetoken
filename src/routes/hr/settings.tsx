import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { PortalShell } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Building2, Calendar, DollarSign, Bell, Loader2, Clock } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

export const Route = createFileRoute("/hr/settings")({ component: HRSettings });

type Settings = {
  company_name: string;
  industry: string;
  company_size: string;
  headquarters: string;
  fiscal_year_start: string;
  work_week: string;
  work_start_time: string;
  work_end_time: string;
  late_threshold: string;
  half_day_cutoff: string;
  leave_casual: number;
  leave_sick: number;
  leave_annual: number;
  leave_maternity: number;
  leave_paternity: number;
  monthly_leave_quota: number;
  leave_carry_forward: boolean;
  leave_medical_cert: boolean;
  payroll_cycle: string;
  payroll_cutoff_day: number;
  pay_day: number;
  currency: string;
  payroll_auto_run: boolean;
  notif_leave_request: boolean;
  notif_attendance_correction: boolean;
  notif_new_employee: boolean;
  notif_doc_expiry: boolean;
  notif_payroll_reminder: boolean;
  notif_performance_review: boolean;
};

const DEFAULTS: Settings = {
  company_name: "PineXtoken Labs",
  industry: "Technology",
  company_size: "1,240 employees",
  headquarters: "San Francisco, CA",
  fiscal_year_start: "jan",
  work_week: "mon-fri",
  work_start_time: "09:00",
  work_end_time: "18:00",
  late_threshold: "09:10",
  half_day_cutoff: "13:00",
  leave_casual: 12,
  leave_sick: 10,
  leave_annual: 21,
  leave_maternity: 180,
  leave_paternity: 15,
  monthly_leave_quota: 2,
  leave_carry_forward: true,
  leave_medical_cert: true,
  payroll_cycle: "monthly",
  payroll_cutoff_day: 25,
  pay_day: 30,
  currency: "usd",
  payroll_auto_run: false,
  notif_leave_request: true,
  notif_attendance_correction: true,
  notif_new_employee: true,
  notif_doc_expiry: true,
  notif_payroll_reminder: true,
  notif_performance_review: true,
};

function HRSettings() {
  const [s, setS] = useState<Settings>(DEFAULTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const qc = useQueryClient();

  useEffect(() => {
    supabase.from("hr_settings").select("*").eq("id", "singleton").single().then(({ data }) => {
      if (data) {
        setS({
          company_name: data.company_name ?? DEFAULTS.company_name,
          industry: data.industry ?? DEFAULTS.industry,
          company_size: data.company_size ?? DEFAULTS.company_size,
          headquarters: data.headquarters ?? DEFAULTS.headquarters,
          fiscal_year_start: data.fiscal_year_start ?? DEFAULTS.fiscal_year_start,
          work_week: data.work_week ?? DEFAULTS.work_week,
          work_start_time: data.work_start_time ?? DEFAULTS.work_start_time,
          work_end_time: data.work_end_time ?? DEFAULTS.work_end_time,
          late_threshold: data.late_threshold ?? DEFAULTS.late_threshold,
          half_day_cutoff: data.half_day_cutoff ?? DEFAULTS.half_day_cutoff,
          leave_casual: data.leave_casual ?? DEFAULTS.leave_casual,
          leave_sick: data.leave_sick ?? DEFAULTS.leave_sick,
          leave_annual: data.leave_annual ?? DEFAULTS.leave_annual,
          leave_maternity: data.leave_maternity ?? DEFAULTS.leave_maternity,
          leave_paternity: data.leave_paternity ?? DEFAULTS.leave_paternity,
          monthly_leave_quota: data.monthly_leave_quota ?? DEFAULTS.monthly_leave_quota,
          leave_carry_forward: data.leave_carry_forward ?? DEFAULTS.leave_carry_forward,
          leave_medical_cert: data.leave_medical_cert ?? DEFAULTS.leave_medical_cert,
          payroll_cycle: data.payroll_cycle ?? DEFAULTS.payroll_cycle,
          payroll_cutoff_day: data.payroll_cutoff_day ?? DEFAULTS.payroll_cutoff_day,
          pay_day: data.pay_day ?? DEFAULTS.pay_day,
          currency: data.currency ?? DEFAULTS.currency,
          payroll_auto_run: data.payroll_auto_run ?? DEFAULTS.payroll_auto_run,
          notif_leave_request: data.notif_leave_request ?? DEFAULTS.notif_leave_request,
          notif_attendance_correction: data.notif_attendance_correction ?? DEFAULTS.notif_attendance_correction,
          notif_new_employee: data.notif_new_employee ?? DEFAULTS.notif_new_employee,
          notif_doc_expiry: data.notif_doc_expiry ?? DEFAULTS.notif_doc_expiry,
          notif_payroll_reminder: data.notif_payroll_reminder ?? DEFAULTS.notif_payroll_reminder,
          notif_performance_review: data.notif_performance_review ?? DEFAULTS.notif_performance_review,
        });
      }
      setLoading(false);
    });
  }, []);

  const set = <K extends keyof Settings>(key: K, val: Settings[K]) =>
    setS((p) => ({ ...p, [key]: val }));

  async function save(fields: Partial<Settings>) {
    setSaving(true);
    const { error } = await supabase
      .from("hr_settings")
      .upsert({ id: "singleton", ...fields, updated_at: new Date().toISOString() });
    setSaving(false);
    if (error) { toast.error("Failed to save: " + error.message); return; }
    toast.success("Settings saved");
    if ("work_start_time" in fields) qc.invalidateQueries({ queryKey: ["work-timings"] });
    if ("leave_casual" in fields || "monthly_leave_quota" in fields) qc.invalidateQueries({ queryKey: ["leave-quota"] });
  }

  if (loading) return (
    <PortalShell role="hr" title="Settings" subtitle="Configure HR module preferences">
      <div className="flex items-center gap-2 text-muted-foreground text-sm"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</div>
    </PortalShell>
  );

  return (
    <PortalShell role="hr" title="Settings" subtitle="Configure HR module preferences">
      <Tabs defaultValue="company">
        <TabsList className="flex-wrap h-auto gap-1">
          <TabsTrigger value="company"><Building2 className="h-4 w-4 mr-1" /> Company</TabsTrigger>
          <TabsTrigger value="leave"><Calendar className="h-4 w-4 mr-1" /> Leave Policy</TabsTrigger>
          <TabsTrigger value="payroll"><DollarSign className="h-4 w-4 mr-1" /> Payroll</TabsTrigger>
          <TabsTrigger value="timings"><Clock className="h-4 w-4 mr-1" /> Work Timings</TabsTrigger>
          <TabsTrigger value="notifications"><Bell className="h-4 w-4 mr-1" /> Notifications</TabsTrigger>
        </TabsList>

        {/* COMPANY */}
        <TabsContent value="company">
          <Card>
            <CardHeader><CardTitle>Company Information</CardTitle></CardHeader>
            <CardContent className="space-y-4 max-w-lg">
              <div className="space-y-1.5">
                <Label>Company Name</Label>
                <Input value={s.company_name} onChange={(e) => set("company_name", e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Industry</Label>
                  <Input value={s.industry} onChange={(e) => set("industry", e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Company Size</Label>
                  <Input value={s.company_size} onChange={(e) => set("company_size", e.target.value)} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Headquarters</Label>
                <Input value={s.headquarters} onChange={(e) => set("headquarters", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Fiscal Year Start</Label>
                <Select value={s.fiscal_year_start} onValueChange={(v) => set("fiscal_year_start", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[["jan","January"],["apr","April"],["jul","July"],["oct","October"]].map(([v,l]) => (
                      <SelectItem key={v} value={v}>{l}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Work Week</Label>
                <Select value={s.work_week} onValueChange={(v) => set("work_week", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="mon-fri">Monday – Friday</SelectItem>
                    <SelectItem value="mon-sat">Monday – Saturday</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button disabled={saving} onClick={() => save({
                company_name: s.company_name, industry: s.industry, company_size: s.company_size,
                headquarters: s.headquarters, fiscal_year_start: s.fiscal_year_start, work_week: s.work_week,
              })}>
                {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />} Save Changes
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* LEAVE */}
        <TabsContent value="leave">
          <Card>
            <CardHeader><CardTitle>Leave Policy Configuration</CardTitle></CardHeader>
            <CardContent className="space-y-4 max-w-lg">
              {([
                ["leave_casual", "Casual Leave (days/year)"],
                ["leave_sick", "Sick Leave (days/year)"],
                ["leave_annual", "Annual Leave (days/year)"],
              ] as [keyof Settings, string][]).map(([key, label]) => (
                <div key={key} className="space-y-1.5">
                  <Label>{label}</Label>
                  <Input type="number" value={s[key] as number} className="w-32"
                    onChange={(e) => set(key, Number(e.target.value))} />
                </div>
              ))}
              <div className="space-y-1.5">
                <Label>Monthly Leave Quota</Label>
                <Input type="number" min={0} value={s.monthly_leave_quota} className="w-32"
                  onChange={(e) => set("monthly_leave_quota", Number(e.target.value))} />
                <p className="text-xs text-muted-foreground">Free leaves per employee per month — beyond this is LOP</p>
              </div>
              {([
                ["leave_carry_forward", "Carry Forward Unused Leaves", "Allow employees to carry forward unused leaves to next year"],
                ["leave_medical_cert", "Require Medical Certificate", "For sick leave beyond 3 consecutive days"],
              ] as [keyof Settings, string, string][]).map(([key, label, desc]) => (
                <div key={key} className="flex items-center justify-between rounded-lg border p-4">
                  <div>
                    <div className="font-medium text-sm">{label}</div>
                    <div className="text-xs text-muted-foreground">{desc}</div>
                  </div>
                  <Switch checked={s[key] as boolean} onCheckedChange={(v) => set(key, v)} />
                </div>
              ))}
              <Button disabled={saving} onClick={() => save({
                leave_casual: s.leave_casual, leave_sick: s.leave_sick, leave_annual: s.leave_annual,
                leave_carry_forward: s.leave_carry_forward, leave_medical_cert: s.leave_medical_cert,
                monthly_leave_quota: s.monthly_leave_quota,
              })}>
                {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />} Save Policy
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* WORK TIMINGS */}
        <TabsContent value="timings">
          <Card>
            <CardHeader><CardTitle>Work Timings</CardTitle></CardHeader>
            <CardContent className="space-y-4 max-w-lg">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Office Start Time</Label>
                  <Input type="time" value={s.work_start_time} onChange={(e) => set("work_start_time", e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Office End Time</Label>
                  <Input type="time" value={s.work_end_time} onChange={(e) => set("work_end_time", e.target.value)} />
                </div>
              </div>
              <div className="rounded-lg border bg-muted/30 p-4 text-sm space-y-1.5">
                <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">Auto-calculated thresholds</div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Working hours</span>
                  <span className="font-medium">{s.work_start_time} – {s.work_end_time}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Present until (grace 10 min)</span>
                  <span className="font-medium text-emerald-600">{(() => { const [h,m] = s.work_start_time.split(":").map(Number); const t = h*60+m+10; return `${String(Math.floor(t/60)).padStart(2,"0")}:${String(t%60).padStart(2,"0")}`; })()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Late after grace period</span>
                  <span className="font-medium text-amber-600">{(() => { const [h,m] = s.work_start_time.split(":").map(Number); const t = h*60+m+10; return `${String(Math.floor(t/60)).padStart(2,"0")}:${String(t%60).padStart(2,"0")}`; })()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Half Day from (start + 3 hrs)</span>
                  <span className="font-medium text-rose-600">{(() => { const [h,m] = s.work_start_time.split(":").map(Number); const t = h*60+m+180; return `${String(Math.floor(t/60)).padStart(2,"0")}:${String(t%60).padStart(2,"0")}`; })()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Absent from (start + 3 hrs 30 min)</span>
                  <span className="font-medium text-rose-600">{(() => { const [h,m] = s.work_start_time.split(":").map(Number); const t = h*60+m+210; return `${String(Math.floor(t/60)).padStart(2,"0")}:${String(t%60).padStart(2,"0")}`; })()}</span>
                </div>
              </div>
              <Button disabled={saving} onClick={() => save({
                work_start_time: s.work_start_time, work_end_time: s.work_end_time,
              })}>
                {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />} Save Timings
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* PAYROLL */}
        <TabsContent value="payroll">
          <Card>
            <CardHeader><CardTitle>Payroll Settings</CardTitle></CardHeader>
            <CardContent className="space-y-4 max-w-lg">
              <div className="space-y-1.5">
                <Label>Payroll Cycle</Label>
                <Select value={s.payroll_cycle} onValueChange={(v) => set("payroll_cycle", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="biweekly">Bi-weekly</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Payroll Cutoff Day</Label>
                <Input type="number" value={s.payroll_cutoff_day} className="w-32"
                  onChange={(e) => set("payroll_cutoff_day", Number(e.target.value))} />
              </div>
              <div className="space-y-1.5">
                <Label>Pay Day</Label>
                <Input type="number" value={s.pay_day} className="w-32"
                  onChange={(e) => set("pay_day", Number(e.target.value))} />
              </div>
              <div className="space-y-1.5">
                <Label>Currency</Label>
                <Select value={s.currency} onValueChange={(v) => set("currency", v)}>
                  <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="usd">USD ($)</SelectItem>
                    <SelectItem value="inr">INR (₹)</SelectItem>
                    <SelectItem value="eur">EUR (€)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center justify-between rounded-lg border p-4">
                <div>
                  <div className="font-medium text-sm">Auto-run Payroll</div>
                  <div className="text-xs text-muted-foreground">Automatically process payroll on cutoff date</div>
                </div>
                <Switch checked={s.payroll_auto_run} onCheckedChange={(v) => set("payroll_auto_run", v)} />
              </div>
              <Button disabled={saving} onClick={() => save({
                payroll_cycle: s.payroll_cycle, payroll_cutoff_day: s.payroll_cutoff_day,
                pay_day: s.pay_day, currency: s.currency, payroll_auto_run: s.payroll_auto_run,
              })}>
                {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />} Save Settings
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* NOTIFICATIONS */}
        <TabsContent value="notifications">
          <Card>
            <CardHeader><CardTitle>Notification Preferences</CardTitle></CardHeader>
            <CardContent className="space-y-3 max-w-lg">
              {([
                ["notif_leave_request", "Leave Request Submitted", "Notify when an employee submits a leave request"],
                ["notif_attendance_correction", "Attendance Correction Request", "Notify when an employee requests attendance correction"],
                ["notif_new_employee", "New Employee Joined", "Notify HR team when a new employee is onboarded"],
                ["notif_doc_expiry", "Document Expiry Alert", "Alert 30 days before document expiry"],
                ["notif_payroll_reminder", "Payroll Run Reminder", "Remind 3 days before payroll cutoff"],
                ["notif_performance_review", "Performance Review Due", "Notify when review cycle is approaching deadline"],
              ] as [keyof Settings, string, string][]).map(([key, label, desc]) => (
                <div key={key} className="flex items-center justify-between rounded-lg border p-4">
                  <div>
                    <div className="font-medium text-sm">{label}</div>
                    <div className="text-xs text-muted-foreground">{desc}</div>
                  </div>
                  <Switch checked={s[key] as boolean} onCheckedChange={(v) => set(key, v)} />
                </div>
              ))}
              <Button disabled={saving} onClick={() => save({
                notif_leave_request: s.notif_leave_request, notif_attendance_correction: s.notif_attendance_correction,
                notif_new_employee: s.notif_new_employee, notif_doc_expiry: s.notif_doc_expiry,
                notif_payroll_reminder: s.notif_payroll_reminder, notif_performance_review: s.notif_performance_review,
              })}>
                {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />} Save Preferences
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </PortalShell>
  );
}
