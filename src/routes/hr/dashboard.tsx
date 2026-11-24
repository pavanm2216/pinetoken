import { createFileRoute } from "@tanstack/react-router";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useState, useEffect } from "react";
import {
  Users, UserPlus, UserMinus, Briefcase, UserCheck, UserX, Clock, CalendarX,
  Cake, AlertTriangle, FileText, ArrowRightLeft, TrendingUp, Upload, Download,
  Plus, UserCog, LogIn, StopCircle, Coffee, MapPin, Navigation,
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";

import { supabase } from "@/lib/supabase";
import { recordAttendanceEvent } from "@/lib/attendance-logs";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { EmployeeMasterData } from "@/components/employee-master-data";
import { useTodayLogs, useWorkforceStats, useInvalidateTodayLogs, useWorkTimings, getAttendanceStatus } from "@/lib/queries";

export const Route = createFileRoute("/hr/dashboard")({ component: HRDashboard });

const COLORS = ["#16BDEB", "#1686D9", "#123B60", "#52677C", "#79D7F2", "#B6EAF8"];

const quickActions = [
  { label: "Create Employee", icon: UserPlus, color: "text-blue-600 bg-blue-50 dark:bg-blue-950" },
  { label: "Bulk Import", icon: Upload, color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950" },
  { label: "Bulk Export", icon: Download, color: "text-purple-600 bg-purple-50 dark:bg-purple-950" },
  { label: "Transfer", icon: ArrowRightLeft, color: "text-amber-600 bg-amber-50 dark:bg-amber-950" },
  { label: "Promotion", icon: TrendingUp, color: "text-teal-600 bg-teal-50 dark:bg-teal-950" },
  { label: "Termination", icon: UserMinus, color: "text-rose-600 bg-rose-50 dark:bg-rose-950" },
];

type AttLog = { id: string; type: string; latitude: number | null; longitude: number | null; logged_at: string; date: string; late_threshold: string | null; half_day_cutoff: string | null };
type WorkTimings = { start: string; end: string; late: string; halfDay: string; absentCutoff: string };

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
function fmtElapsed(s: number) {
  return `${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

function LocationModal({ open, onClose, type, userId, workTimings }: {
  open: boolean; onClose: (saved: boolean) => void; type: "in" | "out"; userId: string;
  workTimings?: WorkTimings;
}) {
  const [coords, setCoords] = useState<{ lat: number; lng: number; accuracy?: number } | null>(null);
  const [locLoading, setLocLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCoords(null);
    setLocLoading(true);
    navigator.geolocation?.getCurrentPosition(
      (p) => { setCoords({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }); setLocLoading(false); },
      () => { setCoords({ lat: 17.3850, lng: 78.4867 }); setLocLoading(false); },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, [open]);

  const confirm = async () => {
    setSaving(true);
    const { error } = await recordAttendanceEvent({
      userId,
      type: type === "in" ? "check_in" : "check_out",
      latitude: coords?.lat ?? null,
      longitude: coords?.lng ?? null,
      accuracy: coords?.accuracy ?? null,
      loggedAt: new Date().toISOString(),
      date: new Date().toISOString().slice(0, 10),
      lateThreshold: type === "in" ? workTimings?.late ?? null : null,
      halfDayCutoff: type === "in" ? workTimings?.halfDay ?? null : null,
    });
    setSaving(false);
    if (error) { toast.error(error.message); onClose(false); return; }
    if (type === "in" && workTimings) {
      const now = new Date().toTimeString().slice(0, 5);
      if (now >= workTimings.absentCutoff) {
        toast.warning("Absent after " + workTimings.absentCutoff);
      } else if (now >= workTimings.halfDay) {
        toast.warning("Half Day after " + workTimings.halfDay);
      } else if (now >= workTimings.late) {
        toast.warning("Late check-in — after " + workTimings.late);
      } else {
        toast.success("Checked in successfully");
      }
    } else {
      toast.success(`Checked ${type === "in" ? "in" : "out"} successfully`);
    }
    onClose(true);
  };

  return (
    <Dialog open={open} onOpenChange={() => onClose(false)}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Navigation className="h-4 w-4 text-emerald-500" />
            Check {type === "in" ? "In" : "Out"} — Location
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-2">
          {locLoading ? (
            <p className="text-sm text-muted-foreground animate-pulse">Fetching location…</p>
          ) : coords ? (
            <>
              <div className="rounded-lg border bg-muted/40 p-3 space-y-1 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Latitude</span><span className="font-mono">{coords.lat.toFixed(6)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Longitude</span><span className="font-mono">{coords.lng.toFixed(6)}</span></div>
                {coords.accuracy && <div className="flex justify-between"><span className="text-muted-foreground">Accuracy</span><span>±{Math.round(coords.accuracy)}m</span></div>}
                <div className="flex justify-between"><span className="text-muted-foreground">Time</span><span>{new Date().toLocaleTimeString()}</span></div>
              </div>
              <a href={`https://maps.google.com/?q=${coords.lat},${coords.lng}`} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-1 text-xs text-primary hover:underline">
                <MapPin className="h-3 w-3" /> View on Google Maps
              </a>
            </>
          ) : null}
        </div>
        <DialogFooter>
          <Button className="w-full" onClick={confirm} disabled={locLoading || saving}>
            {saving ? "Saving…" : `Confirm Check ${type === "in" ? "In" : "Out"}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function HRDashboard() {
  const { user } = useAuth();
  const today = new Date().toISOString().slice(0, 10);

  // ── Attendance state ──
  const { data: todayLogsRaw, refetch: refetchLogs } = useTodayLogs(user?.id);
  const invalidateLogs = useInvalidateTodayLogs(user?.id);
  const todayLogs = (todayLogsRaw as AttLog[]) ?? [];
  const [elapsed, setElapsed] = useState(0);
  const [breakElapsed, setBreakElapsed] = useState(0);
  const [modal, setModal] = useState<{ open: boolean; type: "in" | "out" }>({ open: false, type: "in" });

  // ── Workforce stats (cached 60s) ──
  const { data: stats } = useWorkforceStats();
  const presentCount      = stats?.presentCount ?? 0;
  const absentCount       = stats?.absentCount ?? 0;
  const lateCount         = stats?.lateCount ?? 0;
  const pendingLeaveCount = stats?.pendingLeaveCount ?? 0;
  const totalHeadcount    = stats?.totalHeadcount ?? 0;
  const deptSplit         = stats?.deptSplit ?? [];
  const monthlyHeadcount  = stats?.monthlyHeadcount ?? [];
  const newHiresThisMonth = stats?.newHiresThisMonth ?? 0;
  const newHiresLastMonth = stats?.newHiresLastMonth ?? 0;
  const openPositions     = stats?.openPositions ?? 0;
  const exAttrition       = stats?.exAttrition ?? 0;

  const { data: workTimings } = useWorkTimings();
  const fetchTodayLogs = () => invalidateLogs();

  const sorted = [...todayLogs].sort((a, b) => a.logged_at.localeCompare(b.logged_at));
  const todayIn  = sorted.find(l => l.type === "check_in") ?? null;
  const todayOut = sorted.find(l => l.type === "check_out") ?? null;
  const lastBreakStart = [...sorted].reverse().find(l => l.type === "break_start") ?? null;
  const lastBreakEnd   = [...sorted].reverse().find(l => l.type === "break_end") ?? null;
  const checkedIn = !!todayIn && !todayOut;
  const onBreak   = !!lastBreakStart && (!lastBreakEnd || lastBreakEnd.logged_at < lastBreakStart.logged_at);

  const completedBreakMins = (() => {
    let total = 0;
    const starts = sorted.filter(l => l.type === "break_start");
    const ends   = sorted.filter(l => l.type === "break_end");
    starts.forEach((s, i) => { if (ends[i]) total += (new Date(ends[i].logged_at).getTime() - new Date(s.logged_at).getTime()) / 60000; });
    return total;
  })();

  useEffect(() => {
    if (checkedIn && !onBreak && todayIn) {
      const start = new Date(todayIn.logged_at).getTime();
      const t = setInterval(() => setElapsed(Math.floor((Date.now() - start) / 1000) - Math.floor(completedBreakMins * 60)), 1000);
      return () => clearInterval(t);
    }
  }, [checkedIn, onBreak, todayIn?.logged_at, completedBreakMins]);

  useEffect(() => {
    if (onBreak && lastBreakStart) {
      const start = new Date(lastBreakStart.logged_at).getTime();
      const t = setInterval(() => setBreakElapsed(Math.floor((Date.now() - start) / 1000)), 1000);
      return () => clearInterval(t);
    } else setBreakElapsed(0);
  }, [onBreak, lastBreakStart?.logged_at]);

  const handleBreak = async (type: "break_start" | "break_end") => {
    if (!user) return;
    const { error } = await recordAttendanceEvent({
      userId: user.id,
      type,
      loggedAt: new Date().toISOString(),
      date: today,
    });
    if (error) { toast.error(error.message); return; }
    toast.success(type === "break_start" ? "Break started" : "Break ended");
    fetchTodayLogs();
  };

  const [newJoiners, setNewJoiners] = useState<{ id: string; first_name: string; last_name: string; join_date: string | null; department: string | null }[]>([]);
  const [probation, setProbation] = useState<{ id: string; first_name: string; last_name: string; department: string | null }[]>([]);
  const [weekBirthdays, setWeekBirthdays] = useState<{ id: string; first_name: string; last_name: string; dob_display: string }[]>([]);
  const [pipeline, setPipeline] = useState<{ id: string; name: string; role: string; stage: string }[]>([]);

  useEffect(() => {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    supabase.from("employees")
      .select("id,first_name,last_name,join_date,department")
      .gte("join_date", thirtyDaysAgo.toISOString().slice(0, 10))
      .order("join_date", { ascending: false })
      .then(({ data }) => setNewJoiners((data as any[]) ?? []));

    supabase.from("employees")
      .select("id,first_name,last_name,department")
      .eq("status", "Probation")
      .then(({ data }) => setProbation((data as any[]) ?? []));

    supabase.from("recruitment_candidates")
      .select("id,name,role,stage")
      .order("applied", { ascending: false })
      .limit(4)
      .then(({ data }) => setPipeline((data as any[]) ?? []));
  }, []);

  return (
    <PortalShell
      role="hr"
      title="People Operations"
      subtitle="Workforce insights across PineXtoken Labs"
      actions={
        <div className="flex gap-2">
          <Button variant="outline"><Download className="h-4 w-4 mr-2" /> Export Report</Button>
          <Button variant="outline">Run Payroll</Button>
          {checkedIn && !todayOut && (
            onBreak ? (
              <Button variant="outline" size="sm" onClick={() => handleBreak("break_end")}>
                <Coffee className="h-4 w-4 mr-1.5" /> End Break
              </Button>
            ) : (
              <Button variant="outline" size="sm" onClick={() => handleBreak("break_start")}>
                <Coffee className="h-4 w-4 mr-1.5" /> Break
              </Button>
            )
          )}
          {checkedIn && !onBreak ? (
            <Button variant="destructive" size="sm" onClick={() => setModal({ open: true, type: "out" })}>
              <StopCircle className="h-4 w-4 mr-1.5" /> Check Out
            </Button>
          ) : !checkedIn ? (
            <Button size="sm" onClick={() => setModal({ open: true, type: "in" })}>
              <LogIn className="h-4 w-4 mr-1.5" /> Check In
            </Button>
          ) : null}
        </div>
      }
    >
      <LocationModal open={modal.open} type={modal.type} userId={user?.id ?? ""} workTimings={workTimings ?? undefined}
        onClose={(saved) => { setModal({ open: false, type: "in" }); if (saved) fetchTodayLogs(); }} />

      {/* Attendance card */}
      <Card>
        <CardContent className="p-4">
          <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
            {/* Check In */}
            <div className="flex flex-col items-center justify-center rounded-xl border p-3 gap-1.5">
              <div className={`h-10 w-10 rounded-full grid place-items-center ${todayIn ? "bg-emerald-100 text-emerald-600" : "bg-muted text-muted-foreground"}`}>
                <LogIn className="h-5 w-5" />
              </div>
              <div className="text-xs font-medium">Check In</div>
              <div className="text-base font-bold">{todayIn ? fmtTime(todayIn.logged_at) : "—"}</div>
              <Badge variant={todayIn ? (getAttendanceStatus(todayIn.logged_at, workTimings?.start ?? "09:00") === "Absent" ? "destructive" : getAttendanceStatus(todayIn.logged_at, workTimings?.start ?? "09:00") === "Half Day" ? "outline" : getAttendanceStatus(todayIn.logged_at, workTimings?.start ?? "09:00") === "Late" ? "secondary" : "default") : "secondary"} className="text-xs">
                {todayIn ? getAttendanceStatus(todayIn.logged_at, workTimings?.start ?? "09:00") : "Not In"}
              </Badge>
            </div>
            {/* Break */}
            <div className="flex flex-col items-center justify-center rounded-xl border p-3 gap-1.5">
              <div className={`h-10 w-10 rounded-full grid place-items-center ${onBreak ? "bg-amber-100 text-amber-600" : "bg-muted text-muted-foreground"}`}>
                <Coffee className="h-5 w-5" />
              </div>
              <div className="text-xs font-medium">Break</div>
              <div className="text-base font-bold font-mono">{onBreak ? fmtElapsed(breakElapsed) : completedBreakMins > 0 ? `${Math.floor(completedBreakMins)}m` : "—"}</div>
              <Badge variant={onBreak ? "secondary" : "outline"} className="text-xs">{onBreak ? "On Break" : "Not on Break"}</Badge>
            </div>
            {/* Working Hours */}
            <div className="flex flex-col items-center justify-center rounded-xl border p-3 gap-1.5">
              <div className="h-10 w-10 rounded-full bg-sky-100 text-sky-600 grid place-items-center">
                <Clock className="h-5 w-5" />
              </div>
              <div className="text-xs font-medium">Working Hours</div>
              <div className="text-base font-bold font-mono">
                {checkedIn && !onBreak ? fmtElapsed(elapsed) :
                  todayIn && todayOut ? (() => { const d = (new Date(todayOut.logged_at).getTime() - new Date(todayIn.logged_at).getTime()) / 60000 - completedBreakMins; return `${Math.floor(d/60)}h ${Math.floor(d%60)}m`; })() : "—"}
              </div>
              <Badge variant={todayOut ? "default" : onBreak ? "outline" : checkedIn ? "secondary" : "outline"} className="text-xs">
                {todayOut ? "Done" : onBreak ? "Paused" : checkedIn ? "Live" : "Not started"}
              </Badge>
            </div>
            {/* Check Out */}
            <div className="flex flex-col items-center justify-center rounded-xl border p-3 gap-1.5">
              <div className={`h-10 w-10 rounded-full grid place-items-center ${todayOut ? "bg-rose-100 text-rose-600" : "bg-muted text-muted-foreground"}`}>
                <StopCircle className="h-5 w-5" />
              </div>
              <div className="text-xs font-medium">Check Out</div>
              <div className="text-base font-bold">{todayOut ? fmtTime(todayOut.logged_at) : "—"}</div>
              <Badge variant={todayOut ? "destructive" : "outline"} className="text-xs">{todayOut ? "Checked Out" : "Pending"}</Badge>
            </div>
          </div>
          {workTimings && (
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 rounded-lg bg-muted/40 border px-4 py-2.5 text-xs text-muted-foreground">
              <span>🕘 Office hours: <span className="font-medium text-foreground">{workTimings.start} – {workTimings.end}</span></span>
              <span>⚠️ Late after: <span className="font-medium text-amber-600">{workTimings.late}</span></span>
              <span>🌗 Half Day from: <span className="font-medium text-orange-600">{workTimings.halfDay}</span></span>
              <span>⛔ Absent from: <span className="font-medium text-rose-600">{workTimings.absentCutoff}</span></span>
            </div>
          )}
        </CardContent>
      </Card>
      {/* Today's Attendance */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Present Today" value={String(presentCount)} delta={`of ${totalHeadcount} active employees`} icon={UserCheck} tone="up" />
        <StatCard label="Absent Today" value={String(absentCount)} delta={totalHeadcount > 0 ? `${((absentCount / totalHeadcount) * 100).toFixed(1)}% of workforce` : "—"} icon={UserX} tone="down" />
        <StatCard label="Late Arrivals" value={String(lateCount)} delta={`After ${workTimings?.late ?? "09:10"}`} icon={Clock} tone={lateCount > 0 ? "down" : "up"} />
        <StatCard label="Leave Requests" value={String(pendingLeaveCount)} delta="Pending approval" icon={CalendarX} />
      </div>

      {/* Secondary Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Headcount" value={String(totalHeadcount)} delta="Active employees" icon={Users} tone="up" />
        <StatCard label="New Hires (this month)" value={String(newHiresThisMonth)} delta={newHiresLastMonth > 0 ? `${newHiresLastMonth > 0 ? ((newHiresThisMonth - newHiresLastMonth) / newHiresLastMonth * 100).toFixed(0) : 0}% vs last month` : "—"} icon={UserPlus} tone={newHiresThisMonth >= newHiresLastMonth ? "up" : "down"} />
        <StatCard label="Attrition Rate" value={totalHeadcount > 0 ? `${((exAttrition / totalHeadcount) * 100).toFixed(1)}%` : "0%"} delta="Inactive employees" icon={UserMinus} tone="up" />
        <StatCard label="Open Positions" value={String(openPositions)} delta="Active job postings" icon={Briefcase} />
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Hires vs Exits</CardTitle></CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyHeadcount}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                  <Legend />
                  <Bar dataKey="hires" fill="hsl(160 84% 39%)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="exits" fill="hsl(340 82% 52%)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Department Split</CardTitle></CardHeader>
          <CardContent>
            <div className="h-64">
              {deptSplit.length === 0 ? (
                <div className="h-full flex items-center justify-center text-sm text-muted-foreground">No data yet</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={deptSplit} dataKey="value" nameKey="name" innerRadius={45} outerRadius={80} paddingAngle={3}>
                      {deptSplit.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader><CardTitle>Quick Actions</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {quickActions.map((a) => (
              <button key={a.label} className={`flex flex-col items-center gap-2 rounded-xl border p-4 hover:shadow-md transition-shadow cursor-pointer ${a.color}`}>
                <a.icon className="h-6 w-6" />
                <span className="text-xs font-medium text-center leading-tight">{a.label}</span>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Alerts & Info Grid */}
      <div className="grid gap-6 lg:grid-cols-4">
        {/* New Joiners */}
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2 text-sm"><UserPlus className="h-4 w-4 text-emerald-500" /> New Joiners (30d)</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {newJoiners.slice(0, 4).map((e) => (
              <div key={e.id} className="flex items-center gap-2">
                <Avatar className="h-8 w-8"><AvatarFallback className="text-xs">{e.first_name[0]}{e.last_name[0]}</AvatarFallback></Avatar>
                <div className="min-w-0">
                  <EmployeeMasterData employeeId={e.id} name={`${e.first_name} ${e.last_name}`} />
                  <div className="text-xs text-muted-foreground">{e.join_date?.slice(0, 10) ?? "—"}</div>
                </div>
              </div>
            ))}
            {newJoiners.length === 0 && <div className="text-xs text-muted-foreground">No new joiners in last 30 days</div>}
          </CardContent>
        </Card>

        {/* Probation */}
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2 text-sm"><UserCog className="h-4 w-4 text-amber-500" /> On Probation</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {probation.length > 0 ? probation.map((e) => (
              <div key={e.id} className="flex items-center gap-2">
                <Avatar className="h-8 w-8"><AvatarFallback className="text-xs">{e.first_name[0]}{e.last_name[0]}</AvatarFallback></Avatar>
                <div className="min-w-0">
                  <EmployeeMasterData employeeId={e.id} name={`${e.first_name} ${e.last_name}`} />
                  <div className="text-xs text-muted-foreground">{e.department ?? "—"}</div>
                </div>
                <Badge variant="secondary" className="shrink-0 text-xs">Probation</Badge>
              </div>
            )) : <div className="text-xs text-muted-foreground">No employees on probation</div>}
          </CardContent>
        </Card>

        {/* Birthdays */}
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2 text-sm"><Cake className="h-4 w-4 text-pink-500" /> Birthdays This Week</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {weekBirthdays.length > 0 ? weekBirthdays.map((e) => (
              <div key={e.id} className="flex items-center gap-2">
                <Avatar className="h-8 w-8"><AvatarFallback className="text-xs">{e.first_name[0]}{e.last_name[0]}</AvatarFallback></Avatar>
                <div className="min-w-0 flex-1">
                  <EmployeeMasterData employeeId={e.id} name={`${e.first_name} ${e.last_name}`} />
                </div>
                <Badge variant="secondary" className="text-xs shrink-0">{e.dob_display}</Badge>
              </div>
            )) : <div className="text-xs text-muted-foreground">No birthdays this week</div>}
          </CardContent>
        </Card>

        {/* Document Expiry */}
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2 text-sm"><AlertTriangle className="h-4 w-4 text-rose-500" /> Document Expiry</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            <div className="text-xs text-muted-foreground">No expiring documents</div>
            <Button variant="outline" size="sm" className="w-full mt-2"><Plus className="h-3 w-3 mr-1" /> View All</Button>
          </CardContent>
        </Card>
      </div>

      {/* Recruiting Pipeline */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recruiting Pipeline</CardTitle>
          <Button variant="ghost" size="sm" asChild><a href="/hr/recruitment">View all</a></Button>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          {pipeline.length === 0 ? (
            <p className="col-span-4 text-sm text-muted-foreground py-4 text-center">No candidates in pipeline.</p>
          ) : pipeline.map((c) => (
            <div key={c.id} className="flex items-center justify-between rounded-lg border p-3">
              <div className="flex items-center gap-2 min-w-0">
                <Avatar className="h-8 w-8"><AvatarFallback className="text-xs">{c.name.split(" ").map((s: string) => s[0]).join("")}</AvatarFallback></Avatar>
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{c.name}</div>
                  <div className="text-xs text-muted-foreground truncate">{c.role}</div>
                </div>
              </div>
              <Badge variant={c.stage === "Hired" ? "default" : c.stage === "Rejected" ? "destructive" : "secondary"} className="shrink-0 ml-2 text-xs">{c.stage}</Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </PortalShell>
  );
}
