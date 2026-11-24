import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Circle, ChevronDown, ChevronUp, UserCheck } from "lucide-react";
import { useRecruitment } from "./-RecruitmentContext";
import { dbGetOnboardingTasks, dbToggleOnboardingTask, type DBOnboardingTask } from "@/lib/supabase-hr";

export const ONBOARDING_TASKS = [
  "Send welcome email",
  "IT equipment provisioning",
  "System access & credentials",
  "HR documentation signed",
  "Payroll setup",
  "Team introduction scheduled",
  "First-day orientation",
];

export type OnboardingTaskState = Record<string, Record<string, boolean>>;

function rowsToState(rows: DBOnboardingTask[]): OnboardingTaskState {
  return rows.reduce<OnboardingTaskState>((acc, r) => {
    if (!acc[r.candidate_id]) acc[r.candidate_id] = {};
    acc[r.candidate_id][r.task] = r.done;
    return acc;
  }, {});
}

// kept for admin page compatibility — reads from DB asynchronously
export async function getOnboardingTasksAsync(): Promise<OnboardingTaskState> {
  const rows = await dbGetOnboardingTasks();
  return rowsToState(rows);
}

// synchronous fallback used by admin page (returns empty, admin fetches separately)
export function getOnboardingTasks(): OnboardingTaskState { return {}; }

type TaskState = OnboardingTaskState;

export function OnboardingTab() {
  const { applications, updateStage } = useRecruitment();
  const onboarding = applications.filter(
    (a) => a.stage === "Offer Extended" || a.stage === "Onboarding"
  );

  const [tasks, setTasks] = useState<TaskState>({});
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    dbGetOnboardingTasks().then(rows => setTasks(rowsToState(rows))).catch(console.error);
  }, []);

  const toggle = (appId: string, task: string) => {
    const done = !tasks[appId]?.[task];
    setTasks(prev => ({ ...prev, [appId]: { ...prev[appId], [task]: done } }));
    dbToggleOnboardingTask(appId, task, done).catch(console.error);
  };

  const completed = (appId: string) =>
    ONBOARDING_TASKS.filter((t) => tasks[appId]?.[t]).length;

  if (onboarding.length === 0) {
    return (
      <Card>
        <CardContent className="py-16 text-center text-sm text-muted-foreground">
          No candidates in onboarding yet. Move candidates to <strong>Offer Extended</strong> from the Pipeline tab.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {onboarding.map((a) => {
        const done = completed(a.id);
        const total = ONBOARDING_TASKS.length;
        const allDone = done === total;
        const isExpanded = expanded === a.id;

        return (
          <Card key={a.id} className="overflow-hidden">
            <CardHeader
              className="py-3 px-4 cursor-pointer select-none"
              onClick={() => setExpanded(isExpanded ? null : a.id)}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-8 w-8 rounded-full bg-fuchsia-100 dark:bg-fuchsia-900/30 grid place-items-center text-fuchsia-600 shrink-0">
                    <UserCheck className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <CardTitle className="text-sm font-semibold truncate">{a.name}</CardTitle>
                    <div className="text-xs text-muted-foreground">{a.role}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-xs text-muted-foreground hidden sm:block">
                    {done}/{total} tasks
                  </div>
                  <div className="w-24 h-1.5 rounded-full bg-muted overflow-hidden hidden sm:block">
                    <div
                      className="h-full rounded-full bg-fuchsia-500 transition-all"
                      style={{ width: `${(done / total) * 100}%` }}
                    />
                  </div>
                  {allDone ? (
                    <Badge className="text-xs bg-emerald-100 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400" variant="outline">
                      Complete
                    </Badge>
                  ) : (
                    <Badge className="text-xs bg-amber-100 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400" variant="outline">
                      In Progress
                    </Badge>
                  )}
                  {isExpanded ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
                </div>
              </div>
            </CardHeader>

            {isExpanded && (
              <CardContent className="pt-0 pb-4 px-4 space-y-2">
                <div className="grid gap-1.5">
                  {ONBOARDING_TASKS.map((task) => {
                    const checked = !!tasks[a.id]?.[task];
                    return (
                      <button
                        key={task}
                        onClick={() => toggle(a.id, task)}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm hover:bg-muted/50 transition-colors text-left w-full"
                      >
                        {checked ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                        ) : (
                          <Circle className="h-4 w-4 text-muted-foreground shrink-0" />
                        )}
                        <span className={checked ? "line-through text-muted-foreground" : ""}>{task}</span>
                      </button>
                    );
                  })}
                </div>
                {allDone && a.stage !== "Onboarding" && (
                  <div className="pt-2 flex justify-end">
                    <Button
                      size="sm"
                      className="bg-emerald-600 hover:bg-emerald-700 gap-1.5"
                      onClick={() => updateStage(a.id, "Onboarding")}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark Onboarded
                    </Button>
                  </div>
                )}
              </CardContent>
            )}
          </Card>
        );
      })}
    </div>
  );
}
