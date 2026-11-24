import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { KeyRound, Users, Shield, Loader2 } from "lucide-react";
import { supabaseAdmin } from "@/lib/supabase";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/roles")({ component: AdminRoles });
function AdminRoles() {
  const [profiles, setProfiles] = useState<any[]>([]); const [loading, setLoading] = useState(true);
  useEffect(() => { let live = true; supabaseAdmin.from("profiles").select("id,role,onboarded,hr_approved").then(({ data, error }) => { if (!live) return; if (error) toast.error(`Unable to load role assignments: ${error.message}`); setProfiles(data ?? []); setLoading(false); }); return () => { live = false; }; }, []);
  const roles = [...new Set(["admin", "hr", "manager", "employee", ...profiles.map(p => p.role).filter(Boolean)])];
  const accessCount = profiles.filter(p => p.onboarded && p.hr_approved).length;
  return <PortalShell role="admin" title="Roles & Permissions" subtitle="Role assignments from user profiles">
    <div className="grid gap-3 grid-cols-2 md:grid-cols-3"><StatCard label="Assigned Roles" value={loading ? "…" : String(roles.length)} icon={KeyRound}/><StatCard label="Total Users" value={loading ? "…" : String(profiles.length)} icon={Users}/><StatCard label="Users with Dashboard Access" value={loading ? "…" : String(accessCount)} icon={Shield}/></div>
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{roles.map(role => { const users = profiles.filter(p => p.role === role); const active = users.filter(p => p.onboarded && p.hr_approved).length; return <Card key={role}><CardHeader className="pb-3"><Badge variant="outline" className="w-fit capitalize">{role}</Badge><CardTitle className="text-sm mt-2">{role[0]?.toUpperCase()}{role.slice(1)} role</CardTitle></CardHeader><CardContent className="space-y-2"><div className="flex justify-between text-sm"><span className="text-muted-foreground">Users</span><span className="font-medium">{users.length}</span></div><div className="flex justify-between text-sm"><span className="text-muted-foreground">Approved access</span><span className="font-medium">{active}</span></div></CardContent></Card>; })}</div>
    {loading && <div className="text-sm text-muted-foreground"><Loader2 className="inline h-4 w-4 animate-spin mr-2"/>Loading roles…</div>}
    {!loading && profiles.length === 0 && <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">No role assignments found.</CardContent></Card>}
  </PortalShell>;
}
