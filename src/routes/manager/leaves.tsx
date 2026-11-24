import { createFileRoute } from "@tanstack/react-router";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Plus,
  Calendar,
  PlaneTakeoff,
  Stethoscope,
  Home,
  Clock,
  CheckCircle2,
  XCircle,
  Loader2,
  AlertCircle,
  Trash2,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { calculateWorkingDays, workingDaysSummary } from "@/lib/working-days";
import { useLeaveTypes } from "@/lib/queries";
import { cancelLeaveRequest } from "@/lib/leave-workflow";
import { reviewLeaveRequest } from "@/lib/leave-workflow";
import { submitLeaveRequest } from "@/lib/leave-workflow";

export const Route = createFileRoute("/manager/leaves")({ component: ManagerLeaves });

const TYPE_META: Record<string, { icon: React.ElementType; color: string }> = {
  "Casual Leave": { icon: Calendar, color: "bg-sky-500" },
  "Sick Leave": { icon: Stethoscope, color: "bg-rose-500" },
  "Annual Leave": { icon: PlaneTakeoff, color: "bg-emerald-500" },
  "Work From Home": { icon: Home, color: "bg-violet-500" },
};

type LeaveType = { name: string; days: number };
type LeaveRow = {
  id: string;
  auth_user_id: string | null;
  applicant_role: string | null;
  employee_name: string | null;
  type: string;
  from_date: string;
  to_date: string;
  days: number;
  lop_days: number | null;
  reason: string | null;
  status: string;
  manager_comment: string | null;
  hr_comment: string | null;
  created_at: string;
};

const MONTHLY_FREE_QUOTA = 2;
function lopPreview(usedThisMonth: number, newDays: number) {
  const free = Math.max(0, MONTHLY_FREE_QUOTA - usedThisMonth);
  return { lop: Math.max(0, newDays - free) };
}

function statusBadge(status: string) {
  const variant = ["HR Approved", "Manager Approved"].includes(status)
    ? "default"
    : status === "Rejected"
      ? "destructive"
      : "secondary";
  return <Badge variant={variant}>{status}</Badge>;
}

