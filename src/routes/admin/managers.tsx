import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { UserCog, Users, Plus, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { EmployeeMasterData } from "@/components/employee-master-data";

export const Route = createFileRoute("/admin/managers")({ component: AdminManagers });

type Employee = {
  id: string;
  auth_user_id: string | null;
  first_name: string;
  last_name: string;
  email: string | null;
  job_title: string | null;
  department: string | null;
  location: string | null;
  manager: string | null;
  manager_auth_user_id: string | null;
  status: string | null;
  isDashboardManager?: boolean;
};

function AdminManagers() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [assignOpen, setAssignOpen] = useState(false);
  const [reportEmployeeId, setReportEmployeeId] = useState("");
  const [managerId, setManagerId] = useState("");
  const [selectedManager, setSelectedManager] = useState<Employee | null>(null);

  const load = async () => {
    setLoading(true);
    const [employeesResult, profilesResult] = await Promise.all([
      supabase.from("employees").select("id,auth_user_id,first_name,last_name,email,job_title,department,location,manager,manager_auth_user_id,status"),
      supabase.from("profiles").select("id,role,onboarded,hr_approved"),
    ]);
    const error = employeesResult.error ?? profilesResult.error;
    if (error) toast.error(`Unable to load managers: ${error.message}`);
    else {
      const accessProfiles = new Map((profilesResult.data ?? []).map((profile: any) => [profile.id, profile]));
      setEmployees((employeesResult.data ?? []).map((employee: any) => ({
        ...employee,
        isDashboardManager: accessProfiles.get(employee.auth_user_id)?.role === "manager",
      })) as Employee[]);
    }
    setLoading(false);
  };

  useEffect(() => { void load(); }, []);

  const managers = useMemo(() => {
    const normalize = (value: string | null | undefined) => value?.trim().toLocaleLowerCase() ?? "";
    const managerReferences = new Set(employees
      .map((employee) => normalize(employee.manager))
      .filter((name) => name && name !== "—"));
    const managerRows = employees.filter((employee) => {
      const fullName = `${employee.first_name} ${employee.last_name}`.trim();
      return employee.status === "Active" && (
        employee.isDashboardManager
        || /manager|director|lead|cto|chief/i.test(employee.job_title ?? "")
        || managerReferences.has(normalize(fullName))
        || managerReferences.has(normalize(employee.email))
      );
    });
    return managerRows.map(manager => {
      const fullName = `${manager.first_name} ${manager.last_name}`.trim();
      const reports = employees.filter(employee => {
        const reportingTo = normalize(employee.manager);
        return employee.manager_auth_user_id === manager.auth_user_id
          || (reportingTo !== "" && (reportingTo === normalize(fullName) || reportingTo === normalize(manager.email)));
      }).length;
      return { ...manager, fullName, reports };
    });
  }, [employees]);
  const departments = new Set(managers.map(manager => manager.department).filter(Boolean)).size;
  const directReports = managers.reduce((total, manager) => total + manager.reports, 0);
  const assignableEmployees = employees;
  const selectedReports = selectedManager
    ? employees.filter((employee) => {
      const reportingTo = employee.manager?.trim().toLocaleLowerCase();
      return employee.manager_auth_user_id === selectedManager.auth_user_id
        || reportingTo === `${selectedManager.first_name} ${selectedManager.last_name}`.trim().toLocaleLowerCase()
        || reportingTo === selectedManager.email?.trim().toLocaleLowerCase();
    })
    : [];

  const assignManager = async () => {
    if (!reportEmployeeId || !managerId || reportEmployeeId === managerId) {
      toast.error("Choose an employee and a different manager.");
      return;
    }
    const manager = employees.find((employee) => employee.id === managerId);
    if (!manager) { toast.error("The selected manager is no longer available."); return; }
    if (!manager.auth_user_id || !manager.isDashboardManager) {
      toast.error("The selected manager must have an authenticated Manager account.");
      return;
    }
    const normalizedName = (value: string | null | undefined) => value?.trim().toLocaleLowerCase() ?? "";
    const employeeName = employees.find((employee) => employee.id === reportEmployeeId);
    if (!employeeName) { toast.error("The selected employee is no longer available."); return; }
    const visited = new Set<string>();
    let ancestor: Employee | undefined = manager;
    while (ancestor && !visited.has(ancestor.id)) {
      if (ancestor.id === reportEmployeeId) {
        toast.error("This assignment would create a manager reporting cycle.");
        return;
      }
      visited.add(ancestor.id);
      const supervisor = normalizedName(ancestor.manager);
      ancestor = employees.find((employee) =>
        normalizedName(`${employee.first_name} ${employee.last_name}`) === supervisor
        || normalizedName(employee.email) === supervisor,
      );
    }
    if (normalizedName(employeeName.manager) === normalizedName(`${manager.first_name} ${manager.last_name}`)) {
      toast.error("This employee already reports to the selected manager.");
      return;
    }
    const { error } = await supabase.from("employees").update({
      manager: `${manager.first_name} ${manager.last_name}`,
      manager_auth_user_id: manager.auth_user_id,
    }).eq("id", reportEmployeeId);
    if (error) { toast.error(`Unable to assign manager: ${error.message}`); return; }
    toast.success("Manager assigned");
    setAssignOpen(false);
    setReportEmployeeId("");
    setManagerId("");
    await load();
  };

  return (
    <PortalShell
      role="admin"
      title="Managers"
      subtitle="Manager and team lead records from active employees"
      actions={<Button size="sm" onClick={() => setAssignOpen(true)}><Plus className="h-4 w-4 mr-1.5" />Assign Manager</Button>}
    >
      <div className="grid gap-3 grid-cols-2 md:grid-cols-3">
        <StatCard label="Total Managers" value={loading ? "…" : String(managers.length)} icon={UserCog} color="bg-violet-100 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400" />
        <StatCard label="Departments" value={loading ? "…" : String(departments)} icon={Users} color="bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400" />
        <StatCard label="Direct Reports" value={loading ? "…" : String(directReports)} icon={Users} color="bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400" />
      </div>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          {loading ? <div className="py-14 flex items-center justify-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Loading managers…</div> : (
            <table className="w-full text-sm">
              <thead><tr className="border-b bg-muted/30">
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Manager</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Designation</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Department</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Location</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Reports To</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground">Direct Reports</th>
                <th className="px-4 py-3" />
              </tr></thead>
              <tbody>
                {managers.map(manager => (
                  <tr key={manager.id} className="border-b last:border-0 hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3"><div className="flex items-center gap-3"><Avatar className="h-8 w-8"><AvatarFallback className="text-xs">{manager.first_name?.[0]}{manager.last_name?.[0]}</AvatarFallback></Avatar><div><EmployeeMasterData employeeId={manager.id} authUserId={manager.auth_user_id} name={manager.fullName}/><div className="text-xs text-muted-foreground">{manager.email ?? "—"}</div></div></div></td>
                    <td className="px-4 py-3 text-muted-foreground">{manager.job_title ?? "—"}</td>
                    <td className="px-4 py-3"><Badge variant="outline" className="text-xs">{manager.department ?? "—"}</Badge></td>
                    <td className="px-4 py-3 text-muted-foreground">{manager.location ?? "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{manager.manager ?? "—"}</td>
                    <td className="px-4 py-3 text-right">{manager.reports}</td>
                    <td className="px-4 py-3"><Button size="sm" variant="outline" onClick={() => setSelectedManager(manager)}>View Reports</Button></td>
                  </tr>
                ))}
                {!managers.length && <tr><td colSpan={7} className="py-14 text-center text-sm text-muted-foreground">No active managers found in the employee and profile records.</td></tr>}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Assign Manager</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5"><span className="text-sm font-medium">Employee</span>
              <Select value={reportEmployeeId} onValueChange={setReportEmployeeId}>
                <SelectTrigger><SelectValue placeholder="Select employee" /></SelectTrigger>
                <SelectContent>{assignableEmployees.map((employee) => <SelectItem key={employee.id} value={employee.id}>{employee.first_name} {employee.last_name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><span className="text-sm font-medium">Manager</span>
              <Select value={managerId} onValueChange={setManagerId}>
                <SelectTrigger><SelectValue placeholder="Select manager" /></SelectTrigger>
                <SelectContent>{managers.filter((manager) => manager.id !== reportEmployeeId && manager.auth_user_id && manager.isDashboardManager).map((manager) => <SelectItem key={manager.id} value={manager.id}>{manager.fullName}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="flex gap-2"><Button variant="outline" className="flex-1" onClick={() => setAssignOpen(false)}>Cancel</Button><Button className="flex-1" onClick={() => void assignManager()}>Assign</Button></div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!selectedManager} onOpenChange={(open) => !open && setSelectedManager(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Direct Reports — {selectedManager?.first_name} {selectedManager?.last_name}</DialogTitle></DialogHeader>
          {selectedReports.length ? <div className="space-y-2">{selectedReports.map((employee) => <div key={employee.id} className="rounded-md border p-3"><div className="font-medium text-sm">{employee.first_name} {employee.last_name}</div><div className="text-xs text-muted-foreground">{employee.job_title ?? "—"} · {employee.department ?? "—"} · {employee.status ?? "—"}</div></div>)}</div> : <p className="py-6 text-center text-sm text-muted-foreground">No direct reports assigned.</p>}
        </DialogContent>
      </Dialog>
    </PortalShell>
  );
}
