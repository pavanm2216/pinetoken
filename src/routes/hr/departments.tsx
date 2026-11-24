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
import { Building2, Users, Plus, MoreHorizontal, Loader2, Search, ArrowLeft, Pencil, Trash2, MapPin, UserCheck, UserX } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { fetchAllEmployees, EmployeeCompleteView } from "@/lib/view-queries";
import { toast } from "sonner";
import { EmployeeMasterData } from "@/components/employee-master-data";
import { assignEmployeeDepartment } from "@/lib/department-assignments";

export const Route = createFileRoute("/hr/departments")({ component: HRDepartments });

type Department = { id: string; name: string; head: string | null; location: string | null };
type Employee = EmployeeCompleteView & { department: string | null };

const statusColor: Record<string, string> = {
  Active: "bg-emerald-100 text-emerald-700",
  "On Leave": "bg-amber-100 text-amber-700",
  Probation: "bg-blue-100 text-blue-700",
  Inactive: "bg-muted text-muted-foreground",
};

const DEPT_COLORS = [
  "border-violet-400", "border-blue-400", "border-emerald-400", "border-amber-400",
  "border-rose-400", "border-cyan-400", "border-orange-400", "border-pink-400",
];

const DEPT_BG = [
  "bg-violet-50 dark:bg-violet-950/30", "bg-blue-50 dark:bg-blue-950/30",
  "bg-emerald-50 dark:bg-emerald-950/30", "bg-amber-50 dark:bg-amber-950/30",
  "bg-rose-50 dark:bg-rose-950/30", "bg-cyan-50 dark:bg-cyan-950/30",
  "bg-orange-50 dark:bg-orange-950/30", "bg-pink-50 dark:bg-pink-950/30",
];

const DEPT_ICON_BG = [
  "bg-violet-100 text-violet-600", "bg-blue-100 text-blue-600",
  "bg-emerald-100 text-emerald-600", "bg-amber-100 text-amber-600",
  "bg-rose-100 text-rose-600", "bg-cyan-100 text-cyan-600",
  "bg-orange-100 text-orange-600", "bg-pink-100 text-pink-600",
];

