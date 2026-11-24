import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/portal-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Clock, LogIn, StopCircle, MapPin, Navigation, Calendar, Coffee, ChevronLeft, ChevronRight, AlertCircle } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { getLocalDateKey } from "@/lib/attendance-date";
import { recordAttendanceEvent, requestAttendanceCorrection } from "@/lib/attendance-logs";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { useAttendanceGuard } from "@/hooks/useAttendanceGuard";
import { useWorkTimings, getAttendanceStatus, getMissingAttendanceStatus } from "@/lib/queries";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

type Log = {
  id: string;
  type: "check_in" | "check_out" | "break_start" | "break_end";
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  logged_at: string;
  date: string;
};

type DayRecord = {
  date: string;
  checkIn: Log | null;
  checkOut: Log | null;
  breaks: { start: Log; end: Log | null }[];
};

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function calcHours(inIso: string, outIso: string) {
  const diff = (new Date(outIso).getTime() - new Date(inIso).getTime()) / 60000;
  return `${Math.floor(diff / 60)}h ${Math.floor(diff % 60)}m`;
}

function fmtElapsed(s: number) {
  return `${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

function isWeekend(dateStr: string) {
  const d = new Date(dateStr + "T00:00:00").getDay();
  return d === 0 || d === 6;
}

function groupByDate(logs: Log[]): DayRecord[] {
  const map: Record<string, DayRecord> = {};
  const sorted = [...logs].sort((a, b) => a.logged_at.localeCompare(b.logged_at));
  for (const l of sorted) {
    if (!map[l.date]) map[l.date] = { date: l.date, checkIn: null, checkOut: null, breaks: [] };
    if (l.type === "check_in" && !map[l.date].checkIn) map[l.date].checkIn = l;
    else if (l.type === "check_out" && !map[l.date].checkOut) map[l.date].checkOut = l;
  }
  for (const dateKey of Object.keys(map)) {
    const starts = sorted.filter(l => l.date === dateKey && l.type === "break_start");
    const ends = sorted.filter(l => l.date === dateKey && l.type === "break_end");
    const usedEnds = new Set<string>();
    map[dateKey].breaks = starts.map(s => {
      const match = ends.find(e => !usedEnds.has(e.id) && e.logged_at > s.logged_at) ?? null;
      if (match) usedEnds.add(match.id);
      return { start: s, end: match };
    });
  }
  return Object.values(map).sort((a, b) => b.date.localeCompare(a.date));
}

function totalBreakMins(breaks: DayRecord["breaks"], live = false) {
  return breaks.reduce((sum, b) => {
    const endTime = b.end ? new Date(b.end.logged_at).getTime() : live ? Date.now() : null;
    if (!endTime) return sum;
    return sum + (endTime - new Date(b.start.logged_at).getTime()) / 60000;
  }, 0);
}

function CheckModal({ open, type, userId, onClose }: {
  open: boolean;
  type: "check_in" | "check_out" | "break_start" | "break_end";
  userId: string;
  onClose: (saved: boolean) => void;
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

  const label: Record<string, string> = {
    check_in: "Check In", check_out: "Check Out", break_start: "Start Break", break_end: "End Break",
  };

  const confirm = async () => {
    setSaving(true);
    const { error } = await recordAttendanceEvent({
      userId,
      type,
      latitude: coords?.lat ?? null,
      longitude: coords?.lng ?? null,
      accuracy: coords?.accuracy ?? null,
      loggedAt: new Date().toISOString(),
      date: getLocalDateKey(),
    });
    setSaving(false);
    if (error) { toast.error(error.message); onClose(false); return; }
    toast.success(`${label[type]} recorded`);
    onClose(true);
  };

  return (
    <Dialog open={open} onOpenChange={() => onClose(false)}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Navigation className="h-4 w-4 text-emerald-500" /> {label[type]} — Location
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
            {saving ? "Saving…" : `Confirm ${label[type]}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function FixCheckoutButton({ userId, date, onDone }: { userId: string; date: string; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [time, setTime] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!time) return;
    setSaving(true);
    const { error } = await requestAttendanceCorrection({
      userId,
      date,
      requestedCheckout: time,
    });
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Checkout correction sent for HR review");
    setOpen(false);
    onDone();
  };

  return (
    <>
      <Button size="sm" variant="outline" className="h-7 text-xs gap-1 text-amber-600 border-amber-300 hover:bg-amber-50"
        onClick={() => { setTime(""); setOpen(true); }}>
        <AlertCircle className="h-3 w-3" /> Fix Checkout
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-xs">
          <DialogHeader><DialogTitle>Fix Missed Checkout — {date}</DialogTitle></DialogHeader>
          <div className="space-y-3 py-1">
            <Label>Actual Checkout Time</Label>
            <Input type="time" value={time} onChange={e => setTime(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button disabled={!time || saving} onClick={submit}>{saving ? "Saving…" : "Save"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function MyAttendance() {
  const { user } = useAuth();
  const { data: workTimings } = useWorkTimings();
  const workStart = workTimings?.start ?? "09:00";
  const { blocked, reason } = useAttendanceGuard();
  const [logs, setLogs] = useState<Log[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<{ open: boolean; type: "check_in" | "check_out" | "break_start" | "break_end" }>({ open: false, type: "check_in" });
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const breakTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [breakElapsed, setBreakElapsed] = useState(0);

  const fetchLogs = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("attendance_logs")
      .select("id, type, latitude, longitude, accuracy, logged_at, date")
      .eq("auth_user_id", user.id)
      .order("logged_at", { ascending: true })
      .limit(500);
    setLogs((data as Log[]) ?? []);
    setLoading(false);
  };

  useEffect(() => { fetchLogs(); }, [user]);

  const now = new Date();
  const today = getLocalDateKey(now);
  const todayLogs = logs.filter(l => l.date === today).sort((a, b) => a.logged_at.localeCompare(b.logged_at));
  const todayIn = todayLogs.find(l => l.type === "check_in") ?? null;
  const todayOut = todayLogs.find(l => l.type === "check_out") ?? null;
  const lastBreakStart = [...todayLogs].reverse().find(l => l.type === "break_start") ?? null;
  const lastBreakEnd = [...todayLogs].reverse().find(l => l.type === "break_end") ?? null;
  const checkedIn = !!todayIn && !todayOut;
  const onBreak = !!lastBreakStart && (!lastBreakEnd || lastBreakEnd.logged_at < lastBreakStart.logged_at);

  const todayRecord = groupByDate(todayLogs)[0];
  const breakMinsToday = todayRecord ? totalBreakMins(todayRecord.breaks, true) : 0;

  useEffect(() => {
    if (checkedIn && !onBreak && todayIn) {
      const start = new Date(todayIn.logged_at).getTime();
      timerRef.current = setInterval(() => {
        setElapsed(Math.floor((Date.now() - start) / 1000 - breakMinsToday * 60));
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [checkedIn, onBreak, todayIn?.logged_at, breakMinsToday]);

  useEffect(() => {
    if (onBreak && lastBreakStart) {
      const breakStart = new Date(lastBreakStart.logged_at).getTime();
      breakTimerRef.current = setInterval(() => {
        setBreakElapsed(Math.floor((Date.now() - breakStart) / 1000));
      }, 1000);
    } else {
      if (breakTimerRef.current) clearInterval(breakTimerRef.current);
      setBreakElapsed(0);
    }
    return () => { if (breakTimerRef.current) clearInterval(breakTimerRef.current); };
  }, [onBreak, lastBreakStart?.logged_at]);

  const thisMonth = today.slice(0, 7);
  const presentSet = new Set(logs.filter(l => l.type === "check_in" && getAttendanceStatus(l.logged_at, workStart) !== "Absent").map(l => l.date));
  const presentDays = new Set([...presentSet].filter(d => d.startsWith(thisMonth))).size;
  const lateCount = logs.filter(l => l.type === "check_in" && getAttendanceStatus(l.logged_at, workStart) === "Late").length;

  const days = groupByDate(logs);

  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth());
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const firstDay = new Date(calYear, calMonth, 1).getDay();
  const monthName = new Date(calYear, calMonth, 1).toLocaleString("default", { month: "long", year: "numeric" });

  const prevMonth = () => { if (calMonth === 0) { setCalMonth(11); setCalYear(y => y - 1); } else setCalMonth(m => m - 1); };
  const nextMonth = () => { if (calMonth === 11) { setCalMonth(0); setCalYear(y => y + 1); } else setCalMonth(m => m + 1); };

  const handleBreak = async (type: "break_start" | "break_end") => {
    if (blocked) { toast.error(reason ?? "Attendance not allowed today"); return; }
    if (!user) return;
    const { error } = await recordAttendanceEvent({
      userId: user.id,
      type,
      loggedAt: new Date().toISOString(),
      date: getLocalDateKey(),
    });
    if (error) { toast.error(error.message); return; }
    toast.success(type === "break_start" ? "Break started" : "Break ended");
    fetchLogs();
  };

  return (
    <div className="space-y-4">
      <CheckModal open={modal.open} type={modal.type} userId={user?.id ?? ""} onClose={(saved) => { setModal({ open: false, type: "check_in" }); if (saved) fetchLogs(); }} />

      {blocked && (
        <div className="rounded-lg border bg-amber-50 dark:bg-amber-950/20 border-amber-200 px-4 py-3 text-sm text-amber-700 dark:text-amber-400 font-medium">
          {reason} — attendance is disabled today.
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-4">
        <StatCard label="Present this month" value={String(presentDays)} delta={thisMonth} icon={LogIn} tone="up" />
        <StatCard label="Today status" value={todayOut ? "Checked Out" : onBreak ? "On Break" : checkedIn ? "Checked In" : "Not In"}
          delta={todayIn ? `In at ${fmtTime(todayIn.logged_at)}` : "—"} icon={Clock} tone={checkedIn ? "up" : "down"} />
        <StatCard label="Break today" value={onBreak ? fmtElapsed(breakElapsed) : breakMinsToday > 0 ? `${Math.floor(breakMinsToday)}m` : "—"}
          delta={onBreak ? "Live — on break now" : "Total break time"} icon={Coffee} tone={onBreak ? "down" : "default"} />
        <StatCard label="Late arrivals" value={String(lateCount)} delta={`After ${workTimings?.late ?? "09:10"}`} icon={Calendar} tone={lateCount > 0 ? "down" : "up"} />
      </div>

      <Tabs defaultValue="today">
        <TabsList className="mb-4">
          <TabsTrigger value="today">Today</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
          <TabsTrigger value="calendar">Calendar</TabsTrigger>
        </TabsList>

        <TabsContent value="today">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Clock className="h-5 w-5" /> Today — {today}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-4">
                <div className="rounded-xl border p-4 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><LogIn className="h-4 w-4 text-emerald-500" /> Check In</div>
                  <div className="text-2xl font-bold">{todayIn ? fmtTime(todayIn.logged_at) : "—"}</div>
                  {todayIn?.latitude && (
                    <a href={`https://maps.google.com/?q=${todayIn.latitude},${todayIn.longitude}`} target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-1 text-xs text-primary hover:underline">
                      <MapPin className="h-3 w-3" /> {todayIn.latitude.toFixed(4)}, {todayIn.longitude?.toFixed(4)}
                    </a>
                  )}
                  {!todayIn && !blocked && (
                    <Button size="sm" className="w-full" onClick={() => setModal({ open: true, type: "check_in" })}>
                      <LogIn className="h-4 w-4 mr-2" /> Check In
                    </Button>
                  )}
                </div>

                <div className="rounded-xl border p-4 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><Coffee className="h-4 w-4 text-amber-500" /> Break</div>
                  <div className="text-2xl font-bold font-mono">
                    {onBreak ? fmtElapsed(breakElapsed) : breakMinsToday > 0 ? `${Math.floor(breakMinsToday)}m total` : "—"}
                  </div>
                  <Badge variant={onBreak ? "secondary" : "outline"}>{onBreak ? "On Break" : "Not on Break"}</Badge>
                  {checkedIn && !todayOut && !blocked && (
                    onBreak ? (
                      <Button size="sm" variant="outline" className="w-full" onClick={() => handleBreak("break_end")}>
                        <Coffee className="h-4 w-4 mr-2" /> End Break
                      </Button>
                    ) : (
                      <Button size="sm" variant="outline" className="w-full" onClick={() => handleBreak("break_start")}>
                        <Coffee className="h-4 w-4 mr-2" /> Start Break
                      </Button>
                    )
                  )}
                </div>

                <div className="rounded-xl border p-4 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><Clock className="h-4 w-4 text-sky-500" /> Working Hours</div>
                  <div className="text-2xl font-bold font-mono">
                    {checkedIn && !onBreak ? fmtElapsed(elapsed) :
                      todayIn && todayOut ? calcHours(todayIn.logged_at, todayOut.logged_at) : "—"}
                  </div>
                  <Badge variant={todayOut ? "default" : onBreak ? "outline" : checkedIn ? "secondary" : "outline"}>
                    {todayOut ? "Completed" : onBreak ? "Paused" : checkedIn ? "Live" : "Not started"}
                  </Badge>
                </div>

                <div className="rounded-xl border p-4 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><StopCircle className="h-4 w-4 text-rose-500" /> Check Out</div>
                  <div className="text-2xl font-bold">{todayOut ? fmtTime(todayOut.logged_at) : "—"}</div>
                  {todayOut?.latitude && (
                    <a href={`https://maps.google.com/?q=${todayOut.latitude},${todayOut.longitude}`} target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-1 text-xs text-primary hover:underline">
                      <MapPin className="h-3 w-3" /> {todayOut.latitude.toFixed(4)}, {todayOut.longitude?.toFixed(4)}
                    </a>
                  )}
                  {checkedIn && !onBreak && !blocked && (
                    <Button size="sm" variant="destructive" className="w-full" onClick={() => setModal({ open: true, type: "check_out" })}>
                      <StopCircle className="h-4 w-4 mr-2" /> Check Out
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Attendance History</CardTitle>
              <Badge variant="secondary">{days.length} days</Badge>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              {loading ? (
                <p className="py-8 text-center text-sm text-muted-foreground">Loading…</p>
              ) : days.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">No records yet.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/30">
                      {["Date", "Check In", "Check In Location", "Break", "Check Out", "Check Out Location", "Hours", "Status", ""].map(h => (
                        <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {days.map(d => {
                      const wknd = isWeekend(d.date);
                      const attStatus = d.checkIn ? getAttendanceStatus(d.checkIn.logged_at, workStart) : null;
                      const bMins = totalBreakMins(d.breaks, d.date === today);
                      const hours = d.checkIn && d.checkOut ? calcHours(d.checkIn.logged_at, d.checkOut.logged_at) : "—";
                      const isToday = d.date === today;
                      const status = wknd ? "Weekend" : !d.checkIn ? getMissingAttendanceStatus(d.date, workStart) : !d.checkOut ? "Incomplete" : attStatus ?? "Present";
                      const badgeVariant = status === "Present" ? "default" : status === "Late" ? "secondary" : status === "Half Day" || status === "Weekend" || status === "Not Checked In" ? "outline" : "destructive";
                      return (
                        <tr key={d.date} className="border-b last:border-0 hover:bg-muted/20">
                          <td className="px-4 py-3 font-medium">{d.date}</td>
                          <td className="px-4 py-3 font-medium text-emerald-600">{d.checkIn ? fmtTime(d.checkIn.logged_at) : "—"}</td>
                          <td className="px-4 py-3">
                            {d.checkIn?.latitude ? (
                              <a href={`https://maps.google.com/?q=${d.checkIn.latitude},${d.checkIn.longitude}`} target="_blank" rel="noopener noreferrer"
                                className="flex items-center gap-1 text-xs text-primary hover:underline">
                                <MapPin className="h-3 w-3" />{d.checkIn.latitude.toFixed(4)}, {d.checkIn.longitude?.toFixed(4)}
                              </a>
                            ) : "—"}
                          </td>
                          <td className="px-4 py-3 text-xs text-amber-600">{bMins > 0 ? `${Math.floor(bMins)}m` : "—"}</td>
                          <td className="px-4 py-3 font-medium text-rose-600">{d.checkOut ? fmtTime(d.checkOut.logged_at) : "—"}</td>
                          <td className="px-4 py-3">
                            {d.checkOut?.latitude ? (
                              <a href={`https://maps.google.com/?q=${d.checkOut.latitude},${d.checkOut.longitude}`} target="_blank" rel="noopener noreferrer"
                                className="flex items-center gap-1 text-xs text-primary hover:underline">
                                <MapPin className="h-3 w-3" />{d.checkOut.latitude.toFixed(4)}, {d.checkOut.longitude?.toFixed(4)}
                              </a>
                            ) : "—"}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs">{hours}</td>
                          <td className="px-4 py-3"><Badge variant={badgeVariant as any} className={status === "Half Day" ? "border-orange-400 text-orange-600" : ""}>{status}</Badge></td>
                          <td className="px-4 py-3">
                            {status === "Incomplete" && d.checkIn && (
                              <FixCheckoutButton userId={user!.id} date={d.date} onDone={fetchLogs} />
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="calendar">
          <Card>
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <Button variant="outline" size="icon" onClick={prevMonth}><ChevronLeft className="h-4 w-4" /></Button>
                <h2 className="text-lg font-semibold tracking-tight">{monthName}</h2>
                <Button variant="outline" size="icon" onClick={nextMonth} disabled={calYear === now.getFullYear() && calMonth === now.getMonth()}><ChevronRight className="h-4 w-4" /></Button>
              </div>
            </CardHeader>
            <CardContent className="px-6 pb-6">
              <div className="grid grid-cols-7 mb-3">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(d => (
                  <div key={d} className="text-center text-xs font-semibold text-muted-foreground py-2 uppercase tracking-wide">{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-2">
                {Array.from({ length: firstDay }).map((_, i) => <div key={`e${i}`} />)}
                {Array.from({ length: daysInMonth }, (_, i) => {
                  const d = i + 1;
                  const dateStr = `${calYear}-${String(calMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
                  const wknd = isWeekend(dateStr);
                  const isToday = dateStr === today;
                  const future = dateStr > today;
                  const present = presentSet.has(dateStr);
                  const absent = !wknd && !future && !present && getMissingAttendanceStatus(dateStr, workStart) === "Absent";

                  let cellClass = "rounded-xl flex flex-col items-center justify-center h-12 text-sm font-medium transition-all ";
                  if (isToday && present) cellClass += "bg-emerald-500 text-white ring-2 ring-emerald-400 ring-offset-1";
                  else if (isToday) cellClass += "bg-primary text-primary-foreground ring-2 ring-primary ring-offset-1";
                  else if (wknd) cellClass += "text-muted-foreground/50";
                  else if (future) cellClass += "text-muted-foreground/40";
                  else if (present) cellClass += "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300";
                  else if (absent) cellClass += "bg-rose-100 text-rose-600 dark:bg-rose-900/40 dark:text-rose-300";
                  else cellClass += "text-muted-foreground";

                  return (
                    <div key={d} className={cellClass}>
                      <span>{d}</span>
                      {present && !isToday && <span className="mt-0.5 h-1 w-1 rounded-full bg-emerald-500" />}
                      {absent && <span className="mt-0.5 h-1 w-1 rounded-full bg-rose-400" />}
                    </div>
                  );
                })}
              </div>
              <div className="mt-6 pt-4 border-t flex flex-wrap gap-5 text-xs text-muted-foreground">
                <div className="flex items-center gap-2"><div className="h-3 w-3 rounded-md bg-emerald-100 dark:bg-emerald-900/40" /> Present</div>
                <div className="flex items-center gap-2"><div className="h-3 w-3 rounded-md bg-rose-100 dark:bg-rose-900/40" /> Absent</div>
                <div className="flex items-center gap-2"><div className="h-3 w-3 rounded-md bg-primary" /> Today</div>
                <div className="flex items-center gap-2"><div className="h-3 w-3 rounded-md bg-muted" /> Weekend</div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
