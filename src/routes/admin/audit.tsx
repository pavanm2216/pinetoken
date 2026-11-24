import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Search, ShieldCheck, Clock, CalendarDays, Loader2 } from "lucide-react";
import { supabaseAdmin } from "@/lib/supabase";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/audit")({ component: AdminAudit });
function AdminAudit() {
  const [rows, setRows] = useState<any[]>([]); const [loading, setLoading] = useState(true); const [search, setSearch] = useState("");
  useEffect(() => { let live = true; Promise.all([
    supabaseAdmin.from("attendance_logs").select("id,auth_user_id,type,logged_at,date,latitude,longitude").order("logged_at",{ascending:false}).limit(100),
    supabaseAdmin.from("employees").select("auth_user_id,first_name,last_name,email").not("auth_user_id","is",null),
  ]).then(([logsR,employeesR])=>{if(!live)return;const error=logsR.error??employeesR.error;if(error)toast.error(`Unable to load activity records: ${error.message}`);const people=new Map((employeesR.data??[]).map((e:any)=>[e.auth_user_id,e]));setRows((logsR.data??[]).map((log:any)=>{const person:any=people.get(log.auth_user_id);return{...log,name:person?`${person.first_name} ${person.last_name}`:log.auth_user_id};}));setLoading(false);});return()=>{live=false;};},[]);
  const filtered=useMemo(()=>rows.filter(r=>`${r.name} ${r.type} ${r.date}`.toLowerCase().includes(search.toLowerCase())),[rows,search]);
  const today=new Date();const todayKey=`${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}-${String(today.getDate()).padStart(2,"0")}`;const todays=rows.filter(r=>r.date===todayKey);
  return <PortalShell role="admin" title="Activity Audit" subtitle="Recent attendance events recorded in the database">
    <div className="grid gap-3 md:grid-cols-3"><StatCard label="Events (24h)" value={loading?"…":String(rows.filter(r=>Date.now()-new Date(r.logged_at).getTime()<86400000).length)} icon={ShieldCheck}/><StatCard label="Check-ins Today" value={loading?"…":String(todays.filter(r=>r.type==="check_in").length)} icon={Clock}/><StatCard label="Check-outs Today" value={loading?"…":String(todays.filter(r=>r.type==="check_out").length)} icon={CalendarDays}/></div>
    <Card><CardHeader className="flex flex-col md:flex-row md:items-center gap-3"><CardTitle>Attendance Event Stream</CardTitle><div className="relative md:ml-auto md:w-72"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"/><Input placeholder="Search employee or event…" value={search} onChange={e=>setSearch(e.target.value)} className="pl-9"/></div></CardHeader><CardContent className="p-0 overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b bg-muted/30">{["Employee","Event","Date","Time","Location"].map(x=><th key={x} className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">{x}</th>)}</tr></thead><tbody>{loading?<tr><td colSpan={5} className="py-12 text-center text-muted-foreground"><Loader2 className="inline h-4 w-4 animate-spin mr-2"/>Loading events…</td></tr>:filtered.map(row=><tr key={row.id} className="border-b last:border-0"><td className="px-4 py-3 font-medium">{row.name}</td><td className="px-4 py-3"><Badge variant="outline">{String(row.type).replaceAll("_"," ")}</Badge></td><td className="px-4 py-3">{row.date}</td><td className="px-4 py-3">{new Date(row.logged_at).toLocaleTimeString()}</td><td className="px-4 py-3 font-mono text-xs text-muted-foreground">{row.latitude != null&&row.longitude!=null?`${row.latitude}, ${row.longitude}`:"—"}</td></tr>)}{!loading&&!filtered.length&&<tr><td colSpan={5} className="py-12 text-center text-sm text-muted-foreground">No attendance events found.</td></tr>}</tbody></table></CardContent></Card>
  </PortalShell>;
}
