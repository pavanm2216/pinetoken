import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PortalShell } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { MessageSquare, Calendar, MoreVertical, Star } from "lucide-react";
import { employees } from "@/lib/mock-data";
import { getAppMode } from "@/lib/demo-mode";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

export const Route = createFileRoute("/manager/team")({ component: ManagerTeam });

type ManagerEmployee = {
  id: string;
  name: string;
  email?: string | null;
  jobTitle: string | null;
  location: string | null;
  status: string | null;
  teamName?: string | null;
};

type ManagerTeamRow = { team_name: string };

function ManagerTeam() {
  const [demoMode, setDemoMode] = useState(false);
  const [modeReady, setModeReady] = useState(false);
  const [team, setTeam] = useState<ManagerEmployee[]>([]);
  const [teamRows, setTeamRows] = useState<ManagerTeamRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setDemoMode(getAppMode() === "demo");
    setModeReady(true);
  }, []);

  useEffect(() => {
    if (!modeReady) return;
    if (demoMode) {
      setTeam(
        employees
          .filter((employee) => employee.department === "Engineering")
          .map((employee) => ({
            id: employee.id,
            name: employee.name,
            email: employee.email,
            jobTitle: employee.jobTitle,
            location: employee.location,
            status: employee.status,
          })),
      );
      setTeamRows([{ team_name: "Engineering" }]);
      setLoading(false);
      return;
    }

    let active = true;
    const loadTeam = async () => {
      const [employeeResult, teamResult] = await Promise.all([
        supabase
          .from("manager_employee_directory")
          .select(
            "employee_record_id,full_name,work_email,job_title,work_location,employment_status,team_name",
          )
          .order("full_name"),
        supabase.from("manager_team_directory").select("team_name").order("team_name"),
      ]);

      if (!active) return;
      const error = employeeResult.error ?? teamResult.error;
      if (error) {
        toast.error(`Unable to load direct reports: ${error.message}`);
      } else {
        setTeam(
          (employeeResult.data ?? []).map((employee) => ({
            id: employee.employee_record_id,
            name: employee.full_name,
            email: employee.work_email,
            jobTitle: employee.job_title,
            location: employee.work_location,
            status: employee.employment_status,
            teamName: employee.team_name,
          })),
        );
        setTeamRows((teamResult.data ?? []) as ManagerTeamRow[]);
      }
      setLoading(false);
    };

    void loadTeam();
    return () => {
      active = false;
    };
  }, [demoMode, modeReady]);

  const subtitle = demoMode
    ? "Engineering · direct and dotted-line reports"
    : teamRows.map((row) => row.team_name).join(" · ") || "Direct reports";

  return (
    <PortalShell
      role="manager"
      title="My team"
      subtitle={subtitle}
      actions={<Button variant="outline">Org chart</Button>}
    >
      {loading ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            Loading direct reports…
          </CardContent>
        </Card>
      ) : team.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No direct reports assigned.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {team.map((e, i) => (
            <Card key={e.id} className="hover:shadow-md transition-shadow">
              <CardContent className="pt-6">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar className="h-12 w-12">
                      <AvatarFallback className="bg-primary/10 text-primary">
                        {e.name
                          .split(" ")
                          .map((s) => s[0])
                          .join("")}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{e.name}</div>
                      <div className="text-xs text-muted-foreground truncate">{e.jobTitle}</div>
                      {!demoMode && e.email && (
                        <div className="text-xs text-muted-foreground truncate">{e.email}</div>
                      )}
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="shrink-0">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </div>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {e.location && <Badge variant="secondary">{e.location}</Badge>}
                  {e.status && <Badge variant="outline">{e.status}</Badge>}
                  {!demoMode && e.teamName && <Badge variant="outline">{e.teamName}</Badge>}
                </div>
                {demoMode && (
                  <>
                    <div className="mt-4 space-y-2">
                      <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">Q3 Goal progress</span>
                        <span className="font-medium">{40 + i * 12}%</span>
                      </div>
                      <Progress value={40 + i * 12} />
                    </div>
                    <div className="mt-4 flex items-center gap-1 text-xs text-muted-foreground">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      <Star className="h-3 w-3" />
                      <span className="ml-1">Last review: Exceeds</span>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <Button variant="outline" size="sm">
                        <MessageSquare className="h-3 w-3 mr-1" /> 1:1
                      </Button>
                      <Button variant="outline" size="sm">
                        <Calendar className="h-3 w-3 mr-1" /> Schedule
                      </Button>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </PortalShell>
  );
}
