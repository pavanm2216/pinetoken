import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Layers, Users, Plus } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/teams")({ component: AdminTeams });

type Team = { id: string; name: string; department: string; department_id?: string; lead: string | null };
type Employee = { id: string; first_name: string; last_name: string; department: string | null; team_id: string | null };
type Department = { id: string; name: string; head: string | null };

function AdminTeams() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [viewTeam, setViewTeam] = useState<Team | null>(null);
  const [manageTeam, setManageTeam] = useState<Team | null>(null);
  const [teamName, setTeamName] = useState("");
  const [teamDepartment, setTeamDepartment] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    const [teamResult, employeeResult, departmentResult] = await Promise.all([
      supabase.from("teams").select("*").order("name"),
      supabase.from("employees").select("id,first_name,last_name,department,team_id").order("first_name"),
      supabase.from("departments").select("id,name,head").order("name"),
    ]);
    const error = teamResult.error ?? employeeResult.error ?? departmentResult.error;
    if (error) toast.error(`Unable to load teams: ${error.message}`);
    else {
      setTeams((teamResult.data ?? []) as Team[]);
      setEmployees((employeeResult.data ?? []) as Employee[]);
      setDepartments((departmentResult.data ?? []) as Department[]);
    }
    setLoading(false);
  };
  useEffect(() => { void load(); }, []);

  const membersByTeam = useMemo(() => {
    const result = new Map<string, Employee[]>();
    for (const employee of employees) {
      if (!employee.team_id) continue;
      result.set(employee.team_id, [...(result.get(employee.team_id) ?? []), employee]);
    }
    return result;
  }, [employees]);
  const assignedMembers = new Set(employees.filter((employee) => employee.team_id).map((employee) => employee.id)).size;

  const createTeam = async () => {
    const department = departments.find((item) => item.id === teamDepartment);
    if (!department || !teamName.trim()) {
      toast.error("Team name and department are required.");
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("teams").insert({
      id: `TEAM-${Date.now()}`,
      name: teamName.trim(),
      department: department.name,
      department_id: department.id,
      lead: department.head,
      member_ids: [],
    });
    setSaving(false);
    if (error) { toast.error(`Unable to create team: ${error.message}`); return; }
    setCreateOpen(false);
    setTeamName("");
    setTeamDepartment("");
    toast.success("Team created");
    await load();
  };

  const moveEmployee = async (employee: Employee, newTeamId: string) => {
    const targetTeam = teams.find((team) => team.id === newTeamId);
    if (!targetTeam || targetTeam.department !== employee.department) {
      toast.error("Employees can only be assigned to a team in their department.");
      return;
    }
    const { error } = await supabase.from("employees").update({ team_id: newTeamId }).eq("id", employee.id);
    if (error) { toast.error(`Unable to assign team member: ${error.message}`); return; }
    await load();
  };

  const assignedTeams = teams.filter((team) => team.department === manageTeam?.department);

  return (
    <PortalShell
      role="admin"
      title="Teams"
      subtitle="Manage teams, leads, and member assignments"
      actions={<Button size="sm" onClick={() => setCreateOpen(true)}><Plus className="h-4 w-4 mr-1.5" />Create Team</Button>}
    >
      <div className="grid gap-3 grid-cols-2 md:grid-cols-3">
        <StatCard label="Total Teams" value={loading ? "…" : String(teams.length)} icon={Layers} color="bg-violet-100 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400" />
        <StatCard label="Total Members" value={loading ? "…" : String(assignedMembers)} icon={Users} color="bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400" />
        <StatCard label="Team Leads" value={loading ? "…" : String(new Set(teams.map((team) => team.lead).filter(Boolean)).size)} icon={Layers} color="bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400" />
      </div>

      {loading ? <Card><CardContent className="py-14 text-center text-sm text-muted-foreground">Loading teams…</CardContent></Card> : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {teams.map((team) => {
            const members = membersByTeam.get(team.id) ?? [];
            return (
              <Card key={team.id} className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-sm font-semibold">{team.name}</CardTitle>
                    <Badge variant="secondary">{members.length} members</Badge>
                  </div>
                  <div className="text-xs text-muted-foreground">Lead: <span className="font-medium text-foreground">{team.lead ?? "Unassigned"}</span></div>
                </CardHeader>
                <CardContent>
                  <div className="mb-3 text-xs text-muted-foreground">Department: {team.department}</div>
                  <div className="flex -space-x-2 mb-3">
                    {members.slice(0, 4).map((member) => (
                      <Avatar key={member.id} className="h-7 w-7 border-2 border-background">
                        <AvatarFallback className="text-[10px]">{member.first_name[0]}{member.last_name[0]}</AvatarFallback>
                      </Avatar>
                    ))}
                    {members.length > 4 && <div className="h-7 w-7 rounded-full border-2 border-background bg-muted grid place-items-center text-[10px] font-medium">+{members.length - 4}</div>}
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="flex-1 h-7 text-xs" onClick={() => setViewTeam(team)}>View Team</Button>
                    <Button variant="outline" size="sm" className="flex-1 h-7 text-xs" onClick={() => setManageTeam(team)}>Manage</Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
          {!teams.length && <Card className="col-span-full"><CardContent className="py-14 text-center text-sm text-muted-foreground">No teams found. Create a team to get started.</CardContent></Card>}
        </div>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Create Team</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5"><Label>Team Name</Label><Input value={teamName} onChange={(event) => setTeamName(event.target.value)} placeholder="e.g. Platform Enablement" /></div>
            <div className="space-y-1.5"><Label>Department</Label>
              <Select value={teamDepartment} onValueChange={setTeamDepartment}>
                <SelectTrigger><SelectValue placeholder="Select department" /></SelectTrigger>
                <SelectContent>{departments.map((department) => <SelectItem key={department.id} value={department.id}>{department.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="flex gap-2"><Button variant="outline" className="flex-1" onClick={() => setCreateOpen(false)}>Cancel</Button><Button className="flex-1" disabled={saving} onClick={() => void createTeam()}>{saving ? "Creating…" : "Create Team"}</Button></div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!viewTeam} onOpenChange={(open) => !open && setViewTeam(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{viewTeam?.name} Members</DialogTitle></DialogHeader>
          <div className="space-y-2">{(viewTeam ? membersByTeam.get(viewTeam.id) ?? [] : []).map((member) => <div key={member.id} className="flex items-center gap-3 rounded-md border p-2"><Avatar className="h-8 w-8"><AvatarFallback>{member.first_name[0]}{member.last_name[0]}</AvatarFallback></Avatar><span className="text-sm">{member.first_name} {member.last_name}</span></div>)}{viewTeam && !(membersByTeam.get(viewTeam.id) ?? []).length && <p className="py-6 text-center text-sm text-muted-foreground">No members assigned to this team.</p>}</div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!manageTeam} onOpenChange={(open) => !open && setManageTeam(null)}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Manage {manageTeam?.name}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            {(manageTeam && employees.filter((employee) => employee.department === manageTeam.department) || []).map((employee) => (
              <div key={employee.id} className="flex flex-col gap-2 rounded-md border p-3 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-sm font-medium">{employee.first_name} {employee.last_name}</span>
                <Select value={employee.team_id ?? ""} onValueChange={(teamId) => void moveEmployee(employee, teamId)}>
                  <SelectTrigger className="sm:w-52"><SelectValue placeholder="Assign team" /></SelectTrigger>
                  <SelectContent>{assignedTeams.map((team) => <SelectItem key={team.id} value={team.id}>{team.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            ))}
            {manageTeam && !(employees.some((employee) => employee.department === manageTeam.department)) && <p className="py-6 text-center text-sm text-muted-foreground">No employees in this department.</p>}
          </div>
        </DialogContent>
      </Dialog>
    </PortalShell>
  );
}
