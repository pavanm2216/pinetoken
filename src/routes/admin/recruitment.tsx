import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Briefcase, Users, CheckSquare, Search, Clock,
  CheckCircle2, Circle, XCircle, UserCheck, ChevronRight, Star, ArrowRight,
} from "lucide-react";
import { type ScheduledInterview } from "@/routes/hr/recruitment/-ScheduleTab";
import { ONBOARDING_TASKS } from "@/routes/hr/recruitment/-OnboardingTab";
import {
  dbGetCandidates, dbGetStageActivity, dbGetOnboardingTasks, dbGetInterviews,
  type DBCandidate, type DBStageActivity, type DBOnboardingTask, type DBInterview,
} from "@/lib/supabase-hr";
import { supabase } from "@/lib/supabase";


export const Route = createFileRoute("/admin/recruitment")({ component: AdminRecruitment });

// ── constants ────────────────────────────────────────────────────────────────

const PIPELINE = [
  "Applied",
  "Screening",
  "Shortlisted",
  "Interview Scheduled",
  "Offer Extended",
  "Hired",
  "Onboarding",
];

const stageColor: Record<string, string> = {
  Applied:               "bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400",
  Screening:             "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-400",
  Shortlisted:           "bg-violet-100 text-violet-700 dark:bg-violet-900/20 dark:text-violet-400",
  "Interview Scheduled": "bg-amber-100 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400",
  "Offer Extended":      "bg-orange-100 text-orange-700 dark:bg-orange-900/20 dark:text-orange-400",
  Hired:                 "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400",
  Onboarding:            "bg-teal-100 text-teal-700 dark:bg-teal-900/20 dark:text-teal-400",
  Rejected:              "bg-rose-100 text-rose-700 dark:bg-rose-900/20 dark:text-rose-400",
  Withdrawn:             "bg-gray-100 text-gray-500 dark:bg-gray-900/20 dark:text-gray-400",
};

const ALL_FILTER_STAGES = ["All", ...PIPELINE, "Rejected", "Withdrawn"];

// ── helpers ──────────────────────────────────────────────────────────────────

type HRApplication = { id: string; name: string; role: string; stage: string; source: string; rating: number; applied: string; };
type StageActivity = { candidateId: string; candidateName: string; fromStage: string; toStage: string; movedBy: string; movedByEmail: string; movedAt: string; };

function dbToHR(rows: DBCandidate[]): HRApplication[] {
  return rows.map(r => ({ id: r.id, name: r.name, role: r.role, stage: r.stage, source: r.source, rating: r.rating, applied: r.applied }));
}

function dbActivityToLocal(rows: DBStageActivity[]): StageActivity[] {
  return rows.map(r => ({
    candidateId: r.candidate_id,
    candidateName: r.candidate_name,
    fromStage: r.from_stage,
    toStage: r.to_stage,
    movedBy: r.moved_by,
    movedByEmail: r.moved_by_email,
    movedAt: r.moved_at ?? "",
  }));
}

function dbToInterview(r: DBInterview): ScheduledInterview {
  return {
    id: r.id,
    candidateId: r.candidate_id,
    candidate: r.candidate,
    role: r.role,
    date: r.date,
    time: r.time,
    interviewer: r.interviewer,
    type: r.type,
    status: r.status as ScheduledInterview["status"],
  };
}

function dbTasksToMap(rows: DBOnboardingTask[]): Record<string, Record<string, boolean>> {
  return rows.reduce<Record<string, Record<string, boolean>>>((acc, r) => {
    if (!acc[r.candidate_id]) acc[r.candidate_id] = {};
    acc[r.candidate_id][r.task] = r.done;
    return acc;
  }, {});
}

function stageIndex(stage: string) {
  const idx = PIPELINE.indexOf(stage);
  return idx === -1 ? -1 : idx;
}

// ── mini stage stepper ───────────────────────────────────────────────────────

function StageStepper({ stage }: { stage: string }) {
  const isRejected = stage === "Rejected" || stage === "Withdrawn";
  const currentIdx = stageIndex(stage);

  return (
    <div className="flex items-center gap-0.5 flex-wrap">
      {PIPELINE.map((s, i) => {
        const done = !isRejected && i < currentIdx;
        const active = !isRejected && i === currentIdx;
        return (
          <div key={s} className="flex items-center gap-0.5">
            <div className={`h-1.5 w-6 rounded-full transition-all ${
              done    ? "bg-emerald-500" :
              active  ? "bg-fuchsia-500" :
                        "bg-muted"
            }`} />
            {i < PIPELINE.length - 1 && <div className="h-px w-1 bg-muted" />}
          </div>
        );
      })}
      {isRejected && <div className="h-1.5 w-6 rounded-full bg-rose-400" />}
    </div>
  );
}

