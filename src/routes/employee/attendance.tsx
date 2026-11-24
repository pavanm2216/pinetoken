import { createFileRoute } from "@tanstack/react-router";
import { PortalShell } from "@/components/portal-shell";

export const Route = createFileRoute("/employee/attendance")({ component: EmployeeAttendance });

function EmployeeAttendance() {
  return (
    <PortalShell role="employee" title="My Attendance" subtitle="View your attendance records">
      <div className="py-20 text-center text-muted-foreground text-sm">
        Attendance records coming soon.
      </div>
    </PortalShell>
  );
}
