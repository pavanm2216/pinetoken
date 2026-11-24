import { readOfferType } from "@/lib/offer-type";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useState, useEffect, useRef } from "react";
import {
  Clock, Calendar, Wallet, StopCircle, Coffee, LogIn,
  FileText, Megaphone, MapPin, Navigation, ChevronRight,
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { generateOfferLetterHTMLWithLogo } from "@/lib/offer-letter-html";
import { useAttendanceGuard } from "@/hooks/useAttendanceGuard";
import { recordAttendanceEvent } from "@/lib/attendance-logs";
import { useEmployeeProfile, useTodayLogs, useLeaveRequests, useAnnouncements, useOfferLetters, useInvalidateTodayLogs, useLeaveTypes, useWorkTimings, getAttendanceStatus } from "@/lib/queries";
import { useQueryClient } from "@tanstack/react-query";

export const Route = createFileRoute("/employee/dashboard")({ component: EmployeeDashboard });

type AttLog = { id: string; type: string; latitude: number | null; longitude: number | null; logged_at: string; date: string; late_threshold: string | null; half_day_cutoff: string | null };
type LeaveRow = { id: string; type: string; from_date: string; to_date: string; days: number; status: string };
type Announcement = { id: string; title: string; body: string; tag: string; created_at: string };
type OfferLetter = { id: string; offer_text: string; sent_at: string | null; created_at: string; sent: boolean; template_url: string | null; sent_via: string | null; salary_components: { label: string; monthly: number }[] | null; employee_id: string | null };
type Employee = { first_name: string; last_name: string; department: string | null; job_title: string | null; location: string | null; net_salary: number | null; deductions: unknown; join_date: string | null; emp_id: string | null; attendance_start_date: string | null };

function resolveEmployeeNetSalary(emp: Employee | null | undefined) {
  if (!emp) return 0;
  let components: { label?: string; monthly?: number }[] = [];
  if (Array.isArray(emp.deductions)) components = emp.deductions;
  else if (typeof emp.deductions === "string") {
    try {
      const parsed: unknown = JSON.parse(emp.deductions);
      if (Array.isArray(parsed)) components = parsed;
    } catch {
      // Fall back to the stored net_salary when legacy component data is invalid.
    }
  }
  const total = components.find(component => /^total$/i.test(component.label?.trim() ?? ""));
  return Number(total?.monthly) || Number(emp.net_salary) || 0;
}

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
function fmtElapsed(s: number) {
  s = Math.max(0, Math.floor(s));
  return `${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}
function workedSeconds(start: string, end: string, breakMins: number) {
  const sessionSeconds = Math.max(0, Math.floor((new Date(end).getTime() - new Date(start).getTime()) / 1000));
  const breakSeconds = Math.max(0, Math.floor(breakMins * 60));
  // A break total longer than the whole session indicates inconsistent log data.
  return Math.max(0, sessionSeconds - (breakSeconds < sessionSeconds ? breakSeconds : 0));
}

const LEAVE_COLORS: Record<string, string> = {
  "Casual Leave": "bg-sky-500",
  "Sick Leave": "bg-rose-500",
  "Annual Leave": "bg-emerald-500",
  "Work From Home": "bg-violet-500",
};

function OfferLetterCard({ offerLetters, emp }: { offerLetters: OfferLetter[]; emp: Employee | null }) {
  const [viewHtml, setViewHtml] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const openLetter = async (ol: OfferLetter) => {
    setLoading(true);
    try {
      const { data: latest, error: offerError } = await supabase.from("offer_letters").select("salary_components, offer_text").eq("id", ol.id).single();
      if (offerError) throw new Error(offerError.message);
      const savedComponents = latest?.salary_components;
      let comps: { label: string; monthly: number }[] = Array.isArray(savedComponents) ? savedComponents : [];
      if (!Array.isArray(savedComponents) && ol.employee_id) {
        const { data } = await supabase.from("employees").select("deductions").eq("id", ol.employee_id).single();
        comps = (data?.deductions as { label: string; monthly: number }[]) ?? [];
      }
      const get = (kw: string) => Number(comps.find(c => new RegExp(kw, "i").test(c.label))?.monthly) || 0;
      const fmt = (n: number) => n.toLocaleString("en-IN");
      const fmtA = (n: number) => fmt(n * 12);
      const basic = get("basic salary"), da = get("dearness"), ca = get("conveyance"), hra = get("house rent");
      const other = get("other allowance"), baseComp = get("base compensation"), epf = get("employee provident");
      const hi = get("health insurance"), grat = get("gratuity"), grossComp = get("gross compensation");
      const empPf = get("employer provident"), varPay = get("variable pay");
      const total = get("total") || (grossComp + empPf + varPay);
      const joinDate = emp?.join_date ?? ol.created_at.slice(0, 10);
      const letterDate = ol.created_at.slice(0, 10);
      const deadline = new Date(new Date(letterDate).getTime() + 2 * 86400000).toISOString().slice(0, 10);
      const html = await generateOfferLetterHTMLWithLogo({
        date: new Date(letterDate).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }),
        salutation: `${emp?.first_name ?? ""} ${emp?.last_name ?? ""}`.trim(),
        address: "",
        candidateName: `${emp?.first_name ?? ""} ${emp?.last_name ?? ""}`.trim(),
        offerType: readOfferType(latest.offer_text),
        designation: emp?.job_title ?? "Associate", band: "5", level: "5",
        grossSalaryFigure: fmt(total * 12), grossSalaryWords: "",
        joiningDate: new Date(joinDate).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }),
        joiningOffice: emp?.location ?? "Hyderabad",
        acceptanceDeadline: new Date(deadline).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }),
        basicMonthly: fmt(basic + da), basicAnnual: fmtA(basic + da),
        caMonthly: fmt(ca), caAnnual: fmtA(ca),
        hraMonthly: fmt(hra), hraAnnual: fmtA(hra),
        otherAllowancesMonthly: fmt(other), otherAllowancesAnnual: fmtA(other),
        baseCompMonthly: fmt(baseComp), baseCompAnnual: fmtA(baseComp),
        pfMonthly: fmt(epf), pfAnnual: fmtA(epf),
        healthInsMonthly: fmt(hi), healthInsAnnual: fmtA(hi),
        gratuityMonthly: fmt(grat), gratuityAnnual: fmtA(grat),
        grossCompMonthly: fmt(grossComp), grossCompAnnual: fmtA(grossComp),
        employerPfMonthly: fmt(empPf), employerPfAnnual: fmtA(empPf),
        variablePayMonthly: fmt(varPay), variablePayAnnual: fmtA(varPay),
        totalMonthly: fmt(total), totalAnnual: fmtA(total),
        additionalBenefit: "NA",
        salaryComponents: comps,
      });
      setViewHtml(html);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to load the latest offer letter.");
    } finally {
      setLoading(false);
    }
  };

  const ol = offerLetters[0];
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><FileText className="h-4 w-4 text-blue-500" /> Offer Letter</CardTitle>
      </CardHeader>
      <CardContent>
        {!ol ? (
          <p className="text-sm text-muted-foreground text-center py-4">No offer letter yet.</p>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant={ol.sent ? "default" : "secondary"}>{ol.sent ? "Sent" : "Pending"}</Badge>
              {ol.sent_via && <Badge variant="outline" className="capitalize">{ol.sent_via}</Badge>}
              <span className="text-xs text-muted-foreground">
                {ol.sent_at ? `Sent ${new Date(ol.sent_at).toLocaleDateString("en-IN")}` : `Created ${new Date(ol.created_at).toLocaleDateString("en-IN")}`}
              </span>
            </div>
{(() => {
              const comps = ol.salary_components ?? [];
              const totalRow = comps.find(c => /^total$/i.test(c.label.trim()));
              const ctcMonthly = totalRow?.monthly ?? 0;
              const posMatch = ol.offer_text?.match(/position of ([^a]+?) at/);
              const dateMatch = ol.offer_text?.match(/effective ([^.]+)\. Your/);
              return (
                <div className="rounded-lg border bg-muted/30 p-3 space-y-2 text-sm">
                  {posMatch && <div className="flex justify-between"><span className="text-muted-foreground">Position</span><span className="font-medium">{posMatch[1].trim()}</span></div>}
                  {dateMatch && <div className="flex justify-between"><span className="text-muted-foreground">Joining</span><span className="font-medium">{dateMatch[1].trim()}</span></div>}
                  {ctcMonthly > 0 && (
                    <>
                      <div className="flex justify-between"><span className="text-muted-foreground">CTC / Month</span><span className="font-semibold text-emerald-600">{String.fromCharCode(8377)}{ctcMonthly.toLocaleString("en-IN")}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">CTC / Annum</span><span className="font-semibold text-emerald-600">{String.fromCharCode(8377)}{(ctcMonthly * 12).toLocaleString("en-IN")}</span></div>
                    </>
                  )}
                </div>
              );
            })()}
            <Button size="sm" variant="outline" className="gap-1.5 w-full" disabled={loading} onClick={() => openLetter(ol)}>
              <FileText className="h-3.5 w-3.5" /> {loading ? "Loading..." : "View Full Offer Letter"}
            </Button>
          </div>
        )}
      </CardContent>
      {viewHtml && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setViewHtml(null)}>
          <div className="bg-background rounded-xl shadow-2xl w-full max-w-4xl mx-4 max-h-[92vh] flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3 border-b">
              <div className="font-semibold text-sm">Your Offer Letter</div>
              <Button size="sm" variant="ghost" onClick={() => setViewHtml(null)}>Close</Button>
            </div>
            <div className="flex-1 overflow-auto p-4 bg-muted/30">
              <iframe srcDoc={viewHtml} className="w-full rounded-lg border bg-white" style={{ minHeight: "75vh" }} title="Offer Letter" />
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}

type WorkTimings = { start: string; end: string; late: string; halfDay: string; absentCutoff: string };

function LocationModal({ open, type, userId, onClose, workTimings }: {
  open: boolean; type: "in" | "out"; userId: string; onClose: (saved: boolean) => void;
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
        toast.warning("Absent — check-in at or after " + workTimings.absentCutoff);
      } else if (now >= workTimings.halfDay) {
        toast.warning("Half Day — check-in after " + workTimings.halfDay);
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

function EmployeeDashboard() {
  const { user } = useAuth();

  const [modal, setModal] = useState<{ open: boolean; type: "in" | "out" }>({ open: false, type: "in" });
  const workTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const breakTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [breakElapsed, setBreakElapsed] = useState(0);
  const [breakSaving, setBreakSaving] = useState(false);
  const breakSavingRef = useRef(false);

  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`;

  // ── Cached queries ──
  const { data: emp } = useEmployeeProfile(user?.id);
  const { data: todayLogsRaw, refetch: refetchLogs } = useTodayLogs(user?.id);
  const { data: leaveRequestsRaw } = useLeaveRequests(user?.id);
  const { data: announcementsRaw } = useAnnouncements(3);
  const { data: offerLettersRaw } = useOfferLetters(user?.id);
  const { data: leaveTypesData } = useLeaveTypes();
  const { data: workTimings } = useWorkTimings();
  const invalidateLogs = useInvalidateTodayLogs(user?.id);

  const todayLogs = (todayLogsRaw as AttLog[]) ?? [];
  const leaveRequests = (leaveRequestsRaw as LeaveRow[]) ?? [];
  const announcements = (announcementsRaw as Announcement[]) ?? [];
  const offerLetters = (offerLettersRaw as OfferLetter[]) ?? [];

  const fetchTodayLogs = () => invalidateLogs();
  const qc = useQueryClient();

  // ── Realtime: attendance logs ──
  useEffect(() => {
    if (!user) return;
    const ch = supabase.channel(`dash-att-${user.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "attendance_logs", filter: `auth_user_id=eq.${user.id}` },
        () => invalidateLogs())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user?.id]);

  // ── Realtime: leave requests ──
  useEffect(() => {
    if (!user) return;
    const ch = supabase.channel(`dash-leaves-${user.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "leave_requests", filter: `auth_user_id=eq.${user.id}` },
        () => qc.invalidateQueries({ queryKey: ["leave-requests", user.id] }))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user?.id]);

  // ── Realtime: announcements ──
  useEffect(() => {
    const ch = supabase.channel("dash-announcements")
      .on("postgres_changes", { event: "*", schema: "public", table: "announcements" },
        () => qc.invalidateQueries({ queryKey: ["announcements"] }))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  // Derived attendance state
  const sorted = [...todayLogs].sort((a, b) => a.logged_at.localeCompare(b.logged_at));
  const todayIn  = sorted.find((l) => l.type === "check_in") ?? null;
  const todayOut = sorted.find((l) => l.type === "check_out") ?? null;
  const lastBreakStart = [...sorted].reverse().find((l) => l.type === "break_start") ?? null;
  const lastBreakEnd   = [...sorted].reverse().find((l) => l.type === "break_end") ?? null;
  const checkedIn = !!todayIn && !todayOut;
  const onBreak = checkedIn && !!lastBreakStart && (!lastBreakEnd || new Date(lastBreakEnd.logged_at).getTime() < new Date(lastBreakStart.logged_at).getTime());

  // Total completed break minutes
  const completedBreakMins = (() => {
    let total = 0;
    let activeStart: AttLog | null = null;
    for (const log of sorted) {
      // Ignore orphan break logs recorded before this check-in session.
      if (log.type === "break_start") {
        // Ignore duplicate starts until the active break has been closed.
        if (!activeStart && todayIn && log.logged_at >= todayIn.logged_at) activeStart = log;
      }
      else if (log.type === "break_end" && activeStart) {
        const endAt = todayOut && log.logged_at > todayOut.logged_at ? todayOut.logged_at : log.logged_at;
        const duration = new Date(endAt).getTime() - new Date(activeStart.logged_at).getTime();
        if (duration > 0) total += duration / 60000;
        activeStart = null;
      }
    }
    return total;
  })();

  // Work timer
  useEffect(() => {
    if (checkedIn && !onBreak && todayIn) {
      const updateElapsed = () => setElapsed(workedSeconds(todayIn.logged_at, new Date().toISOString(), completedBreakMins));
      updateElapsed();
      workTimerRef.current = setInterval(updateElapsed, 1000);
    } else {
      if (workTimerRef.current) clearInterval(workTimerRef.current);
      setElapsed(todayIn ? workedSeconds(todayIn.logged_at, todayOut?.logged_at ?? (onBreak ? lastBreakStart!.logged_at : new Date().toISOString()), completedBreakMins) : 0);
    }
    return () => { if (workTimerRef.current) clearInterval(workTimerRef.current); };
  }, [checkedIn, onBreak, todayIn?.logged_at, todayOut?.logged_at, lastBreakStart?.logged_at, completedBreakMins]);

  // Break timer
  useEffect(() => {
    if (onBreak && lastBreakStart) {
      const start = new Date(lastBreakStart.logged_at).getTime();
      setBreakElapsed(Math.floor((Date.now() - start) / 1000));
      breakTimerRef.current = setInterval(() => {
        setBreakElapsed(Math.floor((Date.now() - start) / 1000));
      }, 1000);
    } else {
      if (breakTimerRef.current) clearInterval(breakTimerRef.current);
      setBreakElapsed(0);
    }
    return () => { if (breakTimerRef.current) clearInterval(breakTimerRef.current); };
  }, [onBreak, lastBreakStart?.logged_at]);

  const handleBreak = async (type: "break_start" | "break_end") => {
    if (breakSavingRef.current) return;
    if (!user?.id) { toast.error("Please sign in again to update attendance"); return; }
    breakSavingRef.current = true;
    setBreakSaving(true);
    try {
      const { data, error } = await recordAttendanceEvent({
        userId: user.id,
        type,
        loggedAt: new Date().toISOString(),
        date: todayIn?.date ?? today,
      });
      if (error) throw error;
      // Update the visible session immediately after the database confirms the save.
      qc.setQueryData<AttLog[]>(["today-logs", user.id, today], (logs = []) =>
        [...logs.filter(log => log.id !== data.id), data as AttLog]);
      toast.success(type === "break_start" ? "Break started" : "Break ended");
      await fetchTodayLogs();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : (error as { message?: string })?.message ?? "Unable to update break. Please try again.");
    } finally {
      breakSavingRef.current = false;
      setBreakSaving(false);
    }
  };

  // Leave balance computed from real requests + live leave_types table
  const COUNTED_LEAVE_TYPES = ["Casual Leave", "Sick Leave", "Annual Leave"];
  const leaveBalance = (leaveTypesData ?? [])
    .filter(({ name }) => COUNTED_LEAVE_TYPES.includes(name))
    .map(({ name, days }) => {
      const used = leaveRequests
        .filter((r) => r.type === name && r.status === "HR Approved")
        .reduce((s, r) => s + r.days, 0);
      return { type: name, used, total: days, color: LEAVE_COLORS[name] ?? "bg-sky-500" };
    });
  const totalLeaveLeft = leaveBalance.reduce((s, b) => s + (b.total - b.used), 0);
  const pendingLeaves  = leaveRequests.filter((r) => r.status === "Pending").length;

  // Greeting
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const firstName = emp?.first_name ?? user?.name?.split(" ")[0] ?? "there";
  const netSalary = resolveEmployeeNetSalary(emp);
  const dateStr = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  const { blocked, reason } = useAttendanceGuard();

  const attendanceStartDate = emp?.attendance_start_date ?? null;
  const attendanceNotStarted = !!attendanceStartDate && today < attendanceStartDate;

  const closeModal = (saved: boolean) => {
    setModal({ open: false, type: "in" });
    if (saved) fetchTodayLogs();
  };

  const guardedCheckIn = () => {
    if (blocked) { toast.error(reason ?? "Attendance not allowed today"); return; }
    setModal({ open: true, type: "in" });
  };
  const guardedCheckOut = () => {
    if (blocked) { toast.error(reason ?? "Attendance not allowed today"); return; }
    setModal({ open: true, type: "out" });
  };
  const guardedBreak = (type: "break_start" | "break_end") => {
    if (blocked) { toast.error(reason ?? "Attendance not allowed today"); return; }
    handleBreak(type);
  };

  return (
    <PortalShell
      role="employee"
      title={`${greeting}, ${firstName} 👋`}
      subtitle={`${dateStr}${emp?.location ? ` · ${emp.location}` : ""}${emp?.emp_id ? ` · ${emp.emp_id}` : ""}`}
      actions={
        <>
          {blocked && (
            <span className="text-xs text-muted-foreground bg-muted px-3 py-1.5 rounded-lg">{reason}</span>
          )}
          {!blocked && attendanceNotStarted && (
            <span className="text-xs text-muted-foreground bg-muted px-3 py-1.5 rounded-lg">Attendance starts {attendanceStartDate}</span>
          )}
          {!blocked && !attendanceNotStarted && checkedIn && !todayOut && (
            onBreak ? (
              <Button variant="outline" disabled={breakSaving} onClick={() => guardedBreak("break_end")}>
                <Coffee className="h-4 w-4 mr-2" /> {breakSaving ? "Saving..." : "End Break"}
              </Button>
            ) : (
              <Button variant="outline" disabled={breakSaving} onClick={() => guardedBreak("break_start")}>
                <Coffee className="h-4 w-4 mr-2" /> {breakSaving ? "Saving..." : "Break"}
              </Button>
            )
          )}
          {!blocked && !attendanceNotStarted && checkedIn && !onBreak ? (
            <Button variant="destructive" onClick={guardedCheckOut}>
              <StopCircle className="h-4 w-4 mr-2" /> Check Out
            </Button>
          ) : !blocked && !attendanceNotStarted && !checkedIn ? (
            <Button onClick={guardedCheckIn}>
              <LogIn className="h-4 w-4 mr-2" /> Check In
            </Button>
          ) : null}
        </>
      }
    >
      <LocationModal open={modal.open} type={modal.type} userId={user?.id ?? ""} onClose={closeModal} workTimings={workTimings ?? undefined} />

      {/* KPI Row */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Today's hours"
          value={todayOut ? fmtElapsed(workedSeconds(todayIn!.logged_at, todayOut.logged_at, completedBreakMins)) : checkedIn ? fmtElapsed(elapsed) : "—"}
          delta={todayIn ? `In at ${fmtTime(todayIn.logged_at)}` : "Tap Check In to start"}
          icon={Clock} tone={checkedIn ? "up" : "down"}
        />
        <StatCard
          label="Leave balance"
          value={`${totalLeaveLeft} days`}
          delta={`${pendingLeaves} pending request${pendingLeaves !== 1 ? "s" : ""}`}
          icon={Calendar} tone="up"
        />
        <StatCard
          label="Net salary"
          value={netSalary > 0 ? `₹${netSalary.toLocaleString("en-IN")}` : "—"}
          delta={emp?.job_title ?? "—"}
          icon={Wallet}
        />
        <StatCard
          label="Break today"
          value={onBreak ? fmtElapsed(breakElapsed) : completedBreakMins > 0 ? `${Math.floor(completedBreakMins)}m` : "—"}
          delta={onBreak ? "Currently on break" : "Total break time"}
          icon={Coffee} tone={onBreak ? "down" : "default"}
        />
      </div>

      {/* Attendance Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Clock className="h-5 w-5" /> Today's Attendance</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-4">
            {/* Check In */}
            <div className="flex flex-col items-center justify-center rounded-xl border p-4 gap-2">
              <div className={`h-12 w-12 rounded-full grid place-items-center ${todayIn ? "bg-emerald-100 text-emerald-600" : "bg-muted text-muted-foreground"}`}>
                <LogIn className="h-6 w-6" />
              </div>
              <div className="text-sm font-medium">Check In</div>
              <div className="text-lg font-bold">{todayIn ? fmtTime(todayIn.logged_at) : "—"}</div>
              {todayIn?.latitude && (
                <a href={`https://maps.google.com/?q=${todayIn.latitude},${todayIn.longitude}`} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-1 text-xs text-primary hover:underline">
                  <MapPin className="h-3 w-3" /> View location
                </a>
              )}
              <Badge variant={todayIn ? (getAttendanceStatus(todayIn.logged_at, workTimings?.start ?? "09:00") === "Absent" ? "destructive" : getAttendanceStatus(todayIn.logged_at, workTimings?.start ?? "09:00") === "Half Day" ? "outline" : getAttendanceStatus(todayIn.logged_at, workTimings?.start ?? "09:00") === "Late" ? "secondary" : "default") : "secondary"}>
                {todayIn ? (getAttendanceStatus(todayIn.logged_at, workTimings?.start ?? "09:00")) : "Not In"}
              </Badge>
            </div>

            {/* Break */}
            <div className="flex flex-col items-center justify-center rounded-xl border p-4 gap-2">
              <div className={`h-12 w-12 rounded-full grid place-items-center ${onBreak ? "bg-amber-100 text-amber-600" : "bg-muted text-muted-foreground"}`}>
                <Coffee className="h-6 w-6" />
              </div>
              <div className="text-sm font-medium">Break</div>
              <div className="text-lg font-bold font-mono">
                {onBreak ? fmtElapsed(breakElapsed) : completedBreakMins > 0 ? `${Math.floor(completedBreakMins)}m` : "—"}
              </div>
              <Badge variant={onBreak ? "secondary" : "outline"}>{onBreak ? "On Break" : "Not on Break"}</Badge>
            </div>

            {/* Working Hours */}
            <div className="flex flex-col items-center justify-center rounded-xl border p-4 gap-2">
              <div className="h-12 w-12 rounded-full bg-sky-100 text-sky-600 grid place-items-center">
                <Clock className="h-6 w-6" />
              </div>
              <div className="text-sm font-medium">Working Hours</div>
              <div className="text-lg font-bold font-mono">
                {checkedIn && !onBreak ? fmtElapsed(elapsed) :
                  todayIn && todayOut ? fmtElapsed(workedSeconds(todayIn.logged_at, todayOut.logged_at, completedBreakMins)) : "—"}
              </div>
              <Badge variant={onBreak ? "outline" : checkedIn ? "secondary" : "outline"}>
                {todayOut ? "Done" : onBreak ? "Paused" : checkedIn ? "Live" : "Not started"}
              </Badge>
            </div>

            {/* Check Out */}
            <div className="flex flex-col items-center justify-center rounded-xl border p-4 gap-2">
              <div className={`h-12 w-12 rounded-full grid place-items-center ${todayOut ? "bg-rose-100 text-rose-600" : "bg-muted text-muted-foreground"}`}>
                <StopCircle className="h-6 w-6" />
              </div>
              <div className="text-sm font-medium">Check Out</div>
              <div className="text-lg font-bold">{todayOut ? fmtTime(todayOut.logged_at) : "—"}</div>
              {todayOut?.latitude && (
                <a href={`https://maps.google.com/?q=${todayOut.latitude},${todayOut.longitude}`} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-1 text-xs text-primary hover:underline">
                  <MapPin className="h-3 w-3" /> View location
                </a>
              )}
              <Badge variant={todayOut ? "destructive" : "outline"}>{todayOut ? "Checked Out" : "Pending"}</Badge>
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

      {/* Leave Balance + Announcements + Offer Letter */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Leave Balance */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2"><Calendar className="h-4 w-4" /> Leave Balance</CardTitle>
            <Link to="/employee/leaves"><Button variant="ghost" size="sm">Apply</Button></Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {leaveBalance.map((b) => (
              <div key={b.type} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="font-medium">{b.type}</span>
                  <span className="text-muted-foreground">{b.total - b.used} left</span>
                </div>
                <Progress value={(b.used / b.total) * 100} className="h-2" />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Announcements */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2"><Megaphone className="h-4 w-4" /> Announcements</CardTitle>
            <Link to="/employee/announcements"><Button variant="ghost" size="sm">All</Button></Link>
          </CardHeader>
          <CardContent className="space-y-4">
            {announcements.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No announcements yet.</p>
            ) : announcements.map((a) => (
              <div key={a.id} className="flex gap-3">
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="bg-primary/10 text-primary text-xs">A</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="font-medium text-sm">{a.title}</div>
                    {a.tag && <Badge variant="outline" className="text-[10px]">{a.tag}</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{a.body}</p>
                  <div className="text-[10px] text-muted-foreground mt-1">{new Date(a.created_at).toLocaleDateString("en-IN")}</div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Offer Letter */}
        <OfferLetterCard offerLetters={offerLetters} emp={emp ?? null} />
      </div>

      {/* Recent Leave Requests */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2"><Calendar className="h-4 w-4" /> Recent Leave Requests</CardTitle>
          <Link to="/employee/leaves"><Button variant="ghost" size="sm" className="gap-1">View all <ChevronRight className="h-3 w-3" /></Button></Link>
        </CardHeader>
        <CardContent>
          {leaveRequests.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No leave requests yet.</p>
          ) : (
            <div className="space-y-2">
              {leaveRequests.slice(0, 4).map((r) => (
                <div key={r.id} className="flex items-center justify-between rounded-lg border p-3">
                  <div>
                    <div className="text-sm font-medium">{r.type}</div>
                    <div className="text-xs text-muted-foreground">{r.from_date} → {r.to_date} · {r.days} day{r.days !== 1 ? "s" : ""}</div>
                  </div>
                  <Badge variant={["Approved", "HR Approved", "Admin Approved"].includes(r.status) ? "default" : r.status === "Rejected" ? "destructive" : "secondary"}>
                    {r.status}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </PortalShell>
  );
}