// ── candidate journey dialog ─────────────────────────────────────────────────

function JourneyDialog({
  candidate,
  interviews,
  activity,
  onboardingTasks,
  onClose,
}: {
  candidate: HRApplication;
  interviews: ScheduledInterview[];
  activity: StageActivity[];
  onboardingTasks: Record<string, Record<string, boolean>>;
  onClose: () => void;
}) {
  const candidateActivity = activity.filter(a => a.candidateId === candidate.id);
  const candidateInterviews = interviews.filter(i => i.candidateId === candidate.id);
  const isRejected = candidate.stage === "Rejected" || candidate.stage === "Withdrawn";
  const currentIdx = stageIndex(candidate.stage);
  const tasksDone = ONBOARDING_TASKS.filter(t => onboardingTasks[candidate.id]?.[t]).length;
  const totalTasks = ONBOARDING_TASKS.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div
        className="bg-background rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* header */}
        <div className="flex items-center gap-4 px-6 py-4 border-b">
          <Avatar className="h-12 w-12 shrink-0">
            <AvatarFallback className="text-base font-bold">
              {candidate.name.split(" ").map(x => x[0]).join("")}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="font-bold text-base truncate">{candidate.name}</div>
            <div className="text-sm text-muted-foreground">{candidate.role} · {candidate.source}</div>
            <div className="flex items-center gap-2 mt-1">
              <Badge className={`text-xs ${stageColor[candidate.stage] ?? ""}`} variant="outline">
                {candidate.stage}
              </Badge>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {candidate.rating}
              </div>
            </div>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-sm shrink-0">Close</button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">

          {/* ── full pipeline journey ── */}
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Hiring Journey</div>
            <div className="space-y-0">
              {PIPELINE.map((s, i) => {
                const done    = !isRejected && i < currentIdx;
                const active  = !isRejected && i === currentIdx;
                const pending = isRejected || i > currentIdx;

                // who moved the candidate INTO this stage
                const activityEntry = candidateActivity.find(a => a.toStage === s);

                // find interview for this stage
                const stageInterview = s === "Interview Scheduled"
                  ? candidateInterviews[0]
                  : null;

                return (
                  <div key={s} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className={`h-7 w-7 rounded-full flex items-center justify-center shrink-0 border-2 transition-all ${
                        done   ? "bg-emerald-500 border-emerald-500 text-white" :
                        active ? "bg-fuchsia-600 border-fuchsia-600 text-white" :
                                 "bg-background border-muted text-muted-foreground"
                      }`}>
                        {done
                          ? <CheckCircle2 className="h-4 w-4" />
                          : active
                          ? <div className="h-2 w-2 rounded-full bg-white" />
                          : <Circle className="h-3.5 w-3.5" />
                        }
                      </div>
                      {i < PIPELINE.length - 1 && (
                        <div className={`w-0.5 flex-1 my-1 min-h-[20px] ${done ? "bg-emerald-300" : "bg-muted"}`} />
                      )}
                    </div>
                    <div className={`pb-4 flex-1 min-w-0 ${pending && !active ? "opacity-40" : ""}`}>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-sm font-semibold ${active ? "text-fuchsia-600 dark:text-fuchsia-400" : ""}`}>{s}</span>
                        {active && <Badge className="text-[10px] bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-900/30 dark:text-fuchsia-400" variant="outline">Current</Badge>}
                      </div>

                      {/* who moved to this stage + when */}
                      {(done || active) && activityEntry && (
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <Avatar className="h-4 w-4 shrink-0">
                            <AvatarFallback className="text-[8px]">
                              {activityEntry.movedBy.split(" ").map(x => x[0]).join("")}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-xs text-muted-foreground">
                            <span className="font-medium text-foreground">{activityEntry.movedBy}</span>
                            {" · "}
                            {new Date(activityEntry.movedAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                      )}
                      {(done || active) && !activityEntry && s === "Applied" && (
                        <div className="text-xs text-muted-foreground mt-0.5">Applied on {candidate.applied}</div>
                      )}

                      {/* interview details inline */}
                      {stageInterview && (done || active) && (
                        <div className="mt-1.5 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 px-3 py-2 text-xs space-y-0.5">
                          <div className="flex items-center gap-1.5 text-amber-700 dark:text-amber-400 font-medium">
                            <Clock className="h-3 w-3" />
                            {stageInterview.date} at {stageInterview.time}
                          </div>
                          <div className="text-muted-foreground">
                            {stageInterview.type} · Interviewer: {stageInterview.interviewer}
                          </div>
                          <Badge variant="outline" className="text-[10px]">{stageInterview.status}</Badge>
                        </div>
                      )}

                      {/* onboarding progress inline */}
                      {s === "Onboarding" && (done || active) && (
                        <div className="mt-1.5 rounded-lg bg-teal-50 dark:bg-teal-900/20 border border-teal-200 dark:border-teal-800 px-3 py-2 text-xs space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-teal-700 dark:text-teal-400 font-medium">Onboarding Checklist</span>
                            <span className="text-muted-foreground">{tasksDone}/{totalTasks} tasks</span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden">
                            <div
                              className="h-full rounded-full bg-teal-500 transition-all"
                              style={{ width: `${(tasksDone / totalTasks) * 100}%` }}
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 pt-0.5">
                            {ONBOARDING_TASKS.map(task => {
                              const checked = !!onboardingTasks[candidate.id]?.[task];
                              return (
                                <div key={task} className={`flex items-center gap-1 ${checked ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"}`}>
                                  {checked
                                    ? <CheckCircle2 className="h-3 w-3 shrink-0" />
                                    : <Circle className="h-3 w-3 shrink-0" />
                                  }
                                  <span className={checked ? "line-through" : ""}>{task}</span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* rejected / withdrawn terminal */}
              {isRejected && (
                <div className="flex gap-3">
                  <div className="h-7 w-7 rounded-full flex items-center justify-center shrink-0 bg-rose-100 border-2 border-rose-400 text-rose-600">
                    <XCircle className="h-4 w-4" />
                  </div>
                  <div className="pb-2">
                    <span className="text-sm font-semibold text-rose-600">{candidate.stage}</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ── stage activity log ── */}
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Stage Activity</div>
            {candidateActivity.length === 0 ? (
              <div className="text-sm text-muted-foreground text-center py-4 rounded-lg border border-dashed">
                No activity recorded yet. Stage changes made by HR will appear here.
              </div>
            ) : (
              <div className="space-y-2">
                {candidateActivity.map((a, i) => (
                  <div key={i} className="flex items-start gap-3 rounded-lg border px-3 py-2.5">
                    <Avatar className="h-7 w-7 shrink-0 mt-0.5">
                      <AvatarFallback className="text-[10px]">
                        {a.movedBy.split(" ").map(x => x[0]).join("")}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm font-medium">{a.movedBy}</span>
                        <span className="text-xs text-muted-foreground">moved</span>
                        <Badge className={`text-[10px] ${stageColor[a.fromStage] ?? ""}`} variant="outline">{a.fromStage}</Badge>
                        <ArrowRight className="h-3 w-3 text-muted-foreground shrink-0" />
                        <Badge className={`text-[10px] ${stageColor[a.toStage] ?? ""}`} variant="outline">{a.toStage}</Badge>
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {a.movedByEmail} · {new Date(a.movedAt).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ── all interviews for this candidate ── */}
          {candidateInterviews.length > 0 && (
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">All Interviews</div>
              <div className="space-y-2">
                {candidateInterviews.map(iv => (
                  <div key={iv.id} className="flex items-center gap-3 rounded-lg border px-3 py-2.5">
                    <div className="h-8 w-8 rounded-lg bg-amber-100 dark:bg-amber-900/30 grid place-items-center text-amber-600 shrink-0">
                      <Clock className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium">{iv.type} Interview</div>
                      <div className="text-xs text-muted-foreground">{iv.date} {iv.time && `at ${iv.time}`} · {iv.interviewer}</div>
                    </div>
                    <Badge variant={iv.status === "Scheduled" ? "default" : iv.status === "Completed" ? "secondary" : "destructive"} className="text-xs shrink-0">
                      {iv.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── main component ───────────────────────────────────────────────────────────

function AdminRecruitment() {
  const [candidates, setCandidates] = useState<HRApplication[]>([]);
  const [interviews, setInterviews] = useState<ScheduledInterview[]>([]);
  const [activity, setActivity] = useState<StageActivity[]>([]);
  const [onboardingTasks, setOnboardingTasks] = useState<Record<string, Record<string, boolean>>>({});
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("All");
  const [selected, setSelected] = useState<HRApplication | null>(null);

  useEffect(() => {
    // clear stale localStorage interview seed
    localStorage.removeItem("hr_interviews");

    // initial load from Supabase
    Promise.all([
      dbGetCandidates(),
      dbGetStageActivity(),
      dbGetOnboardingTasks(),
    ]).then(([rows, actRows, taskRows]) => {
      setCandidates(dbToHR(rows));
      setActivity(dbActivityToLocal(actRows));
      setOnboardingTasks(dbTasksToMap(taskRows));
    }).catch(console.error);

    dbGetInterviews().then(rows => setInterviews(rows.map(dbToInterview))).catch(console.error);

    const channel = supabase
      .channel("admin_recruitment_rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "recruitment_candidates" }, () => {
        dbGetCandidates().then(rows => setCandidates(dbToHR(rows))).catch(console.error);
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "recruitment_stage_activity" }, () => {
        dbGetStageActivity().then(rows => setActivity(dbActivityToLocal(rows))).catch(console.error);
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "recruitment_onboarding_tasks" }, () => {
        dbGetOnboardingTasks().then(rows => setOnboardingTasks(dbTasksToMap(rows))).catch(console.error);
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "recruitment_interviews" }, () => {
        dbGetInterviews().then(rows => setInterviews(rows.map(dbToInterview))).catch(console.error);
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  const filtered = candidates.filter(c => {
    const matchStage = stageFilter === "All" || c.stage === stageFilter;
    const matchSearch =
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.role.toLowerCase().includes(search.toLowerCase());
    return matchStage && matchSearch;
  });

  const stats = {
    total:      candidates.length,
    inPipeline: candidates.filter(c => !["Hired", "Rejected", "Withdrawn"].includes(c.stage)).length,
    hired:      candidates.filter(c => c.stage === "Hired").length,
    onboarding: candidates.filter(c => c.stage === "Onboarding").length,
    interviews: interviews.filter(i => i.status === "Scheduled").length,
  };

  return (
    <PortalShell
      role="admin"
      title="Recruitment"
      subtitle="Full hiring-to-onboarding journey · live view"
    >
      {/* stat cards */}
      <div className="grid gap-3 grid-cols-2 md:grid-cols-5">
        <StatCard label="Total Candidates" value={String(stats.total)} icon={Users} color="bg-violet-100 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400" />
        <StatCard label="In Pipeline" value={String(stats.inPipeline)} icon={Briefcase} color="bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400" />
        <StatCard label="Interviews" value={String(stats.interviews)} icon={Clock} color="bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400" />
        <StatCard label="Hired" value={String(stats.hired)} tone="up" icon={CheckSquare} color="bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400" />
        <StatCard label="Onboarding" value={String(stats.onboarding)} icon={UserCheck} color="bg-teal-100 text-teal-600 dark:bg-teal-900/30 dark:text-teal-400" />
      </div>

      <Tabs defaultValue="candidates">
        <TabsList>
          <TabsTrigger value="candidates">All Candidates</TabsTrigger>
          <TabsTrigger value="interviews">Interviews</TabsTrigger>
          <TabsTrigger value="activity">Activity Log</TabsTrigger>
          <TabsTrigger value="funnel">Stage Funnel</TabsTrigger>
        </TabsList>

        {/* ── candidates table ── */}
        <TabsContent value="candidates">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
                <CardTitle className="text-sm font-semibold">
                  Candidates <span className="text-muted-foreground font-normal">({filtered.length})</span>
                </CardTitle>
                <div className="flex gap-2 flex-wrap">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <Input placeholder="Search…" className="pl-8 h-8 w-44 text-sm" value={search} onChange={e => setSearch(e.target.value)} />
                  </div>
                  <Select value={stageFilter} onValueChange={setStageFilter}>
                    <SelectTrigger className="h-8 w-48 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {ALL_FILTER_STAGES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/30">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Candidate</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Role</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Stage</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Journey</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Rating</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Applied</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(c => (
                    <tr
                      key={c.id}
                      className="border-b last:border-0 hover:bg-muted/20 transition-colors cursor-pointer"
                      onClick={() => setSelected(c)}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Avatar className="h-7 w-7 shrink-0">
                            <AvatarFallback className="text-xs">{c.name.split(" ").map(x => x[0]).join("")}</AvatarFallback>
                          </Avatar>
                          <span className="font-medium">{c.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{c.role}</td>
                      <td className="px-4 py-3">
                        <Badge className={`text-xs ${stageColor[c.stage] ?? ""}`} variant="outline">{c.stage}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <StageStepper stage={c.stage} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                          <span className="text-xs font-medium">{c.rating}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{c.applied}</td>
                      <td className="px-4 py-3">
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-12 text-center text-sm text-muted-foreground">
                        No candidates found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── interviews ── */}
        <TabsContent value="interviews">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-semibold">
                Scheduled Interviews <span className="text-muted-foreground font-normal">({interviews.length})</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/30">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Candidate</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Role</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Date</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Time</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Interviewer</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Type</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {interviews.map(i => (
                    <tr key={i.id} className="border-b last:border-0 hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3 font-medium">{i.candidate}</td>
                      <td className="px-4 py-3 text-muted-foreground">{i.role}</td>
                      <td className="px-4 py-3">{i.date}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1"><Clock className="h-3 w-3 text-muted-foreground" />{i.time}</div>
                      </td>
                      <td className="px-4 py-3">{i.interviewer}</td>
                      <td className="px-4 py-3"><Badge variant="outline">{i.type}</Badge></td>
                      <td className="px-4 py-3">
                        <Badge variant={i.status === "Scheduled" ? "default" : i.status === "Completed" ? "secondary" : "destructive"}>
                          {i.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                  {interviews.length === 0 && (
                    <tr><td colSpan={7} className="px-4 py-12 text-center text-sm text-muted-foreground">No interviews yet.</td></tr>
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── activity log ── */}
        <TabsContent value="activity">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-semibold">
                Stage Activity Log <span className="text-muted-foreground font-normal">({activity.length})</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              {activity.length === 0 ? (
                <div className="py-12 text-center text-sm text-muted-foreground">
                  No stage changes recorded yet. Changes made by HR will appear here.
                </div>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/30">
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Candidate</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">From</th>
                      <th className="px-2 py-3" />
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">To</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Moved By</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">When</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activity.map((a, i) => (
                      <tr key={i} className="border-b last:border-0 hover:bg-muted/20 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Avatar className="h-6 w-6 shrink-0">
                              <AvatarFallback className="text-[10px]">
                                {a.candidateName.split(" ").map(x => x[0]).join("")}
                              </AvatarFallback>
                            </Avatar>
                            <span className="font-medium">{a.candidateName}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <Badge className={`text-xs ${stageColor[a.fromStage] ?? ""}`} variant="outline">{a.fromStage}</Badge>
                        </td>
                        <td className="px-2 py-3">
                          <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                        </td>
                        <td className="px-4 py-3">
                          <Badge className={`text-xs ${stageColor[a.toStage] ?? ""}`} variant="outline">{a.toStage}</Badge>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Avatar className="h-6 w-6 shrink-0">
                              <AvatarFallback className="text-[10px]">
                                {a.movedBy.split(" ").map(x => x[0]).join("")}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="font-medium text-xs">{a.movedBy}</div>
                              <div className="text-[10px] text-muted-foreground">{a.movedByEmail}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {new Date(a.movedAt).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── funnel ── */}
        <TabsContent value="funnel">
          <Card>
            <CardHeader><CardTitle className="text-sm font-semibold">Pipeline Funnel</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {ALL_FILTER_STAGES.filter(s => s !== "All").map(stage => {
                const count = candidates.filter(c => c.stage === stage).length;
                const pct = candidates.length ? Math.round((count / candidates.length) * 100) : 0;
                const barColor = stageColor[stage]?.split(" ")[0] ?? "bg-primary";
                return (
                  <div key={stage} className="flex items-center gap-3">
                    <div className="w-40 text-sm text-muted-foreground shrink-0">{stage}</div>
                    <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                      <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${pct}%` }} />
                    </div>
                    <div className="w-20 text-right text-sm font-medium shrink-0">
                      {count} <span className="text-muted-foreground text-xs">({pct}%)</span>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* journey dialog */}
      {selected && (
        <JourneyDialog
          candidate={selected}
          interviews={interviews}
          activity={activity}
          onboardingTasks={onboardingTasks}
          onClose={() => setSelected(null)}
        />
      )}
    </PortalShell>
  );
}
