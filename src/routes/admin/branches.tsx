import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Users, Globe, Loader2 } from "lucide-react";
import { supabaseAdmin } from "@/lib/supabase";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/branches")({ component: AdminBranches });
function AdminBranches() {
  const [employees, setEmployees] = useState<any[]>([]); const [loading, setLoading] = useState(true);
  useEffect(() => { let live = true; supabaseAdmin.from("employees").select("id,location,status").eq("status", "Active").then(({ data, error }) => { if (!live) return; if (error) toast.error(`Unable to load employee locations: ${error.message}`); setEmployees(data ?? []); setLoading(false); }); return () => { live = false; }; }, []);
  const branches = Object.entries(employees.reduce((map: Record<string, number>, employee) => { const location = employee.location?.trim() || "Location not set"; map[location] = (map[location] ?? 0) + 1; return map; }, {})).map(([location, count]) => ({ location, count }));
  return <PortalShell role="admin" title="Branches & Locations" subtitle="Active employee locations from employee records">
    <div className="grid gap-3 grid-cols-2 md:grid-cols-3"><StatCard label="Locations" value={loading ? "…" : String(branches.length)} icon={MapPin}/><StatCard label="Employees" value={loading ? "…" : String(employees.length)} icon={Users}/><StatCard label="Employees with Location" value={loading ? "…" : String(employees.filter(e => e.location?.trim()).length)} icon={Globe}/></div>
    {loading ? <Card><CardContent className="py-14 text-center text-sm text-muted-foreground"><Loader2 className="inline h-4 w-4 animate-spin mr-2"/>Loading locations…</CardContent></Card> : branches.length ? <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{branches.map(b => <Card key={b.location}><CardHeader className="pb-2"><div className="h-9 w-9 rounded-lg bg-violet-100 dark:bg-violet-900/30 grid place-items-center text-violet-600"><MapPin className="h-4 w-4"/></div><CardTitle className="text-sm font-semibold mt-2">{b.location}</CardTitle></CardHeader><CardContent className="flex justify-between text-sm"><span className="text-muted-foreground">Active employees</span><Badge variant="secondary">{b.count}</Badge></CardContent></Card>)}</div> : <Card><CardContent className="py-14 text-center text-sm text-muted-foreground">No active employee location data.</CardContent></Card>}
  </PortalShell>;
}
