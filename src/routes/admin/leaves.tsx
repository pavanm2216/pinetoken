import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useMemo } from "react";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { EmployeeMasterData } from "@/components/employee-master-data";
import { Textarea } from "@/components/ui/textarea";
import { CheckSquare, Clock, XCircle, CheckCircle2, Loader2, Eye, Pencil } from "lucide-react";
import { Input } from "@/components/ui/input";
import { supabase, supabaseAdmin } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { reviewLeaveRequest } from "@/lib/leave-workflow";

export const Route = createFileRoute("/admin/leaves")({ component: AdminLeaves });

type LeaveType = { id: string; name: string; days: number; color: string };

type LeaveRow = {
  id: string; auth_user_id: string; applicant_role: string | null;
  employee_name: string | null; type: string; from_date: string; to_date: string;
  days: number; reason: string | null; status: string;
  manager_action_by: string | null; manager_action_at: string | null; manager_comment: string | null;
  hr_action_by: string | null; hr_action_at: string | null; hr_comment: string | null;
  admin_action_by: string | null; admin_action_at: string | null; admin_comment: string | null;
};

function statusBadge(status: string) {
  const variant = ["HR Approved", "Admin Approved", "Manager Approved"].includes(status) ? "default"
    : status === "Rejected" ? "destructive" : "secondary";
  return <Badge variant={variant}>{status}</Badge>;
}

