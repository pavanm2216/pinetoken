import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect, useRef, type ChangeEvent } from "react";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Users, UserCheck, UserX, UserPlus, Search, Plus, MoreHorizontal, Download, Upload, Loader2, KeyRound, Pencil } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { getAppMode } from "@/lib/demo-mode";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { EmployeeMasterData } from "@/components/employee-master-data";

function ResetPasswordDialog({ employee }: { employee: Employee }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleReset = async () => {
    if (!employee.email) { toast.error("No email found for this employee."); return; }
    if (!employee.auth_user_id) { toast.error("This employee has no linked login account."); return; }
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
      setOpen(false);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <DropdownMenuItem onSelect={(event) => {
        event.preventDefault();
        if (getAppMode() === "demo") {
          toast.info("Password operations are disabled in Demo Mode.");
          return;
        }
        setOpen(true);
      }} className="text-amber-600">
        <KeyRound className="h-4 w-4 mr-2" /> Reset Password
      </DropdownMenuItem>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Reset Password</DialogTitle></DialogHeader>
          <div className="space-y-3 py-1">
            <p className="text-xs text-muted-foreground">Send a secure password reset link to <strong>{employee.email}</strong>. The employee chooses their own password through Supabase Auth.</p>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleReset} disabled={loading} className="bg-amber-500 hover:bg-amber-600 text-white">
              {loading ? "Sending…" : "Send Reset Link"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export const Route = createFileRoute("/admin/employees")({ component: AdminEmployees });

type Employee = {
  id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  department: string | null;
  job_title: string | null;
  status: string | null;
  location: string | null;
  join_date: string | null;
  manager: string | null;
  employment_type: string | null;
  phone: string | null;
  gender: string | null;
  grade: string | null;
  auth_user_id?: string | null;
};

function EditEmployeeDialog({
  employee,
  open,
  onClose,
  onSaved,
}: {
  employee: Employee | null;
  open: boolean;
  onClose: () => void;
  onSaved: (updated: Employee) => void;
}) {
  const [departments, setDepartments] = useState<string[]>([]);
  const [managers, setManagers] = useState<{ name: string; auth_user_id: string | null }[]>([]);
  const [form, setForm] = useState<Employee>({
    id: "",
    first_name: "",
    last_name: "",
    email: null,
    department: null,
    job_title: null,
    status: null,
    location: null,
    join_date: null,
    manager: null,
    employment_type: null,
    phone: null,
    gender: null,
    grade: null,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!employee) return;
    let active = true;
    setForm({ ...employee });
    const loadOptions = async () => {
      const [departmentResult, employeeResult, profileResult] = await Promise.all([
        supabase.from("departments").select("name").order("name"),
        supabase.from("employees").select("first_name,last_name,auth_user_id"),
        supabase.from("profiles").select("id,role").eq("role", "manager"),
      ]);
      if (!active) return;
      const error = departmentResult.error ?? employeeResult.error ?? profileResult.error;
      if (error) { toast.error(`Unable to load employee options: ${error.message}`); return; }
      setDepartments((departmentResult.data ?? []).map((d: any) => d.name));
      const managerIds = new Set((profileResult.data ?? []).map((profile) => profile.id));
      setManagers([
        { name: "—", auth_user_id: null },
        ...(employeeResult.data ?? [])
          .filter((item: any) => item.auth_user_id && managerIds.has(item.auth_user_id))
          .map((item: any) => ({ name: `${item.first_name} ${item.last_name}`, auth_user_id: item.auth_user_id })),
      ]);
    };
    void loadOptions();
    return () => { active = false; };
  }, [employee]);

  const set = (k: keyof Employee, v: string) => setForm((p) => ({ ...p, [k]: v || null }));

  const handleSave = async () => {
    if (!employee) return;
    setSaving(true);
    const { error } = await supabase.from("employees").update({
      first_name: form.first_name,
      last_name: form.last_name,
      email: form.email,
      department: form.department,
      job_title: form.job_title,
      status: form.status,
      location: form.location,
      join_date: form.join_date,
      manager: form.manager,
      manager_auth_user_id: managers.find((manager) => manager.name === form.manager)?.auth_user_id ?? null,
      employment_type: form.employment_type,
      phone: form.phone,
      gender: form.gender,
      grade: form.grade,
    }).eq("id", employee.id);
    setSaving(false);
    if (error) { toast.error("Failed to save: " + error.message); return; }
    toast.success("Employee updated");
    onSaved(form);
    onClose();
  };

  return (
      <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Edit Employee</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-3 py-1">
            <div className="space-y-1.5">
              <Label>First Name</Label>
              <Input value={form.first_name} onChange={(e) => set("first_name", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Last Name</Label>
              <Input value={form.last_name} onChange={(e) => set("last_name", e.target.value)} />
            </div>
            <div className="space-y-1.5 col-span-2">
              <Label>Email</Label>
              <Input value={form.email ?? ""} onChange={(e) => set("email", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Phone</Label>
              <Input value={form.phone ?? ""} onChange={(e) => set("phone", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Department</Label>
              <Select value={form.department ?? ""} onValueChange={(v) => set("department", v)}>
                <SelectTrigger><SelectValue placeholder="Select department" /></SelectTrigger>
                <SelectContent>
                  {departments.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Job Title / Designation</Label>
              <Input value={form.job_title ?? ""} onChange={(e) => set("job_title", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Manager</Label>
              <Select value={form.manager ?? "—"} onValueChange={(value) => set("manager", value)}>
                <SelectTrigger><SelectValue placeholder="Select manager" /></SelectTrigger>
                <SelectContent>{managers.filter((manager) => manager.name !== `${employee?.first_name ?? ""} ${employee?.last_name ?? ""}`).map((manager) => <SelectItem key={manager.name} value={manager.name}>{manager.name === "—" ? "No manager" : manager.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Location</Label>
              <Input value={form.location ?? ""} onChange={(e) => set("location", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Join Date</Label>
              <Input type="date" value={form.join_date?.slice(0, 10) ?? ""} onChange={(e) => set("join_date", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Employment Type</Label>
              <Select value={form.employment_type ?? ""} onValueChange={(v) => set("employment_type", v)}>
                <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Full-time">Full-time</SelectItem>
                  <SelectItem value="Part-time">Part-time</SelectItem>
                  <SelectItem value="Contract">Contract</SelectItem>
                  <SelectItem value="Intern">Intern</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={form.status ?? ""} onValueChange={(v) => set("status", v)}>
                <SelectTrigger><SelectValue placeholder="Select status" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="On Leave">On Leave</SelectItem>
                  <SelectItem value="Probation">Probation</SelectItem>
                  <SelectItem value="Inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Gender</Label>
              <Select value={form.gender ?? ""} onValueChange={(v) => set("gender", v)}>
                <SelectTrigger><SelectValue placeholder="Select gender" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Male">Male</SelectItem>
                  <SelectItem value="Female">Female</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Grade</Label>
              <Input value={form.grade ?? ""} onChange={(e) => set("grade", e.target.value)} placeholder="e.g. L3" />
            </div>
          </div>
          <div className="flex gap-2 pt-2">
            <Button variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
            <Button className="flex-1" onClick={handleSave} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null} Save Changes
            </Button>
          </div>
        </DialogContent>
      </Dialog>
  );
}

type CandidateUser = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  created_at: string;
  source?: "candidate" | "employee";
};

const statusColor: Record<string, string> = {
  Active: "bg-emerald-100 text-emerald-700",
  "On Leave": "bg-amber-100 text-amber-700",
  Probation: "bg-blue-100 text-blue-700",
  Inactive: "bg-muted text-muted-foreground",
};


function EmployeesTab({ refreshKey }: { refreshKey: number }) {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dept, setDept] = useState("all");
  const [status, setStatus] = useState("all");
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);

  useEffect(() => {
    Promise.all([
      supabase.from("employees").select("*").order("first_name"),
      supabase.from("profiles").select("id").eq("role", "employee").eq("onboarded", true).eq("hr_approved", true),
    ]).then(([employeesResult, accessResult]) => {
      const error = employeesResult.error ?? accessResult.error;
      if (error) toast.error("Failed to load dashboard employees: " + error.message);
      else {
        const accessIds = new Set((accessResult.data ?? []).map((p: any) => p.id));
        const allEmployees = (employeesResult.data ?? []) as Employee[];
        setEmployees(getAppMode() === "demo"
          ? allEmployees
          : allEmployees.filter(e => !!e.auth_user_id && accessIds.has(e.auth_user_id)));
      }
      setLoading(false);
    });
  }, [refreshKey]);

  const filtered = employees.filter((e) => {
    const name = `${e.first_name} ${e.last_name}`.toLowerCase();
    return (
      (name.includes(search.toLowerCase()) || (e.email ?? "").toLowerCase().includes(search.toLowerCase())) &&
      (dept === "all" || e.department === dept) &&
      (status === "all" || e.status === status)
    );
  });

  const depts = [...new Set(employees.map(e => e.department).filter(Boolean))] as string[];
  const count = (s: string) => employees.filter(e => e.status === s).length;

  return (
    <>
      <div className="grid gap-3 grid-cols-2 md:grid-cols-5">
        <StatCard label="Total" value={String(employees.length)} icon={Users} color="bg-violet-100 text-violet-600" />
        <StatCard label="Active" value={String(count("Active"))} icon={UserCheck} tone="up" color="bg-emerald-100 text-emerald-600" />
        <StatCard label="On Leave" value={String(count("On Leave"))} icon={UserX} color="bg-amber-100 text-amber-600" />
        <StatCard label="Probation" value={String(count("Probation"))} icon={UserPlus} color="bg-blue-100 text-blue-600" />
        <StatCard label="Inactive" value={String(count("Inactive"))} icon={UserX} color="bg-muted text-muted-foreground" />
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by name, email…" className="pl-9 h-9" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <Select value={dept} onValueChange={setDept}>
              <SelectTrigger className="w-44 h-9"><SelectValue placeholder="Department" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Departments</SelectItem>
                {depts.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="w-36 h-9"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="On Leave">On Leave</SelectItem>
                <SelectItem value="Probation">Probation</SelectItem>
                <SelectItem value="Inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          {loading ? (
            <div className="py-16 flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading employees…
            </div>
          ) : (
            <>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/30">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Employee</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Department</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Designation</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Manager</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Location</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Joined</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Status</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((e) => (
                    <tr key={e.id} className="border-b last:border-0 hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className="text-xs">{e.first_name[0]}{e.last_name[0]}</AvatarFallback>
                          </Avatar>
                          <div>
                            <EmployeeMasterData employeeId={e.id} authUserId={e.auth_user_id} name={`${e.first_name} ${e.last_name}`} />
                            <div className="text-xs text-muted-foreground">{e.email ?? "—"}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{e.department ?? "—"}</td>
                      <td className="px-4 py-3 text-muted-foreground">{e.job_title ?? "—"}</td>
                      <td className="px-4 py-3 text-muted-foreground">{e.manager ?? "—"}</td>
                      <td className="px-4 py-3 text-muted-foreground">{e.location ?? "—"}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{e.join_date?.slice(0, 10) ?? "—"}</td>
                      <td className="px-4 py-3">
                        <Badge className={`text-xs ${statusColor[e.status ?? ""] ?? "bg-muted text-muted-foreground"}`} variant="outline">
                          {e.status ?? "—"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-7 w-7"><MoreHorizontal className="h-4 w-4" /></Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onSelect={() => setEditingEmployee(e)}>
                              <Pencil className="h-4 w-4 mr-2" /> Edit Employee
                            </DropdownMenuItem>
                            <ResetPasswordDialog employee={e} />
                            <DropdownMenuItem className="text-rose-600" onSelect={async () => {
                              const nextStatus = e.status === "Inactive" ? "Active" : "Inactive";
                              const { error } = await supabase.from("employees").update({ status: nextStatus }).eq("id", e.id);
                              if (error) { toast.error(`Unable to update employee status: ${error.message}`); return; }
                              setEmployees((previous) => previous.map((employee) => employee.id === e.id ? { ...employee, status: nextStatus } : employee));
                              toast.success(nextStatus === "Inactive" ? "Employee deactivated" : "Employee reactivated");
                            }}>{e.status === "Inactive" ? "Reactivate" : "Deactivate"}</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filtered.length === 0 && (
                <div className="py-16 text-center text-muted-foreground text-sm">No employees found.</div>
              )}
            </>
          )}
        </CardContent>
      </Card>
      <EditEmployeeDialog
        employee={editingEmployee}
        open={!!editingEmployee}
        onClose={() => setEditingEmployee(null)}
        onSaved={(updated) =>
          setEmployees((previous) => previous.map((employee) => employee.id === updated.id ? { ...employee, ...updated } : employee))
        }
      />
    </>
  );
}

function CandidatesTab() {
  const [candidates, setCandidates] = useState<CandidateUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    Promise.all([
      supabase.from("candidate_users").select("*").order("created_at", { ascending: false }),
      supabase.from("employees").select("id,auth_user_id,first_name,last_name,email,phone,created_at,join_date"),
      supabase.from("profiles").select("id,role,onboarded,hr_approved"),
    ]).then(([candidatesResult, employeesResult, profilesResult]) => {
      const error = candidatesResult.error ?? employeesResult.error ?? profilesResult.error;
      if (error) toast.error("Failed to load candidates: " + error.message);
      else {
        const accessIds = new Set((profilesResult.data ?? []).filter((p: any) => p.role === "employee" && p.onboarded && p.hr_approved).map((p: any) => p.id));
        const noAccessEmployees = (employeesResult.data ?? []).filter((e: any) => !e.auth_user_id || !accessIds.has(e.auth_user_id));
        const existingEmails = new Set((candidatesResult.data ?? []).map((c: any) => c.email?.toLowerCase()).filter(Boolean));
        const employeeCandidates: CandidateUser[] = noAccessEmployees.filter((e: any) => !e.email || !existingEmails.has(e.email.toLowerCase())).map((e: any) => ({
          id: `employee-${e.id}`, name: `${e.first_name ?? ""} ${e.last_name ?? ""}`.trim() || "Candidate", email: e.email ?? "", phone: e.phone ?? null,
          created_at: e.created_at ?? e.join_date ?? "", source: "employee",
        }));
        setCandidates([...(candidatesResult.data as CandidateUser[] ?? []).map(c => ({ ...c, source: "candidate" as const })), ...employeeCandidates]);
      }
      setLoading(false);
    });
  }, []);

  const filtered = candidates.filter(c =>
    c.name?.toLowerCase().includes(search.toLowerCase()) ||
    c.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search candidates…" className="pl-9 h-9" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </CardHeader>
      <CardContent className="p-0 overflow-x-auto">
        {loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading candidates…
          </div>
        ) : (
          <>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/30">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Candidate</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Email</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Phone</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Registered</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(c => (
                  <tr key={c.id} className="border-b last:border-0 hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="text-xs">{c.name?.slice(0, 2).toUpperCase() ?? "?"}</AvatarFallback>
                        </Avatar>
                        <div className="font-medium">{c.name}</div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{c.email}</td>
                    <td className="px-4 py-3 text-muted-foreground">{c.phone ?? "—"}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{c.created_at?.slice(0, 10) ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 && (
              <div className="py-16 text-center text-muted-foreground text-sm">No candidates found.</div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

function parseCsv(text: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (character === '"') {
      if (quoted && text[index + 1] === '"') { cell += '"'; index += 1; }
      else quoted = !quoted;
    } else if (character === "," && !quoted) {
      row.push(cell.trim());
      cell = "";
    } else if ((character === "\n" || character === "\r") && !quoted) {
      if (character === "\r" && text[index + 1] === "\n") index += 1;
      row.push(cell.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += character;
    }
  }
  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);
  if (quoted) throw new Error("The CSV file contains an unclosed quoted field.");
  return rows;
}

function csvCell(value: unknown) {
  const text = value == null ? "" : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

function AdminEmployees() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [addOpen, setAddOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [departments, setDepartments] = useState<{ id: string; name: string; head: string | null }[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [department, setDepartment] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [manager, setManager] = useState("");
  const [location, setLocation] = useState("");
  const [status, setStatus] = useState("Active");
  const importRef = useRef<HTMLInputElement>(null);

  const refresh = () => setRefreshKey((key) => key + 1);
  const openAdd = async () => {
    if (getAppMode() !== "demo") {
      toast.info("Create and onboard Live employees from HR Employee Management.");
      return;
    }
    const [departmentResult, employeeResult] = await Promise.all([
      supabase.from("departments").select("id,name,head").order("name"),
      supabase.from("employees").select("id,first_name,last_name"),
    ]);
    const error = departmentResult.error ?? employeeResult.error;
    if (error) { toast.error(`Unable to prepare employee form: ${error.message}`); return; }
    const availableDepartments = (departmentResult.data ?? []) as { id: string; name: string; head: string | null }[];
    setDepartments(availableDepartments);
    setEmployees((employeeResult.data ?? []) as Employee[]);
    setDepartment(availableDepartments[0]?.name ?? "");
    setManager("");
    setAddOpen(true);
  };

  const createEmployees = async (rows: Record<string, unknown>[], availableDepartments = departments) => {
    const { data: current, error: currentError } = await supabase.from("employees").select("id,emp_id,email,first_name,last_name");
    if (currentError) throw new Error(currentError.message);
    const existing = (current ?? []) as { id: string; emp_id?: string; email?: string | null; first_name?: string; last_name?: string }[];
    const knownEmails = new Set(existing.map((employee) => employee.email?.toLowerCase()).filter(Boolean));
    const knownNames = new Set(existing.map((employee) => `${employee.first_name ?? ""} ${employee.last_name ?? ""}`.trim().toLocaleLowerCase()));
    for (const row of rows) {
      const name = `${String(row.first_name ?? "")} ${String(row.last_name ?? "")}`.trim();
      knownNames.add(name.toLocaleLowerCase());
    }
    const startId = existing.reduce((highest, employee) => {
      const match = String(employee.emp_id ?? employee.id).match(/E-(\d+)/i);
      return Math.max(highest, match ? Number(match[1]) : 0);
    }, 1041);
    const records = rows.map((row, index) => {
      const id = `E-${startId + index + 1}`;
      const rowEmail = String(row.email ?? "").trim().toLowerCase();
      if (!row.first_name || !row.last_name || !row.department || !row.job_title) {
        throw new Error("Each record needs a first name, last name, department, and designation.");
      }
      if (!availableDepartments.some((item) => item.name === row.department)) {
        throw new Error(`Unknown department "${String(row.department)}". Select an existing department first.`);
      }
      const managerName = String(row.manager ?? "—").trim();
      if (managerName !== "—" && !knownNames.has(managerName.toLocaleLowerCase())) {
        throw new Error(`Unknown manager "${managerName}". Choose an existing employee.`);
      }
      const employeeStatus = String(row.status ?? "Active");
      if (!["Active", "On Leave", "Probation", "Inactive"].includes(employeeStatus)) {
        throw new Error(`Unsupported employee status "${employeeStatus}".`);
      }
      if (rowEmail && knownEmails.has(rowEmail)) throw new Error(`Email already exists: ${rowEmail}`);
      if (rowEmail) knownEmails.add(rowEmail);
      const fullName = `${String(row.first_name).trim()} ${String(row.last_name).trim()}`;
      return {
        id,
        emp_id: id,
        auth_user_id: `demo-user-${id.toLowerCase()}`,
        first_name: String(row.first_name).trim(),
        last_name: String(row.last_name).trim(),
        email: rowEmail || `${id.toLowerCase()}@example.test`,
        phone: row.phone || null,
        department: String(row.department),
        job_title: String(row.job_title).trim(),
        status: employeeStatus,
        location: String(row.location ?? "Remote"),
        join_date: String(row.join_date ?? new Date().toISOString().slice(0, 10)),
        manager: String(row.manager ?? "—"),
        salary: 0,
        gross_salary: 0,
        net_salary: 0,
        gender: row.gender ?? null,
        employment_type: String(row.employment_type ?? "Full-time"),
        grade: String(row.grade ?? "L1"),
        role: "employee",
      };
    });
    const { error: employeeError } = await supabase.from("employees").insert(records);
    if (employeeError) throw new Error(employeeError.message);
    const profileRows = records.map((employee) => ({
      id: employee.auth_user_id,
            email: employee.email,
      role: "employee",
      department: employee.department,
      job_title: employee.job_title,
      onboarded: true,
      hr_approved: true,
      avatar_url: null,
    }));
    const { error: profileError } = await supabase.from("profiles").upsert(profileRows, { onConflict: "id" });
    if (profileError) {
      const { error: rollbackError } = await supabase.from("employees").delete().in("id", records.map((employee) => employee.id));
      if (rollbackError) throw new Error(`Profiles failed to save (${profileError.message}); employee records could not be rolled back (${rollbackError.message}).`);
      throw new Error(`Unable to create demo profile records: ${profileError.message}`);
    }
  };

  const handleCreate = async () => {
    setSaving(true);
    try {
      await createEmployees([{
        first_name: firstName,
        last_name: lastName,
        email,
        department,
        job_title: jobTitle,
        manager: manager || departments.find((item) => item.name === department)?.head || "—",
        location: location || "Remote",
        status,
      }]);
      toast.success("Demo employee created");
      setAddOpen(false);
      setFirstName("");
      setLastName("");
      setEmail("");
      setJobTitle("");
      setLocation("");
      refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to create demo employee.");
    } finally {
      setSaving(false);
    }
  };

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (getAppMode() !== "demo") {
      toast.info("Import is available in Demo Mode only; live onboarding is managed by HR.");
      return;
    }
    try {
      const [departmentResult, employeeResult] = await Promise.all([
        supabase.from("departments").select("id,name,head"),
        supabase.from("employees").select("id,first_name,last_name"),
      ]);
      const error = departmentResult.error ?? employeeResult.error;
      if (error) throw new Error(error.message);
      const availableDepartments = (departmentResult.data ?? []) as { id: string; name: string; head: string | null }[];
      setDepartments(availableDepartments);
      setEmployees((employeeResult.data ?? []) as Employee[]);
      const [headerRow, ...rows] = parseCsv(await file.text());
      if (!headerRow || rows.length === 0) throw new Error("The CSV file must include a header row and at least one employee.");
      const headers = headerRow.map((header) => header.toLowerCase().replace(/[\s-]+/g, "_"));
      const records = rows.map((values) => {
        const row = Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ""]));
        const fullName = String(row.name ?? "").trim().split(/\s+/);
        return {
          first_name: String(row.first_name || fullName.shift() || "").trim(),
          last_name: String(row.last_name ?? fullName.join(" ")).trim(),
          email: row.email,
          department: row.department,
          job_title: row.job_title ?? row.designation,
          status: row.status || "Active",
          manager: row.manager || "—",
          location: row.location || "Remote",
          phone: row.phone,
          employment_type: row.employment_type || "Full-time",
          gender: row.gender,
          join_date: row.join_date,
          grade: row.grade,
        };
      });
      await createEmployees(records, availableDepartments);
      toast.success(`${records.length} demo employee${records.length === 1 ? "" : "s"} imported`);
      refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to import employees.");
    }
  };

  const handleExport = async () => {
    const { data, error } = await supabase.from("employees")
      .select("emp_id,first_name,last_name,email,department,job_title,manager,location,status,join_date,employment_type");
    if (error) { toast.error(`Unable to export employees: ${error.message}`); return; }
    const fields = ["emp_id", "first_name", "last_name", "email", "department", "job_title", "manager", "location", "status", "join_date", "employment_type"];
    const content = [fields.join(","), ...(data ?? []).map((row: Record<string, unknown>) => fields.map((field) => csvCell(row[field])).join(","))].join("\r\n");
    const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "people-hub-employees.csv";
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Employee CSV exported");
  };

  return (
    <PortalShell
      role="admin"
      title="Employees"
      subtitle="Manage all employees, roles, and assignments"
      actions={
        <div className="flex gap-2">
          <input ref={importRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(event) => void handleImport(event)} />
          <Button variant="outline" size="sm" onClick={() => importRef.current?.click()}><Upload className="h-4 w-4 mr-1.5" />Import</Button>
          <Button variant="outline" size="sm" onClick={() => void handleExport()}><Download className="h-4 w-4 mr-1.5" />Export</Button>
          <Button size="sm" onClick={() => void openAdd()}><Plus className="h-4 w-4 mr-1.5" />Add Employee</Button>
        </div>
      }
    >
      <Tabs defaultValue="employees">
        <TabsList>
          <TabsTrigger value="employees">Employees</TabsTrigger>
          <TabsTrigger value="candidates">Candidates</TabsTrigger>
        </TabsList>
        <TabsContent value="employees" className="space-y-4 mt-4"><EmployeesTab refreshKey={refreshKey} /></TabsContent>
        <TabsContent value="candidates" className="mt-4"><CandidatesTab /></TabsContent>
      </Tabs>
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Add Demo Employee</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label>First Name</Label><Input value={firstName} onChange={(event) => setFirstName(event.target.value)} /></div>
            <div className="space-y-1.5"><Label>Last Name</Label><Input value={lastName} onChange={(event) => setLastName(event.target.value)} /></div>
            <div className="col-span-2 space-y-1.5"><Label>Email</Label><Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></div>
            <div className="space-y-1.5"><Label>Department</Label>
              <Select value={department} onValueChange={(value) => { setDepartment(value); setManager(""); }}>
                <SelectTrigger><SelectValue placeholder="Select department" /></SelectTrigger>
                <SelectContent>{departments.map((item) => <SelectItem key={item.id} value={item.name}>{item.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>Designation</Label><Input value={jobTitle} onChange={(event) => setJobTitle(event.target.value)} placeholder="e.g. Analyst" /></div>
            <div className="space-y-1.5"><Label>Manager</Label>
              <Select value={manager} onValueChange={setManager}>
                <SelectTrigger><SelectValue placeholder="Select manager (optional)" /></SelectTrigger>
                <SelectContent><SelectItem value="—">No manager</SelectItem>{employees.map((employee) => <SelectItem key={employee.id} value={`${employee.first_name} ${employee.last_name}`}>{employee.first_name} {employee.last_name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>Location</Label><Input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Remote" /></div>
            <div className="space-y-1.5"><Label>Status</Label>
              <Select value={status} onValueChange={setStatus}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{["Active", "On Leave", "Probation", "Inactive"].map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select>
            </div>
          </div>
          <div className="flex gap-2"><Button variant="outline" className="flex-1" onClick={() => setAddOpen(false)}>Cancel</Button><Button className="flex-1" disabled={saving} onClick={() => void handleCreate()}>{saving ? "Creating…" : "Create Employee"}</Button></div>
        </DialogContent>
      </Dialog>
    </PortalShell>
  );
}
