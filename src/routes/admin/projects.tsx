import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Cpu, Clock, CheckCircle, Users, Loader2 } from "lucide-react";
import { supabaseAdmin } from "@/lib/supabase";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/projects")({ component: AdminProjects });
function AdminProjects() {
  const [projects, setProjects] = useState<any[]>([]); const [loading, setLoading] = useState(true);
  useEffect(() => { let live = true; supabaseAdmin.from("projects").select("*").order("created_at", { ascending: false }).then(({ data, error }) => { if (!live) return; if (error) toast.error(`Unable to load projects: ${error.message}`); setProjects(data ?? []); setLoading(false); }); return () => { live = false; }; }, []);
  const progress = (p: any) => Math.max(0, Math.min(100, Number(p.progress ?? p.completion ?? 0)));
  const status = (p: any) => p.status ?? "Planning";
  const active = projects.filter(p => !/complete|closed|archived/i.test(status(p))).length;
  const completed = projects.filter(p => /complete/i.test(status(p))).length;
  const members = new Set(projects.flatMap(p => Array.isArray(p.assignees) ? p.assignees : Array.isArray(p.member_ids) ? p.member_ids : [])).size;
  return <PortalShell role="admin" title="Projects" subtitle="Projects registered in the company workspace">
    <div className="grid gap-3 grid-cols-2 md:grid-cols-4"><StatCard label="Total Projects" value={loading ? "…" : String(projects.length)} icon={Cpu}/><StatCard label="Active" value={loading ? "…" : String(active)} icon={Clock}/><StatCard label="Completed" value={loading ? "…" : String(completed)} icon={CheckCircle}/><StatCard label="Team Members" value={loading ? "…" : String(members)} icon={Users}/></div>
    {loading ? <Card><CardContent className="py-14 text-center text-sm text-muted-foreground"><Loader2 className="inline h-4 w-4 animate-spin mr-2"/>Loading projects…</CardContent></Card> : projects.length ? <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{projects.map((p,i) => <Card key={p.id ?? i}><CardHeader className="pb-3"><div className="flex gap-2"><Badge variant="outline">{status(p)}</Badge>{p.priority && <Badge variant="secondary">{p.priority}</Badge>}</div><CardTitle className="text-base mt-2">{p.name ?? p.title ?? "Untitled project"}</CardTitle></CardHeader><CardContent className="space-y-3"><div><div className="flex justify-between text-xs mb-1"><span className="text-muted-foreground">Progress</span><span>{progress(p)}%</span></div><Progress value={progress(p)} className="h-1.5"/></div><div className="flex justify-between text-sm"><span className="text-muted-foreground">Due</span><span>{p.due_date ?? p.due ?? "—"}</span></div><div className="text-xs text-muted-foreground">{Array.isArray(p.assignees) ? `${p.assignees.length} members` : "Team assignment details unavailable"}</div></CardContent></Card>)}</div> : <Card><CardContent className="py-14 text-center text-sm text-muted-foreground">No project records are available in the database.</CardContent></Card>}
  </PortalShell>;
}
