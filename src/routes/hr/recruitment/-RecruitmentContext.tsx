import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { type Application, type Job } from "./-data";
import { useAuth } from "@/lib/auth";
import {
  dbGetCandidates, dbUpsertCandidate, dbUpdateCandidateStage,
  dbLogStageActivity, dbGetJobs, dbUpsertJob,
  type DBCandidate,
} from "@/lib/supabase-hr";
import { supabase } from "@/lib/supabase";
import { sendEmail, buildStageEmail } from "@/lib/mailjet";
import { toast } from "sonner";

interface RecruitmentContextType {
  applications: Application[];
  jobs: Job[];
  updateStage: (id: string, stage: string) => Promise<void>;
  addJob: (job: Job) => Promise<void>;
  updateJob: (job: Job) => Promise<void>;
  deleteJob: (id: string) => Promise<void>;
  addApplication: (app: Application) => Promise<void>;
}

const RecruitmentContext = createContext<RecruitmentContextType | null>(null);

function dbToApp(d: DBCandidate): Application {
  return { id: d.id, name: d.name, role: d.role, stage: d.stage, source: d.source, rating: d.rating, applied: d.applied, personal: d.personal, experience: d.experience } as any;
}

export function RecruitmentProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [applications, setApplications] = useState<Application[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);

  // ── initial load ────────────────────────────────────────────────────────────
  useEffect(() => {
    dbGetCandidates().then(rows => {
      setApplications(rows.map(dbToApp));
    }).catch(console.error);

    dbGetJobs().then(rows => {
      setJobs(rows.map(r => ({ ...r, desc: r.description ?? "" })) as unknown as Job[]);
    }).catch(console.error);
  }, []);

  // ── realtime subscription ───────────────────────────────────────────────────
  useEffect(() => {
    const channel = supabase
      .channel("recruitment_realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "recruitment_candidates" }, payload => {
        if (payload.eventType === "INSERT" || payload.eventType === "UPDATE") {
          const updated = dbToApp(payload.new as DBCandidate);
          setApplications(prev => {
            const exists = prev.find(a => a.id === updated.id);
            return exists ? prev.map(a => a.id === updated.id ? updated : a) : [updated, ...prev];
          });
        }
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  // ── actions ─────────────────────────────────────────────────────────────────
  const updateStage = async (id: string, stage: string) => {
    const app = applications.find(a => a.id === id);
    if (!app || app.stage === stage) return;

    // optimistic update
    setApplications(prev => prev.map(a => a.id === id ? { ...a, stage } : a));

    await dbUpdateCandidateStage(id, stage);

    // send stage-change email
    const candidateEmailForStage = (app as any).personal?.email;
    if (candidateEmailForStage) {
      const tpl = buildStageEmail(app.name, app.role, stage);
      if (tpl) {
        sendEmail({ to: { email: candidateEmailForStage, name: app.name }, ...tpl })
          .then(() => toast.success(`Email sent to ${app.name}`))
          .catch(() => toast.error("Email could not be sent"));
      }
    }

    // sync to candidate_applications by matching job_id + candidate email
    const candidateEmail = (app as any).personal?.email;
    if (candidateEmail && app.role) {
      // find the candidate_users id by email
      const { data: candUser } = await supabase
        .from("candidate_users")
        .select("id")
        .eq("email", candidateEmail)
        .maybeSingle();
      if (candUser?.id) {
        await supabase
          .from("candidate_applications")
          .update({ status: stage })
          .eq("candidate_id", candUser.id)
          .eq("role", app.role);
      }
    }

    if (user) {
      await dbLogStageActivity({
        candidate_id: id,
        candidate_name: app.name,
        from_stage: app.stage,
        to_stage: stage,
        moved_by: user.name,
        moved_by_email: user.email,
      });
    }
  };

  const addJob = async (job: Job) => {
    setJobs(prev => [job, ...prev]);
    await dbUpsertJob({
      id: job.id, role: job.role, dept: job.dept, loc: job.loc,
      type: job.type, apps: job.apps, status: job.status,
      posted: job.posted, salary: job.salary, description: job.desc, manager: job.manager,
      experience: (job as any).experience,
    });
  };

  const updateJob = async (job: Job) => {
    setJobs(prev => prev.map(j => j.id === job.id ? job : j));
    await dbUpsertJob({
      id: job.id, role: job.role, dept: job.dept, loc: job.loc,
      type: job.type, apps: job.apps, status: job.status,
      posted: job.posted, salary: job.salary, description: job.desc, manager: job.manager,
      experience: (job as any).experience,
    });
  };

  const deleteJob = async (id: string) => {
    setJobs(prev => prev.filter(j => j.id !== id));
    await supabase.from("recruitment_jobs").delete().eq("id", id);
  };

  const addApplication = async (app: Application) => {
    setApplications(prev => [app, ...prev]);
    await dbUpsertCandidate({
      id: app.id, name: app.name, role: app.role, stage: app.stage,
      source: app.source, rating: app.rating, applied: app.applied,
    });
  };

  return (
    <RecruitmentContext.Provider value={{ applications, jobs, updateStage, addJob, updateJob, deleteJob, addApplication }}>
      {children}
    </RecruitmentContext.Provider>
  );
}

export function useRecruitment() {
  const ctx = useContext(RecruitmentContext);
  if (!ctx) throw new Error("useRecruitment must be used inside RecruitmentProvider");
  return ctx;
}
