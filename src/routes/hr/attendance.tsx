import { createFileRoute } from "@tanstack/react-router";
import { PortalShell } from "@/components/portal-shell";

export const Route = createFileRoute("/hr/attendance")({ component: HRAttendance });

function HRAttendance() {
  return (
    <PortalShell role="hr" title="Attendance" subtitle="Attendance management">
      <div className="py-20 text-center text-muted-foreground text-sm">
        Attendance module coming soon.
      </div>
    </PortalShell>
  );
}
