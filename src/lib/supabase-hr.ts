import { supabase, supabaseAdmin } from "@/lib/supabase";

// ── Types ─────────────────────────────────────────────────────────────────────

export type DBCandidate = {
  id: string;
  name: string;
  role: string;
  stage: string;
  source: string;
  rating: number;
  applied: string;
  job_id?: string | null;
  personal?: Record<string, string>;
  experience?: Record<string, string>;
  resume_url?: string | null;
};

export type DBStageActivity = {
  id?: string;
  candidate_id: string;
  candidate_name: string;
  from_stage: string;
  to_stage: string;
  moved_by: string;
  moved_by_email: string;
  moved_at?: string;
};

export type DBJob = {
  id: string;
  role: string;
  title?: string;  // alias — some callers use title, DB stores as role
  dept?: string;
  loc?: string;
  location?: string;
  type?: string;
  apps?: number;
  positions?: number;
  status?: string;
  posted?: string;
  last_date?: string;
  salary?: string;
  description?: string;
  manager?: string;
  experience?: string;
};

// ── Candidates ────────────────────────────────────────────────────────────────

export async function dbGetCandidates(): Promise<DBCandidate[]> {
  const { data, error } = await supabase
    .from("recruitment_candidates")
    .select("*")
    .order("applied", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function dbUpsertCandidate(candidate: DBCandidate): Promise<void> {
  const { error } = await supabaseAdmin
    .from("recruitment_candidates")
    .upsert(candidate, { onConflict: "id" });
  if (error) throw error;
}

export async function dbUpdateCandidateStage(id: string, stage: string): Promise<void> {
  const { error } = await supabase
    .from("recruitment_candidates")
    .update({ stage })
    .eq("id", id);
  if (error) throw error;
}

// ── Stage Activity ────────────────────────────────────────────────────────────

export async function dbGetStageActivity(candidateId?: string): Promise<DBStageActivity[]> {
  let query = supabase
    .from("recruitment_stage_activity")
    .select("*")
    .order("moved_at", { ascending: false })
    .limit(200);
  if (candidateId) query = query.eq("candidate_id", candidateId);
  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function dbLogStageActivity(entry: Omit<DBStageActivity, "id">): Promise<void> {
  // Prevent duplicate log if same transition was already logged in the last 60 seconds
  const { data: recent } = await supabase
    .from("recruitment_stage_activity")
    .select("id")
    .eq("candidate_id", entry.candidate_id)
    .eq("from_stage", entry.from_stage)
    .eq("to_stage", entry.to_stage)
    .gte("moved_at", new Date(Date.now() - 60_000).toISOString())
    .maybeSingle();
  if (recent) return;
  const { error } = await supabase
    .from("recruitment_stage_activity")
    .insert(entry);
  if (error) throw error;
}

// ── Jobs ──────────────────────────────────────────────────────────────────────

export async function dbGetJobs(): Promise<DBJob[]> {
  const { data, error } = await supabase
    .from("recruitment_jobs")
    .select("*")
    .order("posted", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function dbUpsertJob(job: DBJob): Promise<void> {
  const { error } = await supabase
    .from("recruitment_jobs")
    .upsert({ ...job, positions: job.positions ?? 1 }, { onConflict: "id" });
  if (error) throw error;
}

// ── Interviews ───────────────────────────────────────────────────────────────

export type DBInterview = {
  id: string;
  candidate_id: string;
  candidate: string;
  role: string;
  date: string;
  time: string;
  interviewer: string;
  type: string;
  status: string;
};

export async function dbGetInterviews(): Promise<DBInterview[]> {
  const { data, error } = await supabase
    .from("recruitment_interviews")
    .select("*")
    .order("date", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function dbUpsertInterview(interview: DBInterview): Promise<void> {
  const { error } = await supabase
    .from("recruitment_interviews")
    .upsert(interview, { onConflict: "id" });
  if (error) throw error;
}

export async function dbUpdateInterviewStatus(id: string, status: string): Promise<void> {
  const { error } = await supabase
    .from("recruitment_interviews")
    .update({ status })
    .eq("id", id);
  if (error) throw error;
}

// ── Onboarding Tasks ──────────────────────────────────────────────────────────

export type DBOnboardingTask = {
  candidate_id: string;
  task: string;
  done: boolean;
};

export async function dbGetOnboardingTasks(candidateId?: string): Promise<DBOnboardingTask[]> {
  let query = supabase.from("recruitment_onboarding_tasks").select("candidate_id, task, done");
  if (candidateId) query = query.eq("candidate_id", candidateId);
  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function dbToggleOnboardingTask(candidateId: string, task: string, done: boolean): Promise<void> {
  const { error } = await supabase
    .from("recruitment_onboarding_tasks")
    .upsert({ candidate_id: candidateId, task, done }, { onConflict: "candidate_id,task" });
  if (error) throw error;
}
