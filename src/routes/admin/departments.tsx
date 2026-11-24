import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Building2, Users, Plus, MoreHorizontal, Loader2, Search, ArrowLeft, Pencil, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { assignEmployeeDepartment } from "@/lib/department-assignments";
import { toast } from "sonner";
import { EmployeeMasterData } from "@/components/employee-master-data";

export const Route = createFileRoute("/admin/departments")({ component: AdminDepartments });

type Department = {
  id: string;
  name: string;
  head: string | null;
  location: string | null;
};

type Employee = {
  id: string;
  auth_user_id: string | null;
  first_name: string;
  last_name: string;
  email: string | null;
  department: string | null;
  job_title: string | null;
  status: string | null;
  location: string | null;
  manager: string | null;
  join_date: string | null;
  employment_type: string | null;
  phone: string | null;
};

const statusColor: Record<string, string> = {
  Active: "bg-emerald-100 text-emerald-700",
  "On Leave": "bg-amber-100 text-amber-700",
  Probation: "bg-blue-100 text-blue-700",
  Inactive: "bg-muted text-muted-foreground",
};

function DeptForm({
  initial,
  employees,
  onSave,
  onCancel,
}: {
  initial?: Partial<Department>;
  employees: Employee[];
  onSave: (d: Omit<Department, "id">) => Promise<void>;
  onCancel: () => void;
}) {
  const [form, setForm] = useState({
    name: initial?.name ?? "",
    head: initial?.head ?? "",
    location: initial?.location ?? "",
  });
  const [saving, setSaving] = useState(false);
  const set = (k: string, v: string) => setForm((p) => ({ ...p, [k]: v }));

  const handleSave = async () => {
    if (!form.name.trim()) { toast.error("Department name is required"); return; }
    setSaving(true);
    try {
      await onSave({
        name: form.name.trim(),
        head: form.head || null,
        location: form.location.trim() || null,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-3 py-1">
      <div className="space-y-1.5">
        <Label>Department Name *</Label>
        <Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Engineering" />
      </div>
      <div className="space-y-1.5">
        <Label>Department Head</Label>
        <Select value={form.head || "__none__"} onValueChange={(v) => set("head", v === "__none__" ? "" : v)}>
          <SelectTrigger><SelectValue placeholder="Select manager" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="__none__">— None —</SelectItem>
            {employees
              .filter((e) => /manager|director|head|lead|cto|ceo|vp|chief/i.test(e.job_title ?? ""))
              .map((e) => (
                <SelectItem key={e.id} value={`${e.first_name} ${e.last_name}`}>
                  {e.first_name} {e.last_name} — {e.job_title}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label>Location</Label>
        <Input value={form.location} onChange={(e) => set("location", e.target.value)} placeholder="e.g. Bengaluru" />
      </div>
      <div className="flex gap-2 pt-1">
        <Button variant="outline" className="flex-1" onClick={onCancel}>Cancel</Button>
        <Button className="flex-1" onClick={handleSave} disabled={saving}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
          {initial?.name ? "Save Changes" : "Create Department"}
        </Button>
      </div>
    </div>
  );
}

function DepartmentDetail({
  dept,
  employees,
  allEmployees,
  allDepartments,
  onBack,
  onEmployeeMoved,
}: {
  dept: Department;
  employees: Employee[];
  allEmployees: Employee[];
  allDepartments: Department[];
  onBack: () => void;
  onEmployeeMoved: () => void;
}) {
  const [search, setSearch] = useState("");
  const [assignOpen, setAssignOpen] = useState(false);
  const [selectedEmpId, setSelectedEmpId] = useState("");
  const [saving, setSaving] = useState(false);
  const [movingEmployee, setMovingEmployee] = useState<Employee | null>(null);
  const [destinationDepartment, setDestinationDepartment] = useState("");

  const filtered = employees.filter((e) => {
    const name = `${e.first_name} ${e.last_name}`.toLowerCase();
    return name.includes(search.toLowerCase()) || (e.job_title ?? "").toLowerCase().includes(search.toLowerCase());
  });

  const unassigned = allEmployees.filter((e) => e.department !== dept.name);

  const handleAssign = async () => {
    if (!selectedEmpId) return;
    setSaving(true);
    try {
      const emp = allEmployees.find((e) => e.id === selectedEmpId);
      const destDept = allDepartments.find((d) => d.name === dept.name);
      const { error } = await assignEmployeeDepartment({
        employeeId: selectedEmpId,
        departmentId: destDept?.id ?? null,
        departmentName: dept.name,
        authUserId: emp?.auth_user_id ?? null,
      });
      if (error) { toast.error("Failed to assign: " + (error as any).message); return; }
      toast.success("Employee assigned to " + dept.name);
      setAssignOpen(false);
      setSelectedEmpId("");
      onEmployeeMoved();
    } finally { setSaving(false); }
  };

  const handleMove = async () => {
    if (!movingEmployee || !destinationDepartment) return;
    const destDept = allDepartments.find((d) => d.name === destinationDepartment);
    const { error } = await assignEmployeeDepartment({
      employeeId: movingEmployee.id,
      departmentId: destDept?.id ?? null,
      departmentName: destinationDepartment,
      authUserId: movingEmployee.auth_user_id ?? null,
    });
    if (error) { toast.error("Failed to move employee: " + (error as any).message); return; }
    toast.success(`${movingEmployee.first_name} moved to ${destinationDepartment}`);
    setMovingEmployee(null);
    setDestinationDepartment("");
    onEmployeeMoved();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="h-4 w-4 mr-1" /> Back
        </Button>
        <div>
          <h2 className="text-lg font-bold">{dept.name}</h2>
          <p className="text-xs text-muted-foreground">
            {dept.head ? `Head: ${dept.head}` : "No head assigned"}
            {dept.location ? ` · ${dept.location}` : ""}

          </p>
        </div>
        <div className="ml-auto">
          <Button size="sm" onClick={() => setAssignOpen(true)}>
            <Plus className="h-4 w-4 mr-1" /> Assign Employee
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name or role…"
            className="pl-9 h-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Badge variant="secondary">{filtered.length} employees</Badge>
      </div>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Role / Designation</TableHead>
                <TableHead>Manager</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-muted-foreground text-sm">
                    No employees in this department.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="text-xs">
                            {e.first_name[0]}{e.last_name[0]}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <EmployeeMasterData employeeId={e.id} name={`${e.first_name} ${e.last_name}`} />
                          <div className="text-xs text-muted-foreground">{e.email ?? "—"}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">{e.job_title ?? "—"}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{e.manager ?? "—"}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{e.location ?? "—"}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{e.join_date?.slice(0, 10) ?? "—"}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{e.employment_type ?? "—"}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={`text-xs ${statusColor[e.status ?? ""] ?? "bg-muted text-muted-foreground"}`}
                      >
                        {e.status ?? "—"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-7 w-7">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={(event) => {
                            event.preventDefault();
                            setMovingEmployee(e);
                            setDestinationDepartment("");
                          }}>
                            Change Department
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Assign Employee to {dept.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-1">
            <div className="space-y-1.5">
              <Label>Select Employee</Label>
              <Select value={selectedEmpId} onValueChange={setSelectedEmpId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose an employee…" />
                </SelectTrigger>
                <SelectContent>
                  {unassigned.map((e) => (
                    <SelectItem key={e.id} value={e.id}>
                      {e.first_name} {e.last_name}
                      {e.department ? ` (${e.department})` : " (Unassigned)"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-2 pt-1">
              <Button variant="outline" className="flex-1" onClick={() => setAssignOpen(false)}>Cancel</Button>
              <Button className="flex-1" onClick={handleAssign} disabled={!selectedEmpId || saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Assign
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={!!movingEmployee} onOpenChange={(open) => !open && setMovingEmployee(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Change Department</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">{movingEmployee?.first_name} {movingEmployee?.last_name}</p>
            <Select value={destinationDepartment} onValueChange={setDestinationDepartment}>
              <SelectTrigger><SelectValue placeholder="Select department" /></SelectTrigger>
              <SelectContent>{allDepartments.filter((item) => item.name !== dept.name).map((item) => <SelectItem key={item.id} value={item.name}>{item.name}</SelectItem>)}</SelectContent>
            </Select>
            <div className="flex gap-2"><Button variant="outline" className="flex-1" onClick={() => setMovingEmployee(null)}>Cancel</Button><Button className="flex-1" disabled={!destinationDepartment} onClick={() => void handleMove()}>Move Employee</Button></div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function AdminDepartments() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDept, setSelectedDept] = useState<Department | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [editDept, setEditDept] = useState<Department | null>(null);

  const load = async () => {
    setLoading(true);
    const [departmentResult, employeeResult] = await Promise.all([
      supabase.from("departments").select("*").order("name"),
      supabase.from("employees").select("id,auth_user_id,first_name,last_name,email,department,job_title,status,location,manager,join_date,employment_type,phone").order("first_name"),
    ]);
    const error = departmentResult.error ?? employeeResult.error;
    if (error) {
      toast.error(`Unable to load departments: ${error.message}`);
    } else {
      setDepartments((departmentResult.data as Department[]) ?? []);
      setEmployees((employeeResult.data as Employee[]) ?? []);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const empCount = (deptName: string) => employees.filter((e) => e.department === deptName).length;

  const handleAdd = async (data: Omit<Department, "id">) => {
    const { error } = await supabase.from("departments").insert(data);
    if (error) { toast.error("Failed to create: " + error.message); return; }
    toast.success("Department created");
    setAddOpen(false);
    load();
  };

  const handleEdit = async (data: Omit<Department, "id">) => {
    if (!editDept) return;
    const { error } = await supabase.from("departments").update(data).eq("id", editDept.id);
    if (error) { toast.error("Failed to update: " + error.message); return; }
    // Keep employee display names in sync when the department is renamed.
    // Once the DB trigger from the migration is applied this becomes a no-op.
    if (editDept.name !== data.name) {
      await supabase.from("employees").update({ department: data.name }).eq("department", editDept.name);
    }
    toast.success("Department updated");
    setEditDept(null);
    load();
  };

  const handleDelete = async (dept: Department) => {
    if (empCount(dept.name) > 0) {
      toast.error("Move employees to another department before deleting this one.");
      return;
    }
    if (!confirm(`Delete "${dept.name}"?`)) return;
    const { error } = await supabase.from("departments").delete().eq("id", dept.id);
    if (error) { toast.error("Failed to delete: " + error.message); return; }
    toast.success("Department deleted");
    load();
  };

  if (selectedDept) {
    const deptEmps = employees.filter((e) => e.department === selectedDept.name);
    return (
      <PortalShell role="admin" title="Departments" subtitle="Manage company departments, heads, and budgets">
        <DepartmentDetail
          dept={selectedDept}
          employees={deptEmps}
          allEmployees={employees}
          allDepartments={departments}
          onBack={() => setSelectedDept(null)}
          onEmployeeMoved={load}
        />
      </PortalShell>
    );
  }

  return (
    <PortalShell
      role="admin"
      title="Departments"
      subtitle="Manage company departments, heads, and budgets"
      actions={
        <Button size="sm" onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4 mr-1.5" /> Create Department
        </Button>
      }
    >
      {loading ? (
        <div className="py-20 flex items-center justify-center gap-2 text-muted-foreground text-sm">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading departments…
        </div>
      ) : (
        <>
          <div className="grid gap-3 grid-cols-2 md:grid-cols-3">
            <StatCard label="Total Departments" value={String(departments.length)} icon={Building2} color="bg-violet-100 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400" />
            <StatCard label="Total Employees" value={String(employees.length)} icon={Users} color="bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400" />
            <StatCard label="Unassigned" value={String(employees.filter((e) => !e.department).length)} icon={Users} color="bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400" />
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {departments.map((d) => (
              <Card
                key={d.id}
                className="hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => setSelectedDept(d)}
              >
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between gap-2">
                    <div className="h-10 w-10 rounded-xl bg-violet-100 dark:bg-violet-900/30 grid place-items-center text-violet-600 dark:text-violet-400">
                      <Building2 className="h-5 w-5" />
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => e.stopPropagation()}>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={(e) => { e.stopPropagation(); setEditDept(d); }}>
                          <Pencil className="h-4 w-4 mr-2" /> Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem className="text-rose-600" onClick={(e) => { e.stopPropagation(); handleDelete(d); }}>
                          <Trash2 className="h-4 w-4 mr-2" /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  <div className="mt-3">
                    <div className="font-semibold text-base">{d.name}</div>
                    <div className="text-sm text-muted-foreground mt-0.5">Head: {d.head ?? "—"}</div>
                  </div>
                  <div className="mt-3 space-y-1.5 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Employees</span>
                      <Badge variant="secondary">{empCount(d.name)}</Badge>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Location</span>
                      <span className="text-muted-foreground">{d.location ?? "—"}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}

            {departments.length === 0 && (
              <div className="col-span-3 py-20 text-center text-muted-foreground text-sm">
                No departments yet. Click "Create Department" to add one.
              </div>
            )}
          </div>
        </>
      )}

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Create Department</DialogTitle></DialogHeader>
          <DeptForm employees={employees} onSave={handleAdd} onCancel={() => setAddOpen(false)} />
        </DialogContent>
      </Dialog>

      <Dialog open={!!editDept} onOpenChange={(o) => !o && setEditDept(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Edit Department</DialogTitle></DialogHeader>
          {editDept && (
            <DeptForm initial={editDept} employees={employees} onSave={handleEdit} onCancel={() => setEditDept(null)} />
          )}
        </DialogContent>
      </Dialog>
    </PortalShell>
  );
}
