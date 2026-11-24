import { createFileRoute } from "@tanstack/react-router";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import React, { useState, useEffect, useMemo } from "react";
import { Plus, Calendar, PlaneTakeoff, Stethoscope, Home, Clock, Loader2, AlertCircle, Trash2, Gift } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { calculateWorkingDays, workingDaysSummary } from "@/lib/working-days";
import { useLeaveTypes, useLeaveQuota } from "@/lib/queries";
import { cancelLeaveRequest } from "@/lib/leave-workflow";
import { submitLeaveRequest } from "@/lib/leave-workflow";

export const Route = createFileRoute("/employee/leaves")({ component: EmployeeLeaves });

const TYPE_META: Record<string, { icon: React.ElementType; color: string }> = {
  "Casual Leave":   { icon: Calendar,    color: "bg-sky-500" },
  "Sick Leave":     { icon: Stethoscope, color: "bg-rose-500" },
  "Annual Leave":   { icon: PlaneTakeoff, color: "bg-emerald-500" },
  "Work From Home": { icon: Home,        color: "bg-violet-500" },
};

const holidayTypeColor: Record<string, string> = {
  National: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  Festival: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  Optional: "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300",
};

type LeaveType = { name: string; days: number };
type LeaveRow = {
  id: string; type: string; from_date: string; to_date: string;
  days: number; lop_days: number | null; reason: string | null; status: string;
  manager_comment: string | null; hr_comment: string | null;
};

type Holiday = {
  id: string;
  name: string;
  date: string;
  type: string;
  applicable: string;
};

function statusBadge(status: string) {
  return (
    <Badge variant={status === "HR Approved" ? "default" : status === "Rejected" ? "destructive" : "secondary"}>
      {status}
    </Badge>
  );
}

const MONTHLY_FREE_QUOTA = 2; // fallback — overridden per component

function lopPreview(usedThisMonth: number, newDays: number) {
  const free = Math.max(0, MONTHLY_FREE_QUOTA - usedThisMonth);
  const lop = Math.max(0, newDays - free);
  return { free: Math.min(newDays, free), lop };
}