function ApplyLeaveDialog({
  leaveTypes,
  holidayDates,
  usedThisMonth,
  onApplied,
}: {
  leaveTypes: LeaveType[];
  holidayDates: string[];
  usedThisMonth: number;
  onApplied: () => void;
}) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ type: "", from: "", to: "", reason: "" });
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    if (leaveTypes.length && !form.type) setForm((f) => ({ ...f, type: leaveTypes[0].name }));
  }, [form.type, leaveTypes]);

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
      applicantRole: "manager",
      type: form.type,
      fromDate: form.from,
      toDate: form.to,
      days,
      lopDays: lop,
      reason: form.reason,
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success(
      `Leave submitted to HR — ${days} day${days !== 1 ? "s" : ""}${lop > 0 ? ` (${lop} LOP)` : ""}`,
    );
    setOpen(false);
    setForm({ type: leaveTypes[0]?.name ?? "", from: "", to: "", reason: "" });
    onApplied();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4 mr-2" /> Apply for Leave
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Apply for Leave</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid gap-2">
            <Label>Leave type</Label>
            <Select value={form.type} onValueChange={(v) => set("type", v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                {leaveTypes.map((lt) => (
                  <SelectItem key={lt.name} value={lt.name}>
                    {lt.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label>From</Label>
              <Input type="date" value={form.from} onChange={(e) => set("from", e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label>To</Label>
              <Input type="date" value={form.to} onChange={(e) => set("to", e.target.value)} />
            </div>
          </div>

          {preview && (
            <div
              className={`rounded-lg border p-3 text-sm space-y-1 ${
                preview.working === 0
                  ? "border-rose-300 bg-rose-50 dark:bg-rose-900/20"
                  : "border-emerald-300 bg-emerald-50 dark:bg-emerald-900/20"
              }`}
            >
              {preview.working === 0 ? (
                <div className="flex items-center gap-2 text-rose-600 font-medium">
                  <AlertCircle className="h-4 w-4" />
                  No working days — all dates are weekends or holidays
                </div>
              ) : (
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-semibold">
                  ✅ {preview.working} working day{preview.working !== 1 ? "s" : ""} will be
                  deducted
                </div>
              )}
              {lopInfo && lopInfo.lop > 0 && (
                <div className="flex items-center gap-2 text-rose-600 font-medium text-xs mt-1">
                  <AlertCircle className="h-3.5 w-3.5" />
                  {lopInfo.lop} day{lopInfo.lop !== 1 ? "s" : ""} will be Loss of Pay (monthly quota
                  of {MONTHLY_FREE_QUOTA} exceeded)
                </div>
              )}
              <div className="flex gap-4 text-xs text-muted-foreground">
                {preview.weekends > 0 && (
                  <span>
                    🚫 {preview.weekends} weekend day{preview.weekends !== 1 ? "s" : ""} skipped
                  </span>
                )}
                {preview.holidays > 0 && (
                  <span>
                    🎉 {preview.holidays} public holiday{preview.holidays !== 1 ? "s" : ""} skipped
                  </span>
                )}
              </div>
            </div>
          )}

          <div className="grid gap-2">
            <Label>Reason</Label>
            <Textarea
              rows={3}
              placeholder="Brief description…"
              value={form.reason}
              onChange={(e) => set("reason", e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button onClick={handleSubmit} disabled={loading || preview?.working === 0}>
            {loading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            Submit to HR
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ActionDialog({
  leave,
  action,
  onDone,
}: {
  leave: LeaveRow;
  action: "approve" | "reject";
  onDone: () => void;
}) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    setLoading(true);
    const { error } = await reviewLeaveRequest({
      leaveId: leave.id,
      decision: action,
      comment,
      actorId: user!.id,
      actorRole: "manager",
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success(`Leave ${action === "approve" ? "approved" : "rejected"}`);
    setOpen(false);
    onDone();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {action === "approve" ? (
          <Button variant="ghost" size="sm" className="text-emerald-600">
            <CheckCircle2 className="h-4 w-4 mr-1" />
            Approve
          </Button>
        ) : (
          <Button variant="ghost" size="sm" className="text-rose-600">
            <XCircle className="h-4 w-4 mr-1" />
            Reject
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {action === "approve" ? "Approve" : "Reject"} Leave —{" "}
            {leave.employee_name ?? "Employee"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-2 text-sm">
          <div className="grid grid-cols-2 gap-2 text-muted-foreground">
            <span>
              Type: <span className="text-foreground font-medium">{leave.type}</span>
            </span>
            <span>
              Days: <span className="text-foreground font-medium">{leave.days}</span>
            </span>
            <span>
              From: <span className="text-foreground font-medium">{leave.from_date}</span>
            </span>
            <span>
              To: <span className="text-foreground font-medium">{leave.to_date}</span>
            </span>
          </div>
          {leave.reason && <p className="text-muted-foreground">Reason: {leave.reason}</p>}
          <div className="grid gap-2">
            <Label>
              {action === "reject" ? "Rejection reason (required)" : "Comment (optional)"}
            </Label>
            <Textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={action === "reject" ? "Provide a reason…" : "Add a note…"}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={loading || (action === "reject" && !comment.trim())}
            variant={action === "reject" ? "destructive" : "default"}
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            Confirm {action === "approve" ? "Approval" : "Rejection"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ManagerLeaves() {
  const { user } = useAuth();
  const [allLeaves, setAllLeaves] = useState<LeaveRow[]>([]);
  const [holidayDates, setHolidayDates] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const { data: leaveTypesData, isLoading: typesLoading } = useLeaveTypes();
  const leaveTypes = useMemo<LeaveType[]>(() => leaveTypesData ?? [], [leaveTypesData]);

  const fetchHolidays = () => {
    supabase
      .from("holidays")
      .select("date")
      .then(({ data }) => setHolidayDates((data ?? []).map((h: { date: string }) => h.date)));
  };

  const fetchLeaves = useCallback(async () => {
    if (!user) {
      setAllLeaves([]);
      setLoading(false);
      return;
    }

    const [ownResult, teamResult] = await Promise.all([
      supabase
        .from("leave_requests")
        .select(
          "id,auth_user_id,applicant_role,employee_name,type,from_date,to_date,days,lop_days,reason,status,manager_comment,hr_comment,created_at",
        )
        .eq("auth_user_id", user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("manager_leave_requests")
        .select(
          "id,employee_record_id,employee_number,employee_name,type,from_date,to_date,days,lop_days,status,manager_comment,created_at",
        )
        .order("created_at", { ascending: false }),
    ]);

    const error = ownResult.error ?? teamResult.error;
    if (error) {
      toast.error(error.message);
    } else {
      const ownRows = (ownResult.data ?? []) as LeaveRow[];
      const teamRows = (teamResult.data ?? []).map((row) => ({
        ...row,
        auth_user_id: null,
        applicant_role: "employee",
        reason: null,
        hr_comment: null,
      })) as LeaveRow[];
      setAllLeaves(
        [...ownRows, ...teamRows].sort((a, b) => b.created_at.localeCompare(a.created_at)),
      );
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void fetchLeaves();
    fetchHolidays();
  }, [fetchLeaves]);

  useEffect(() => {
    if (!user) return;
    const ch = supabase
      .channel(`mgr-leaves-rt-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "manager_leave_events",
          filter: `manager_auth_user_id=eq.${user.id}`,
        },
        () => {
          void fetchLeaves();
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [fetchLeaves, user]);

  const myLeaves = useMemo(
    () => allLeaves.filter((r) => r.auth_user_id === user?.id),
    [allLeaves, user],
  );

  const now = new Date();
  const currentYearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const usedThisMonth = useMemo(() => {
    return myLeaves
      .filter((r) => r.status === "HR Approved" && r.from_date.startsWith(currentYearMonth))
      .reduce((s, r) => s + r.days, 0);
  }, [currentYearMonth, myLeaves]);

  const lopThisMonth = useMemo(() => {
    return myLeaves
      .filter((r) => r.status === "HR Approved" && r.from_date.startsWith(currentYearMonth))
      .reduce((s, r) => s + (r.lop_days ?? 0), 0);
  }, [currentYearMonth, myLeaves]);

  const monthName = now.toLocaleString("default", { month: "long" });

  const teamPending = useMemo(
    () =>
      allLeaves.filter(
        (r) =>
          r.auth_user_id !== user?.id && r.applicant_role === "employee" && r.status === "Pending",
      ),
    [allLeaves, user],
  );

  const balances = useMemo(() => {
    const usedMap: Record<string, number> = {};
    myLeaves.forEach((r) => {
      if (r.status === "HR Approved") usedMap[r.type] = (usedMap[r.type] ?? 0) + r.days;
    });
    return leaveTypes.map((lt) => ({
      type: lt.name,
      total: lt.days,
      used: usedMap[lt.name] ?? 0,
      ...(TYPE_META[lt.name] ?? { icon: Calendar, color: "bg-sky-500" }),
    }));
  }, [myLeaves, leaveTypes]);

  return (
    <PortalShell
      role="manager"
      title="Leave"
      subtitle="Balances, team approvals and requests"
      actions={
        <ApplyLeaveDialog
          leaveTypes={leaveTypes}
          holidayDates={holidayDates}
          usedThisMonth={usedThisMonth}
          onApplied={fetchLeaves}
        />
      }
    >
      {/* ── Leave Balance Cards ── */}
      {typesLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {balances.map((b) => {
            const pct = b.total > 0 ? Math.min(100, (b.used / b.total) * 100) : 0;
            const gradients: Record<string, string> = {
              "Casual Leave": "from-sky-500 to-blue-600",
              "Sick Leave": "from-rose-500 to-pink-600",
              "Annual Leave": "from-emerald-500 to-teal-600",
              "Work From Home": "from-violet-500 to-purple-600",
            };
            const bgs: Record<string, string> = {
              "Casual Leave": "bg-sky-50 dark:bg-sky-950/40",
              "Sick Leave": "bg-rose-50 dark:bg-rose-950/40",
              "Annual Leave": "bg-emerald-50 dark:bg-emerald-950/40",
              "Work From Home": "bg-violet-50 dark:bg-violet-950/40",
            };
            const texts: Record<string, string> = {
              "Casual Leave": "text-sky-700 dark:text-sky-300",
              "Sick Leave": "text-rose-700 dark:text-rose-300",
              "Annual Leave": "text-emerald-700 dark:text-emerald-300",
              "Work From Home": "text-violet-700 dark:text-violet-300",
            };
            const bars: Record<string, string> = {
              "Casual Leave": "bg-sky-500",
              "Sick Leave": "bg-rose-500",
              "Annual Leave": "bg-emerald-500",
              "Work From Home": "bg-violet-500",
            };
            const grad = gradients[b.type] ?? "from-slate-500 to-slate-600";
            const bg = bgs[b.type] ?? "bg-slate-50 dark:bg-slate-950/40";
            const txt = texts[b.type] ?? "text-slate-700 dark:text-slate-300";
            const bar = bars[b.type] ?? "bg-slate-500";
            return (
              <div
                key={b.type}
                className={`relative overflow-hidden rounded-2xl border ${bg} p-5 shadow-sm`}
              >
                <div
                  className={`absolute -right-4 -top-4 h-20 w-20 rounded-full bg-gradient-to-br ${grad} opacity-10`}
                />
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                      {b.type}
                    </p>
                    <p className={`mt-1 text-3xl font-bold ${txt}`}>{b.total - b.used}</p>
                    <p className="text-xs text-muted-foreground">days remaining</p>
                  </div>
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${grad} shadow`}
                  >
                    <b.icon className="h-5 w-5 text-white" />
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                    <div
                      className={`h-full rounded-full ${bar} transition-all duration-500`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {b.used} used of {b.total}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Monthly Quota Card ── */}
      {(() => {
        const pct = Math.min(100, (usedThisMonth / MONTHLY_FREE_QUOTA) * 100);
        const remaining = Math.max(0, MONTHLY_FREE_QUOTA - usedThisMonth);
        const isOver = usedThisMonth > MONTHLY_FREE_QUOTA;
        const isAtLimit = usedThisMonth === MONTHLY_FREE_QUOTA;
        return (
          <div
            className={`rounded-2xl border p-5 shadow-sm ${
              isOver
                ? "bg-rose-50 border-rose-200 dark:bg-rose-950/30 dark:border-rose-800"
                : isAtLimit
                  ? "bg-amber-50 border-amber-200 dark:bg-amber-950/30 dark:border-amber-800"
                  : "bg-gradient-to-r from-emerald-50 to-teal-50 border-emerald-200 dark:from-emerald-950/30 dark:to-teal-950/30 dark:border-emerald-800"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl shadow ${
                    isOver ? "bg-rose-500" : isAtLimit ? "bg-amber-500" : "bg-emerald-500"
                  }`}
                >
                  <Clock className="h-5 w-5 text-white" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{monthName} Leave Quota</p>
                  <p className="text-xs text-muted-foreground">Monthly free leave allowance</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <span
                    className={`text-2xl font-bold ${
                      isOver ? "text-rose-600" : isAtLimit ? "text-amber-600" : "text-emerald-600"
                    }`}
                  >
                    {usedThisMonth}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {" "}
                    / {MONTHLY_FREE_QUOTA} days
                  </span>
                </div>
                {lopThisMonth > 0 && (
                  <Badge variant="destructive" className="text-xs px-2.5 py-1">
                    ⚠ {lopThisMonth} LOP day{lopThisMonth !== 1 ? "s" : ""}
                  </Badge>
                )}
                {!isOver && !isAtLimit && (
                  <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300 border-0 text-xs px-2.5 py-1">
                    ✓ {remaining} day{remaining !== 1 ? "s" : ""} free
                  </Badge>
                )}
                {isAtLimit && !isOver && (
                  <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300 border-0 text-xs px-2.5 py-1">
                    Quota reached
                  </Badge>
                )}
              </div>
            </div>
            <div className="mt-4 space-y-1.5">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>
                  Used: {usedThisMonth} day{usedThisMonth !== 1 ? "s" : ""}
                </span>
                <span>{Math.round(pct)}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    isOver ? "bg-rose-500" : isAtLimit ? "bg-amber-500" : "bg-emerald-500"
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                {isOver
                  ? `${usedThisMonth - MONTHLY_FREE_QUOTA} day${usedThisMonth - MONTHLY_FREE_QUOTA !== 1 ? "s" : ""} over quota — excess marked as Loss of Pay`
                  : isAtLimit
                    ? "Monthly quota reached — any further leaves will be Loss of Pay"
                    : `${remaining} free day${remaining !== 1 ? "s" : ""} remaining before Loss of Pay applies`}
              </p>
            </div>
          </div>
        );
      })()}

      <Tabs defaultValue="team">
        <TabsList>
          <TabsTrigger value="team">
            Team Requests{" "}
            <Badge className="ml-1.5" variant="secondary">
              {teamPending.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="balance">My Balance</TabsTrigger>
          <TabsTrigger value="history">My History</TabsTrigger>
        </TabsList>

        <TabsContent value="team">
          <Card>
            <CardHeader>
              <CardTitle>Pending Employee Requests</CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>From</TableHead>
                    <TableHead>To</TableHead>
                    <TableHead>Days</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin inline mr-2" />
                        Loading…
                      </TableCell>
                    </TableRow>
                  ) : teamPending.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                        No pending requests.
                      </TableCell>
                    </TableRow>
                  ) : (
                    teamPending.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell className="font-medium">{r.employee_name ?? "—"}</TableCell>
                        <TableCell>{r.type}</TableCell>
                        <TableCell>{r.from_date}</TableCell>
                        <TableCell>{r.to_date}</TableCell>
                        <TableCell>{r.days}</TableCell>
                        <TableCell className="text-muted-foreground text-sm max-w-[140px] truncate">
                          {r.auth_user_id === null ? "—" : r.reason || "—"}
                        </TableCell>
                        <TableCell>{statusBadge(r.status)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <ActionDialog leave={r} action="approve" onDone={fetchLeaves} />
                            <ActionDialog leave={r} action="reject" onDone={fetchLeaves} />
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="balance">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Utilization</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                {typesLoading ? (
                  <div className="space-y-3">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="h-8 rounded bg-muted animate-pulse" />
                    ))}
                  </div>
                ) : (
                  balances.map((b) => (
                    <div key={b.type} className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <div className={`h-2.5 w-2.5 rounded-full ${b.color}`} />
                          <span className="font-medium">{b.type}</span>
                        </div>
                        <span className="text-muted-foreground">
                          {b.used} used / {b.total} total
                        </span>
                      </div>
                      <Progress value={(b.used / b.total) * 100} className="h-2" />
                      <div className="text-xs text-muted-foreground">
                        {b.total - b.used} days remaining
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-4 w-4" /> Leave Policy
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {[
                  ["Carry forward limit", "10 days (Casual + Annual)"],
                  ["Encashment", "Up to 5 days/year"],
                  ["Notice period", "2 days for casual, 7 days for annual"],
                  ["Sick leave proof", "Medical certificate for >2 days"],
                  ["WFH limit", "Max 3 days/week"],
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
            <CardHeader>
              <CardTitle>My Leave Requests</CardTitle>
            </CardHeader>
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
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin inline mr-2" />
                        Loading…
                      </TableCell>
                    </TableRow>
                  ) : myLeaves.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                        No leave requests yet.
                      </TableCell>
                    </TableRow>
                  ) : (
                    myLeaves.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell>{r.type}</TableCell>
                        <TableCell>{r.from_date}</TableCell>
                        <TableCell>{r.to_date}</TableCell>
                        <TableCell>{r.days}</TableCell>
                        <TableCell className="text-muted-foreground text-sm max-w-[140px] truncate">
                          {r.reason}
                        </TableCell>
                        <TableCell>{statusBadge(r.status)}</TableCell>
                        <TableCell className="text-sm text-rose-600">
                          {r.status === "Rejected" ? r.hr_comment || r.manager_comment || "—" : "—"}
                        </TableCell>
                        <TableCell>
                          {r.status === "Pending" && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-rose-500 hover:text-rose-700"
                              onClick={async () => {
                                if (!confirm("Cancel this leave request?")) return;
                                const { error } = await cancelLeaveRequest(r.id, user!.id);
                                if (error) toast.error(error.message);
                                else {
                                  toast.success("Leave request cancelled");
                                  fetchLeaves();
                                }
                              }}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </PortalShell>
  );
}
