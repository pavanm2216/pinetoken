import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Package, CheckSquare, AlertCircle, Loader2 } from "lucide-react";
import { supabaseAdmin } from "@/lib/supabase";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/assets")({ component: AdminAssets });

function AdminAssets() {
  const [assets, setAssets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let live = true;
    supabaseAdmin.from("assets").select("*").order("created_at", { ascending: false }).then(({ data, error }) => {
      if (!live) return;
      if (error) toast.error(`Unable to load assets: ${error.message}`);
      setAssets(data ?? []);
      setLoading(false);
    });
    return () => { live = false; };
  }, []);
  const status = (a: any) => a.status ?? (a.assigned_to || a.employee_id ? "In Use" : "Available");
  const assigned = assets.filter(a => ["In Use", "Assigned"].includes(status(a))).length;
  const available = assets.filter(a => status(a) === "Available").length;
  const maintenance = assets.filter(a => /maintenance|repair/i.test(status(a))).length;
  return <PortalShell role="admin" title="Asset Management" subtitle="Company assets from the asset register">
    <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
      <StatCard label="Total Assets" value={loading ? "…" : String(assets.length)} icon={Package} />
      <StatCard label="Assigned" value={loading ? "…" : String(assigned)} icon={CheckSquare} />
      <StatCard label="Available" value={loading ? "…" : String(available)} icon={Package} />
      <StatCard label="Maintenance" value={loading ? "…" : String(maintenance)} icon={AlertCircle} />
    </div>
    <Card><CardContent className="p-0 overflow-x-auto">
      {loading ? <div className="py-14 text-center text-sm text-muted-foreground"><Loader2 className="inline h-4 w-4 animate-spin mr-2"/>Loading assets…</div> : <table className="w-full text-sm"><thead><tr className="border-b bg-muted/30">{["Asset", "ID", "Type", "Serial No.", "Assigned To", "Assigned Date", "Status"].map(h => <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">{h}</th>)}</tr></thead><tbody>
        {assets.map((a, i) => <tr key={a.id ?? i} className="border-b last:border-0"><td className="px-4 py-3 font-medium">{a.name ?? a.asset_name ?? "—"}</td><td className="px-4 py-3 font-mono text-xs">{a.asset_id ?? a.id ?? "—"}</td><td className="px-4 py-3">{a.type ?? a.category ?? "—"}</td><td className="px-4 py-3">{a.serial_number ?? a.serial ?? "—"}</td><td className="px-4 py-3">{a.assigned_to_name ?? a.assigned_to ?? a.employee_name ?? "—"}</td><td className="px-4 py-3">{a.assigned_at?.slice(0, 10) ?? a.assigned_date?.slice(0, 10) ?? "—"}</td><td className="px-4 py-3"><Badge variant="outline">{status(a)}</Badge></td></tr>)}
        {!assets.length && <tr><td colSpan={7} className="py-14 text-center text-sm text-muted-foreground">No asset records are available in the database.</td></tr>}
      </tbody></table>}
    </CardContent></Card>
  </PortalShell>;
}
