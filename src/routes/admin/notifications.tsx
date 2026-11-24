import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PortalShell } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Bell, Loader2, Save } from "lucide-react";
import { supabaseAdmin } from "@/lib/supabase";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/notifications")({ component: AdminNotifications });
const events = [
  ["notif_leave_request","Leave request submitted"], ["notif_attendance_correction","Attendance correction"],
  ["notif_new_employee","New employee"], ["notif_doc_expiry","Document expiry"],
  ["notif_payroll_reminder","Payroll reminder"], ["notif_performance_review","Performance review"],
] as const;
type EventKey=typeof events[number][0];
function AdminNotifications() {
  const [settings,setSettings]=useState<Partial<Record<EventKey,boolean>>>({});const[loading,setLoading]=useState(true);const[saving,setSaving]=useState(false);
  useEffect(()=>{let live=true;supabaseAdmin.from("hr_settings").select(events.map(([key])=>key).join(",")).eq("id","singleton").maybeSingle().then(({data,error})=>{if(!live)return;if(error)toast.error(`Unable to load notification preferences: ${error.message}`);if(data)setSettings(Object.fromEntries(events.map(([key])=>[key,Boolean((data as any)[key])])));setLoading(false);});return()=>{live=false;};},[]);
  const save=async()=>{setSaving(true);const{error}=await supabaseAdmin.from("hr_settings").upsert({id:"singleton",...settings,updated_at:new Date().toISOString()});setSaving(false);if(error)toast.error(`Unable to save notification preferences: ${error.message}`);else toast.success("Notification preferences saved");};
  return <PortalShell role="admin" title="Notifications" subtitle="Notification event preferences shared with HR Settings" actions={<Button onClick={save} disabled={loading||saving}>{saving?<Loader2 className="h-4 w-4 mr-2 animate-spin"/>:<Save className="h-4 w-4 mr-2"/>}Save Settings</Button>}>
    <Card><CardHeader><CardTitle className="flex items-center gap-2"><Bell className="h-4 w-4"/>Event Notifications</CardTitle></CardHeader><CardContent className="divide-y">{loading?<div className="py-10 text-sm text-muted-foreground"><Loader2 className="inline h-4 w-4 animate-spin mr-2"/>Loading preferences…</div>:events.map(([key,label])=><div key={key} className="flex items-center justify-between gap-4 py-4"><div><div className="font-medium text-sm">{label}</div><div className="text-xs text-muted-foreground">Enabled state from company HR notification settings</div></div><Switch checked={settings[key]??false} onCheckedChange={checked=>setSettings(v=>({...v,[key]:checked}))}/></div>)}</CardContent></Card>
  </PortalShell>;
}
