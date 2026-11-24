import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { PortalShell } from "@/components/portal-shell";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Search, Filter, Plus, Download, Eye, FileText, User, Building2, Mail, Pencil, Send, ThumbsUp, ThumbsDown, Clock, UserCheck, Printer, Trash2, ChevronLeft, ChevronRight, Check, KeyRound } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { getAppMode } from "@/lib/demo-mode";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { EmployeeMasterData } from "@/components/employee-master-data";
import { generateOfferLetterHTML, downloadOfferLetterPDF } from "@/lib/offer-letter-html";
import { useEmployeesList } from "@/lib/queries";

function ResetPasswordDialog({ employee, onReset }: { employee: EmployeeRow; onReset: () => void }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [targetRole, setTargetRole] = useState<string | null>(null);

  const canReset = targetRole !== "hr" && targetRole !== "admin";

  useEffect(() => {
    if (!open) return;
    const uid = employee.auth_user_id;
    if (!uid) { setTargetRole("employee"); return; }
    supabase
      .from("profiles")
      .select("role")
      .eq("id", uid)
      .maybeSingle()
      .then(({ data }) => setTargetRole(data?.role ?? "employee"));
  }, [open]);

  const handleReset = async () => {
    if (!canReset) { toast.error("HR cannot reset another HR or Admin password."); return; }
    if (!employee.auth_user_id || !employee.email) { toast.error("This employee has no linked login account."); return; }
    if (getAppMode() === "demo") {
      toast.info("Password operations are disabled in Demo Mode.");
      setOpen(false);
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.functions.invoke("create-employee-user", {
        body: { action: "resetPassword", userId: employee.auth_user_id },
      });
      if (error) throw new Error(error.message);

      toast.success("A secure password reset link was emailed to the employee.");
      onReset();
      setOpen(false);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Button variant="ghost" size="icon" title="Reset Password" onClick={() => setOpen(true)}>
        <KeyRound className="h-4 w-4 text-amber-500" />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Reset Password — {employee.first_name} {employee.last_name}</DialogTitle></DialogHeader>
          {!canReset ? (
            <div className="py-4 text-sm text-rose-600 bg-rose-50 rounded-lg px-4">
              You don't have permission to reset the password of another HR or Admin account. Please contact the Admin.
            </div>
          ) : (
            <div className="space-y-3 py-1">
              <p className="text-xs text-muted-foreground">Send a one-time reset link to <strong>{employee.email}</strong>. The employee chooses their own password through Supabase Auth.</p>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" onClick={() => setOpen(false)}>Close</Button>
            {canReset && (
              <Button onClick={handleReset} disabled={loading} className="bg-amber-500 hover:bg-amber-600 text-white">
                {loading ? "Sending…" : "Send Reset Link"}
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

type EmployeeRow = {
  id: string;
  auth_user_id: string | null;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  department: string | null;
  job_title: string | null;
  location: string | null;
  address: string | null;
  join_date: string | null;
  manager: string | null;
  gross_salary: number | null;
  net_salary: number | null;
  deductions: unknown;
  status: string | null;
  allocation_status: string | null;
  emp_id: string | null;
  attendance_start_date: string | null;
  onboarded?: boolean;
  hr_approved?: boolean;
};

export const Route = createFileRoute("/hr/employees")({ component: HREmployees });

type SalaryComponent = { id: number; label: string; monthly: number };

const STEPS = [
  { label: "Employee Details", icon: User },
  { label: "Email Invitation", icon: Mail },
];

const DEFAULT_COMPONENTS: SalaryComponent[] = [
  { id: 1, label: "Basic Salary", monthly: 0 },
  { id: 2, label: "House Rent Allowance", monthly: 0 },
  { id: 3, label: "Conveyance", monthly: 0 },
  { id: 4, label: "Medical Allowance", monthly: 0 },
  { id: 5, label: "City Compensation Allowance", monthly: 0 },
  { id: 6, label: "Special Allowance", monthly: 0 },
];

function GrantAccessDialog({ employee, onGranted }: { employee: EmployeeRow; onGranted: (role: string) => void }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [role, setRole] = useState("employee");
  const [currentRole, setCurrentRole] = useState<string | null>(null);
  const [isApproved, setIsApproved] = useState(false);

  useEffect(() => {
    if (!open || !employee.auth_user_id) return;
    supabase.from("profiles").select("role, onboarded, hr_approved").eq("id", employee.auth_user_id).maybeSingle()
      .then(({ data }) => {
        if (data) {
          setCurrentRole(data.role);
          setRole(data.role);
          setIsApproved(data.onboarded && data.hr_approved);
        }
      });
  }, [open]);

  const handleGrant = async () => {
    if (!employee.auth_user_id) return toast.error("No auth user linked to this employee.");
    setLoading(true);
    try {
      const { error } = await supabase.from("profiles")
        .update({ role, onboarded: true, hr_approved: true, hr_approved_at: new Date().toISOString() })
        .eq("id", employee.auth_user_id);
      if (error) throw new Error(error.message);
      // set attendance_start_date to today on the employee record
      await supabase.from("employees")
        .update({ attendance_start_date: new Date().toISOString().slice(0, 10) })
        .eq("id", employee.id);
      toast.success(`Dashboard access granted — ${employee.first_name} can now log in as ${role}.`);
      onGranted(role);
      setOpen(false);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRevoke = async () => {
    if (!employee.auth_user_id) return toast.error("No auth user linked.");
    setLoading(true);
    try {
      const { error } = await supabase.from("profiles")
        .update({ onboarded: false, hr_approved: false })
        .eq("id", employee.auth_user_id);
      if (error) throw new Error(error.message);

      if (getAppMode() === "live") {
        const { error: revokeError } = await supabase.functions.invoke("create-employee-user", {
          body: { action: "signOut", userId: employee.auth_user_id },
        });
        if (revokeError) throw new Error(revokeError.message);
      }

      toast.success("Dashboard access revoked — employee has been signed out.");
      setIsApproved(false);
      setOpen(false);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Button variant="ghost" size="icon" title="Grant Dashboard Access" onClick={() => setOpen(true)}>
        <UserCheck className="h-4 w-4 text-emerald-500" />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Dashboard Access — {employee.first_name} {employee.last_name}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-1">
            {isApproved && (
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-700">
                ✓ Currently has dashboard access as <span className="font-semibold capitalize">{currentRole}</span>
              </div>
            )}
            <div className="space-y-1.5">
              <Label>Assign Role / Dashboard</Label>
              <Select value={role} onValueChange={setRole}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="employee">Employee Dashboard</SelectItem>
                  <SelectItem value="hr">HR Dashboard</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">This sets the role and grants immediate login access.</p>
            </div>
          </div>
          <div className="flex justify-between gap-2 pt-1">
            {isApproved && (
              <Button variant="outline" className="text-rose-600 border-rose-200 hover:bg-rose-50" size="sm" disabled={loading} onClick={handleRevoke}>
                Revoke Access
              </Button>
            )}
            <div className="flex gap-2 ml-auto">
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button className="bg-emerald-600 hover:bg-emerald-700" disabled={loading} onClick={handleGrant}>
                {loading ? "Saving…" : "Grant Access"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function CreateLoginDialog({ employee, onCreated }: { employee: EmployeeRow; onCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handle = async () => {
    setLoading(true);
    try {
      const demoMode = getAppMode() === "demo";
      const { data: created, error: createError } = demoMode
        ? { data: { user_id: `demo-user-${Date.now()}` }, error: null }
        : await supabase.functions.invoke("create-employee-user", {
            body: {
              action: "inviteUser",
              email: employee.email,
              name: `${employee.first_name} ${employee.last_name}`,
              role: "employee",
              department: employee.department,
              jobTitle: employee.job_title,
            },
          });
      if (createError) throw new Error(createError.message);
      const authUserId: string = created.user_id;
      if (demoMode) {
        const { error: profileError } = await supabase.from("profiles").upsert({
          id: authUserId,
          name: `${employee.first_name} ${employee.last_name}`,
          email: employee.email,
          role: "employee",
          department: employee.department ?? null,
          job_title: employee.job_title ?? null,
          onboarded: false,
          hr_approved: false,
          must_change_password: true,
        }, { onConflict: "id" });
        if (profileError) throw new Error(profileError.message);
      }
      const { error: employeeError } = await supabase.from("employees")
        .update({ auth_user_id: authUserId })
        .eq("id", employee.id);
      if (employeeError) throw new Error(employeeError.message);
      toast.success(demoMode ? "Fictional demo login created." : "Invitation email sent.");
      onCreated();
      setOpen(false);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Button variant="ghost" size="icon" title="Create Login" onClick={() => setOpen(true)}>
        <KeyRound className="h-4 w-4 text-blue-500" />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Create Login — {employee.first_name} {employee.last_name}</DialogTitle></DialogHeader>
          <div className="space-y-3 py-1">
            <p className="text-xs text-muted-foreground">Send a Supabase Auth invitation to <span className="font-medium text-foreground">{employee.email}</span>. The employee will set their own password through the secure invite link.</p>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handle} disabled={loading} className="bg-blue-600 hover:bg-blue-700">
              {loading ? "Sending…" : "Send Invitation"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function CreateEmployeeDialog() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [departments, setDepartments] = useState<string[]>([]);
  const [form, setForm] = useState({
    salutation: "Mr.", firstName: "", lastName: "", email: "", department: "", jobTitle: "", role: "employee",
    location: "", address: "", joinDate: "", grossSalary: "", band: "5", level: "5",
    loginEmail: "",
  });

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    if (open) {
      supabase.from("departments").select("name").order("name")
        .then(({ data: depts }) => setDepartments((depts ?? []).map((d: any) => d.name)));
    }
  }, [open]);

  const reset = () => {
    setStep(0);
    setForm({ salutation: "Mr.", firstName: "", lastName: "", email: "", department: "", jobTitle: "", role: "employee", location: "", address: "", joinDate: "", grossSalary: "", band: "5", level: "5", loginEmail: "" });
  };

  const handleCreateEmployee = async () => {
    if (!form.firstName || !form.lastName || !form.email) {
      toast.error("Please fill all required fields");
      return;
    }
    setLoading(true);
    try {
      const loginEmail = (form.loginEmail || form.email).trim().toLowerCase();
      const demoMode = getAppMode() === "demo";
      const demoUserId = `demo-created-${Date.now()}`;
      const { data: created, error: createError } = demoMode
        ? { data: { user_id: demoUserId }, error: null }
        : await supabase.functions.invoke("create-employee-user", {
            body: {
              action: "inviteUser",
              email: loginEmail,
              name: `${form.firstName} ${form.lastName}`,
              role: form.role || "employee",
              department: form.department,
              jobTitle: form.jobTitle,
            },
          });
      if (createError) throw new Error(createError.message);
      const authUserId: string = created.user_id;
      if (demoMode) {
        const { error: profileError } = await supabase.from("profiles").upsert({
          id: authUserId,
          name: `${form.firstName} ${form.lastName}`,
          email: loginEmail,
          role: form.role || "employee",
          department: form.department || null,
          job_title: form.jobTitle || null,
          onboarded: false,
          hr_approved: false,
          must_change_password: true,
        }, { onConflict: "id" });
        if (profileError) throw new Error(profileError.message);
      }

      const { error: empError } = await supabase.from("employees").insert({
        auth_user_id: authUserId,
        salutation: form.salutation,
        first_name: form.firstName,
        last_name: form.lastName,
        email: loginEmail,
        department: form.department || null,
        job_title: form.jobTitle,
        location: form.location,
        address: form.address,
        join_date: form.joinDate || null,
        gross_salary: parseFloat(form.grossSalary) || null,
        status: "Active",
        allocation_status: "None",
      });
      if (empError) throw new Error(empError.message);

      toast.success(demoMode
        ? `Fictional demo employee ${form.firstName} ${form.lastName} created.`
        : `Employee ${form.firstName} ${form.lastName} created and an invitation email was sent.`);
      setOpen(false);
      reset();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : (err as any)?.message || JSON.stringify(err);
      toast.error(msg || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) reset(); }}>
      <DialogTrigger asChild>
        <Button><Plus className="h-4 w-4 mr-2" /> Create Employee</Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Employee</DialogTitle>
        </DialogHeader>

        {/* Step indicator */}
        <div className="flex items-center gap-1 py-2">
          {STEPS.map((s, i) => {
            const Icon = s.icon;
            return (
              <div key={i} className="flex items-center gap-1 flex-1">
                <div className={`flex items-center gap-1.5 text-xs font-medium px-2 py-1 rounded-full transition-colors ${
                  i === step ? "bg-primary text-primary-foreground" :
                  i < step ? "bg-emerald-100 text-emerald-700" : "bg-muted text-muted-foreground"
                }`}>
                  <Icon className="h-3 w-3" />{s.label}
                </div>
                {i < STEPS.length - 1 && <div className={`h-px flex-1 ${i < step ? "bg-emerald-400" : "bg-border"}`} />}
              </div>
            );
          })}
        </div>

        <Separator />

        {/* Step 0 — Employee Details */}
        {step === 0 && (
          <div className="grid gap-4 py-2">
            <div className="grid grid-cols-[100px_1fr_1fr] gap-3">
              <div className="space-y-1.5">
                <Label>Salutation</Label>
                <Select value={form.salutation} onValueChange={(v) => set("salutation", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Mr.">Mr.</SelectItem>
                    <SelectItem value="Ms.">Ms.</SelectItem>
                    <SelectItem value="Mrs.">Mrs.</SelectItem>
                    <SelectItem value="Dr.">Dr.</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>First Name <span className="text-destructive">*</span></Label><Input placeholder="John" value={form.firstName} onChange={(e) => set("firstName", e.target.value)} /></div>
              <div className="space-y-1.5"><Label>Last Name <span className="text-destructive">*</span></Label><Input placeholder="Doe" value={form.lastName} onChange={(e) => set("lastName", e.target.value)} /></div>
            </div>
            <div className="space-y-1.5"><Label>Email <span className="text-destructive">*</span></Label><Input type="email" placeholder="john.doe@company.com" value={form.email} onChange={(e) => set("email", e.target.value)} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Department</Label>
                <Select value={form.department} onValueChange={(v) => set("department", v)}>
                  <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>
                    {departments.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Job Title <span className="text-destructive">*</span></Label><Input placeholder="Associate Software Engineer" value={form.jobTitle} onChange={(e) => set("jobTitle", e.target.value)} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Location / City <span className="text-destructive">*</span></Label><Input placeholder="Hyderabad" value={form.location} onChange={(e) => set("location", e.target.value)} /></div>
              <div className="space-y-1.5"><Label>Join Date <span className="text-destructive">*</span></Label><Input type="date" value={form.joinDate} onChange={(e) => set("joinDate", e.target.value)} /></div>
            </div>
            <div className="space-y-1.5"><Label>Gross Annual CTC (₹) <span className="text-destructive">*</span></Label><Input type="number" placeholder="450000" value={form.grossSalary} onChange={(e) => set("grossSalary", e.target.value)} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Band</Label><Input placeholder="5" value={form.band} onChange={(e) => set("band", e.target.value)} /></div>
              <div className="space-y-1.5"><Label>Level</Label><Input placeholder="5" value={form.level} onChange={(e) => set("level", e.target.value)} /></div>
            </div>
            <div className="space-y-1.5"><Label>Full Address <span className="text-destructive">*</span></Label><Textarea placeholder="707/1, Krishna Nagar, Hyderabad, Telangana 500084" rows={2} value={form.address} onChange={(e) => set("address", e.target.value)} /></div>
            <div className="space-y-1.5">
              <Label>Role / Dashboard</Label>
              <Select value={form.role} onValueChange={(v) => set("role", v)}>
                <SelectTrigger><SelectValue placeholder="Select role" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="employee">Employee</SelectItem>
                  <SelectItem value="manager">Manager</SelectItem>
                  <SelectItem value="hr">HR</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">Sets the dashboard access level for this employee.</p>
            </div>
          </div>
        )}

        {/* Step 1 — Email Invitation */}
        {step === 1 && (
          <div className="grid gap-4 py-2">
            <div className="rounded-lg bg-muted/50 p-3 text-sm text-muted-foreground">
              A secure Supabase Auth invitation will be sent by email. The employee creates their own password using the link.
            </div>
            <div className="space-y-1.5">
              <Label>Invitation Email</Label>
              <Input type="email" placeholder="john.doe@company.com" value={form.loginEmail || form.email}
                onChange={(e) => set("loginEmail", e.target.value)} />
            </div>
            <div className="rounded-lg border p-3 space-y-1 text-sm">
              <div className="font-medium text-muted-foreground text-xs uppercase tracking-wide mb-2">Invitation Preview</div>
              <div className="flex gap-2"><span className="text-muted-foreground w-24">Email:</span><span className="font-mono">{form.loginEmail || form.email || "—"}</span></div>
              <div className="flex gap-2"><span className="text-muted-foreground w-24">Role:</span><span className="capitalize">{form.role}</span></div>
            </div>
          </div>
        )}


        <Separator />
        <div className="flex justify-between pt-1">
          <Button variant="outline" onClick={() => step === 0 ? setOpen(false) : setStep((s) => s - 1)}>
            {step === 0 ? "Cancel" : <><ChevronLeft className="h-4 w-4 mr-1" /> Back</>}
          </Button>
          {step < STEPS.length - 1 ? (
            <Button onClick={() => setStep((s) => s + 1)}>Next <ChevronRight className="h-4 w-4 ml-1" /></Button>
          ) : (
            <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={handleCreateEmployee} disabled={loading}>
              {loading ? "Creating..." : <><Check className="h-4 w-4 mr-1" /> Create Employee</>}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function EditEmployeeDialog({ employee, onSaved }: { employee: EmployeeRow; onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [departments, setDepartments] = useState<string[]>([]);
  const [form, setForm] = useState({
    first_name: employee.first_name,
    last_name: employee.last_name,
    email: employee.email,
    department: employee.department ?? "",
    job_title: employee.job_title ?? "",
    location: employee.location ?? "",
    address: employee.address ?? "",
    join_date: employee.join_date ?? "",
    manager: employee.manager ?? "",
    gross_salary: employee.gross_salary?.toString() ?? "",
    status: employee.status ?? "Active",
    allocation_status: employee.allocation_status ?? "None",
    emp_id_suffix: employee.emp_id?.replace("TMIO", "") ?? "",
    attendance_start_date: employee.attendance_start_date ?? "",
  });

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const [managers, setManagers] = useState<{ id: string; auth_user_id: string | null; name: string }[]>([]);

  const handleOpen = async () => {
    setForm({
      first_name: employee.first_name,
      last_name: employee.last_name,
      email: employee.email,
      department: employee.department ?? "",
      job_title: employee.job_title ?? "",
      location: employee.location ?? "",
      address: employee.address ?? "",
      join_date: employee.join_date ?? "",
      manager: employee.manager ?? "",
      gross_salary: employee.gross_salary?.toString() ?? "",
      status: employee.status ?? "Active",
      allocation_status: employee.allocation_status ?? "None",
      emp_id_suffix: employee.emp_id?.replace("TMIO", "") ?? "",
      attendance_start_date: employee.attendance_start_date ?? "",
    });
    const [{ data: depts }, { data: emps }, { data: managerProfiles, error: profileError }] = await Promise.all([
      supabase.from("departments").select("name").order("name"),
      supabase.from("employees").select("id,auth_user_id,first_name,last_name").neq("id", employee.id).order("first_name"),
      supabase.from("profiles").select("id").eq("role", "manager"),
    ]);
    if (profileError) { toast.error(`Unable to load manager roles: ${profileError.message}`); return; }
    setDepartments((depts ?? []).map((d: any) => d.name));
    const managerIds = new Set((managerProfiles ?? []).map((profile) => profile.id));
    setManagers((emps ?? [])
      .filter((e: any) => e.auth_user_id && managerIds.has(e.auth_user_id))
      .map((e: any) => ({ id: e.id, auth_user_id: e.auth_user_id, name: `${e.first_name} ${e.last_name}` })));
    setOpen(true);
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("employees")
        .update({
          first_name: form.first_name,
          last_name: form.last_name,
          email: form.email,
          department: form.department || null,
          job_title: form.job_title || null,
          location: form.location || null,
          address: form.address || null,
          join_date: form.join_date || null,
          manager: form.manager || null,
          manager_auth_user_id: managers.find((manager) => manager.name === form.manager)?.auth_user_id ?? null,
          gross_salary: parseFloat(form.gross_salary) || null,
          status: form.status,
          allocation_status: form.allocation_status,
          emp_id: form.emp_id_suffix ? `TMIO${form.emp_id_suffix}` : null,
          attendance_start_date: form.attendance_start_date || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", employee.id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      toast.success("Employee updated successfully");
      onSaved();
      setOpen(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" title="Edit" onClick={handleOpen}><Pencil className="h-4 w-4" /></Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Edit Employee</DialogTitle></DialogHeader>
        <div className="grid gap-3 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label>First Name</Label><Input value={form.first_name} onChange={(e) => set("first_name", e.target.value)} /></div>
            <div className="space-y-1.5"><Label>Last Name</Label><Input value={form.last_name} onChange={(e) => set("last_name", e.target.value)} /></div>
          </div>
          <div className="space-y-1.5"><Label>Email</Label><Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Department</Label>
              <Select value={form.department} onValueChange={(v) => set("department", v)}>
                <SelectTrigger><SelectValue placeholder="Select department" /></SelectTrigger>
                <SelectContent>
                  {departments.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>Job Title</Label><Input value={form.job_title} onChange={(e) => set("job_title", e.target.value)} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label>Location</Label><Input value={form.location} onChange={(e) => set("location", e.target.value)} /></div>
            <div className="space-y-1.5"><Label>Join Date</Label><Input type="date" value={form.join_date ?? ""} onChange={(e) => set("join_date", e.target.value)} /></div>
          </div>
          <div className="space-y-1.5">
            <Label>Manager</Label>
            <Select value={form.manager} onValueChange={(v) => set("manager", v)}>
              <SelectTrigger><SelectValue placeholder="Select manager" /></SelectTrigger>
              <SelectContent>
                {managers.map((m) => <SelectItem key={m.id} value={m.name}>{m.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5"><Label>Address</Label><Textarea rows={2} value={form.address} onChange={(e) => set("address", e.target.value)} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Employee ID</Label>
              <div className="flex items-center gap-1">
                <span className="h-9 px-3 flex items-center rounded-md border bg-muted/40 text-sm font-mono text-muted-foreground shrink-0">TMIO</span>
                <Input placeholder="103" maxLength={3} value={form.emp_id_suffix} onChange={(e) => set("emp_id_suffix", e.target.value.replace(/\D/g, ""))} />
              </div>
            </div>
            <div className="space-y-1.5"><Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => set("status", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="On Leave">On Leave</SelectItem>
                  <SelectItem value="Probation">Probation</SelectItem>
                  <SelectItem value="Inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5"><Label>Allocation Status</Label>
            <Select value={form.allocation_status} onValueChange={(v) => set("allocation_status", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="None">None</SelectItem>
                <SelectItem value="Training">Training</SelectItem>
                <SelectItem value="Project">Project</SelectItem>
                <SelectItem value="Bench">Bench</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Attendance Start Date</Label>
            <Input type="date" value={form.attendance_start_date} onChange={(e) => set("attendance_start_date", e.target.value)} />
            <p className="text-xs text-muted-foreground">Employee can check in from this date onwards</p>
          </div>
        </div>
        <Separator />
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={loading}>{loading ? "Saving..." : "Save Changes"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

async function sendOfferLetter(employee: EmployeeRow) {
  const { data: letters, error } = await supabase
    .from("offer_letters")
    .select("id, sent, auth_user_id")
    .eq("employee_id", employee.id)
    .order("created_at", { ascending: false })
    .limit(1);
  if (error) throw new Error(error.message);
  if (!letters || letters.length === 0) throw new Error("No offer letter found for this employee");
  const letter = letters[0];
  if (letter.sent) throw new Error("Offer letter already sent");

  // Ensure auth_user_id is set (link to employee's auth account)
  const updatePayload: Record<string, unknown> = { sent: true, sent_at: new Date().toISOString() };
  if (!letter.auth_user_id && employee.id) {
    // fetch auth_user_id from employees table
    const { data: emp } = await supabase.from("employees").select("auth_user_id").eq("id", employee.id).single();
    if (emp?.auth_user_id) updatePayload.auth_user_id = emp.auth_user_id;
  }

  const { error: updateError } = await supabase
    .from("offer_letters")
    .update(updatePayload)
    .eq("id", letter.id);
  if (updateError) throw new Error(updateError.message);
}

type OfferLetterWithEmployee = {
  id: string;
  employee_id: string;
  auth_user_id: string | null;
  employee_email: string | null;
  offer_text: string | null;
  sent: boolean;
  sent_at: string | null;
  sent_via: string | null;
  created_at: string;
  letter_date: string | null;
  status: string | null;
  employees: {
    first_name: string;
    last_name: string;
    salutation: string | null;
    job_title: string | null;
    department: string | null;
    location: string | null;
    address: string | null;
    join_date: string | null;
    gross_salary: number | null;
    deductions: SalaryComponent[] | null;
  } | null;
};

type CandidateDoc = {
  id: string;
  doc_label: string;
  file_name: string;
  file_url: string;
  verified: boolean;
};


function buildOfferData(ol: OfferLetterWithEmployee) {
  const emp = ol.employees!;
  const components = (emp.deductions as SalaryComponent[] | null) ?? [];
  const gross = emp.gross_salary ?? 0;
  const basic = components.find(c => c.label.toLowerCase().includes("basic"))?.monthly ?? Math.round(gross / 12 * 0.4);
  const hra   = components.find(c => c.label.toLowerCase().includes("hra") || c.label.toLowerCase().includes("house"))?.monthly ?? Math.round(gross / 12 * 0.2);
  const ca    = components.find(c => c.label.toLowerCase().includes("conv"))?.monthly ?? Math.round(gross / 12 * 0.1);
  const other = components.find(c => c.label.toLowerCase().includes("special") || c.label.toLowerCase().includes("other"))?.monthly ?? Math.round(gross / 12 * 0.1);
  const pf    = Math.round(basic * 0.12);
  const hi    = Math.round(gross / 12 * 0.02);
  const grat  = Math.round(basic * 0.0481);
  const baseComp = basic + hra + ca + other;
  const grossComp = baseComp + pf + hi + grat;
  const empPf = pf;
  const varPay = Math.round(gross / 12 * 0.05);
  const total = grossComp + empPf + varPay;
  const fmt = (n: number) => n.toLocaleString("en-IN");
  const fmtA = (n: number) => fmt(n * 12);
  const letterDate = ol.letter_date ?? ol.created_at.slice(0, 10);
  const joinDate = emp.join_date ?? letterDate;
  const deadline = new Date(new Date(letterDate).getTime() + 2 * 86400000).toISOString().slice(0, 10);
  return {
    date: new Date(letterDate).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }),
    salutation: `${emp.salutation ?? "Mr."} ${emp.first_name} ${emp.last_name}`,
    address: emp.address ?? "",
    candidateName: `${emp.first_name} ${emp.last_name}`,
    designation: emp.job_title ?? "Associate",
    band: "5", level: "5",
    grossSalaryFigure: fmt(gross),
    grossSalaryWords: "",
    joiningDate: new Date(joinDate).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }),
    joiningOffice: emp.location ?? "Hyderabad",
    acceptanceDeadline: new Date(deadline).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }),
    basicMonthly: fmt(basic), basicAnnual: fmtA(basic),
    caMonthly: fmt(ca), caAnnual: fmtA(ca),
    hraMonthly: fmt(hra), hraAnnual: fmtA(hra),
    otherAllowancesMonthly: fmt(other), otherAllowancesAnnual: fmtA(other),
    baseCompMonthly: fmt(baseComp), baseCompAnnual: fmtA(baseComp),
    pfMonthly: fmt(pf), pfAnnual: fmtA(pf),
    healthInsMonthly: fmt(hi), healthInsAnnual: fmtA(hi),
    gratuityMonthly: fmt(grat), gratuityAnnual: fmtA(grat),
    grossCompMonthly: fmt(grossComp), grossCompAnnual: fmtA(grossComp),
    employerPfMonthly: fmt(empPf), employerPfAnnual: fmtA(empPf),
    variablePayMonthly: fmt(varPay), variablePayAnnual: fmtA(varPay),
    totalMonthly: fmt(total), totalAnnual: fmtA(total),
    additionalBenefit: "NA",
  };
}

function OfferLetterPreviewDialog({ ol }: { ol: OfferLetterWithEmployee }) {
  const [open, setOpen] = useState(false);
  if (!ol.employees) return null;
  const [html, setHtml] = useState<string>("");
  useEffect(() => {
    setHtml(generateOfferLetterHTML(buildOfferData(ol)));
  }, []);
  const download = () => {
    downloadOfferLetterPDF(buildOfferData(ol));
  };
  const print = () => {
    const blob = new Blob([html], { type: "text/html" });
    const burl = URL.createObjectURL(blob);
    const win = window.open(burl, "_blank");
    if (win) win.addEventListener("load", () => { win.print(); URL.revokeObjectURL(burl); });
  };
  return (
    <>
      <Button variant="ghost" size="icon" className="h-7 w-7" title="Preview offer letter" onClick={() => setOpen(true)}>
        <Eye className="h-3.5 w-3.5" />
      </Button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setOpen(false)}>
          <div className="bg-background rounded-xl shadow-2xl w-full max-w-3xl mx-4 max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3 border-b">
              <div className="font-semibold text-sm">Offer Letter — {ol.employees?.first_name} {ol.employees?.last_name}</div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" className="gap-1.5 h-8" onClick={download}><Download className="h-3.5 w-3.5" />Download</Button>
                <Button size="sm" variant="outline" className="gap-1.5 h-8" onClick={print}><Printer className="h-3.5 w-3.5" />Print</Button>
                <Button size="sm" variant="ghost" className="h-8" onClick={() => setOpen(false)}>Close</Button>
              </div>
            </div>
            <div className="overflow-y-auto flex-1 p-4">
              <iframe srcDoc={html} className="w-full border rounded-lg" style={{ minHeight: "600px" }} title="Offer Letter Preview" />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function EmployeeProfileDialog({ employee }: { employee: EmployeeRow }) {
  return <div className="flex items-center gap-3"><Avatar className="h-9 w-9"><AvatarFallback className="bg-primary/10 text-primary">{employee.first_name[0]}{employee.last_name[0]}</AvatarFallback></Avatar><div className="min-w-0"><EmployeeMasterData employeeId={employee.id} authUserId={employee.auth_user_id} name={`${employee.first_name} ${employee.last_name}`} /><div className="text-xs text-muted-foreground truncate">{employee.job_title}</div><div className="text-xs text-muted-foreground truncate">{employee.email}</div></div></div>;
}

const OL_STATUS_COLOR: Record<string, string> = {
  accepted: "bg-emerald-100 text-emerald-700",
  approved: "bg-emerald-100 text-emerald-700",
  rejected: "bg-rose-100 text-rose-700",
  pending: "bg-amber-100 text-amber-700",
};

function OfferLettersTab() {
  const [letters, setLetters] = useState<OfferLetterWithEmployee[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [approvingId, setApprovingId] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from("offer_letters")
      .select("*, letter_date, employees(first_name, last_name, salutation, job_title, department, location, address, join_date, gross_salary, deductions)")
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) toast.error(error.message);
        else setLetters((data as OfferLetterWithEmployee[]) ?? []);
        setLoading(false);
      });
  }, []);

  const approveEmployee = async (ol: OfferLetterWithEmployee) => {
    if (!ol.auth_user_id) return toast.error("No auth user linked.");
    setApprovingId(ol.id);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ onboarded: true, hr_approved: true })
        .eq("id", ol.auth_user_id);
      if (error) throw new Error(error.message);
      toast.success("Employee approved — dashboard access granted.");
      setLetters((prev) => prev.map((l) => l.id === ol.id ? { ...l, status: "approved" } : l));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Approval failed");
    } finally {
      setApprovingId(null);
    }
  };

  const filtered = letters.filter((l) => {
    const name = l.employees ? `${l.employees.first_name} ${l.employees.last_name}` : l.employee_email ?? "";
    return name.toLowerCase().includes(q.toLowerCase()) || (l.employee_email ?? "").toLowerCase().includes(q.toLowerCase());
  });

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search by name or email…" className="pl-9 h-9" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </CardHeader>
      <CardContent className="p-0 overflow-x-auto">
        {loading ? (
          <div className="py-10 text-center text-sm text-muted-foreground">Loading…</div>
        ) : filtered.length === 0 ? (
          <div className="py-10 text-center text-sm text-muted-foreground">No offer letters found.</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/30">
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Employee</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Role / Dept</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Created</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Sent</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Response</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">HR Approval</th>
                <th className="px-4 py-3 text-xs font-semibold text-muted-foreground">Preview</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((ol) => {
                const name = ol.employees ? `${ol.employees.first_name} ${ol.employees.last_name}` : "—";
                const responseStatus = ol.status ?? "pending";
                return (
                  <tr key={ol.id} className="border-b last:border-0 hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-medium">{name}</div>
                      <div className="text-xs text-muted-foreground">{ol.employee_email ?? "—"}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      <div>{ol.employees?.job_title ?? "—"}</div>
                      <div>{ol.employees?.department ?? "—"}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{ol.created_at.slice(0, 10)}</td>
                    <td className="px-4 py-3">
                      <Badge variant="outline" className={`text-xs ${ol.sent ? "bg-blue-100 text-blue-700" : "bg-amber-100 text-amber-700"}`}>
                        {ol.sent ? `Sent ${ol.sent_at ? ol.sent_at.slice(0, 10) : ""}` : "Not Sent"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="outline" className={`text-xs capitalize ${OL_STATUS_COLOR[responseStatus] ?? "bg-muted text-muted-foreground"}`}>
                        {responseStatus === "accepted" && <ThumbsUp className="h-3 w-3 mr-1 inline" />}
                        {responseStatus === "rejected" && <ThumbsDown className="h-3 w-3 mr-1 inline" />}
                        {responseStatus === "pending" && <Clock className="h-3 w-3 mr-1 inline" />}
                        {responseStatus === "approved" ? "Accepted" : responseStatus}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      {ol.status === "approved" ? (
                        <Badge variant="outline" className="text-xs bg-emerald-100 text-emerald-700">
                          <UserCheck className="h-3 w-3 mr-1" />Approved
                        </Badge>
                      ) : ol.status === "accepted" ? (
                        <Button size="sm" className="h-7 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700"
                          disabled={approvingId === ol.id} onClick={() => approveEmployee(ol)}>
                          <UserCheck className="h-3.5 w-3.5" />
                          {approvingId === ol.id ? "Approving…" : "Approve"}
                        </Button>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <OfferLetterPreviewDialog ol={ol} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </CardContent>
    </Card>
  );
}

function downloadEmployeeCSV(employees: EmployeeRow[]) {
  const headers = ["Emp ID", "First Name", "Last Name", "Email", "Phone", "Department", "Job Title", "Location", "Address", "Join Date", "Manager", "Status"];
  const rows = employees.map(e => [
    e.emp_id ?? "",
    e.first_name,
    e.last_name,
    e.email,
    e.phone ?? "",
    e.department ?? "",
    e.job_title ?? "",
    e.location ?? "",
    (e.address ?? "").replace(/,/g, " "),
    e.join_date ?? "",
    e.manager ?? "",
    e.status ?? "",
  ]);
  const csv = [headers, ...rows].map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `employees_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function EmployeeDirectory() {
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 50;
  const { data: empData, isLoading: loading, refetch } = useEmployeesList(page, PAGE_SIZE);
  const employees = (empData?.data as EmployeeRow[]) ?? [];
  const totalCount = empData?.total ?? 0;
  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  const [q, setQ] = useState("");
  const [dept, setDept] = useState("all");
  const [sending, setSending] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<EmployeeRow | null>(null);

  const handleDelete = async (emp: EmployeeRow) => {
    setDeletingId(emp.id);
    try {
      const { error } = await supabase.from("employees").delete().eq("id", emp.id);
      if (error) throw new Error(error.message);
      refetch();
      toast.success(`${emp.first_name} ${emp.last_name} deleted.`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setDeletingId(null);
      setConfirmDelete(null);
    }
  };

  const handleSend = async (emp: EmployeeRow) => {
    setSending(emp.id);
    try {
      await sendOfferLetter(emp);
      toast.success(`Offer letter sent to ${emp.first_name} ${emp.last_name}`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Send failed");
    } finally {
      setSending(null);
    }
  };

  const depts = ["all", ...Array.from(new Set(employees.map((e) => e.department).filter(Boolean)))] as string[];
  const filtered = employees.filter((e) => {
    const name = `${e.first_name} ${e.last_name}`.toLowerCase();
    return (
      (dept === "all" || e.department === dept) &&
      (name.includes(q.toLowerCase()) || e.email.toLowerCase().includes(q.toLowerCase()))
    );
  });

  return (
    <>
    <Card>
      <CardHeader className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search by name or email…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
        </div>
        <Select value={dept} onValueChange={setDept}>
          <SelectTrigger className="w-full md:w-48"><SelectValue /></SelectTrigger>
          <SelectContent>{depts.map((d) => <SelectItem key={d} value={d}>{d === "all" ? "All departments" : d}</SelectItem>)}</SelectContent>
        </Select>
        <Button variant="outline"><Filter className="h-4 w-4 mr-2" /> Filters</Button>
        <Button variant="outline" onClick={() => downloadEmployeeCSV(filtered)}>
          <Download className="h-4 w-4 mr-2" /> Export CSV
        </Button>
      </CardHeader>
      <CardContent className="p-0 overflow-x-auto">
        {loading ? (
          <div className="py-12 text-center text-muted-foreground text-sm">Loading employees…</div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-muted-foreground text-sm">No employees found.</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Emp ID</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead>Manager</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Allocation</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((e) => (
                <TableRow key={e.id} className="hover:bg-muted/50">
                  <TableCell>
                    <EmployeeProfileDialog employee={e} />
                  </TableCell>
                  <TableCell>
                    <span className="font-mono text-xs">{e.emp_id ?? <span className="text-muted-foreground">—</span>}</span>
                  </TableCell>
                  <TableCell className="text-sm">{e.phone ?? <span className="text-muted-foreground">—</span>}</TableCell>
                  <TableCell><Badge variant="outline">{e.department ?? "—"}</Badge></TableCell>
                  <TableCell className="text-sm">{e.location ?? "—"}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{e.join_date ?? "—"}</TableCell>
                  <TableCell className="text-sm">{e.manager ?? "—"}</TableCell>
                  <TableCell>
                    <Badge variant={e.status === "Active" ? "default" : e.status === "On Leave" ? "secondary" : "outline"}>
                      {e.status ?? "—"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={e.allocation_status && e.allocation_status !== "None" ? "bg-blue-100 text-blue-700" : ""}>
                      {e.allocation_status && e.allocation_status !== "None" ? e.allocation_status : "—"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <EditEmployeeDialog employee={e} onSaved={() => refetch()} />
                      {e.auth_user_id ? (
                        <ResetPasswordDialog employee={e} onReset={() => refetch()} />
                      ) : (
                        <CreateLoginDialog employee={e} onCreated={() => refetch()} />
                      )}
                      <GrantAccessDialog employee={e} onGranted={() => {}} />
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Send Offer Letter"
                        disabled={sending === e.id}
                        onClick={() => handleSend(e)}
                      >
                        <Send className="h-4 w-4 text-blue-500" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Delete Employee"
                        onClick={() => setConfirmDelete(e)}
                      >
                        <Trash2 className="h-4 w-4 text-rose-500" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>

    {totalPages > 1 && (
      <div className="flex items-center justify-between px-1 pt-2">
        <span className="text-xs text-muted-foreground">
          Showing {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, totalCount)} of {totalCount}
        </span>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(p => p - 1)}>Previous</Button>
          <Button variant="outline" size="sm" disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)}>Next</Button>
        </div>
      </div>
    )}

    {confirmDelete && (
      <Dialog open onOpenChange={() => setConfirmDelete(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Employee</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground py-2">
            Are you sure you want to delete <span className="font-semibold text-foreground">{confirmDelete.first_name} {confirmDelete.last_name}</span>? This action cannot be undone.
          </p>
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" onClick={() => setConfirmDelete(null)}>Cancel</Button>
            <Button
              className="bg-rose-600 hover:bg-rose-700 text-white"
              disabled={deletingId === confirmDelete.id}
              onClick={() => handleDelete(confirmDelete)}
            >
              {deletingId === confirmDelete.id ? "Deleting…" : "Delete"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    )}
    </>
  );
}

type DashboardUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  department: string | null;
  job_title: string | null;
  phone: string | null;
  emp_id: string | null;
  status: string | null;
};

function DashboardUsersTab() {
  const [users, setUsers] = useState<DashboardUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");

  useEffect(() => {
    supabase
      .from("profiles")
      .select("id, name, role, department, job_title")
      .eq("onboarded", true)
      .eq("hr_approved", true)
      .neq("role", "admin")
      .order("name")
      .then(async ({ data: profiles, error }) => {
        if (error) { toast.error(error.message); setLoading(false); return; }
        if (!profiles || profiles.length === 0) { setUsers([]); setLoading(false); return; }
        const ids = profiles.map((p: any) => p.id);
        const { data: emps } = await supabase
          .from("employees")
          .select("auth_user_id, email, phone, emp_id, status")
          .in("auth_user_id", ids);
        const empMap = new Map((emps ?? []).map((e: any) => [e.auth_user_id, e]));
        setUsers(profiles.map((p: any) => {
          const emp = empMap.get(p.id) as any;
          return {
            id: p.id,
            name: p.name,
            email: emp?.email ?? null,
            role: p.role,
            department: p.department,
            job_title: p.job_title,
            phone: emp?.phone ?? null,
            emp_id: emp?.emp_id ?? null,
            status: emp?.status ?? null,
          };
        }));
        setLoading(false);
      });
  }, []);

  const filtered = users.filter(u =>
    u.name?.toLowerCase().includes(q.toLowerCase()) ||
    u.email?.toLowerCase().includes(q.toLowerCase())
  );

  const ROLE_COLOR: Record<string, string> = {
    employee: "bg-blue-100 text-blue-700",
    manager: "bg-purple-100 text-purple-700",
    hr: "bg-emerald-100 text-emerald-700",
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search by name or email…" className="pl-9 h-9" value={q} onChange={e => setQ(e.target.value)} />
        </div>
      </CardHeader>
      <CardContent className="p-0 overflow-x-auto">
        {loading ? (
          <div className="py-10 text-center text-sm text-muted-foreground">Loading…</div>
        ) : filtered.length === 0 ? (
          <div className="py-10 text-center text-sm text-muted-foreground">No dashboard users found.</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Emp ID</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Job Title</TableHead>
                <TableHead>Role / Access</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map(u => (
                <TableRow key={u.id} className="hover:bg-muted/50">
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="bg-primary/10 text-primary text-xs">
                          {u.name?.split(" ").map((n: string) => n[0]).slice(0, 2).join("") ?? "?"}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="font-medium text-sm">{u.name}</div>
                        <div className="text-xs text-muted-foreground">{u.email}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell><span className="font-mono text-xs">{u.emp_id ?? "—"}</span></TableCell>
                  <TableCell className="text-sm">{u.phone ?? <span className="text-muted-foreground">—</span>}</TableCell>
                  <TableCell><Badge variant="outline">{u.department ?? "—"}</Badge></TableCell>
                  <TableCell className="text-sm text-muted-foreground">{u.job_title ?? "—"}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={`capitalize text-xs ${ROLE_COLOR[u.role] ?? ""}`}>
                      <UserCheck className="h-3 w-3 mr-1" />{u.role}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={u.status === "Active" ? "default" : "outline"}>{u.status ?? "—"}</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

function HREmployees() {
  return (
    <PortalShell
      role="hr"
      title="Employee Management"
      subtitle="Employee directory"
      actions={
        <div className="flex gap-2">
          <CreateEmployeeDialog />
        </div>
      }
    >
      <Tabs defaultValue="directory">
        <TabsList className="flex-wrap h-auto gap-1">
          <TabsTrigger value="directory">Employee Directory</TabsTrigger>
          <TabsTrigger value="dashboard-users">Dashboard Users</TabsTrigger>
          <TabsTrigger value="offer-letters">Offer Letters</TabsTrigger>
        </TabsList>
        <TabsContent value="directory"><EmployeeDirectory /></TabsContent>
        <TabsContent value="dashboard-users"><DashboardUsersTab /></TabsContent>
        <TabsContent value="offer-letters"><OfferLettersTab /></TabsContent>
      </Tabs>
    </PortalShell>
  );
}
