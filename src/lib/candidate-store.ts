import { getAppMode } from "@/lib/demo-mode";
import { supabase } from "@/lib/supabase";
import { getPrivateStorageUrl } from "@/lib/storage";

export type Application = {
  id: string;
  jobId: string;
  role: string;
  appliedAt: string;
  status: "Applied" | "Screening" | "Shortlisted" | "Interview Scheduled" | "Offer Extended" | "Hired" | "Rejected" | "Withdrawn";
  timeline: { stage: string; date: string; note?: string }[];
  personal: Record<string, string>;
  experience: Record<string, string>;
  interviewDate?: string;
  interviewType?: string;
  interviewLink?: string;
  resumeUrl?: string | null;
};

export type CandidateUser = { id: string; name: string; email: string; phone?: string };

type CandidateProfile = {
  name: string;
  phone: string | null;
  location: string | null;
  linkedin: string | null;
  portfolio: string | null;
  resume_url: string | null;
  title: string | null;
  summary: string | null;
  skills: string[];
};

function demoCandidate(): CandidateUser | null {
  try {
    return JSON.parse(localStorage.getItem("candidate_user") || "null") as CandidateUser | null;
  } catch {
    return null;
  }
}

async function ensureCandidateUser(authUser: {
  id: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
}): Promise<CandidateUser> {
  const { data: existing, error: existingError } = await supabase
    .from("candidate_users")
    .select("id,name,email,phone")
    .eq("auth_user_id", authUser.id)
    .maybeSingle();
  if (existingError) throw new Error(existingError.message);
  if (existing) return existing as CandidateUser;

  const name = typeof authUser.user_metadata?.name === "string"
    ? authUser.user_metadata.name
    : authUser.email?.split("@")[0] ?? "Candidate";
  const { data, error } = await supabase
    .from("candidate_users")
    .upsert({
      id: authUser.id,
      auth_user_id: authUser.id,
      name,
      email: authUser.email ?? "",
      phone: typeof authUser.user_metadata?.phone === "string" ? authUser.user_metadata.phone : null,
    }, { onConflict: "auth_user_id" })
    .select("id,name,email,phone")
    .single();
  if (error) throw new Error(error.message);
  return data as CandidateUser;
}

export async function getCandidateProfile(id: string): Promise<CandidateProfile> {
  const { data, error } = await supabase
    .from("candidate_users")
    .select("name,phone,location,linkedin,portfolio,resume_url,title,summary,skills")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);

  const { data: app, error: appError } = await supabase
    .from("candidate_applications")
    .select("personal,experience,resume_url")
    .eq("candidate_id", id)
    .order("applied_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (appError) throw new Error(appError.message);

  const personal = app?.personal ?? {};
  const experience = app?.experience ?? {};
  const rawSkills = data?.skills || experience.skills || "";
  const skills: string[] = Array.isArray(rawSkills)
    ? rawSkills
    : typeof rawSkills === "string" && rawSkills.trim()
      ? rawSkills.split(",").map((skill: string) => skill.trim()).filter(Boolean)
      : [];

  return {
    name: data?.name ?? "",
    phone: data?.phone ?? personal.phone ?? null,
    location: data?.location ?? personal.location ?? null,
    linkedin: data?.linkedin ?? personal.linkedin ?? null,
    portfolio: data?.portfolio ?? personal.portfolio ?? null,
    resume_url: await getPrivateStorageUrl("resumes", data?.resume_url ?? app?.resume_url),
    title: data?.title ?? experience.currentTitle ?? null,
    summary: data?.summary ?? null,
    skills,
  };
}

