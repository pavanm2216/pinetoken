import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Star, Plus, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/designations")({ component: AdminDesignations });

type Designation = { id: string; title: string; department: string; level: string; employees?: number };
type Employee = { department: string | null; job_title: string | null };
type Department = { id: string; name: string };

function AdminDesignations() {
  const [designations, setDesignations] = useState<Designation[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Designation | null>(null);
  const [title, setTitle] = useState("");
  const [department, setDepartment] = useState("");
  const [level, setLevel] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    const [designationResult, employeeResult, departmentResult] = await Promise.all([
      supabase.from("designations").select("*").order("title"),
      supabase.from("employees").select("department,job_title"),
      supabase.from("departments").select("id,name").order("name"),
    ]);
    const error = designationResult.error ?? employeeResult.error ?? departmentResult.error;
    if (error) toast.error(`Unable to load designations: ${error.message}`);
    else {
      setDesignations((designationResult.data ?? []) as Designation[]);
      setEmployees((employeeResult.data ?? []) as Employee[]);
      setDepartments((departmentResult.data ?? []) as Department[]);
    }
    setLoading(false);
  };

  useEffect(() => { void load(); }, []);

  const counts = useMemo(() => {
    const result = new Map<string, number>();
    for (const employee of employees) {
      if (!employee.department || !employee.job_title) continue;
      const key = `${employee.department}\u0000${employee.job_title}`;
      result.set(key, (result.get(key) ?? 0) + 1);
    }
    return result;
  }, [employees]);
  const coveredDepartments = new Set(employees.map((employee) => employee.department).filter(Boolean));
  const openNew = () => {
    setEditing(null);
    setTitle("");
    setDepartment("");
    setDepartment(departments[0]?.name ?? "");
    setLevel("");
    setDialogOpen(true);
  };
  const openEdit = (designation: Designation) => {
    setEditing(designation);
    setTitle(designation.title);
    setDepartment(designation.department);
    setLevel(designation.level);
    setDialogOpen(true);
  };

  const save = async () => {
    if (!title.trim() || !department.trim() || !level.trim()) {
      toast.error("Title, department, and level are required.");
      return;
    }
    setSaving(true);
    const values = { title: title.trim(), department: department.trim(), level: level.trim() };
    const result = editing
      ? await supabase.from("designations").update(values).eq("id", editing.id)
      : await supabase.from("designations").insert({ id: crypto.randomUUID(), ...values });
    setSaving(false);
    if (result.error) { toast.error(`Unable to save designation: ${result.error.message}`); return; }
    setDialogOpen(false);
    toast.success(editing ? "Designation updated" : "Designation created");
    await load();
  };

  const remove = async (designation: Designation) => {
    const count = counts.get(`${designation.department}\u0000${designation.title}`) ?? 0;
    if (count) {
      toast.error("Move employees to another designation before deleting this one.");
      return;
    }
    if (!window.confirm(`Delete "${designation.title}" in ${designation.department}?`)) return;
    const { error } = await supabase.from("designations").delete().eq("id", designation.id);
    if (error) { toast.error(`Unable to delete designation: ${error.message}`); return; }
    toast.success("Designation deleted");
    await load();
  };

  return (
    <PortalShell
      role="admin"
      title="Designations"
      subtitle="Manage job titles, levels, and salary grades"
      actions={<Button size="sm" onClick={openNew}><Plus className="h-4 w-4 mr-1.5" />Create Designation</Button>}
    >
      <div className="grid gap-3 grid-cols-2 md:grid-cols-3">
        <StatCard label="Total Designations" value={loading ? "…" : String(designations.length)} icon={Star} color="bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400" />
        <StatCard label="Departments Covered" value={loading ? "…" : String(coveredDepartments.size)} icon={Star} color="bg-violet-100 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400" />
        <StatCard label="Total Employees" value={loading ? "…" : String(employees.length)} icon={Star} color="bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400" />
      </div>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/30">
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Title</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Department</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Level</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Employees</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {designations.map((designation) => {
                const count = counts.get(`${designation.department}\u0000${designation.title}`) ?? 0;
                return (
                  <tr key={designation.id} className="border-b last:border-0 hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3 font-medium">{designation.title}</td>
                    <td className="px-4 py-3 text-muted-foreground">{designation.department}</td>
                    <td className="px-4 py-3"><Badge variant="outline" className="font-mono text-xs">{designation.level}</Badge></td>
                    <td className="px-4 py-3"><Badge variant="secondary">{count}</Badge></td>
                    <td className="px-4 py-3">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={`Actions for ${designation.title}`}><MoreHorizontal className="h-4 w-4" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => openEdit(designation)}><Pencil className="h-4 w-4 mr-2" />Edit</DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => openEdit(designation)}>Assign Salary Grade</DropdownMenuItem>
                          <DropdownMenuItem className="text-rose-600" onSelect={() => void remove(designation)}><Trash2 className="h-4 w-4 mr-2" />Delete</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                );
              })}
              {!loading && designations.length === 0 && <tr><td colSpan={5} className="py-14 text-center text-sm text-muted-foreground">No designations found.</td></tr>}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>{editing ? "Edit Designation" : "Create Designation"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5"><Label>Title</Label><Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Product Designer" /></div>
            <div className="space-y-1.5"><Label>Department</Label>
              <Select value={department} onValueChange={setDepartment}>
                <SelectTrigger><SelectValue placeholder="Select department" /></SelectTrigger>
                <SelectContent>{departments.map((item) => <SelectItem key={item.id} value={item.name}>{item.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>Level / Salary Grade</Label><Input value={level} onChange={(event) => setLevel(event.target.value)} placeholder="e.g. L3" /></div>
            <div className="flex gap-2"><Button variant="outline" className="flex-1" onClick={() => setDialogOpen(false)}>Cancel</Button><Button className="flex-1" disabled={saving} onClick={() => void save()}>{saving ? "Saving…" : editing ? "Save Changes" : "Create Designation"}</Button></div>
          </div>
        </DialogContent>
      </Dialog>
    </PortalShell>
  );
}