function DeptForm({ initial, employees, onSave, onCancel }: {
  initial?: Partial<Department>;
  employees: Employee[];
  onSave: (d: Omit<Department, "id">) => Promise<void>;
  onCancel: () => void;
}) {
  const [form, setForm] = useState({ name: initial?.name ?? "", head: initial?.head ?? "", location: initial?.location ?? "" });
  const [saving, setSaving] = useState(false);
  const set = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }));

  const handleSave = async () => {
    if (!form.name.trim()) { toast.error("Department name is required"); return; }
    setSaving(true);
    try { await onSave({ name: form.name.trim(), head: form.head || null, location: form.location.trim() || null }); }
    finally { setSaving(false); }
  };

  const headOptions = employees.filter(e => e.role && ["manager", "hr", "admin"].includes(e.role));
  const options = headOptions.length > 0 ? headOptions : employees;

  return (
    <div className="space-y-4 py-1">
      <div className="space-y-1.5">
        <Label>Department Name *</Label>
        <Input value={form.name} onChange={e => set("name", e.target.value)} placeholder="e.g. Engineering" />
      </div>
      <div className="space-y-1.5">
        <Label>Department Head</Label>
        <Select value={form.head || "__none__"} onValueChange={v => set("head", v === "__none__" ? "" : v)}>
          <SelectTrigger><SelectValue placeholder="Select manager" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="__none__">— None —</SelectItem>
            {options.map(e => (
              <SelectItem key={e.id} value={e.full_name}>
                {e.full_name}{e.job_title ? ` — ${e.job_title}` : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label>Location</Label>
        <Input value={form.location} onChange={e => set("location", e.target.value)} placeholder="e.g. Bengaluru" />
      </div>
      <div className="flex gap-2 pt-1">
        <Button variant="outline" className="flex-1" onClick={onCancel}>Cancel</Button>
        <Button className="flex-1" onClick={handleSave} disabled={saving}>
          {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
          {initial?.name ? "Save Changes" : "Create Department"}
        </Button>
      </div>
    </div>
  );
}

function DepartmentDetail({ dept, employees, allEmployees, colorIdx, onBack, onEmployeeMoved }: {
  dept: Department; employees: Employee[]; allEmployees: Employee[];
  colorIdx: number; onBack: () => void; onEmployeeMoved: () => void;
}) {
  const [search, setSearch] = useState("");
  const [assignOpen, setAssignOpen] = useState(false);
  const [selectedEmpId, setSelectedEmpId] = useState("");
  const [saving, setSaving] = useState(false);

  const filtered = employees.filter(e =>
    e.full_name.toLowerCase().includes(search.toLowerCase()) ||
    (e.job_title ?? "").toLowerCase().includes(search.toLowerCase())
  );

  const unassigned = allEmployees.filter(e =>
    !e.department_name && (!e.role || !["admin", "manager", "hr"].includes(e.role))
  );

  const handleAssign = async () => {
    if (!selectedEmpId) return;
    setSaving(true);
    try {
      const emp = allEmployees.find(e => e.id === selectedEmpId);
      const { error } = await assignEmployeeDepartment({
        employeeId: emp?.employee_record_id ?? selectedEmpId,
        departmentId: dept.id,
        departmentName: dept.name,
        authUserId: emp?.auth_user_id ?? emp?.id ?? null,
      });
      if (error) { toast.error("Failed to assign: " + (error as any).message); return; }
      toast.success("Employee assigned to " + dept.name);
      setAssignOpen(false);
      setSelectedEmpId("");
      setTimeout(onEmployeeMoved, 500);
    } finally { setSaving(false); }
  };

  const handleRemove = async (emp: Employee) => {
    const { error } = await assignEmployeeDepartment({
      employeeId: emp.employee_record_id ?? emp.id,
      departmentId: null,
      departmentName: null,
      authUserId: emp.auth_user_id ?? emp.id,
    });
    if (error) { toast.error("Failed to remove: " + (error as any).message); return; }
    toast.success(`${emp.full_name} removed from ${dept.name}`);
    onEmployeeMoved();
  };

  const active = employees.filter(e => e.status === "Active").length;

  return (
    <div className="space-y-5">
      {/* Header banner */}
      <div className={`rounded-2xl border-l-4 ${DEPT_COLORS[colorIdx % DEPT_COLORS.length]} ${DEPT_BG[colorIdx % DEPT_BG.length]} p-5`}>
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <Button variant="ghost" size="sm" onClick={onBack} className="w-fit -ml-2">
            <ArrowLeft className="h-4 w-4 mr-1" /> Back
          </Button>
          <div className="flex-1">
            <h2 className="text-2xl font-bold">{dept.name}</h2>
            <div className="flex flex-wrap items-center gap-3 mt-1 text-sm text-muted-foreground">
              {dept.head && <span className="flex items-center gap-1"><UserCheck className="h-3.5 w-3.5" /> {dept.head}</span>}
              {dept.location && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {dept.location}</span>}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-center px-4 py-2 rounded-xl bg-background/70 border">
              <div className="text-2xl font-bold">{employees.length}</div>
              <div className="text-xs text-muted-foreground">Total</div>
            </div>
            <div className="text-center px-4 py-2 rounded-xl bg-background/70 border">
              <div className="text-2xl font-bold text-emerald-600">{active}</div>
              <div className="text-xs text-muted-foreground">Active</div>
            </div>
            <Button size="sm" onClick={() => setAssignOpen(true)}>
              <Plus className="h-4 w-4 mr-1" /> Assign
            </Button>
          </div>
        </div>
      </div>

      {/* Search + count */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search employees…" className="pl-9 h-9" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Badge variant="secondary">{filtered.length} employees</Badge>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead>Employee</TableHead>
                <TableHead className="hidden sm:table-cell">Designation</TableHead>
                <TableHead className="hidden md:table-cell">Manager</TableHead>
                <TableHead className="hidden lg:table-cell">Joined</TableHead>
                <TableHead className="hidden md:table-cell">Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-14 text-muted-foreground text-sm">
                    No employees in this department.
                  </TableCell>
                </TableRow>
              ) : filtered.map(e => (
                <TableRow key={e.id} className="hover:bg-muted/20">
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-9 w-9 shrink-0">
                        <AvatarFallback className="text-xs font-semibold bg-primary/10 text-primary">
                          {e.first_name[0]}{e.last_name[0]}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <EmployeeMasterData employeeId={e.id} name={e.full_name} />
                        <div className="text-xs text-muted-foreground">{e.email ?? "—"}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell text-sm">{e.job_title ?? "—"}</TableCell>
                  <TableCell className="hidden md:table-cell text-sm text-muted-foreground">{e.manager ?? "—"}</TableCell>
                  <TableCell className="hidden lg:table-cell text-xs text-muted-foreground">{e.join_date?.slice(0, 10) ?? "—"}</TableCell>
                  <TableCell className="hidden md:table-cell text-xs text-muted-foreground">{e.employment_type ?? "—"}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={`text-xs ${statusColor[e.status ?? ""] ?? "bg-muted text-muted-foreground"}`}>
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
                        <DropdownMenuItem className="text-rose-600" onClick={() => handleRemove(e)}>
                          Remove from Department
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Assign dialog */}
      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Assign Employee to {dept.name}</DialogTitle></DialogHeader>
          <div className="space-y-3 py-1">
            <div className="space-y-1.5">
              <Label>Select Employee</Label>
              <Select value={selectedEmpId} onValueChange={setSelectedEmpId}>
                <SelectTrigger><SelectValue placeholder="Choose an employee…" /></SelectTrigger>
                <SelectContent>
                  {unassigned.length === 0 ? (
                    <div className="px-2 py-1.5 text-sm text-muted-foreground">No employees available</div>
                  ) : unassigned.map(e => (
                    <SelectItem key={e.id} value={e.id}>
                      <span>{e.full_name}</span>
                      <span className="text-xs text-muted-foreground ml-1">— {e.email ?? "—"}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-2 pt-1">
              <Button variant="outline" className="flex-1" onClick={() => setAssignOpen(false)}>Cancel</Button>
              <Button className="flex-1" onClick={handleAssign} disabled={!selectedEmpId || saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />} Assign
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function HRDepartments() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDept, setSelectedDept] = useState<{ dept: Department; idx: number } | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [editDept, setEditDept] = useState<Department | null>(null);
  const [search, setSearch] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const [depts, viewData] = await Promise.all([
        supabase.from("departments").select("*").order("name"),
        fetchAllEmployees(),
      ]);
      setDepartments((depts.data as Department[]) ?? []);
      setEmployees((viewData ?? []).map((emp: EmployeeCompleteView) => ({ ...emp, department: emp.department_name })) as Employee[]);
    } catch { toast.error("Failed to load data"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const empCount = (name: string) => employees.filter(e => e.department === name).length;
  const totalAssigned = employees.filter(e => e.department).length;
  const totalUnassigned = employees.filter(e => !e.department && e.role === "employee").length;

  const handleAdd = async (data: Omit<Department, "id">) => {
    const { error } = await supabase.from("departments").insert(data);
    if (error) { toast.error("Failed to create: " + error.message); return; }
    toast.success("Department created"); setAddOpen(false); load();
  };

  const handleEdit = async (data: Omit<Department, "id">) => {
    if (!editDept) return;
    const { error } = await supabase.from("departments").update(data).eq("id", editDept.id);
    if (error) { toast.error("Failed to update: " + error.message); return; }
    toast.success("Department updated"); setEditDept(null); load();
  };

  const handleDelete = async (dept: Department) => {
    if (!confirm(`Delete "${dept.name}"? Employees will be unassigned.`)) return;
    const { error } = await supabase.from("departments").delete().eq("id", dept.id);
    if (error) { toast.error("Failed to delete: " + error.message); return; }
    toast.success("Department deleted"); load();
  };

  const filteredDepts = departments.filter(d =>
    d.name.toLowerCase().includes(search.toLowerCase()) ||
    (d.head ?? "").toLowerCase().includes(search.toLowerCase()) ||
    (d.location ?? "").toLowerCase().includes(search.toLowerCase())
  );

  if (selectedDept) {
    const deptEmps = employees.filter(e => e.department === selectedDept.dept.name);
    return (
      <PortalShell role="hr" title="Departments" subtitle="Manage organizational structure">
        <DepartmentDetail
          dept={selectedDept.dept}
          employees={deptEmps}
          allEmployees={employees}
          colorIdx={selectedDept.idx}
          onBack={() => setSelectedDept(null)}
          onEmployeeMoved={load}
        />
      </PortalShell>
    );
  }

  return (
    <PortalShell
      role="hr"
      title="Departments"
      subtitle="Manage organizational structure"
      actions={
        <Button onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4 mr-2" /> Add Department
        </Button>
      }
    >
      {loading ? (
        <div className="py-20 flex items-center justify-center gap-2 text-muted-foreground text-sm">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
        </div>
      ) : (
        <div className="space-y-6">
          {/* Stats */}
          <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
            <StatCard label="Departments" value={String(departments.length)} icon={Building2} />
            <StatCard label="Total Employees" value={String(employees.length)} icon={Users} />
            <StatCard label="Assigned" value={String(totalAssigned)} icon={UserCheck} tone="up" />
            <StatCard label="Unassigned" value={String(totalUnassigned)} icon={UserX} tone={totalUnassigned > 0 ? "down" : "up"} />
          </div>

          {/* Search */}
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search departments…" className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
          </div>

          {/* Department cards */}
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {filteredDepts.map((d, idx) => {
              const count = empCount(d.name);
              const deptEmps = employees.filter(e => e.department === d.name);
              const visibleEmps = deptEmps.slice(0, 4);
              const overflow = deptEmps.length - visibleEmps.length;

              return (
                <Card
                  key={d.id}
                  className={`border-l-4 ${DEPT_COLORS[idx % DEPT_COLORS.length]} hover:shadow-lg transition-all cursor-pointer group`}
                  onClick={() => setSelectedDept({ dept: d, idx })}
                >
                  <CardContent className="p-5 space-y-4">
                    {/* Top row */}
                    <div className="flex items-start justify-between gap-2">
                      <div className={`h-11 w-11 rounded-xl grid place-items-center shrink-0 ${DEPT_ICON_BG[idx % DEPT_ICON_BG.length]}`}>
                        <Building2 className="h-5 w-5" />
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={e => e.stopPropagation()}>
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={e => { e.stopPropagation(); setEditDept(d); }}>
                            <Pencil className="h-4 w-4 mr-2" /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem className="text-rose-600" onClick={e => { e.stopPropagation(); handleDelete(d); }}>
                            <Trash2 className="h-4 w-4 mr-2" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    {/* Name + meta */}
                    <div>
                      <div className="font-bold text-lg leading-tight">{d.name}</div>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1.5 text-xs text-muted-foreground">
                        {d.head && (
                          <span className="flex items-center gap-1">
                            <UserCheck className="h-3 w-3" /> {d.head}
                          </span>
                        )}
                        {d.location && (
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" /> {d.location}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Employee count + avatars */}
                    <div className="flex items-center justify-between pt-1 border-t">
                      <div className="flex -space-x-2">
                        {visibleEmps.map(e => (
                          <Avatar key={e.id} className="h-7 w-7 border-2 border-background">
                            <AvatarFallback className="text-[10px] font-semibold bg-primary/10 text-primary">
                              {e.first_name[0]}{e.last_name[0]}
                            </AvatarFallback>
                          </Avatar>
                        ))}
                        {overflow > 0 && (
                          <div className="h-7 w-7 rounded-full border-2 border-background bg-muted grid place-items-center text-[10px] font-semibold text-muted-foreground">
                            +{overflow}
                          </div>
                        )}
                        {count === 0 && (
                          <span className="text-xs text-muted-foreground italic">No members yet</span>
                        )}
                      </div>
                      <Badge variant="secondary" className="text-xs">
                        {count} {count === 1 ? "employee" : "employees"}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              );
            })}

            {filteredDepts.length === 0 && (
              <div className="col-span-full py-20 text-center text-muted-foreground text-sm">
                {search ? `No departments matching "${search}"` : `No departments yet. Click "Add Department" to create one.`}
              </div>
            )}
          </div>
        </div>
      )}

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Add Department</DialogTitle></DialogHeader>
          <DeptForm employees={employees} onSave={handleAdd} onCancel={() => setAddOpen(false)} />
        </DialogContent>
      </Dialog>

      <Dialog open={!!editDept} onOpenChange={o => !o && setEditDept(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Edit Department</DialogTitle></DialogHeader>
          {editDept && <DeptForm initial={editDept} employees={employees} onSave={handleEdit} onCancel={() => setEditDept(null)} />}
        </DialogContent>
      </Dialog>
    </PortalShell>
  );
}
