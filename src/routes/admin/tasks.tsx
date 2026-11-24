import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Target, CheckCircle, Clock, AlertCircle, Plus, Loader2 } from "lucide-react";
import { supabaseAdmin } from "@/lib/supabase";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/tasks")({ component: AdminTasks });
const columns = ["Todo", "In Progress", "Review", "Done"];
function AdminTasks() {
  const [tasks, setTasks] = useState<any[]>([]); const [loading, setLoading] = useState(true);
  useEffect(() => { let live = true; supabaseAdmin.from("tasks").select("*").order("created_at", { ascending: false }).then(({ data, error }) => { if (!live) return; if (error) toast.error(`Unable to load tasks: ${error.message}`); setTasks(data ?? []); setLoading(false); }); return () => { live = false; }; }, []);
  const status = (task: any) => task.status ?? "Todo";
  const counts = { total: tasks.length, active: tasks.filter(t => status(t) === "In Progress").length, review: tasks.filter(t => status(t) === "Review").length, done: tasks.filter(t => /done|complete/i.test(status(t))).length };
  return <PortalShell role="admin" title="Tasks" subtitle="Tasks from the company task register" actions={<Button size="sm" disabled><Plus className="h-4 w-4 mr-1.5"/>New Task</Button>}>
    <div className="grid gap-3 grid-cols-2 md:grid-cols-4"><StatCard label="Total Tasks" value={loading ? "…" : String(counts.total)} icon={Target}/><StatCard label="In Progress" value={loading ? "…" : String(counts.active)} icon={Clock}/><StatCard label="In Review" value={loading ? "…" : String(counts.review)} icon={AlertCircle}/><StatCard label="Completed" value={loading ? "…" : String(counts.done)} icon={CheckCircle}/></div>
    {loading ? <Card><CardContent className="py-14 text-center text-sm text-muted-foreground"><Loader2 className="inline h-4 w-4 animate-spin mr-2"/>Loading tasks…</CardContent></Card> : tasks.length ? <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">{columns.map(col => { const rows = tasks.filter(t => status(t) === col); return <div key={col} className="space-y-3"><div className="flex items-center gap-2 text-sm font-semibold">{col}<Badge variant="secondary">{rows.length}</Badge></div>{rows.length ? rows.map((task,i) => { const assignee = task.assignee_name ?? task.assignee ?? "Unassigned"; return <div key={task.id ?? i} className="rounded-lg border bg-card p-3 space-y-2"><div className="flex justify-between gap-2"><span className="text-sm font-medium">{task.title ?? task.name ?? "Untitled task"}</span>{task.priority && <Badge variant="outline">{task.priority}</Badge>}</div><div className="text-xs text-muted-foreground">{task.project_name ?? task.project ?? "—"}</div><div className="flex justify-between text-xs text-muted-foreground"><span className="flex items-center gap-1"><Avatar className="h-5 w-5"><AvatarFallback className="text-[9px]">{String(assignee).slice(0,2).toUpperCase()}</AvatarFallback></Avatar>{assignee}</span><span>{task.due_date ?? task.due ?? "—"}</span></div></div>; }) : <div className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">No tasks</div>}</div>; })}</div> : <Card><CardContent className="py-14 text-center text-sm text-muted-foreground">No task records are available in the database.</CardContent></Card>}
  </PortalShell>;
}
