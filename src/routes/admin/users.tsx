import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { UserCog, ShieldCheck, KeyRound, Search, UserCheck, Loader2 } from "lucide-react";
import { supabase, supabaseAdmin } from "@/lib/supabase";
import { getAppMode } from "@/lib/demo-mode";
import { toast } from "sonner";
import { EmployeeMasterData } from "@/components/employee-master-data";

export const Route = createFileRoute("/admin/users")({ component: AdminUsers });

type ProfileRow = {
  id: string;
  name: string | null;
  email?: string | null;
  role: string;
  department: string | null;
  job_title: string | null;
  onboarded: boolean;
  hr_approved: boolean;
};

const roleColor: Record<string, string> = {
  admin: "bg-violet-100 text-violet-700",
  hr: "bg-fuchsia-100 text-fuchsia-700",
  manager: "bg-blue-100 text-blue-700",
  employee: "bg-emerald-100 text-emerald-700",
};

function GrantAccessDialog({ profile, onSaved }: { profile: ProfileRow; onSaved: (updated: Partial<ProfileRow>) => void }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [role, setRole] = useState(profile.role);
  const isApproved = profile.onboarded && profile.hr_approved;

  const handleGrant = async () => {
    setLoading(true);
    try {
      const { error } = await supabaseAdmin.from("profiles")
        .update({ role, onboarded: true, hr_approved: true })
        .eq("id", profile.id);
      if (error) throw new Error(error.message);
      // Generate emp_id for employee role if not already set
      if (role === "employee") {
        const { data: empRow } = await supabase.from("employees").select("id, emp_id").eq("auth_user_id", profile.id).single();
        if (empRow && !empRow.emp_id) {
          const { count } = await supabase.from("employees").select("*", { count: "exact", head: true });
          const empId = `EMP-${String((count ?? 0)).padStart(4, "0")}`;
          await supabase.from("employees").update({ emp_id: empId }).eq("id", empRow.id);
        }
      }
      toast.success(`Access granted — ${profile.name ?? profile.email} can now log in as ${role}.`);
      onSaved({ role, onboarded: true, hr_approved: true });
      setOpen(false);
    } catch (err: any) { toast.error(err.message); }
    finally { setLoading(false); }
  };

  const handleRevoke = async () => {
    setLoading(true);
    try {
      const { error } = await supabaseAdmin.from("profiles")
        .update({ onboarded: false, hr_approved: false })
        .eq("id", profile.id);
      if (error) throw new Error(error.message);
      toast.success("Dashboard access revoked.");
      onSaved({ onboarded: false, hr_approved: false });
      setOpen(false);
    } catch (err: any) { toast.error(err.message); }
    finally { setLoading(false); }
  };

  return (
    <>
      <Button variant="ghost" size="icon" title="Grant / Manage Access" onClick={() => { setRole(profile.role); setOpen(true); }}>
        <UserCheck className={`h-4 w-4 ${isApproved ? "text-emerald-500" : "text-muted-foreground"}`} />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Dashboard Access — {profile.name ?? profile.email}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-1">
            {isApproved ? (
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-700">
                ✓ Currently has dashboard access as <span className="font-semibold capitalize">{profile.role}</span>
              </div>
            ) : (
              <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-700">
                ✗ No dashboard access yet
              </div>
            )}
            <div className="space-y-1.5">
              <Label>Assign Role / Dashboard</Label>
              <Select value={role} onValueChange={setRole}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="employee">Employee Dashboard</SelectItem>
                  <SelectItem value="manager">Manager Dashboard</SelectItem>
                  <SelectItem value="hr">HR Dashboard</SelectItem>
                  <SelectItem value="admin">Admin Dashboard</SelectItem>
                </SelectContent>
              </Select>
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
                {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Grant Access"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function ResetPasswordDialog({ profile }: { profile: ProfileRow }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleReset = async () => {
    if (getAppMode() === "demo") {
      toast.info("Password operations are disabled in Demo Mode.");
      setOpen(false);
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.functions.invoke("create-employee-user", {
        body: { action: "resetPassword", userId: profile.id },
      });
      if (error) throw new Error(error.message);
      toast.success(`A secure password reset link was emailed to ${profile.name ?? profile.email}.`);
      setOpen(false);
    } catch (err: any) { toast.error(err.message); }
    finally { setLoading(false); }
  };

  return (
    <>
      <Button variant="ghost" size="icon" title="Send Password Reset Link" onClick={() => setOpen(true)}>
        <KeyRound className="h-4 w-4 text-amber-500" />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Reset Password — {profile.name ?? profile.email}</DialogTitle></DialogHeader>
          <div className="space-y-3 py-1">
            <p className="text-xs text-muted-foreground">Send a secure password reset email. The user chooses their own password through Supabase Auth.</p>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleReset} disabled={loading} className="bg-amber-500 hover:bg-amber-600 text-white">
              {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Send Reset Link"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function AdminUsers() {
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  useEffect(() => {
    let active = true;
    const fetchProfiles = async () => {
      try {
        const { data, error } = await supabaseAdmin
          .from("profiles")
          .select("id, name, role, department, job_title, onboarded, hr_approved")
          .order("role", { ascending: true });
        if (error) throw new Error(error.message);

        const emailById: Record<string, string> = {};
        if (getAppMode() === "demo") {
          const { data: employees, error: employeesError } = await supabase
            .from("employees")
            .select("auth_user_id,email");
          if (employeesError) throw new Error(employeesError.message);
          for (const employee of employees ?? []) {
            if (employee.auth_user_id && employee.email) emailById[employee.auth_user_id] = employee.email;
          }
        } else {
          const { data: authData, error: authError } = await supabase.functions.invoke("create-employee-user", {
            body: { action: "listUsers" },
          });
          if (authError) throw new Error(authError.message);
          for (const account of authData?.users ?? []) {
            if (account.id && account.email) emailById[account.id] = account.email;
          }
        }

        if (active) setProfiles((data ?? []).map((p: ProfileRow) => ({ ...p, email: emailById[p.id] ?? null })));
      } catch (error) {
        if (active) toast.error(error instanceof Error ? error.message : "Unable to load users.");
      } finally {
        if (active) setLoading(false);
      }
    };
    void fetchProfiles();
    return () => { active = false; };
  }, []);

  const counts = {
    total: profiles.length,
    active: profiles.filter(p => p.onboarded && p.hr_approved).length,
    pending: profiles.filter(p => !p.onboarded || !p.hr_approved).length,
    admin: profiles.filter(p => p.role === "admin").length,
  };

  const roleCounts: Record<string, number> = {};
  for (const p of profiles) roleCounts[p.role] = (roleCounts[p.role] ?? 0) + 1;

  const filtered = profiles.filter(p => {
    const name = (p.name ?? p.email ?? "").toLowerCase();
    const matchQ = name.includes(q.toLowerCase()) || (p.email ?? "").toLowerCase().includes(q.toLowerCase());
    const matchRole = roleFilter === "all" || p.role === roleFilter;
    return matchQ && matchRole;
  });

  return (
    <PortalShell role="admin" title="Users & Access" subtitle="Manage roles and dashboard access for all users">
      <div className="grid gap-4 md:grid-cols-4">
        <StatCard label="Total Users" value={String(counts.total)} icon={UserCog} />
        <StatCard label="Active Access" value={String(counts.active)} tone="up" icon={ShieldCheck} color="bg-emerald-100 text-emerald-600" />
        <StatCard label="Pending Access" value={String(counts.pending)} tone="down" icon={UserCog} color="bg-amber-100 text-amber-600" />
        <StatCard label="Admins" value={String(counts.admin)} icon={KeyRound} color="bg-violet-100 text-violet-600" />
      </div>

      <div className="grid gap-6 lg:grid-cols-4">
        <Card className="lg:col-span-3">
          <CardHeader className="pb-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search by name or email…" className="pl-9 h-9" value={q} onChange={e => setQ(e.target.value)} />
              </div>
              <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger className="w-40 h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Roles</SelectItem>
                  <SelectItem value="employee">Employee</SelectItem>
                  <SelectItem value="manager">Manager</SelectItem>
                  <SelectItem value="hr">HR</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            {loading ? (
              <div className="py-12 flex items-center justify-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading users…
              </div>
            ) : filtered.length === 0 ? (
              <div className="py-12 text-center text-sm text-muted-foreground">No users found.</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Job Title</TableHead>
                    <TableHead>Access</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map(p => (
                    <TableRow key={p.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className="text-xs bg-primary/10 text-primary">
                              {(p.name ?? p.email ?? "?").replace(/@.*/, "").slice(0, 2).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="font-medium text-sm">
                              {p.role === "employee" || p.role === "manager" ? <EmployeeMasterData authUserId={p.id} name={p.name?.includes("@") ? p.email ?? p.name : (p.name ?? "User")} /> : p.name?.includes("@") ? p.email ?? p.name : (p.name ?? "—")}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {p.email ?? p.id.slice(0, 8) + "…"}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`text-xs capitalize ${roleColor[p.role] ?? ""}`}>{p.role}</Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{p.department ?? "—"}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{p.job_title ?? "—"}</TableCell>
                      <TableCell>
                        {p.onboarded && p.hr_approved
                          ? <Badge variant="outline" className="text-xs bg-emerald-100 text-emerald-700">Active</Badge>
                          : <Badge variant="outline" className="text-xs bg-amber-100 text-amber-700">Pending</Badge>}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <GrantAccessDialog
                            profile={p}
                            onSaved={updated => setProfiles(prev => prev.map(x => x.id === p.id ? { ...x, ...updated } : x))}
                          />
                          <ResetPasswordDialog profile={p} />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-sm">Role Breakdown</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {["admin", "hr", "manager", "employee"].map(r => (
              <div key={r} className="rounded-lg border p-3">
                <div className="flex items-center justify-between">
                  <div className={`text-xs font-medium capitalize px-2 py-0.5 rounded-full ${roleColor[r]}`}>{r}</div>
                  <Badge variant="secondary">{roleCounts[r] ?? 0}</Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </PortalShell>
  );
}
