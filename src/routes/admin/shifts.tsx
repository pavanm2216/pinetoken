import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, Users, Clock, Loader2 } from "lucide-react";
import { supabaseAdmin } from "@/lib/supabase";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/shifts")({ component: AdminShifts });

type ShiftSettings = { work_start_time: string; work_end_time: string };

function formatTime(value: string) {
  const [hourText, minute] = value.split(":");
  const hour = Number(hourText);
  if (!Number.isFinite(hour)) return value;
  return `${String(hour % 12 || 12).padStart(2, "0")}:${minute ?? "00"} ${hour >= 12 ? "PM" : "AM"}`;
}

function AdminShifts() {
  const [settings, setSettings] = useState<ShiftSettings | null>(null);
  const [assignedCount, setAssignedCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let live = true;
    Promise.all([
      supabaseAdmin.from("hr_settings").select("work_start_time,work_end_time").eq("id", "singleton").maybeSingle(),
      supabaseAdmin.from("employees").select("auth_user_id").eq("status", "Active").not("auth_user_id", "is", null),
      supabaseAdmin.from("profiles").select("id").eq("role", "employee").eq("onboarded", true).eq("hr_approved", true),
    ]).then(([settingsResult, employeesResult, profilesResult]) => {
      if (!live) return;
      const error = settingsResult.error ?? employeesResult.error ?? profilesResult.error;
      if (error) toast.error(`Unable to load work schedule: ${error.message}`);
      else {
        setSettings(settingsResult.data as ShiftSettings | null);
        const approvedIds = new Set((profilesResult.data ?? []).map((profile: any) => profile.id));
        setAssignedCount((employeesResult.data ?? []).filter((employee: any) => employee.auth_user_id && approvedIds.has(employee.auth_user_id)).length);
      }
      setLoading(false);
    });
    return () => { live = false; };
  }, []);

  const hasSchedule = Boolean(settings?.work_start_time && settings?.work_end_time);
  const start = settings?.work_start_time ?? "09:00";
  const end = settings?.work_end_time ?? "18:00";

  return (
    <PortalShell role="admin" title="Shift Management" subtitle="Company work schedule configured by HR">
      <div className="grid gap-3 grid-cols-2 md:grid-cols-3">
        <StatCard label="Configured Schedules" value={loading ? "…" : hasSchedule ? "1" : "0"} icon={Calendar} color="bg-violet-100 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400" />
        <StatCard label="Employees Covered" value={loading ? "…" : String(assignedCount)} icon={Users} color="bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400" />
        <StatCard label="Schedule Type" value={loading ? "…" : hasSchedule ? "Fixed" : "Not set"} icon={Clock} color="bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400" />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {loading ? <Card><CardContent className="py-14 flex items-center justify-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Loading work schedule…</CardContent></Card>
          : hasSchedule ? <Card>
            <CardHeader className="pb-2"><div className="flex items-center justify-between"><CardTitle className="text-sm font-semibold">Company Work Schedule</CardTitle><Badge variant="outline" className="text-xs">Active</Badge></div></CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Work hours</span><span className="font-medium">{formatTime(start)} – {formatTime(end)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Attendance grace</span><span className="font-medium">10 minutes</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Half day threshold</span><span className="font-medium">3 hours after start</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Absent threshold</span><span className="font-medium">3 hours 30 minutes after start</span></div>
              <div className="border-t pt-3 text-xs text-muted-foreground">This schedule is configured in HR Settings and applies to active employees with approved dashboard access.</div>
            </CardContent>
          </Card> : <Card><CardContent className="py-14 text-center text-sm text-muted-foreground">No work schedule is configured. Set office timings in HR Settings.</CardContent></Card>}
      </div>
    </PortalShell>
  );
}