function ActionDialog({ leave, action, onDone }: { leave: LeaveRow; action: "approve" | "reject"; onDone: () => void }) {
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
      actorRole: "admin",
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
        {action === "approve"
          ? <Button variant="ghost" size="sm" className="text-emerald-600"><CheckCircle2 className="h-4 w-4 mr-1" />Approve</Button>
          : <Button variant="ghost" size="sm" className="text-rose-600"><XCircle className="h-4 w-4 mr-1" />Reject</Button>
        }
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{action === "approve" ? "Approve" : "Reject"} Leave — {leave.employee_name ?? "HR"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-2 text-sm">
          <div className="grid grid-cols-2 gap-2 text-muted-foreground">
            <span>Type: <span className="text-foreground font-medium">{leave.type}</span></span>
            <span>Days: <span className="text-foreground font-medium">{leave.days}</span></span>
            <span>From: <span className="text-foreground font-medium">{leave.from_date}</span></span>
            <span>To: <span className="text-foreground font-medium">{leave.to_date}</span></span>
          </div>
          {leave.reason && <p className="text-muted-foreground">Reason: {leave.reason}</p>}
          {leave.hr_comment && <p className="text-muted-foreground">HR note: {leave.hr_comment}</p>}
          <div className="grid gap-2">
            <Label>{action === "reject" ? "Rejection reason (required)" : "Comment (optional)"}</Label>
            <Textarea rows={3} value={comment} onChange={e => setComment(e.target.value)} placeholder={action === "reject" ? "Provide a reason…" : "Add a note…"} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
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

function AuditDialog({ leave }: { leave: LeaveRow }) {
  const [open, setOpen] = useState(false);
  const [hrName, setHrName] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !leave.hr_action_by) return;
    supabase.from("profiles").select("name").eq("id", leave.hr_action_by).single()
      .then(({ data }) => setHrName(data?.name ?? null));
  }, [open, leave.hr_action_by]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm"><Eye className="h-4 w-4 mr-1" />Audit</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Leave Audit — {leave.employee_name ?? "—"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2 text-sm">
          <div className="grid grid-cols-2 gap-2">
            <span className="text-muted-foreground">Applicant role</span>
            <span className="capitalize font-medium">{leave.applicant_role ?? "—"}</span>
            <span className="text-muted-foreground">Type</span>
            <span className="font-medium">{leave.type}</span>
            <span className="text-muted-foreground">Dates</span>
            <span className="font-medium">{leave.from_date} → {leave.to_date} ({leave.days}d)</span>
            <span className="text-muted-foreground">Reason</span>
            <span className="font-medium">{leave.reason ?? "—"}</span>
            <span className="text-muted-foreground">Final status</span>
            <span>{statusBadge(leave.status)}</span>
          </div>

          <div className="border-t pt-3 space-y-3">
            <div className="font-semibold">Approval Trail</div>

            {/* Manager level — only for employee applicants */}
            {leave.applicant_role === "employee" && (
              <div className="rounded-lg border p-3 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-xs uppercase tracking-wide text-muted-foreground">Level 1 — Manager</span>
                  {leave.manager_action_at
                    ? <Badge variant={leave.status === "Rejected" && leave.manager_comment ? "destructive" : "default"} className="text-xs">
                        {leave.manager_action_at ? "Actioned" : "Pending"}
                      </Badge>
                    : <Badge variant="secondary" className="text-xs">Pending</Badge>
                  }
                </div>
                {leave.manager_action_at && (
                  <>
                    <p className="text-xs text-muted-foreground">At: {new Date(leave.manager_action_at).toLocaleString()}</p>
                    {leave.manager_comment && <p className="text-xs">Comment: {leave.manager_comment}</p>}
                  </>
                )}
              </div>
            )}

            {/* HR level — for employee (after manager) and manager applicants */}
            {(leave.applicant_role === "employee" || leave.applicant_role === "manager") && (
              <div className="rounded-lg border p-3 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-xs uppercase tracking-wide text-muted-foreground">
                    Level {leave.applicant_role === "employee" ? "2" : "1"} — HR
                  </span>
                  {leave.hr_action_at
                    ? <Badge variant="default" className="text-xs">Actioned</Badge>
                    : <Badge variant="secondary" className="text-xs">Pending</Badge>
                  }
                </div>
                {leave.hr_action_at && (
                  <>
                    <p className="text-xs text-muted-foreground">By: {hrName ?? leave.hr_action_by}</p>
                    <p className="text-xs text-muted-foreground">At: {new Date(leave.hr_action_at).toLocaleString()}</p>
                    {leave.hr_comment && <p className="text-xs">Comment: {leave.hr_comment}</p>}
                  </>
                )}
              </div>
            )}

            {/* Admin level — for HR applicants */}
            {leave.applicant_role === "hr" && (
              <div className="rounded-lg border p-3 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-xs uppercase tracking-wide text-muted-foreground">Level 1 — Admin</span>
                  {leave.admin_action_at
                    ? <Badge variant="default" className="text-xs">Actioned</Badge>
                    : <Badge variant="secondary" className="text-xs">Pending</Badge>
                  }
                </div>
                {leave.admin_action_at && (
                  <>
                    <p className="text-xs text-muted-foreground">At: {new Date(leave.admin_action_at).toLocaleString()}</p>
                    {leave.admin_comment && <p className="text-xs">Comment: {leave.admin_comment}</p>}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function EditLeaveTypeDialog({ lt, onDone }: { lt: LeaveType; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [days, setDays] = useState(String(lt.days));
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    const n = parseInt(days);
    if (!n || n < 1) return toast.error("Enter a valid number of days");
    setLoading(true);
    const { error } = await supabaseAdmin.from("leave_types").update({ days: n }).eq("id", lt.id);
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success(`${lt.name} updated to ${n} days`);
    setOpen(false);
    onDone();
  };

  return (
    <Dialog open={open} onOpenChange={o => { setOpen(o); if (o) setDays(String(lt.days)); }}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="w-full mt-3 h-7 text-xs"><Pencil className="h-3 w-3 mr-1" />Edit Policy</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Edit — {lt.name}</DialogTitle></DialogHeader>
        <div className="grid gap-3 py-2">
          <Label>Allotted days per year</Label>
          <Input type="number" min={1} value={days} onChange={e => setDays(e.target.value)} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AdminLeaves() {
  const [allLeaves, setAllLeaves] = useState<LeaveRow[]>([]);
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("pending");

  const fetchLeaveTypes = () => {
    supabaseAdmin.from("leave_types").select("id,name,days,color").order("name")
      .then(({ data }) => setLeaveTypes((data as LeaveType[]) ?? []));
  };

  const fetchLeaves = () => {
    supabaseAdmin.from("leave_requests")
      .select("id,auth_user_id,applicant_role,employee_name,type,from_date,to_date,days,reason,status,manager_action_by,manager_action_at,manager_comment,hr_action_by,hr_action_at,hr_comment,admin_action_by,admin_action_at,admin_comment")
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) toast.error(error.message);
        else setAllLeaves((data as LeaveRow[]) ?? []);
        setLoading(false);
      });
  };

  useEffect(() => { fetchLeaves(); fetchLeaveTypes(); }, []);

  useEffect(() => {
    const ch = supabase.channel("admin-leaves-rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "leave_requests" }, fetchLeaves)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  // Admin approves HR's own pending requests
  const hrPending = useMemo(() =>
    allLeaves.filter(r => r.applicant_role === "hr" && r.status === "Pending"),
    [allLeaves]
  );

  const approved = useMemo(() => allLeaves.filter(r => ["HR Approved", "Admin Approved"].includes(r.status)), [allLeaves]);
  const rejected = useMemo(() => allLeaves.filter(r => r.status === "Rejected"), [allLeaves]);

  const LeaveTable = ({ rows, showAction }: { rows: LeaveRow[]; showAction?: boolean }) => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Employee</TableHead>
          <TableHead>Role</TableHead>
          <TableHead>Type</TableHead>
          <TableHead>From</TableHead>
          <TableHead>To</TableHead>
          <TableHead>Days</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {loading ? (
          <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin inline mr-2" />Loading…</TableCell></TableRow>
        ) : rows.length === 0 ? (
          <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">No records.</TableCell></TableRow>
        ) : rows.map((r) => (
          <TableRow key={r.id}>
            <TableCell className="font-medium"><EmployeeMasterData authUserId={r.auth_user_id} name={r.employee_name ?? "Employee"} defaultTab="leave" /></TableCell>
            <TableCell className="capitalize text-muted-foreground">{r.applicant_role ?? "—"}</TableCell>
            <TableCell>{r.type}</TableCell>
            <TableCell>{r.from_date}</TableCell>
            <TableCell>{r.to_date}</TableCell>
            <TableCell>{r.days}</TableCell>
            <TableCell>{statusBadge(r.status)}</TableCell>
            <TableCell className="text-right">
              <div className="flex justify-end gap-1">
                {showAction && (
                  <>
                    <ActionDialog leave={r} action="approve" onDone={fetchLeaves} />
                    <ActionDialog leave={r} action="reject" onDone={fetchLeaves} />
                  </>
                )}
                <AuditDialog leave={r} />
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );

  return (
    <PortalShell role="admin" title="Leave Management" subtitle="Approvals, audit trail and leave policies">
      <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
        <StatCard label="HR Pending" value={String(hrPending.length)} icon={Clock} tone="down" />
        <StatCard label="All Pending" value={String(allLeaves.filter(l => l.status === "Pending").length)} icon={Clock} />
        <StatCard label="Approved" value={String(approved.length)} icon={CheckSquare} tone="up" />
        <StatCard label="Rejected" value={String(rejected.length)} icon={XCircle} />
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="pending">
            HR Requests <Badge className="ml-1.5" variant="secondary">{hrPending.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="all">All Requests</TabsTrigger>
          <TabsTrigger value="approved">Approved</TabsTrigger>
          <TabsTrigger value="rejected">Rejected</TabsTrigger>
          <TabsTrigger value="types">Leave Types</TabsTrigger>
          <TabsTrigger value="policy">Policy</TabsTrigger>
        </TabsList>

        <TabsContent value="pending">
          <Card>
            <CardHeader><CardTitle>HR Leave Requests — Awaiting Admin Approval</CardTitle></CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <LeaveTable rows={hrPending} showAction />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="all">
          <Card>
            <CardHeader><CardTitle>All Leave Requests</CardTitle></CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <LeaveTable rows={allLeaves} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="approved">
          <Card>
            <CardHeader><CardTitle>Approved Leaves</CardTitle></CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <LeaveTable rows={approved} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="rejected">
          <Card>
            <CardHeader><CardTitle>Rejected Leaves</CardTitle></CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <LeaveTable rows={rejected} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="types">
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {leaveTypes.map((lt) => (
              <Card key={lt.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <div className={`h-3 w-3 rounded-full ${lt.color}`} />
                    <span className="font-semibold text-sm">{lt.name}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Allotted</span>
                    <span className="font-medium">{lt.days} days</span>
                  </div>
                  <EditLeaveTypeDialog lt={lt} onDone={fetchLeaveTypes} />
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="policy">
          <Card>
            <CardHeader><CardTitle className="text-sm font-semibold">Leave Policy Configuration</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {[
                { label: "Carry forward unused leaves", value: "Up to 10 days" },
                { label: "Leave encashment", value: "Enabled (max 15 days)" },
                { label: "Approval workflow", value: "Employee → Manager → HR | Manager → HR | HR → Admin" },
                { label: "Minimum notice period", value: "2 days" },
                { label: "Medical certificate required", value: "After 3 sick days" },
                { label: "Leave year reset", value: "April 1st" },
              ].map((item) => (
                <div key={item.label} className="flex justify-between items-center py-2 border-b last:border-0">
                  <span className="text-sm text-muted-foreground">{item.label}</span>
                  <Badge variant="outline" className="text-xs">{item.value}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </PortalShell>
  );
}
