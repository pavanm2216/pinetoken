import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import {
  Users, UserCheck, UserX, Clock, Plane, UserPlus, Briefcase, FileText,
  Package, Cpu, CheckSquare, Cake, Award, CalendarDays, AlertCircle,
  TrendingDown, Plus, Mail, Building2, Gift, FileCheck, Megaphone, Loader2,
} from "lucide-react";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, Legend,
} from "recharts";
import { supabase, supabaseAdmin } from "@/lib/supabase";
import { getAttendanceStatus, getMissingAttendanceStatus } from "@/lib/queries";
import { toast } from "sonner";
import { EmployeeMasterData } from "@/components/employee-master-data";

export const Route = createFileRoute("/admin/dashboard")({ component: AdminDashboard });

const COLORS = ["#16BDEB", "#1686D9", "#123B60", "#52677C", "#79D7F2", "#B6EAF8"];

type DashboardData = { employees: any[]; leave: any[]; offers: any[]; documents: any[]; jobs: any[]; holidays: any[]; trend: any[]; departments: any[]; monthly: any[]; payrollTrend: any[]; leaveStats: any[]; present: number; late: number; halfDay: number; absent: number; onLeave: number };

const quickActions = [
  { label: "Add Employee", icon: UserPlus, to: "/admin/employees", color: "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400" },
  { label: "Generate Offer", icon: Mail, to: "/admin/offer-letters", color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
  { label: "Create Department", icon: Building2, to: "/admin/departments", color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" },
  { label: "Add Holiday", icon: Gift, to: "/admin/holidays", color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
  { label: "Approve Docs", icon: FileCheck, to: "/admin/documents", color: "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400" },
  { label: "Announcement", icon: Megaphone, to: "/admin/announcements", color: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400" },
];

type NewJoiner = { id: string; first_name: string; last_name: string; department: string | null; job_title: string | null; join_date: string | null };
type PendingLeave = { id: string; auth_user_id: string | null; employee_name: string | null; type: string; from_date: string; to_date: string; days: number; status: string; applicant_role: string | null };

function ActivityDot({ type }: { type: string }) {
  const colors: Record<string, string> = {
    attendance: "bg-blue-500", leave: "bg-amber-500",
    task: "bg-emerald-500", project: "bg-violet-500",
  };
  return <span className={cn("h-2 w-2 rounded-full shrink-0 mt-1.5", colors[type] || "bg-muted-foreground")} />;
}

function cn(...classes: (string | undefined | false)[]) {
  return classes.filter(Boolean).join(" ");
}

function AdminDashboard() {
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [newJoiners, setNewJoiners] = useState<NewJoiner[]>([]);
  const [pendingLeaves, setPendingLeaves] = useState<PendingLeave[]>([]);
  const [loadingJoiners, setLoadingJoiners] = useState(true);
  const [loadingLeaves, setLoadingLeaves] = useState(true);

  useEffect(() => {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    supabaseAdmin.from("employees")
      .select("id,first_name,last_name,department,job_title,join_date")
      .gte("join_date", thirtyDaysAgo.toISOString().slice(0, 10))
      .order("join_date", { ascending: false })
      .then(({ data, error }) => {
        if (error) toast.error("Failed to load new joiners");
        else setNewJoiners((data as NewJoiner[]) ?? []);
        setLoadingJoiners(false);
      });

    supabaseAdmin.from("leave_requests")
      .select("id,auth_user_id,employee_name,type,from_date,to_date,days,status,applicant_role")
      .eq("status", "Pending")
      .order("created_at", { ascending: false })
      .limit(10)
      .then(({ data, error }) => {
        if (error) toast.error("Failed to load leave requests");
        else setPendingLeaves((data as PendingLeave[]) ?? []);
        setLoadingLeaves(false);
      });
  }, []);

  useEffect(() => {
    let live = true;
    const load = async () => {
      const now = new Date();
      const fmt = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const today = fmt(now);
      const weekStartDate = new Date(now); weekStartDate.setDate(weekStartDate.getDate() - 6);
      const weekStart = fmt(weekStartDate);
      const months = Array.from({ length: 7 }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth() - 6 + i, 1); return { month: d.toLocaleString("default", { month: "short" }), year: d.getFullYear(), monthNo: d.getMonth() + 1, start: fmt(d), end: fmt(new Date(d.getFullYear(), d.getMonth() + 1, 0)) }; });
      const [employeesR, logsR, leavesR, payrollR, offersR, docsR, jobsR, holidaysR, settingsR] = await Promise.all([
        supabaseAdmin.from("employees").select("id,auth_user_id,first_name,last_name,department,job_title,status,join_date,updated_at").not("auth_user_id", "is", null),
        supabaseAdmin.from("attendance_logs").select("auth_user_id,type,logged_at,date").gte("date", weekStart).lte("date", today).order("logged_at"),
        supabaseAdmin.from("leave_requests").select("auth_user_id,type,from_date,to_date,days,status,created_at,employee_name").gte("to_date", weekStart),
        supabaseAdmin.from("payslips").select("period_year,period_month,gross,net").gte("period_year", months[0].year),
        supabaseAdmin.from("offer_letters").select("id,sent,status,created_at"),
        supabaseAdmin.from("candidate_documents").select("id,verified"),
        supabaseAdmin.from("recruitment_jobs").select("id,status"),
        supabaseAdmin.from("holidays").select("id,name,date").gte("date", today).order("date").limit(5),
        supabase.from("hr_settings").select("work_start_time").eq("id", "singleton").maybeSingle(),
      ]);
      if (!live) return;
      const employees = employeesR.data ?? []; const activeEmployees = employees.filter((e: any) => e.status === "Active");
      const activeEmployeeIds = new Set(activeEmployees.map((employee: any) => employee.auth_user_id).filter(Boolean));
      const logs = logsR.data ?? []; const leaves = leavesR.data ?? []; const workStart = settingsR.data?.work_start_time ?? "09:00";
      const approved = (r: any) => ["Approved", "HR Approved", "Admin Approved"].includes(r.status);
      const statsFor = (date: string) => {
        const checkins = new Map<string, string>();
        logs.filter((l: any) => l.date === date && l.type === "check_in" && activeEmployeeIds.has(l.auth_user_id)).forEach((l: any) => { if (!checkins.has(l.auth_user_id)) checkins.set(l.auth_user_id, l.logged_at); });
        const onLeave = new Set(leaves.filter((l: any) => approved(l) && l.auth_user_id && activeEmployeeIds.has(l.auth_user_id) && l.from_date <= date && l.to_date >= date).map((l: any) => l.auth_user_id));
        const statuses = [...checkins.values()].map(t => getAttendanceStatus(t, workStart));
        return { present: statuses.filter(s => s === "Present").length, late: statuses.filter(s => s === "Late").length, halfDay: statuses.filter(s => s === "Half Day").length, absent: (getMissingAttendanceStatus(date, workStart) === "Absent" ? Math.max(0, activeEmployees.length - checkins.size - onLeave.size) : 0) + statuses.filter(s => s === "Absent").length, leave: onLeave.size };
      };
      const trend = Array.from({ length: 7 }, (_, i) => { const d = new Date(weekStartDate); d.setDate(d.getDate() + i); const day = fmt(d); const s = statsFor(day); return { day: d.toLocaleDateString("default", { weekday: "short" }), present: s.present + s.late + s.halfDay, absent: s.absent, leave: s.leave }; });
      const departmentsMap: Record<string, number> = {}; activeEmployees.forEach((e: any) => { const key = e.department || "Other"; departmentsMap[key] = (departmentsMap[key] ?? 0) + 1; });
      const monthly = months.map(m => ({ month: m.month, hires: employees.filter((e: any) => e.join_date >= m.start && e.join_date <= m.end).length, exits: employees.filter((e: any) => e.status === "Inactive" && e.updated_at?.slice(0, 10) >= m.start && e.updated_at?.slice(0, 10) <= m.end).length }));
      const slips = payrollR.data ?? [];
      const payrollTrend = months.map(m => { const rows = slips.filter((p: any) => Number(p.period_year) === m.year && Number(p.period_month) === m.monthNo); return { month: m.month, gross: rows.reduce((n: number, p: any) => n + Number(p.gross || 0), 0) / 100000, net: rows.reduce((n: number, p: any) => n + Number(p.net || 0), 0) / 100000 }; });
      const leaveStats = [...new Set(leaves.map((l: any) => l.type || "Other"))].map(type => ({ type, approved: leaves.filter((l: any) => l.type === type && approved(l)).length, pending: leaves.filter((l: any) => l.type === type && l.status === "Pending").length }));
      const todayStats = statsFor(today);
      const { leave: onLeave, ...attendanceStats } = todayStats;
      setDashboard({ employees, leave: leaves, offers: offersR.data ?? [], documents: docsR.data ?? [], jobs: jobsR.data ?? [], holidays: holidaysR.data ?? [], trend, departments: Object.entries(departmentsMap).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value), monthly, payrollTrend, leaveStats, ...attendanceStats, onLeave });
    };
    load();
    return () => { live = false; };
  }, []);

  const data = dashboard;
  const activeCount = data?.employees.filter((e: any) => e.status === "Active").length ?? 0;
  const totalEmployees = data?.employees.length ?? 0;
  const monthKey = new Date().toISOString().slice(0, 7);
  const newThisMonth = data?.employees.filter((e: any) => e.join_date?.startsWith(monthKey)).length ?? 0;
  const openJobs = data?.jobs.filter((j: any) => j.status === "Active").length ?? 0;
  const pendingOffers = data?.offers.filter((o: any) => o.sent && !["accepted", "rejected", "declined"].includes(String(o.status ?? "").toLowerCase())).length ?? 0;
  const pendingDocs = data?.documents.filter((d: any) => !d.verified).length ?? 0;
  const probationCount = data?.employees.filter((e: any) => e.status === "Probation").length ?? 0;

  return (
    <PortalShell
      role="admin"
      title="HR Command Center"
      subtitle="PineXtoken Labs · Single-company HRMS · Real-time overview"
      actions={
        <Button asChild size="sm">
          <Link to="/admin/employees"><Plus className="h-4 w-4 mr-1.5" />Add Employee</Link>
        </Button>
      }
    >
      {/* KPI Row 1 */}
      <div className="grid gap-3 grid-cols-2 md:grid-cols-4 lg:grid-cols-4">
        <StatCard label="Total Employees" value={data ? String(totalEmployees) : "…"} delta={`${newThisMonth} joined this month`} icon={Users} tone="up" color="bg-violet-100 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400" />
        <StatCard label="Present Today" value={data ? String(data.present) : "…"} delta={`${data ? Math.round((data.present + data.late + data.halfDay) / Math.max(activeCount - data.onLeave, 1) * 100) : 0}% attendance`} icon={UserCheck} tone="up" color="bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400" />
        <StatCard label="Absent Today" value={data ? String(data.absent) : "…"} delta="Based on attendance policy" icon={UserX} tone="down" color="bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400" />
        <StatCard label="Late Arrivals" value={data ? String(data.late) : "…"} delta={`${data?.halfDay ?? 0} half day`} icon={Clock} tone="down" color="bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400" />
      </div>

      {/* KPI Row 2 */}
      <div className="grid gap-3 grid-cols-2 md:grid-cols-4 lg:grid-cols-4">
        <StatCard label="On Leave" value={data ? String(data.onLeave) : "…"} delta="Approved leave today" icon={Plane} color="bg-sky-100 text-sky-600 dark:bg-sky-900/30 dark:text-sky-400" />
        <StatCard label="New Joinings" value={data ? String(newThisMonth) : "…"} delta="This month" icon={UserPlus} tone="up" color="bg-teal-100 text-teal-600 dark:bg-teal-900/30 dark:text-teal-400" />
        <StatCard label="Open Positions" value={data ? String(openJobs) : "…"} delta="Active job listings" icon={Briefcase} color="bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400" />
        <StatCard label="Pending Offers" value={data ? String(pendingOffers) : "…"} delta="Awaiting response" icon={Mail} tone="down" color="bg-pink-100 text-pink-600 dark:bg-pink-900/30 dark:text-pink-400" />
      </div>

      {/* KPI Row 3 */}
      <div className="grid gap-3 grid-cols-2 md:grid-cols-4 lg:grid-cols-4">
        <StatCard label="Doc Verification" value={data ? String(pendingDocs) : "…"} delta="Pending review" icon={FileText} tone="down" color="bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400" />
        <StatCard label="Probation" value={data ? String(probationCount) : "…"} delta="Employees on probation" icon={AlertCircle} tone="down" color="bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400" />
      </div>

      {/* Charts Row */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Attendance Trends (This Week)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.trend ?? []} barSize={20}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="present" fill="#16BDEB" radius={[3, 3, 0, 0]} name="Present" />
                  <Bar dataKey="absent" fill="#123B60" radius={[3, 3, 0, 0]} name="Absent" />
                  <Bar dataKey="leave" fill="#1686D9" radius={[3, 3, 0, 0]} name="Leave" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Department Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={data?.departments ?? []} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={60} innerRadius={30}>
                    {(data?.departments ?? []).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 space-y-1">
              {(data?.departments ?? []).slice(0, 4).map((d, i) => (
                <div key={d.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full" style={{ background: COLORS[i] }} />
                    <span className="text-muted-foreground">{d.name}</span>
                  </div>
                  <span className="font-medium">{d.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 2 */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Employee Growth (Monthly Hiring vs Attrition)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data?.monthly ?? []}>
                  <defs>
                    <linearGradient id="hires" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#16BDEB" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="#16BDEB" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="exits" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#123B60" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="#123B60" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Area dataKey="hires" stroke="#16BDEB" fill="url(#hires)" strokeWidth={2} name="Hires" />
                  <Area dataKey="exits" stroke="#123B60" fill="url(#exits)" strokeWidth={2} name="Exits" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Payroll Summary (₹ Lakhs)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data?.payrollTrend ?? []}>
                  <defs>
                    <linearGradient id="gross" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#1686D9" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="#1686D9" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="net" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#123B60" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="#123B60" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Area dataKey="gross" stroke="#1686D9" fill="url(#gross)" strokeWidth={2} name="Gross (L)" />
                  <Area dataKey="net" stroke="#123B60" fill="url(#net)" strokeWidth={2} name="Net (L)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Leave Stats + Quick Actions */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Leave Statistics</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {(data?.leaveStats ?? []).map((l) => (
              <div key={l.type}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-muted-foreground">{l.type}</span>
                  <span className="font-medium">{l.approved} approved · <span className="text-amber-600">{l.pending} pending</span></span>
                </div>
                <Progress value={(l.approved / (l.approved + l.pending)) * 100} className="h-1.5" />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-2">
              {quickActions.map((a) => {
                const Icon = a.icon;
                return (
                  <Link key={a.label} to={a.to as any}>
                    <div className={cn("flex flex-col items-center gap-1.5 rounded-lg p-3 text-center cursor-pointer hover:opacity-80 transition-opacity", a.color)}>
                      <Icon className="h-5 w-5" />
                      <span className="text-xs font-medium leading-tight">{a.label}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-pink-500" /> Upcoming Holidays
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {(data?.holidays ?? []).length === 0 ? <p className="text-sm text-muted-foreground">No upcoming holidays.</p> : (data?.holidays ?? []).map((holiday: any) => (
              <div key={holiday.id} className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium">{holiday.name}</span>
                <Badge variant="secondary" className="text-xs">{holiday.date}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Recent Activity */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {newJoiners.length === 0 && pendingLeaves.length === 0 ? <p className="text-sm text-muted-foreground">No recent joinings or leave requests.</p> : <>
              {newJoiners.slice(0, 4).map(e => <div key={`join-${e.id}`} className="flex items-start gap-3"><ActivityDot type="attendance" /><div className="text-sm"><EmployeeMasterData employeeId={e.id} name={`${e.first_name} ${e.last_name}`} /><span className="text-muted-foreground"> joined {e.department ?? "the company"} on {e.join_date ?? "—"}</span></div></div>)}
              {pendingLeaves.slice(0, 4).map(l => <div key={`leave-${l.id}`} className="flex items-start gap-3"><ActivityDot type="leave" /><div className="text-sm"><EmployeeMasterData authUserId={l.auth_user_id} name={l.employee_name ?? "Employee"} defaultTab="leave" /><span className="text-muted-foreground"> requested {l.type} leave ({l.days} days)</span></div></div>)}
            </>}
          </CardContent>
        </Card>

        {/* Alerts */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-rose-500" /> Alerts & Reminders
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {(() => {
              const alerts = [
                ...(probationCount ? [{ msg: `${probationCount} employees on probation`, color: "border-amber-400 bg-amber-50 dark:bg-amber-900/10", icon: "⚠️" }] : []),
                ...(pendingDocs ? [{ msg: `${pendingDocs} documents pending verification`, color: "border-rose-400 bg-rose-50 dark:bg-rose-900/10", icon: "📄" }] : []),
                ...(pendingOffers ? [{ msg: `${pendingOffers} offer letters awaiting response`, color: "border-orange-400 bg-orange-50 dark:bg-orange-900/10", icon: "📧" }] : []),
                ...((data?.holidays ?? []).slice(0, 1).map((h: any) => ({ msg: `Upcoming holiday: ${h.name} (${h.date})`, color: "border-blue-400 bg-blue-50 dark:bg-blue-900/10", icon: "🎉" }))),
              ];
              return (alerts.length ? alerts : [{ msg: "No current alerts", color: "border-emerald-400 bg-emerald-50 dark:bg-emerald-900/10", icon: "✓" }]).map((alert, i) => (
              <div key={i} className={cn("flex items-center gap-2 rounded-lg border-l-2 px-3 py-2 text-xs", alert.color)}>
                <span>{alert.icon}</span>
                <span>{alert.msg}</span>
              </div>
              ));
            })()}
          </CardContent>
        </Card>
      </div>

      {/* New Joiners + Pending Leave Requests */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* New Joiners */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-teal-500" /> New Joiners (Last 30 Days)
            </CardTitle>
            <Badge variant="secondary">{newJoiners.length}</Badge>
          </CardHeader>
          <CardContent className="p-0">
            {loadingJoiners ? (
              <div className="py-8 flex justify-center"><Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /></div>
            ) : newJoiners.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No new joiners in the last 30 days.</p>
            ) : (
              <div className="divide-y">
                {newJoiners.map((e) => (
                  <div key={e.id} className="flex items-center gap-3 px-4 py-2.5 hover:bg-muted/30 transition-colors">
                    <Avatar className="h-8 w-8 shrink-0">
                      <AvatarFallback className="text-xs">{e.first_name[0]}{e.last_name[0]}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <EmployeeMasterData employeeId={e.id} name={`${e.first_name} ${e.last_name}`} />
                      <div className="text-xs text-muted-foreground truncate">{e.job_title ?? "—"} · {e.department ?? "—"}</div>
                    </div>
                    <Badge variant="outline" className="text-xs shrink-0">{e.join_date?.slice(0, 10) ?? "—"}</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pending Leave Requests */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-semibold">Pending Leave Requests</CardTitle>
            <Button variant="outline" size="sm" asChild><Link to="/admin/leaves">View all</Link></Button>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            {loadingLeaves ? (
              <div className="py-8 flex justify-center"><Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /></div>
            ) : pendingLeaves.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No pending leave requests.</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground">Employee</th>
                    <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground">Type</th>
                    <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground">Duration</th>
                    <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground">Days</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingLeaves.map((l) => (
                    <tr key={l.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-2.5 font-medium">{l.employee_name ?? "—"}</td>
                      <td className="px-4 py-2.5 text-muted-foreground">{l.type}</td>
                      <td className="px-4 py-2.5 text-muted-foreground text-xs">{l.from_date} → {l.to_date}</td>
                      <td className="px-4 py-2.5">{l.days}d</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      </div>
    </PortalShell>
  );
}
