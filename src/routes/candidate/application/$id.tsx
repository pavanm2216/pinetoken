import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  ChevronLeft,
  CheckCircle2,
  Circle,
  Clock,
  MapPin,
  CalendarDays,
  Video,
  XCircle,
  FileText,
  ExternalLink,
  LogOut,
  User,
  Phone,
  Briefcase,
  Globe,
  AlertCircle,
  Building2,
  type LucideIcon,
} from "lucide-react";
import {
  getCandidateUser,
  dbGetCandidateApplications,
  dbSaveApplication,
  logoutCandidate,
  type Application,
  type CandidateUser,
} from "@/lib/candidate-store";
import { dbGetJobs, type DBJob } from "@/lib/supabase-hr";
import { BrandLogo } from "@/components/brand-logo";

export const Route = createFileRoute("/candidate/application/$id")({
  component: ApplicationDetail,
});

const STAGES = [
  "Applied",
  "Screening",
  "Shortlisted",
  "Interview Scheduled",
  "Offer Extended",
  "Hired",
];

const statusStyle: Record<string, { bg: string; text: string; dot: string }> = {
  Applied: { bg: "bg-blue-50", text: "text-blue-700", dot: "bg-blue-400" },
  Screening: { bg: "bg-yellow-50", text: "text-yellow-700", dot: "bg-yellow-400" },
  Shortlisted: { bg: "bg-purple-50", text: "text-purple-700", dot: "bg-purple-400" },
  "Interview Scheduled": { bg: "bg-indigo-50", text: "text-indigo-700", dot: "bg-indigo-400" },
  "Offer Extended": { bg: "bg-orange-50", text: "text-orange-700", dot: "bg-orange-400" },
  Hired: { bg: "bg-green-50", text: "text-green-700", dot: "bg-green-500" },
  Rejected: { bg: "bg-red-50", text: "text-red-600", dot: "bg-red-400" },
  Withdrawn: { bg: "bg-gray-100", text: "text-gray-500", dot: "bg-gray-400" },
};

function StatusBadge({ status }: { status: string }) {
  const s = statusStyle[status] ?? { bg: "bg-gray-100", text: "text-gray-500", dot: "bg-gray-400" };
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${s.bg} ${s.text}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {status}
    </span>
  );
}