export async function updateCandidateProfile(
  id: string,
  fields: { name: string; phone: string; location: string; linkedin: string; portfolio: string; title: string; summary: string; skills: string },
  resumeFile?: File | null,
): Promise<{ name: string; resume_url: string | null }> {
  let resumePath: string | null = null;
  let resumeUrl: string | null = null;
  if (resumeFile) {
    const safeName = resumeFile.name.replace(/\s+/g, "_").replace(/[^a-zA-Z0-9._-]/g, "");
    resumePath = `${id}/${crypto.randomUUID()}_${safeName}`;
    const { error: uploadError } = await supabase.storage.from("resumes").upload(resumePath, resumeFile, { upsert: false });
    if (uploadError) throw new Error(`Resume upload failed: ${uploadError.message}`);
    resumeUrl = await getPrivateStorageUrl("resumes", resumePath);
  }

  const { error } = await supabase.from("candidate_users").update({
    ...fields,
    ...(resumePath ? { resume_url: resumePath } : {}),
  }).eq("id", id);
  if (error) throw new Error(error.message);
  return { name: fields.name, resume_url: resumeUrl };
}

export async function registerCandidate(
  name: string,
  email: string,
  password: string,
  phone?: string,
): Promise<CandidateUser> {
  if (getAppMode() === "demo") {
    const candidate = { id: `demo-candidate-${crypto.randomUUID()}`, name, email, phone };
    const { error } = await supabase.from("candidate_users").upsert({
      ...candidate, location: null, linkedin: null, portfolio: null, resume_url: null,
      title: null, summary: null, skills: [],
    });
    if (error) throw new Error(error.message);
    localStorage.setItem("candidate_user", JSON.stringify(candidate));
    return candidate;
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { name, phone: phone ?? "", account_type: "candidate" } },
  });
  if (error) throw new Error(error.message);
  if (!data.session || !data.user) {
    throw new Error("Check your email to confirm your account, then sign in to continue.");
  }
  return ensureCandidateUser(data.user);
}

export async function loginCandidate(email: string, password: string): Promise<CandidateUser> {
  if (getAppMode() === "demo") {
    const candidate = demoCandidate();
    if (!candidate || candidate.email.toLowerCase() !== email.toLowerCase()) {
      throw new Error("Create a fictional candidate account first in Demo Mode.");
    }
    return candidate;
  }

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) throw new Error("Invalid email or password.");
  return ensureCandidateUser(data.user);
}

export async function getCandidateUser(): Promise<CandidateUser | null> {
  if (getAppMode() === "demo") return demoCandidate();
  const { data, error } = await supabase.auth.getUser();
  if (error) {
    if (error.name === "AuthSessionMissingError") return null;
    throw new Error(error.message);
  }
  if (!data.user) return null;
  return ensureCandidateUser(data.user);
}

export async function logoutCandidate(): Promise<void> {
  if (getAppMode() === "demo") {
    localStorage.removeItem("candidate_user");
    return;
  }
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
}

export async function dbGetCandidateApplications(candidateId: string): Promise<Application[]> {
  const { data, error } = await supabase
    .from("candidate_applications")
    .select("*")
    .eq("candidate_id", candidateId)
    .order("applied_at", { ascending: false });
  if (error) throw new Error(error.message);
  return Promise.all((data ?? []).map(async (row: any) => ({
    id: row.id,
    jobId: row.job_id ?? "J-00",
    role: row.role,
    appliedAt: row.applied_at,
    status: row.status,
    timeline: row.timeline ?? [],
    personal: row.personal ?? {},
    experience: row.experience ?? {},
    interviewDate: row.interview_date,
    interviewType: row.interview_type,
    interviewLink: row.interview_link,
    resumeUrl: await getPrivateStorageUrl("resumes", row.resume_url),
  })));
}

export async function dbSaveApplication(candidateId: string, app: Application): Promise<void> {
  const storedResumePath = app.resumeUrl && !/^https?:\/\//i.test(app.resumeUrl) ? app.resumeUrl : null;
  const { error } = await supabase.from("candidate_applications").upsert({
    id: app.id,
    candidate_id: candidateId,
    job_id: app.jobId === "J-00" ? null : app.jobId,
    role: app.role,
    applied_at: app.appliedAt,
    status: app.status,
    timeline: app.timeline,
    personal: app.personal,
    experience: app.experience,
    interview_date: app.interviewDate ?? null,
    interview_type: app.interviewType ?? null,
    interview_link: app.interviewLink ?? null,
    resume_url: storedResumePath,
  }, { onConflict: "id" });
  if (error) throw new Error(error.message);
}