function ApplyLeaveDialog({ leaveTypes, holidayDates, usedThisMonth, onApplied }: {
  leaveTypes: LeaveType[]; holidayDates: string[]; usedThisMonth: number; onApplied: () => void;
}) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ type: "", from: "", to: "", reason: "" });
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  useEffect(() => {
    if (leaveTypes.length && !form.type) setForm(f => ({ ...f, type: leaveTypes[0].name }));
  }, [leaveTypes]);

  const preview = useMemo(() => {
    if (!form.from || !form.to || form.to < form.from) return null;
    return workingDaysSummary(form.from, form.to, holidayDates);
  }, [form.from, form.to, holidayDates]);

  const lopInfo = useMemo(() => {
    if (!preview || preview.working === 0) return null;
    return lopPreview(usedThisMonth, preview.working);
  }, [preview, usedThisMonth]);

  const handleSubmit = async () => {
    if (!form.type) return toast.error("Please select a leave type");
    if (!form.from || !form.to) return toast.error("Please select dates");
    if (form.to < form.from) return toast.error("End date must be after start date");
    const days = calculateWorkingDays(form.from, form.to, holidayDates);
    if (days === 0) return toast.error("Selected dates fall entirely on weekends or holidays");
    const lop = lopPreview(usedThisMonth, days).lop;
    setLoading(true);
    const { error } = await submitLeaveRequest({
      userId: user!.id,
      userName: user!.name,
      applicantRole: "employee",
      type: form.type,
      fromDate: form.from,
      toDate: form.to,
      days,
      lopDays: lop,
      reason: form.reason,
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success(`Leave submitted — ${days} day${days !== 1 ? "s" : ""}${lop > 0 ? ` (${lop} LOP)` : ""}`);
    setOpen(false);
    setForm({ type: leaveTypes[0]?.name ?? "", from: "", to: "", reason: "" });
    onApplied();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button><Plus className="h-4 w-4 mr-2" /> Apply for Leave</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Apply for Leave</DialogTitle></DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid gap-2">
            <Label>Leave type</Label>
            <Select value={form.type} onValueChange={v => set("type", v)}>
              <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
              <SelectContent>
                {leaveTypes.map(lt => (
                  <SelectItem key={lt.name} value={lt.name}>{lt.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2"><Label>From</Label><Input type="date" value={form.from} onChange={e => set("from", e.target.value)} /></div>
            <div className="grid gap-2"><Label>To</Label><Input type="date" value={form.to} onChange={e => set("to", e.target.value)} /></div>
          </div>

          {preview && (
            <div className={`rounded-lg border p-3 text-sm space-y-1 ${
              preview.working === 0 ? "border-rose-300 bg-rose-50 dark:bg-rose-900/20" : "border-emerald-300 bg-emerald-50 dark:bg-emerald-900/20"
            }`}>
              {preview.working === 0 ? (
                <div className="flex items-center gap-2 text-rose-600 font-medium">
                  <AlertCircle className="h-4 w-4" />
                  No working days — all dates are weekends or holidays
                </div>
              ) : (
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-semibold">
                  ✅ {preview.working} working day{preview.working !== 1 ? "s" : ""} will be deducted
                </div>
              )}
              {lopInfo && lopInfo.lop > 0 && (
                <div className="flex items-center gap-2 text-rose-600 font-medium text-xs mt-1">
                  <AlertCircle className="h-3.5 w-3.5" />
                  {lopInfo.lop} day{lopInfo.lop !== 1 ? "s" : ""} will be Loss of Pay (monthly quota of {MONTHLY_FREE_QUOTA} exceeded)
                </div>
              )}
              <div className="flex gap-4 text-xs text-muted-foreground">
                {preview.weekends > 0 && <span>🚫 {preview.weekends} weekend day{preview.weekends !== 1 ? "s" : ""} skipped</span>}
                {preview.holidays > 0 && <span>🎉 {preview.holidays} public holiday{preview.holidays !== 1 ? "s" : ""} skipped</span>}
              </div>
            </div>
          )}

          <div className="grid gap-2"><Label>Reason</Label><Textarea rows={3} placeholder="Brief description…" value={form.reason} onChange={e => set("reason", e.target.value)} /></div>
        </div>
        <DialogFooter>
          <Button onClick={handleSubmit} disabled={loading || preview?.working === 0}>
            {loading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            Submit Request
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function EmployeeLeaves() {
  const { user } = useAuth();
  const [leaveRequests, setLeaveRequests] = useState<LeaveRow[]>([]);
  const [holidayDates, setHolidayDates] = useState<string[]>([]);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loading, setLoading] = useState(true);
  const [holidaysLoading, setHolidaysLoading] = useState(true);

  const { data: leaveTypesData, isLoading: typesLoading } = useLeaveTypes();
  const { data: leaveQuotaData } = useLeaveQuota();
  const leaveTypes: LeaveType[] = leaveQuotaData?.types ?? leaveTypesData ?? [];
  const MONTHLY_FREE_QUOTA = leaveQuotaData?.monthlyQuota ?? 2;
  const [seedingHolidays, setSeedingHolidays] = useState(false);
  const [userLocation, setUserLocation] = useState<string | null>(null);

  const fetchHolidays = () => {
    supabase.from("holidays").select("*").order("date")
      .then(({ data }) => {
        const allHolidays = (data ?? []) as Holiday[];
        setHolidays(allHolidays);
        setHolidayDates(allHolidays.map((h) => h.date));
        setHolidaysLoading(false);
      });
  };

  const fetchLeaves = () => {
    if (!user) return;
    supabase.from("leave_requests")
      .select("id,type,from_date,to_date,days,lop_days,reason,status,manager_comment,hr_comment")
      .eq("auth_user_id", user.id).order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) toast.error(error.message);
        else setLeaveRequests((data as LeaveRow[]) ?? []);
        setLoading(false);
      });
  };

  const handleSeedHolidays = async () => {
    try {
      setSeedingHolidays(true);
      const { seedHolidays } = await import("@/lib/seed-holidays");
      await seedHolidays();
      setHolidaysLoading(true);
      fetchHolidays();
      toast.success("Holidays loaded successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to load holidays");
    } finally {
      setSeedingHolidays(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    
    supabase.from("employees").select("location").eq("auth_user_id", user.id).single()
      .then(({ data }) => {
        if (data?.location) setUserLocation(data.location);
      });

    fetchLeaves();
    fetchHolidays();
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const ch = supabase.channel("emp-leaves-rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "leave_requests", filter: `auth_user_id=eq.${user.id}` }, fetchLeaves)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user]);

  const balances = useMemo(() => {
    const usedMap: Record<string, number> = {};
    leaveRequests.forEach(r => {
      if (r.status === "HR Approved") usedMap[r.type] = (usedMap[r.type] ?? 0) + r.days;
    });
    return leaveTypes.map(lt => ({
      type: lt.name,
      total: lt.days,
      used: usedMap[lt.name] ?? 0,
      ...(TYPE_META[lt.name] ?? { icon: Calendar, color: "bg-sky-500" }),
    }));
  }, [leaveRequests, leaveTypes]);

  const now = new Date();
  const year = now.getFullYear(), month = now.getMonth();

  const [calYear, setCalYear] = useState(year);
  const [calMonth, setCalMonth] = useState(month);

  const calMonthName = new Date(calYear, calMonth, 1).toLocaleString("default", { month: "long" });
  const calDaysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const calFirstDayOfWeek = new Date(calYear, calMonth, 1).getDay();

  const prevMonth = () => { if (calMonth === 0) { setCalMonth(11); setCalYear(y => y - 1); } else setCalMonth(m => m - 1); };
  const nextMonth = () => { if (calMonth === 11) { setCalMonth(0); setCalYear(y => y + 1); } else setCalMonth(m => m + 1); };

  const usedThisMonth = useMemo(() => {
    const ym = `${year}-${String(month + 1).padStart(2, "0")}`;
    return leaveRequests
      .filter(r => r.status === "HR Approved" && r.from_date.startsWith(ym))
      .reduce((s, r) => s + r.days, 0);
  }, [leaveRequests, year, month]);

  const lopThisMonth = useMemo(() => {
    const ym = `${year}-${String(month + 1).padStart(2, "0")}`;
    return leaveRequests
      .filter(r => r.status === "HR Approved" && r.from_date.startsWith(ym))
      .reduce((s, r) => s + (r.lop_days ?? 0), 0);
  }, [leaveRequests, year, month]);

  const monthName = now.toLocaleString("default", { month: "long" });
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay();

  const dayStatusMap = useMemo(() => {
    const map: Record<number, "approved" | "pending"> = {};
    leaveRequests.forEach(r => {
      if (r.status === "Rejected") return;
      const from = new Date(r.from_date), to = new Date(r.to_date);
      for (let d = new Date(from); d <= to; d.setDate(d.getDate() + 1)) {
        if (d.getFullYear() === calYear && d.getMonth() === calMonth) {
          const day = d.getDate();
          if (r.status === "HR Approved") map[day] = "approved";
          else if (!map[day]) map[day] = "pending";
        }
      }
    });
    return map;
  }, [leaveRequests, calYear, calMonth]);

  const upcomingLeaves = useMemo(() =>
    leaveRequests.filter(r => r.status !== "Rejected" && new Date(r.from_date) >= new Date(now.toDateString())).slice(0, 5),
    [leaveRequests]
  );

  return (
    <PortalShell role="employee" title="Leave" subtitle="Balances, requests and calendar"
      actions={<ApplyLeaveDialog leaveTypes={leaveTypes} holidayDates={holidayDates} usedThisMonth={usedThisMonth} onApplied={fetchLeaves} />}>

      {/* ── Hero Summary Panel ── */}
      {(() => {
        const totalAllotted = balances.reduce((s, b) => s + b.total, 0);
        const totalUsed     = balances.reduce((s, b) => s + b.used,  0);
        const totalLeft     = totalAllotted - totalUsed;
        const pctUsed       = totalAllotted > 0 ? Math.round((totalUsed / totalAllotted) * 100) : 0;
        const qPct          = Math.min(100, (usedThisMonth / MONTHLY_FREE_QUOTA) * 100);
        const qRemaining    = Math.max(0, MONTHLY_FREE_QUOTA - usedThisMonth);
        const isOver        = usedThisMonth > MONTHLY_FREE_QUOTA;
        const isAtLimit     = usedThisMonth === MONTHLY_FREE_QUOTA;
        const typeColors: Record<string, { bar: string; ring: string; text: string; bg: string; icon: string }> = {
          "Annual Leave":   { bar: "bg-emerald-500", ring: "ring-emerald-500/30", text: "text-emerald-400", bg: "bg-emerald-500/10", icon: "text-emerald-400" },
          "Casual Leave":   { bar: "bg-sky-500",     ring: "ring-sky-500/30",     text: "text-sky-400",     bg: "bg-sky-500/10",     icon: "text-sky-400" },
          "Sick Leave":     { bar: "bg-rose-500",    ring: "ring-rose-500/30",    text: "text-rose-400",    bg: "bg-rose-500/10",    icon: "text-rose-400" },
          "Work From Home": { bar: "bg-violet-500",  ring: "ring-violet-500/30",  text: "text-violet-400",  bg: "bg-violet-500/10",  icon: "text-violet-400" },
        };
        return (
          <div className="rounded-2xl border border-white/8 bg-card overflow-hidden shadow-lg">
            {/* Top row */}
            <div className="grid md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/8">
              {/* Total balance */}
              <div className="p-6 flex items-center gap-5">
                <div className="relative flex-shrink-0">
                  <svg className="w-20 h-20 -rotate-90" viewBox="0 0 36 36">
                    <circle cx="18" cy="18" r="15.9" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-white/8" />
                    <circle cx="18" cy="18" r="15.9" fill="none" stroke="currentColor" strokeWidth="2.5"
                      strokeDasharray={`${pctUsed} ${100 - pctUsed}`} strokeLinecap="round"
                      className="text-primary transition-all duration-700" />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-sm font-bold">{pctUsed}%</span>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-widest mb-1">Total Balance</p>
                  <p className="text-4xl font-black text-foreground">{totalLeft}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{totalUsed} used of {totalAllotted} days</p>
                </div>
              </div>

              {/* Monthly quota */}
              <div className={`p-6 ${
                isOver ? "bg-rose-500/10" : isAtLimit ? "bg-amber-500/10" : "bg-emerald-500/5"
              }`}>
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-widest">{monthName} Quota</p>
                    <div className="flex items-baseline gap-1.5 mt-1">
                      <span className={`text-3xl font-black ${
                        isOver ? "text-rose-400" : isAtLimit ? "text-amber-400" : "text-emerald-400"
                      }`}>{usedThisMonth}</span>
                      <span className="text-sm text-muted-foreground">/ {MONTHLY_FREE_QUOTA} days</span>
                    </div>
                  </div>
                  {lopThisMonth > 0
                    ? <Badge variant="destructive" className="text-xs">⚠ {lopThisMonth} LOP</Badge>
                    : !isOver && !isAtLimit
                    ? <Badge className="bg-emerald-500/20 text-emerald-400 border-0 text-xs">{qRemaining} free</Badge>
                    : <Badge className="bg-amber-500/20 text-amber-400 border-0 text-xs">Quota full</Badge>
                  }
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                  <div className={`h-full rounded-full transition-all duration-700 ${
                    isOver ? "bg-rose-500" : isAtLimit ? "bg-amber-500" : "bg-emerald-500"
                  }`} style={{ width: `${qPct}%` }} />
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  {isOver ? `${usedThisMonth - MONTHLY_FREE_QUOTA} day(s) over — Loss of Pay applies`
                    : isAtLimit ? "Quota reached — further leaves are Loss of Pay"
                    : `${qRemaining} free day${qRemaining !== 1 ? "s" : ""} left this month`}
                </p>
              </div>

              {/* Quick stats */}
              <div className="p-6 grid grid-cols-2 gap-4">
                {[
                  { label: "Approved",  val: leaveRequests.filter(r => r.status === "HR Approved").length,  color: "text-emerald-400" },
                  { label: "Pending",   val: leaveRequests.filter(r => r.status === "Pending").length,       color: "text-amber-400" },
                  { label: "Rejected",  val: leaveRequests.filter(r => r.status === "Rejected").length,      color: "text-rose-400" },
                  { label: "LOP Days",  val: lopThisMonth,                                                    color: "text-orange-400" },
                ].map(({ label, val, color }) => (
                  <div key={label} className="rounded-xl bg-white/5 p-3">
                    <p className={`text-2xl font-black ${color}`}>{val}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Leave type strip */}
            <div className="border-t border-white/8 px-4 py-3">
              {typesLoading ? (
                <div className="flex gap-3">{[1,2,3,4].map(i => <div key={i} className="h-16 w-40 rounded-xl bg-white/5 animate-pulse flex-shrink-0" />)}</div>
              ) : (
                <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-none">
                  {balances.map(b => {
                    const pct = b.total > 0 ? Math.min(100, (b.used / b.total) * 100) : 0;
                    const c = typeColors[b.type] ?? { bar: "bg-slate-500", ring: "ring-slate-500/30", text: "text-slate-400", bg: "bg-slate-500/10", icon: "text-slate-400" };
                    const Icon = b.icon;
                    return (
                      <div key={b.type} className={`flex-shrink-0 w-44 rounded-xl border border-white/8 ${c.bg} ring-1 ${c.ring} p-3 space-y-2`}>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground truncate pr-1">{b.type}</span>
                          <Icon className={`h-3.5 w-3.5 flex-shrink-0 ${c.icon}`} />
                        </div>
                        <div className="flex items-baseline gap-1">
                          <span className={`text-xl font-black ${c.text}`}>{b.total - b.used}</span>
                          <span className="text-xs text-muted-foreground">/ {b.total}</span>
                        </div>
                        <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
                          <div className={`h-full rounded-full ${c.bar} transition-all duration-500`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      <Tabs defaultValue="balance">
        <TabsList>
          <TabsTrigger value="balance">Leave Balance</TabsTrigger>
          <TabsTrigger value="history">Leave History</TabsTrigger>
          <TabsTrigger value="calendar">Leave Calendar</TabsTrigger>
          <TabsTrigger value="holidays">Holidays</TabsTrigger>
        </TabsList>

        <TabsContent value="balance">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>Utilization</CardTitle></CardHeader>
              <CardContent className="space-y-5">
                {typesLoading ? (
                  <div className="space-y-3">{[1,2,3,4].map(i => <div key={i} className="h-8 rounded bg-muted animate-pulse" />)}</div>
                ) : balances.map((b) => (
                  <div key={b.type} className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <div className={`h-2.5 w-2.5 rounded-full ${b.color}`} />
                        <span className="font-medium">{b.type}</span>
                      </div>
                      <span className="text-muted-foreground">{b.used} used / {b.total} total</span>
                    </div>
                    <Progress value={(b.used / b.total) * 100} className="h-2" />
                    <div className="text-xs text-muted-foreground">{b.total - b.used} days remaining</div>
                  </div>
                ))}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><Clock className="h-4 w-4" /> Leave Policy</CardTitle></CardHeader>
              <CardContent className="space-y-3 text-sm">
                {[
                  ["Carry forward limit", "10 days (Casual + Annual)"],
                  ["Encashment", "Up to 5 days/year"],
                  ["Notice period", "2 days for casual, 7 days for annual"],
                  ["Sick leave proof", "Medical certificate for >2 days"],
                  ["WFH limit", "Max 3 days/week"],
                  ["Comp off validity", "30 days from earned date"],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between border-b pb-2 last:border-0">
                    <span className="text-muted-foreground">{k}</span>
                    <span className="font-medium text-right max-w-[55%]">{v}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardHeader><CardTitle>My Leave Requests</CardTitle></CardHeader>
            <CardContent className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Type</TableHead>
                    <TableHead>From</TableHead>
                    <TableHead>To</TableHead>
                    <TableHead>Days</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Rejection Reason</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin inline mr-2" />Loading…</TableCell></TableRow>
                  ) : leaveRequests.length === 0 ? (
                    <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No leave requests yet.</TableCell></TableRow>
                  ) : leaveRequests.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell>{r.type}</TableCell>
                      <TableCell>{r.from_date}</TableCell>
                      <TableCell>{r.to_date}</TableCell>
                      <TableCell>{r.days}</TableCell>
                      <TableCell className="text-muted-foreground text-sm max-w-[140px] truncate">{r.reason}</TableCell>
                      <TableCell>{statusBadge(r.status)}</TableCell>
                      <TableCell className="text-sm text-rose-600">
                        {r.status === "Rejected" ? (r.manager_comment || r.hr_comment || "—") : "—"}
                      </TableCell>
                      <TableCell>
                        {r.status === "Pending" && (
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-rose-500 hover:text-rose-700"
                            onClick={async () => {
                              if (!confirm("Cancel this leave request?")) return;
                              const { error } = await cancelLeaveRequest(r.id, user!.id);
                              if (error) toast.error(error.message);
                              else { toast.success("Leave request cancelled"); fetchLeaves(); }
                            }}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="calendar">
          {(() => {
            // build a map: date-string -> holiday
            const holidayMap: Record<string, Holiday> = {};
            holidays.forEach(h => { holidayMap[h.date] = h; });

            // per-type calendar colours
            const holidayCalColor: Record<string, { cell: string; dot: string; label: string }> = {
              National: {
                cell:  "bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-900/40 dark:text-blue-200 dark:border-blue-700",
                dot:   "bg-blue-500",
                label: "National",
              },
              Festival: {
                cell:  "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-900/40 dark:text-amber-200 dark:border-amber-700",
                dot:   "bg-amber-500",
                label: "Festival",
              },
              Optional: {
                cell:  "bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-900/40 dark:text-purple-200 dark:border-purple-700",
                dot:   "bg-purple-500",
                label: "Optional",
              },
            };

            return (
              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <CardTitle>Leave Calendar — {calMonthName} {calYear}</CardTitle>
                    <div className="flex items-center gap-1">
                      <Button variant="outline" size="icon" className="h-7 w-7" onClick={prevMonth}>‹</Button>
                      {(calYear !== year || calMonth !== month) && (
                        <Button variant="ghost" size="sm" className="h-7 text-xs px-2" onClick={() => { setCalYear(year); setCalMonth(month); }}>Today</Button>
                      )}
                      <Button variant="outline" size="icon" className="h-7 w-7" onClick={nextMonth}>›</Button>
                    </div>
                    {/* Legend */}
                    <div className="flex flex-wrap gap-3 text-xs">
                      <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-rose-200 border border-rose-300 inline-block" /> Approved leave</span>
                      <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-amber-200 border border-amber-300 inline-block" /> Pending leave</span>
                      <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-blue-500 inline-block" /> National holiday</span>
                      <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-amber-500 inline-block" /> Festival holiday</span>
                      <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-purple-500 inline-block" /> Optional holiday</span>
                      <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-muted border inline-block" /> Weekend</span>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Day headers */}
                  <div className="grid grid-cols-7 gap-1 text-center">
                    {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(d => (
                      <div key={d} className="text-xs font-semibold text-muted-foreground py-1">{d}</div>
                    ))}
                  </div>

                  {/* Day cells */}
                  <div className="grid grid-cols-7 gap-1">
                    {Array.from({ length: calFirstDayOfWeek }, (_, i) => <div key={`e${i}`} />)}
                    {Array.from({ length: calDaysInMonth }, (_, i) => {
                      const d = i + 1;
                      const dateStr = `${calYear}-${String(calMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
                      const dow = new Date(calYear, calMonth, d).getDay();
                      const isWeekend = dow === 0 || dow === 6;
                      const isToday = calYear === year && calMonth === month && d === now.getDate();
                      const ls = dayStatusMap[d];
                      const holiday = holidayMap[dateStr];
                      const hColor = holiday ? (holidayCalColor[holiday.type] ?? holidayCalColor.National) : null;

                      let cellClass = "bg-card border-border text-foreground";
                      if (isWeekend)          cellClass = "bg-muted/60 text-muted-foreground border-transparent";
                      if (holiday && hColor)  cellClass = hColor.cell;
                      if (ls === "approved")  cellClass = "bg-rose-100 text-rose-700 border-rose-300 dark:bg-rose-900/30 dark:text-rose-300 dark:border-rose-700";
                      if (ls === "pending")   cellClass = "bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-700";
                      if (isToday && !ls && !holiday) cellClass = "bg-primary text-primary-foreground border-primary";

                      return (
                        <div
                          key={d}
                          title={holiday ? `${holiday.name} (${holiday.type})` : undefined}
                          className={`relative aspect-square rounded-xl flex flex-col items-center justify-center text-sm font-medium border cursor-default select-none transition-colors ${
                            cellClass
                          } ${holiday ? "ring-1 ring-inset " + (hColor?.dot.replace("bg-", "ring-") ?? "") : ""}`}
                        >
                          <span>{d}</span>
                          {holiday && hColor && (
                            <span className={`absolute bottom-1 h-1.5 w-1.5 rounded-full ${hColor.dot}`} />
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Holidays this month */}
                  {(() => {
                    const thisMonthHolidays = holidays.filter(h => h.date.startsWith(`${calYear}-${String(calMonth + 1).padStart(2, "0")}`));
                    if (thisMonthHolidays.length === 0) return null;
                    return (
                      <div className="space-y-2 pt-2 border-t">
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Holidays this month</p>
                        <div className="flex flex-wrap gap-2">
                          {thisMonthHolidays.map(h => {
                            const hc = holidayCalColor[h.type] ?? holidayCalColor.National;
                            return (
                              <span key={h.id} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${hc.cell}`}>
                                <span className={`h-2 w-2 rounded-full ${hc.dot}`} />
                                {h.name} · {new Date(h.date).toLocaleDateString("en-US", { day: "numeric", month: "short" })}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}

                  {/* Upcoming leaves */}
                  <div className="space-y-2 pt-2 border-t">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Upcoming leaves</p>
                    {upcomingLeaves.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No upcoming leaves.</p>
                    ) : upcomingLeaves.map(l => (
                      <div key={l.id} className="flex items-center justify-between rounded-xl border p-3">
                        <div>
                          <p className="text-sm font-medium">{l.from_date}{l.from_date !== l.to_date ? ` – ${l.to_date}` : ""}</p>
                          <p className="text-xs text-muted-foreground">{l.type} · {l.days} day{l.days !== 1 ? "s" : ""}</p>
                        </div>
                        {statusBadge(l.status)}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })()}
        </TabsContent>

        <TabsContent value="holidays">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Gift className="h-4 w-4" /> Company Holidays
              </CardTitle>
            </CardHeader>
            <CardContent>
              {holidaysLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  <span className="text-sm text-muted-foreground">Loading holidays...</span>
                </div>
              ) : holidays.length === 0 ? (
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground text-center py-8">No holidays available.</p>
                  <Button onClick={handleSeedHolidays} disabled={seedingHolidays} className="w-full">
                    {seedingHolidays && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                    Load All Holidays
                  </Button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Holiday</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Day</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Applicable To</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {holidays.map((holiday) => {
                        const holidayDate = new Date(holiday.date);
                        const dayName = holidayDate.toLocaleDateString("en-US", { weekday: "long" });
                        return (
                          <TableRow key={holiday.id}>
                            <TableCell className="font-medium">{holiday.name}</TableCell>
                            <TableCell>{holiday.date}</TableCell>
                            <TableCell className="text-muted-foreground">{dayName}</TableCell>
                            <TableCell>
                              <Badge className={`text-xs ${holidayTypeColor[holiday.type] ?? ""}`} variant="outline">
                                {holiday.type}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary">{holiday.applicable}</Badge>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </PortalShell>
  );
}
