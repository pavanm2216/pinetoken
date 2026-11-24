import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Clock, UserCheck, UserX, AlertCircle, Search, MapPin, ExternalLink, Calendar, Loader2, Download } from "lucide-react";
import { supabase, supabaseAdmin } from "@/lib/supabase";
import { getAttendanceStatus, getMissingAttendanceStatus } from "@/lib/queries";
import { toast } from "sonner";
import { EmployeeMasterData } from "@/components/employee-master-data";

export const Route = createFileRoute("/admin/attendance")({ component: AdminAttendance });

type AttLog = {
  id: string;
  auth_user_id: string;
  type: string;
  latitude: number | null;
  longitude: number | null;
  logged_at: string;
  date: string;
};

type DayRow = {
  auth_user_id: string;
  date: string;
  empId: string | null;
  name: string;
  department: string;
  jobTitle: string;
  checkIn: string | null;
  checkOut: string | null;
  checkInCoords: { lat: number; lng: number } | null;
  checkOutCoords: { lat: number; lng: number } | null;
  hours: string;
  breakDuration: string;
  status: string;
};

function localToday() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function ViewAttendanceDialog({ row, open, onClose }: { row: DayRow | null; open: boolean; onClose: () => void }) {
  if (!row) return null;
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {row.name}
            <Badge variant="outline" className="text-xs">{row.department}</Badge>
          </DialogTitle>
        </DialogHeader>
        <div className="rounded-lg border overflow-hidden">
          <div className="bg-muted/40 px-4 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Attendance Record · {row.date}</div>
          <div className="p-4 grid grid-cols-2 gap-3 text-sm">
            <div><span className="text-muted-foreground">Check-in:</span> <span className="font-medium ml-2">{row.checkIn ?? "—"}</span></div>
            <div><span className="text-muted-foreground">Check-out:</span> <span className="font-medium ml-2">{row.checkOut ?? "—"}</span></div>
            <div><span className="text-muted-foreground">Hours:</span> <span className="font-medium ml-2">{row.hours}</span></div>
            <div><span className="text-muted-foreground">Status:</span> <span className="font-medium ml-2">{row.status}</span></div>
            {row.checkInCoords && (
              <div className="col-span-2 flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-muted-foreground text-xs">Check-in:</span>
                <span className="font-mono text-xs">{row.checkInCoords.lat.toFixed(4)}, {row.checkInCoords.lng.toFixed(4)}</span>
                <a href={`https://maps.google.com/?q=${row.checkInCoords.lat},${row.checkInCoords.lng}`} target="_blank" rel="noreferrer"
                  className="text-blue-600 hover:underline text-xs flex items-center gap-0.5">
                  <ExternalLink className="h-3 w-3" />Maps
                </a>
              </div>
            )}
            {row.checkOutCoords && (
              <div className="col-span-2 flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-muted-foreground text-xs">Check-out:</span>
                <span className="font-mono text-xs">{row.checkOutCoords.lat.toFixed(4)}, {row.checkOutCoords.lng.toFixed(4)}</span>
                <a href={`https://maps.google.com/?q=${row.checkOutCoords.lat},${row.checkOutCoords.lng}`} target="_blank" rel="noreferrer"
                  className="text-blue-600 hover:underline text-xs flex items-center gap-0.5">
                  <ExternalLink className="h-3 w-3" />Maps
                </a>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function AdminAttendance() {
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const today = localToday();
  const [dateFrom, setDateFrom] = useState(today);
  const [dateTo, setDateTo] = useState(today);
  const [rows, setRows] = useState<DayRow[]>([]);
  const [totalEmployees, setTotalEmployees] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<DayRow | null>(null);

  const load = async () => {
    setLoading(true);

    const [employeesResult, employeeAccessResult, logsResult, timingsResult] = await Promise.all([
      supabaseAdmin.from("employees")
        .select("auth_user_id, first_name, last_name, department, job_title, status")
        .eq("status", "Active")
        .not("auth_user_id", "is", null),
      supabaseAdmin.from("profiles")
        .select("id")
        .eq("role", "employee")
        .eq("onboarded", true)
        .eq("hr_approved", true),
      supabaseAdmin.from("attendance_logs")
        .select("id, auth_user_id, type, latitude, longitude, logged_at, date")
        .gte("date", dateFrom)
        .lte("date", dateTo)
        .order("logged_at", { ascending: true }),
      supabase.from("hr_settings").select("work_start_time").eq("id", "singleton").maybeSingle(),
    ]);

    const queryError = employeesResult.error ?? employeeAccessResult.error ?? logsResult.error;
    if (queryError) {
      toast.error(`Unable to load attendance: ${queryError.message}`);
      setRows([]);
      setTotalEmployees(0);
      setLoading(false);
      return;
    }

    const dashboardAccessIds = new Set((employeeAccessResult.data ?? []).map(profile => profile.id));
    const employees = employeesResult.data ?? [];
    // Mirror HR attendance: only active employee records linked to fully approved dashboard profiles.
    const activeEmps = employees.filter(employee =>
      !!employee.auth_user_id && dashboardAccessIds.has(employee.auth_user_id)
    );
    const employeeMap = new Map(activeEmps.map(employee => [employee.auth_user_id, employee]));
    const employeeIds = new Set(activeEmps.map(employee => employee.auth_user_id).filter((id): id is string => !!id));
    setTotalEmployees(employeeIds.size);
    const workStart = timingsResult.data?.work_start_time ?? "09:00";
    const data = (logsResult.data ?? []).filter(log => employeeIds.has(log.auth_user_id));

    const logMap: Record<string, { checkIn: AttLog | null; checkOut: AttLog | null; breaks: AttLog[] }> = {};
    for (const log of (data as AttLog[])) {
      const key = `${log.auth_user_id}__${log.date}`;
      if (!logMap[key]) logMap[key] = { checkIn: null, checkOut: null, breaks: [] };
      if (log.type === "check_in" && !logMap[key].checkIn) logMap[key].checkIn = log;
      if (log.type === "check_out") logMap[key].checkOut = log;
      if (log.type === "break_start" || log.type === "break_end") logMap[key].breaks.push(log);
    }

    const buildRow = (authUserId: string, date: string, v: typeof logMap[string] | undefined): DayRow => {
      const e = employeeMap.get(authUserId) ?? {
        first_name: "Employee",
        last_name: authUserId.slice(0, 8),
        department: null,
        job_title: null,
      };
      const ci = v?.checkIn ?? null;
      const co = v?.checkOut ?? null;
      let hours = "—";
      if (ci && co) {
        const diff = (new Date(co.logged_at).getTime() - new Date(ci.logged_at).getTime()) / 3600000;
        hours = `${Math.floor(diff)}h ${Math.round((diff % 1) * 60)}m`;
      }
      const sortedBreaks = (v?.breaks ?? []).sort((a, b) => a.logged_at.localeCompare(b.logged_at));
      let breakMinutes = 0;
      let breakStart: AttLog | null = null;
      for (const item of sortedBreaks) {
        if (item.type === "break_start") breakStart = item;
        else if (item.type === "break_end" && breakStart) {
          breakMinutes += (new Date(item.logged_at).getTime() - new Date(breakStart.logged_at).getTime()) / 60000;
          breakStart = null;
        }
      }
      return {
        auth_user_id: authUserId,
        date,
        empId: null,
        name: e ? `${e.first_name} ${e.last_name}` : `Employee ${authUserId.slice(0, 8)}`,
        department: e.department ?? "—",
        jobTitle: e.job_title ?? "—",
        checkIn: ci ? new Date(ci.logged_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : null,
        checkOut: co ? new Date(co.logged_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : null,
        checkInCoords: ci?.latitude ? { lat: ci.latitude, lng: ci.longitude! } : null,
        checkOutCoords: co?.latitude ? { lat: co.latitude, lng: co.longitude! } : null,
        hours,
        breakDuration: breakMinutes > 0 ? `${Math.floor(breakMinutes / 60) > 0 ? `${Math.floor(breakMinutes / 60)}h ` : ""}${Math.floor(breakMinutes % 60)}m` : "—",
        status: !ci ? getMissingAttendanceStatus(date, workStart) : getAttendanceStatus(ci.logged_at, workStart),
      };
    };

    const built: DayRow[] = Object.entries(logMap).map(([key, value]) => {
      const [authUserId, date] = key.split("__");
      return buildRow(authUserId, date, value);
    });
    if (dateFrom === dateTo) {
      const presentIds = new Set(built.map(row => row.auth_user_id));
      for (const authUserId of activeEmps.map(employee => employee.auth_user_id).filter((id): id is string => !!id)) {
        if (!presentIds.has(authUserId)) built.push(buildRow(authUserId, dateFrom, undefined));
      }
    }

    setRows(built.sort((a, b) => b.date.localeCompare(a.date) || a.name.localeCompare(b.name)));
    setLoading(false);
  };

  useEffect(() => { load(); }, [dateFrom, dateTo]);

  useEffect(() => {
    const channel = supabase
      .channel("admin-attendance-realtime")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "attendance_logs" }, () => { load(); })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [dateFrom, dateTo]);

  const depts = ["all", ...Array.from(new Set(rows.map(r => r.department).filter(d => d !== "—")))];
  const filtered = rows.filter(r =>
    (deptFilter === "all" || r.department === deptFilter) &&
    (statusFilter === "all" || r.status === statusFilter) &&
    (r.name.toLowerCase().includes(search.toLowerCase()) || (r.empId ?? "").toLowerCase().includes(search.toLowerCase()))
  );

  const present = rows.filter(r => ["Present", "Late", "Half Day"].includes(r.status)).length;
  const absent = rows.filter(r => r.status === "Absent").length;

  const setRange = (from: string, to: string) => { setDateFrom(from); setDateTo(to); };
  const weekStart = (() => { const d = new Date(); d.setDate(d.getDate() - d.getDay()); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; })();
  const downloadCSV = () => {
    const headers = ["Employee", "Department", "Date", "Check-in", "Break", "Check-out", "Hours", "Status"];
    const csvRows = filtered.map(r => [r.name, r.department, r.date, r.checkIn ?? "", r.breakDuration, r.checkOut ?? "", r.hours, r.status]);
    const csv = [headers, ...csvRows].map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `attendance_${dateFrom}_to_${dateTo}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const downloadMonthlySummary = async () => {
    if (!dateFrom || !dateTo || dateFrom > dateTo) {
      toast.error("Choose a valid date range first.");
      return;
    }
    const [employeesResult, employeeAccessResult, logsResult, leavesResult, holidaysResult, timingsResult] = await Promise.all([
      supabaseAdmin.from("employees").select("auth_user_id, first_name, last_name, emp_id, status, attendance_start_date").eq("status", "Active").not("auth_user_id", "is", null),
      supabaseAdmin.from("profiles").select("id, hr_approved_at").eq("role", "employee").eq("onboarded", true).eq("hr_approved", true),
      supabaseAdmin.from("attendance_logs").select("auth_user_id, type, logged_at, date").eq("type", "check_in").gte("date", dateFrom).lte("date", dateTo).order("logged_at"),
      supabaseAdmin.from("leave_requests").select("auth_user_id, from_date, to_date, days, status").in("status", ["Approved", "HR Approved", "Admin Approved"]).lte("from_date", dateTo).gte("to_date", dateFrom),
      supabaseAdmin.from("holidays").select("date").gte("date", dateFrom).lte("date", dateTo),
      supabase.from("hr_settings").select("work_start_time").eq("id", "singleton").maybeSingle(),
    ]);
    const queryError = employeesResult.error ?? employeeAccessResult.error ?? logsResult.error ?? leavesResult.error ?? holidaysResult.error;
    if (queryError) {
      toast.error(`Unable to create attendance summary: ${queryError.message}`);
      return;
    }
    const accessProfileById = new Map((employeeAccessResult.data ?? []).map(profile => [profile.id, profile]));
    const dashboardAccessIds = new Set(accessProfileById.keys());
    const employees = (employeesResult.data ?? []).filter(e => !!e.auth_user_id && dashboardAccessIds.has(e.auth_user_id));
    const workStart = timingsResult.data?.work_start_time ?? "09:00";
    const holidayDates = new Set((holidaysResult.data ?? []).map(h => h.date));
    const checkIns = new Map<string, Map<string, string>>();
    for (const log of logsResult.data ?? []) {
      if (!log.auth_user_id) continue;
      const dates = checkIns.get(log.auth_user_id) ?? new Map<string, string>();
      if (!dates.has(log.date)) dates.set(log.date, log.logged_at);
      checkIns.set(log.auth_user_id, dates);
    }
    const days: string[] = [];
    for (let date = new Date(`${dateFrom}T12:00:00`); date <= new Date(`${dateTo}T12:00:00`); date.setDate(date.getDate() + 1)) {
      days.push(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`);
    }
    const headers = ["Employee Name", "Employee ID", "Month Days", "Total Working Days", "No of Late", "No of Half Days", "No of Absences", "Absence Equivalent (Days)", "Total No of Present", "Net Working Days"];
    const rows = employees.map(employee => {
      const uid = employee.auth_user_id!;
      const counts = { late: 0, present: 0, absent: 0, halfDay: 0, leave: 0 };
      const approvedAt = accessProfileById.get(uid)?.hr_approved_at;
      const approvedDate = approvedAt ? approvedAt.slice(0, 10) : null;
      const accessDate = approvedDate ?? employee.attendance_start_date;
      let firstAttendanceDate = accessDate ?? dateFrom;
      if (accessDate) {
        const nextDay = new Date(`${accessDate}T12:00:00`);
        nextDay.setDate(nextDay.getDate() + 1);
        firstAttendanceDate = `${nextDay.getFullYear()}-${String(nextDay.getMonth() + 1).padStart(2, "0")}-${String(nextDay.getDate()).padStart(2, "0")}`;
      }
      const eligibleDays = days.filter(date => date >= firstAttendanceDate);
      const eligibleHolidays = eligibleDays.filter(date => holidayDates.has(date)).length;
      const workingDays = eligibleDays.filter(date => {
        const dayOfWeek = new Date(`${date}T12:00:00`).getDay();
        return dayOfWeek !== 0 && dayOfWeek !== 6 && !holidayDates.has(date);
      }).length;
      const empLeaves = (leavesResult.data ?? []).filter(leave => leave.auth_user_id === uid);
      for (const date of eligibleDays) {
        const dayOfWeek = new Date(`${date}T12:00:00`).getDay();
        if (dayOfWeek === 0 || dayOfWeek === 6 || holidayDates.has(date)) continue;
        if (empLeaves.some(leave => leave.from_date <= date && leave.to_date >= date)) { counts.leave++; continue; }
        const checkIn = checkIns.get(uid)?.get(date);
        if (!checkIn) {
          if (getMissingAttendanceStatus(date, workStart) === "Absent") counts.absent++;
          continue;
        }
        const status = getAttendanceStatus(checkIn, workStart);
        if (status === "Late") counts.late++;
        else if (status === "Half Day") counts.halfDay++;
        else if (status === "Absent") counts.absent++;
        else counts.present++;
      }
      const lateDeduction = counts.late * 0.25;
      const halfDayAbsenceEquivalent = counts.halfDay * 0.5;
      const adjustedAbsent = counts.absent + lateDeduction + halfDayAbsenceEquivalent;
      const adjustedWorkingDays = Math.max(0, workingDays - adjustedAbsent);
      return [`${employee.first_name} ${employee.last_name}`, employee.emp_id ?? "", days.length, workingDays, counts.late, counts.halfDay, counts.absent, adjustedAbsent, counts.present, adjustedWorkingDays];
    });
    const csv = [headers, ...rows].map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `attendance_summary_${dateFrom}_to_${dateTo}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <PortalShell role="admin" title="Attendance" subtitle="Detailed attendance tracking for all employees">
      <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
        <StatCard label="Present" value={String(present)} delta={`${rows.length > 0 ? ((present / rows.length) * 100).toFixed(0) : 0}% attendance rate`} icon={UserCheck} tone="up" color="bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400" />
        <StatCard label="Absent" value={String(absent)} delta="Missing check-in" icon={UserX} tone="down" color="bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400" />
        <StatCard label="Attendance Records" value={String(rows.length)} delta={`${dateFrom} → ${dateTo}`} icon={Clock} color="bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400" />
        <StatCard label="Regularizations" value="—" icon={AlertCircle} color="bg-violet-100 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400" />
      </div>

      <Card>
        <CardHeader className="flex flex-col md:flex-row md:items-center gap-3 pb-3">
          <CardTitle className="text-sm font-semibold">Attendance History</CardTitle>
          <div className="flex flex-wrap gap-2 md:ml-auto">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search name…" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 w-52" />
            </div>
            <div className="flex gap-1">
              {[
                { label: "Today", from: today, to: today },
                { label: "This Week", from: weekStart, to: today },
                { label: "This Month", from: `${today.slice(0, 7)}-01`, to: today },
              ].map(range => (
                <Button key={range.label} size="sm" variant={dateFrom === range.from && dateTo === range.to ? "default" : "outline"}
                  className="h-8 px-2 text-xs" onClick={() => setRange(range.from, range.to)}>{range.label}</Button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="w-36" />
              <span className="text-muted-foreground">to</span>
              <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="w-36" />
            </div>
            <Select value={deptFilter} onValueChange={setDeptFilter}>
              <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
              <SelectContent>{depts.map((d) => <SelectItem key={d} value={d}>{d === "all" ? "All Departments" : d}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="Present">Present</SelectItem>
                <SelectItem value="Late">Late</SelectItem>
                <SelectItem value="Half Day">Half Day</SelectItem>
                <SelectItem value="Absent">Absent</SelectItem>
                <SelectItem value="Not Checked In">Not Checked In</SelectItem>
              </SelectContent>
            </Select>
            <Button size="sm" variant="outline" className="h-8" onClick={downloadCSV} disabled={!filtered.length}>
              <Download className="mr-1.5 h-3.5 w-3.5" /> Export CSV
            </Button>
            <Button size="sm" variant="outline" className="h-8" onClick={downloadMonthlySummary} disabled={loading}>
              <Download className="mr-1.5 h-3.5 w-3.5" /> Monthly Excel Summary
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          {loading ? (
            <div className="py-16 flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading…
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Check-in</TableHead>
                  <TableHead>Check-out</TableHead>
                  <TableHead>Break</TableHead>
                  <TableHead>Hours</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={9} className="text-center py-12 text-muted-foreground">No attendance records for this date range.</TableCell></TableRow>
                ) : filtered.map((r) => (
                  <TableRow key={`${r.auth_user_id}__${r.date}`}>
                    <TableCell>
                      <EmployeeMasterData authUserId={r.auth_user_id} name={r.name} defaultTab="attendance" />
                      <div className="text-xs text-muted-foreground">{r.jobTitle}</div>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{r.date}</TableCell>
                    <TableCell><Badge variant="outline" className="text-xs">{r.department}</Badge></TableCell>
                    <TableCell className="font-mono text-xs">{r.checkIn ?? "—"}</TableCell>
                    <TableCell className="font-mono text-xs">{r.checkOut ?? "—"}</TableCell>
                    <TableCell className="text-xs text-amber-600">{r.breakDuration}</TableCell>
                    <TableCell className="text-sm">{r.hours}</TableCell>
                    <TableCell>
                      <Badge variant={r.status === "Present" ? "default" : r.status === "Late" ? "outline" : r.status === "Half Day" ? "outline" : "destructive"}
                        className={r.status === "Late" ? "border-amber-400 text-amber-600 dark:text-amber-400" : r.status === "Half Day" ? "border-orange-400 text-orange-600 dark:text-orange-400" : ""}>
                        {r.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" onClick={() => setSelected(r)}>View</Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <ViewAttendanceDialog row={selected} open={!!selected} onClose={() => setSelected(null)} />
    </PortalShell>
  );
}
