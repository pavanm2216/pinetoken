import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PortalShell } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Save } from "lucide-react";
import { supabaseAdmin } from "@/lib/supabase";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/company-settings")({ component: AdminCompanySettings });
const fields = ["company_name", "industry", "company_size", "headquarters", "work_week", "work_start_time", "work_end_time", "late_threshold", "half_day_cutoff", "payroll_cycle", "payroll_cutoff_day", "pay_day", "currency"] as const;
type Form = Record<typeof fields[number], string>;
const labels: Record<typeof fields[number], string> = { company_name: "Company Name", industry: "Industry", company_size: "Company Size", headquarters: "Headquarters", work_week: "Work Week", work_start_time: "Work Start Time", work_end_time: "Work End Time", late_threshold: "Late Threshold", half_day_cutoff: "Half Day Cutoff", payroll_cycle: "Payroll Cycle", payroll_cutoff_day: "Payroll Cutoff Day", pay_day: "Pay Day", currency: "Currency" };
function AdminCompanySettings() {
  const [form, setForm] = useState<Partial<Form>>({}); const [loading, setLoading] = useState(true); const [saving, setSaving] = useState(false);
  useEffect(() => { let live = true; supabaseAdmin.from("hr_settings").select("*").eq("id", "singleton").maybeSingle().then(({ data, error }) => { if (!live) return; if (error) toast.error(`Unable to load company settings: ${error.message}`); if (data) setForm(Object.fromEntries(fields.map(k => [k, data[k] == null ? "" : String(data[k])])) as Form); setLoading(false); }); return () => { live = false; }; }, []);
  const save = async () => { setSaving(true); const payload: Record<string, string | number> = {}; for (const key of fields) { if (form[key] !== undefined) payload[key] = ["payroll_cutoff_day", "pay_day"].includes(key) ? Number(form[key]) : form[key]!; } const { error } = await supabaseAdmin.from("hr_settings").upsert({ id: "singleton", ...payload, updated_at: new Date().toISOString() }); setSaving(false); if (error) toast.error(`Failed to save settings: ${error.message}`); else toast.success("Company settings saved"); };
  return <PortalShell role="admin" title="Company Settings" subtitle="Live company, work schedule, and payroll settings from HR configuration" actions={<Button onClick={save} disabled={loading || saving}>{saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin"/> : <Save className="h-4 w-4 mr-2"/>}Save Changes</Button>}>
    {loading ? <div className="py-10 text-sm text-muted-foreground"><Loader2 className="inline h-4 w-4 animate-spin mr-2"/>Loading settings…</div> : <div className="grid gap-6 lg:grid-cols-2">{([["company_name","industry","company_size","headquarters"],["work_week","work_start_time","work_end_time","late_threshold","half_day_cutoff"],["payroll_cycle","payroll_cutoff_day","pay_day","currency"]] as (keyof Form)[][]).map((group,i) => <Card key={i}><CardHeader><CardTitle className="text-base">{["Company Profile","Work Schedule","Payroll Settings"][i]}</CardTitle></CardHeader><CardContent className="space-y-4">{group.map(key => <div key={key} className="grid gap-2"><Label>{labels[key]}</Label><Input type={key.includes("time") || key.includes("threshold") || key === "half_day_cutoff" ? "time" : key.includes("day") ? "number" : "text"} value={form[key] ?? ""} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} /></div>)}</CardContent></Card>)}</div>}
  </PortalShell>;
}