function Card({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: LucideIcon;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
      <div className="flex items-center gap-2 px-5 py-3 border-b border-gray-100">
        <Icon className="h-4 w-4 text-[#1686D9]" />
        <h3 className="text-sm font-semibold text-[#123B60]">{title}</h3>
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

function InfoGrid({ rows }: { rows: { label: string; value?: string | null }[] }) {
  const visible = rows.filter((r) => r.value);
  if (!visible.length) return <p className="text-xs text-gray-400">No information available.</p>;
  return (
    <div className="grid grid-cols-1 gap-3">
      {visible.map((r) => (
        <div key={r.label} className="flex justify-between items-start gap-4 text-sm">
          <span className="text-gray-400 shrink-0">{r.label}</span>
          <span className="font-medium text-[#123B60] text-right break-words max-w-[60%]">
            {r.value}
          </span>
        </div>
      ))}
    </div>
  );
}

function ApplicationDetail() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const [app, setApp] = useState<Application | null>(null);
  const [user, setUser] = useState<CandidateUser | null>(null);
  const [job, setJob] = useState<DBJob | null>(null);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void getCandidateUser()
      .then(async (candidate) => {
        if (!active) return;
        if (!candidate) {
          navigate({ to: "/candidate/login" });
          return;
        }
        setUser(candidate);
        const applications = await dbGetCandidateApplications(candidate.id);
        if (!active) return;
        const found = applications.find((application) => application.id === id);
        if (!found) {
          navigate({ to: "/candidate/dashboard" });
          return;
        }
        setApp(found);
        const jobs = await dbGetJobs();
        if (active) setJob(jobs.find((item) => item.id === found.jobId) ?? null);
      })
      .catch((error) => {
        if (active) {
          console.error(error);
          navigate({ to: "/candidate/dashboard" });
        }
      });
    return () => {
      active = false;
    };
  }, [id, navigate]);

  const updateApp = async (updated: Application): Promise<boolean> => {
    if (!user) return false;
    try {
      await dbSaveApplication(user.id, updated);
      setApp(updated);
      return true;
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "Unable to update this application.");
      return false;
    }
  };

  const handleWithdraw = async () => {
    if (!app) return;
    const saved = await updateApp({
      ...app,
      status: "Withdrawn",
      timeline: [
        ...app.timeline,
        {
          stage: "Withdrawn",
          date: new Date().toISOString(),
          note: "You withdrew this application.",
        },
      ],
    });
    if (!saved) return;
    setWithdrawOpen(false);
    setDone("withdrawn");
  };

  const logout = () => {
    void logoutCandidate()
      .then(() => navigate({ to: "/candidate/login" }))
      .catch((error) =>
        window.alert(error instanceof Error ? error.message : "Unable to sign out."),
      );
  };

  const currentStageIdx = app ? STAGES.indexOf(app.status) : -1;
  const isTerminal = app ? ["Rejected", "Withdrawn", "Hired"].includes(app.status) : false;
  const hasOffer = app?.status === "Offer Extended";
  const p = app?.personal ?? {};
  const exp = app?.experience ?? {};
  const fullName = `${p.firstName ?? ""} ${p.lastName ?? ""}`.trim();

  if (!app)
    return (
      <div className="min-h-screen bg-[#EAF8FC] flex items-center justify-center">
        <div className="text-sm text-gray-400 animate-pulse">Loading…</div>
      </div>
    );
  return (
    <div className="min-h-screen bg-[#EAF8FC]">
      {/* Top nav — same style as dashboard */}
      <header className="bg-[#123B60] sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BrandLogo className="h-auto w-[72px] object-center" />
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-white/50 hidden sm:block">{user?.name}</span>
            <button onClick={logout} className="text-white/50 hover:text-white transition-colors">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* Back */}
        <Link to="/candidate/dashboard">
          <button className="flex items-center gap-1 text-sm text-gray-500 hover:text-[#1686D9] transition-colors mb-5">
            <ChevronLeft className="h-4 w-4" /> Back to Dashboard
          </button>
        </Link>

        {/* Result banners */}
        {done === "withdrawn" && (
          <div className="mb-4 bg-gray-50 border border-gray-200 rounded-xl p-4 flex items-center gap-3">
            <XCircle className="h-5 w-5 text-gray-400 shrink-0" />
            <div>
              <p className="font-semibold text-gray-700">Application Withdrawn</p>
              <p className="text-sm text-gray-500 mt-0.5">
                You can apply for other open roles anytime.
              </p>
            </div>
          </div>
        )}

        {/* ── Hero card ── */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5 mb-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            {/* Left: role info */}
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 rounded-xl bg-[#1686D9]/10 flex items-center justify-center shrink-0">
                <Briefcase className="h-6 w-6 text-[#1686D9]" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap mb-1.5">
                  <h1 className="text-lg font-bold text-[#123B60]">{app.role}</h1>
                  <StatusBadge status={app.status} />
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-400">
                  {(job?.loc || job?.location) && (
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {job?.loc || job?.location}
                    </span>
                  )}
                  {job?.type && (
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {job?.type}
                    </span>
                  )}
                  {job?.dept && (
                    <span className="flex items-center gap-1">
                      <Building2 className="h-3 w-3" />
                      {job?.dept}
                    </span>
                  )}
                  <span>
                    Applied{" "}
                    {new Date(app.appliedAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </span>
                </div>
              </div>
            </div>

            {/* Right: actions */}
            <div className="flex gap-2 flex-wrap shrink-0">
              {!isTerminal && !hasOffer && (
                <Button
                  size="sm"
                  variant="outline"
                  className="text-red-500 border-red-200 hover:bg-red-50"
                  onClick={() => setWithdrawOpen(true)}
                >
                  Withdraw Application
                </Button>
              )}
              {(app.status === "Rejected" || app.status === "Withdrawn") && (
                <Link to="/candidate/dashboard">
                  <Button size="sm" className="bg-[#1686D9] hover:bg-[#116cae]">
                    Browse Other Roles
                  </Button>
                </Link>
              )}
            </div>
          </div>

          {/* Stage progress bar */}
          {!isTerminal && (
            <div className="mt-5 pt-4 border-t border-gray-100">
              <p className="text-xs text-gray-400 mb-3 font-medium">Application Progress</p>
              <div className="flex items-center gap-1 flex-wrap">
                {STAGES.map((s, i) => {
                  const isDone = i < currentStageIdx;
                  const isActive = i === currentStageIdx;
                  return (
                    <div key={s} className="flex items-center gap-1">
                      <div
                        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-medium transition-all ${
                          isDone
                            ? "bg-green-100 text-green-700"
                            : isActive
                              ? "bg-[#1686D9] text-white font-semibold"
                              : "bg-gray-100 text-gray-400"
                        }`}
                      >
                        {isDone ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <Circle className={`h-3 w-3 ${isActive ? "fill-white" : ""}`} />
                        )}
                        <span className="hidden sm:inline">{s}</span>
                      </div>
                      {i < STAGES.length - 1 && (
                        <div
                          className={`h-px w-3 sm:w-4 ${isDone ? "bg-green-300" : "bg-gray-200"}`}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          {app.status === "Hired" && (
            <div className="mt-4 pt-4 border-t border-gray-100 flex items-center gap-2 text-green-700 text-sm font-semibold">
              <CheckCircle2 className="h-4 w-4" /> Congratulations! You've been hired. 🎉
            </div>
          )}
          {app.status === "Rejected" && (
            <div className="mt-4 pt-4 border-t border-gray-100 flex items-center gap-2 text-red-500 text-sm">
              <XCircle className="h-4 w-4" /> Unfortunately you were not selected for this role.
            </div>
          )}
          {app.status === "Withdrawn" && (
            <div className="mt-4 pt-4 border-t border-gray-100 flex items-center gap-2 text-gray-400 text-sm">
              <XCircle className="h-4 w-4" /> You withdrew this application.
            </div>
          )}
        </div>

        {/* Interview alert */}
        {app.status === "Interview Scheduled" && app.interviewDate && (
          <div className="mb-5 bg-indigo-50 border border-indigo-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
            <CalendarDays className="h-5 w-5 text-indigo-600 shrink-0" />
            <div className="flex-1">
              <p className="font-semibold text-indigo-800 text-sm">
                {app.interviewType || "Interview"} Scheduled
              </p>
              <p className="text-xs text-indigo-600 mt-0.5">
                {new Date(app.interviewDate).toLocaleDateString("en-IN", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </p>
            </div>
            {app.interviewLink && (
              <a href={app.interviewLink} target="_blank" rel="noreferrer">
                <Button size="sm" className="bg-indigo-600 hover:bg-indigo-700 gap-1.5 shrink-0">
                  <Video className="h-3.5 w-3.5" /> Join Interview
                </Button>
              </a>
            )}
          </div>
        )}

        {/* Offer alert */}
        {app.status === "Offer Extended" && (
          <div className="mb-5 bg-orange-50 border border-orange-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
            <AlertCircle className="h-5 w-5 text-orange-600 shrink-0" />
            <div className="flex-1">
              <p className="font-semibold text-orange-800 text-sm">You have an offer to review.</p>
              <p className="text-xs text-orange-600 mt-0.5">
                Review the offer letter and its response status.
              </p>
            </div>
            <Link to="/review-offer">
              <Button size="sm" className="bg-orange-600 hover:bg-orange-700 gap-1.5 shrink-0">
                <ExternalLink className="h-3.5 w-3.5" /> View Offer Letter
              </Button>
            </Link>
          </div>
        )}

        {/* ── Content grid ── */}
        <div className="grid gap-4 lg:grid-cols-3">
          {/* Left — 2 cols */}
          <div className="lg:col-span-2 space-y-4">
            {/* Timeline */}
            <Card title="Application Timeline" icon={Clock}>
              <div className="relative pl-6">
                <div className="absolute left-2 top-0 bottom-0 w-px bg-gray-100" />
                <div className="space-y-5">
                  {[...app.timeline].reverse().map((t, i) => (
                    <div key={i} className="relative">
                      <div
                        className={`absolute -left-[22px] h-4 w-4 rounded-full border-2 flex items-center justify-center ${
                          i === 0 ? "bg-[#1686D9] border-[#1686D9]" : "bg-white border-gray-300"
                        }`}
                      >
                        {i === 0 && <div className="h-1.5 w-1.5 rounded-full bg-white" />}
                      </div>
                      <p className="text-[11px] text-gray-400 mb-0.5">
                        {new Date(t.date).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                      <p className="text-sm font-semibold text-[#123B60]">{t.stage}</p>
                      {t.note && <p className="text-xs text-gray-500 mt-0.5">{t.note}</p>}
                    </div>
                  ))}
                </div>
              </div>
            </Card>

            {/* Experience */}
            <Card title="Experience & Preferences" icon={Briefcase}>
              <InfoGrid
                rows={[
                  { label: "Current / Last Title", value: exp.currentTitle },
                  { label: "Current / Last Company", value: exp.currentCompany },
                  { label: "Years of Experience", value: exp.experience },
                  { label: "Notice Period", value: exp.notice },
                  { label: "Expected Salary", value: exp.salary },
                  { label: "How did you hear?", value: exp.source },
                ]}
              />
              {exp.coverLetter && (
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <p className="text-xs text-gray-400 mb-2 font-medium">Cover Letter</p>
                  <p className="text-sm text-gray-600 whitespace-pre-wrap leading-relaxed bg-gray-50 rounded-xl p-3 border border-gray-100">
                    {exp.coverLetter}
                  </p>
                </div>
              )}
            </Card>
          </div>

          {/* Right — 1 col */}
          <div className="space-y-4">
            {/* Candidate */}
            <Card title="Your Information" icon={User}>
              {/* Avatar row */}
              <div className="flex items-center gap-3 mb-4 pb-4 border-b border-gray-100">
                <div className="h-10 w-10 rounded-full bg-[#1686D9] flex items-center justify-center text-white font-bold text-sm shrink-0">
                  {fullName
                    ? fullName
                        .split(" ")
                        .map((n) => n[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase()
                    : "?"}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-[#123B60] text-sm truncate">{fullName || "—"}</p>
                  <p className="text-xs text-gray-400 truncate">{p.email || "—"}</p>
                </div>
              </div>
              <div className="space-y-2.5">
                {p.phone && (
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                    <span className="text-[#123B60]">{p.phone}</span>
                  </div>
                )}
                {p.location && (
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                    <span className="text-[#123B60]">{p.location}</span>
                  </div>
                )}
                {p.linkedin && (
                  <div className="flex items-center gap-2 text-sm">
                    <FileText className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                    <a
                      href={p.linkedin.startsWith("http") ? p.linkedin : `https://${p.linkedin}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#1686D9] hover:underline truncate"
                    >
                      LinkedIn Profile
                    </a>
                  </div>
                )}
                {p.portfolio && (
                  <div className="flex items-center gap-2 text-sm">
                    <Globe className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                    <a
                      href={p.portfolio.startsWith("http") ? p.portfolio : `https://${p.portfolio}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#1686D9] hover:underline truncate"
                    >
                      Portfolio
                    </a>
                  </div>
                )}
              </div>
            </Card>

            {/* Job */}
            {job && (
              <Card title="Job Details" icon={Briefcase}>
                <InfoGrid
                  rows={[
                    { label: "Role", value: job.title || job.role },
                    { label: "Department", value: job.dept },
                    { label: "Location", value: job.loc || job.location },
                    { label: "Type", value: job.type },
                    { label: "Salary", value: job.salary },
                    { label: "Experience", value: job.experience },
                  ]}
                />
              </Card>
            )}

            {/* App meta */}
            <Card title="Application Info" icon={FileText}>
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-400">Status</span>
                  <StatusBadge status={app.status} />
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Applied On</span>
                  <span className="font-medium text-[#123B60]">
                    {new Date(app.appliedAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>
                <div className="flex justify-between items-start gap-2">
                  <span className="text-gray-400 shrink-0">App ID</span>
                  <span className="font-mono text-xs text-gray-400 text-right break-all">
                    {app.id}
                  </span>
                </div>
                {app.resumeUrl && (
                  <div className="pt-2 border-t border-gray-100">
                    <a
                      href={app.resumeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2 w-full px-3 py-2 rounded-lg bg-[#1686D9]/5 border border-[#1686D9]/20 text-[#1686D9] text-sm font-medium hover:bg-[#1686D9]/10 transition-colors"
                    >
                      <FileText className="h-4 w-4 shrink-0" />
                      View Uploaded Resume
                    </a>
                  </div>
                )}
              </div>
            </Card>
          </div>
        </div>
      </div>

      {/* Withdraw dialog */}
      <Dialog open={withdrawOpen} onOpenChange={setWithdrawOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Withdraw Application?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-gray-500">
            Are you sure? You can still apply for other open roles at PineXtoken Labs.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setWithdrawOpen(false)}>
              Cancel
            </Button>
            <Button className="bg-red-500 hover:bg-red-600" onClick={handleWithdraw}>
              Yes, Withdraw
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
