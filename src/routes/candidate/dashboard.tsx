import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import {
  Briefcase, LogOut, MapPin, Clock, ChevronRight,
  CheckCircle2, XCircle, AlertCircle, CalendarDays,
  Bell, ArrowRight, FileText, LayoutDashboard, Mail, Phone, User,
  Upload, Save, Loader2, X
} from "lucide-react";
import { getCandidateUser, getCandidateProfile, updateCandidateProfile, dbGetCandidateApplications, dbSaveApplication, logoutCandidate, type Application } from "@/lib/candidate-store";
import { dbGetJobs, type DBJob } from "@/lib/supabase-hr";
import { BrandLogo } from "@/components/brand-logo";

export const Route = createFileRoute("/candidate/dashboard")({ component: CandidateDashboard });

const stageColor: Record<string, { bg: string; text: string; dot: string }> = {
  "Applied":             { bg: "bg-blue-50",   text: "text-blue-700",   dot: "bg-blue-400" },
  "Screening":           { bg: "bg-yellow-50", text: "text-yellow-700", dot: "bg-yellow-400" },
  "Shortlisted":         { bg: "bg-purple-50", text: "text-purple-700", dot: "bg-purple-400" },
  "Interview Scheduled": { bg: "bg-indigo-50", text: "text-indigo-700", dot: "bg-indigo-400" },
  "Offer Extended":      { bg: "bg-orange-50", text: "text-orange-700", dot: "bg-orange-400" },
  "Hired":               { bg: "bg-green-50",  text: "text-green-700",  dot: "bg-green-400" },
  "Rejected":            { bg: "bg-red-50",    text: "text-red-600",    dot: "bg-red-400" },
  "Withdrawn":           { bg: "bg-gray-100",  text: "text-gray-500",   dot: "bg-gray-400" },
};

function StatusBadge({ status }: { status: string }) {
  const c = stageColor[status] ?? { bg: "bg-gray-100", text: "text-gray-500", dot: "bg-gray-400" };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${c.bg} ${c.text}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${c.dot}`} />
      {status}
    </span>
  );
}

function ProfileTab({ user, onNameUpdate, onProfileUpdate }: { user: any; onNameUpdate: (name: string) => void; onProfileUpdate: (p: any) => void }) {
  const resumeInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [resumeUrl, setResumeUrl] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "", phone: "", location: "", linkedin: "", portfolio: "", title: "", summary: "", skills: "",
  });

  useEffect(() => {
    getCandidateProfile(user.id).then(p => {
      setForm({
        name:      p.name || user.name || "",
        phone:     p.phone || "",
        location:  p.location || "",
        linkedin:  p.linkedin || "",
        portfolio: p.portfolio || "",
        title:     p.title || "",
        summary:   p.summary || "",
        skills:    Array.isArray(p.skills) ? p.skills.join(", ") : (p.skills || ""),
      });
      setResumeUrl(p.resume_url);
    }).catch(err => {
      console.error("Failed to load profile:", err);
      // fallback: at least populate name from localStorage user
      setForm(f => ({ ...f, name: user.name || "" }));
    }).finally(() => setLoading(false));
  }, [user.id]);

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  const handleSave = async () => {
    if (!form.name.trim()) return;
    setSaving(true); setSaved(false);
    try {
      const result = await updateCandidateProfile(user.id, form, resumeFile);
      onNameUpdate(result.name);
      const updatedResumeUrl = result.resume_url || resumeUrl;
      if (result.resume_url) setResumeUrl(result.resume_url);
      setResumeFile(null);
      onProfileUpdate({ ...form, resume_url: updatedResumeUrl });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: any) {
      alert(err.message);
    } finally { setSaving(false); }
  };

  if (loading) return <div className="py-16 text-center text-sm text-gray-400 animate-pulse">Loading profile…</div>;

  return (
    <div className="max-w-2xl">
      <div className="mb-5">
        <h2 className="text-xl font-bold text-[#123B60]">My Profile</h2>
        <p className="text-sm text-gray-400 mt-0.5">Update your personal details and resume</p>
      </div>

      <div className="space-y-4">
        {/* Personal Info */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5">
          <h3 className="text-sm font-semibold text-[#123B60] mb-4 flex items-center gap-2">
            <User className="h-4 w-4 text-[#1686D9]" /> Personal Information
          </h3>
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1 block">Full Name <span className="text-red-500">*</span></label>
                <input value={form.name} onChange={e => set("name", e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-[#1686D9] focus:ring-1 focus:ring-[#1686D9]/20" />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1 block">Job Title</label>
                <input value={form.title} onChange={e => set("title", e.target.value)} placeholder="e.g. Frontend Developer"
                  className="w-full h-10 px-3 rounded-xl border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-[#1686D9] focus:ring-1 focus:ring-[#1686D9]/20" />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1 block">Email Address</label>
              <input value={user.email} disabled
                className="w-full h-10 px-3 rounded-xl border border-gray-100 bg-gray-50 text-sm text-gray-400 cursor-not-allowed" />
              <p className="text-[11px] text-gray-400 mt-1">Email cannot be changed as it is used for login.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1 block">Phone Number</label>
                <input value={form.phone} onChange={e => set("phone", e.target.value)} placeholder="+91 98765 43210"
                  className="w-full h-10 px-3 rounded-xl border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-[#1686D9] focus:ring-1 focus:ring-[#1686D9]/20" />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1 block">Location</label>
                <input value={form.location} onChange={e => set("location", e.target.value)} placeholder="City, Country"
                  className="w-full h-10 px-3 rounded-xl border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-[#1686D9] focus:ring-1 focus:ring-[#1686D9]/20" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1 block">LinkedIn Profile</label>
                <input value={form.linkedin} onChange={e => set("linkedin", e.target.value)} placeholder="linkedin.com/in/yourname"
                  className="w-full h-10 px-3 rounded-xl border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-[#1686D9] focus:ring-1 focus:ring-[#1686D9]/20" />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1 block">Portfolio / Website</label>
                <input value={form.portfolio} onChange={e => set("portfolio", e.target.value)} placeholder="https://yoursite.dev"
                  className="w-full h-10 px-3 rounded-xl border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-[#1686D9] focus:ring-1 focus:ring-[#1686D9]/20" />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1 block">Professional Summary</label>
              <textarea value={form.summary} onChange={e => set("summary", e.target.value)}
                placeholder="Brief summary about yourself…"
                rows={3}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm text-gray-900 resize-none focus:outline-none focus:border-[#1686D9] focus:ring-1 focus:ring-[#1686D9]/20" />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1 block">Skills</label>
              <input value={form.skills} onChange={e => set("skills", e.target.value)} placeholder="e.g. React, Node.js, Python (comma separated)"
                className="w-full h-10 px-3 rounded-xl border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-[#1686D9] focus:ring-1 focus:ring-[#1686D9]/20" />
              <p className="text-[11px] text-gray-400 mt-1">Separate skills with commas</p>
            </div>
          </div>
        </div>

        {/* Resume Upload */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5">
          <h3 className="text-sm font-semibold text-[#123B60] mb-4 flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#1686D9]" /> Resume / CV
          </h3>

          {/* Current resume */}
          {resumeUrl && !resumeFile && (
            <div className="flex items-center gap-3 p-3 rounded-xl bg-green-50 border border-green-100 mb-3">
              <FileText className="h-5 w-5 text-green-600 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-green-800">Resume uploaded</p>
                <a href={resumeUrl} target="_blank" rel="noreferrer" className="text-xs text-green-600 hover:underline">View current resume</a>
              </div>
            </div>
          )}

          {/* New file selected */}
          {resumeFile && (
            <div className="flex items-center gap-3 p-3 rounded-xl bg-blue-50 border border-blue-100 mb-3">
              <FileText className="h-5 w-5 text-blue-600 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-blue-800 truncate">{resumeFile.name}</p>
                <p className="text-xs text-blue-500">Ready to upload on save</p>
              </div>
              <button onClick={() => setResumeFile(null)} className="text-blue-400 hover:text-blue-600">
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          <input ref={resumeInputRef} type="file" accept=".pdf,.docx" className="hidden"
            onChange={e => setResumeFile(e.target.files?.[0] ?? null)} />
          <button onClick={() => resumeInputRef.current?.click()}
            className="w-full border-2 border-dashed border-gray-200 rounded-xl py-6 flex flex-col items-center gap-2 text-sm text-gray-400 hover:border-[#1686D9]/40 hover:text-[#1686D9] transition-colors">
            <Upload className="h-6 w-6" />
            <span>{resumeUrl ? "Replace Resume" : "Upload Resume"}</span>
            <span className="text-xs">PDF or DOCX · Max 5MB</span>
          </button>
        </div>

        {/* Save button */}
        <button onClick={handleSave} disabled={saving || !form.name.trim()}
          className="w-full h-11 rounded-xl bg-[#1686D9] hover:bg-[#116cae] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {saving ? "Saving…" : saved ? "Saved ✓" : "Save Changes"}
        </button>
      </div>
    </div>
  );
}

function CandidateDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<{ name: string; phone: string | null; location: string | null; linkedin: string | null; portfolio: string | null; resume_url: string | null; title: string | null; summary: string | null; skills: string[] } | null>(null);
  const [apps, setApps] = useState<Application[]>([]);
  const [jobs, setJobs] = useState<DBJob[]>([]);
  const [jobMap, setJobMap] = useState<Record<string, DBJob>>({});
  const [withdrawId, setWithdrawId] = useState<string | null>(null);
  const [tab, setTab] = useState<"applications" | "jobs" | "profile">("applications");
  const [filter, setFilter] = useState<"all" | "active" | "closed">("all");

  useEffect(() => {
    let active = true;
    void getCandidateUser().then(async candidate => {
      if (!active) return;
      if (!candidate) { navigate({ to: "/candidate/login" }); return; }
      setUser(candidate);
      const [candidateProfile, applications, availableJobs] = await Promise.all([
        getCandidateProfile(candidate.id),
        dbGetCandidateApplications(candidate.id),
        dbGetJobs(),
      ]);
      if (!active) return;
      setProfile(candidateProfile);
      setApps(applications);
      setJobs(availableJobs.filter(job => !job.status || job.status === "Open" || job.status === "Active"));
      setJobMap(Object.fromEntries(availableJobs.map(job => [job.id, job])));
    }).catch(error => {
      if (active) {
        console.error(error);
        navigate({ to: "/candidate/login" });
      }
    });
    return () => { active = false; };
  }, [navigate]);

  const logout = () => {
    void logoutCandidate().then(() => navigate({ to: "/candidate/login" }))
      .catch(error => window.alert(error instanceof Error ? error.message : "Unable to sign out."));
  };

  const confirmWithdraw = async () => {
    if (!withdrawId || !user) return;
    const target = apps.find(a => a.id === withdrawId);
    if (!target) return;
    const updated = { ...target, status: "Withdrawn" as const, timeline: [...target.timeline, { stage: "Withdrawn", date: new Date().toISOString(), note: "You withdrew this application." }] };
    try {
      await dbSaveApplication(user.id, updated);
      setApps(prev => prev.map(a => a.id === withdrawId ? updated : a));
      setWithdrawId(null);
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "Unable to withdraw this application.");
    }
  };

  const filtered = apps.filter(a => {
    if (filter === "active") return !["Rejected", "Withdrawn", "Hired"].includes(a.status);
    if (filter === "closed") return ["Rejected", "Withdrawn", "Hired"].includes(a.status);
    return true;
  });

  const appliedJobIds = new Set(apps.map(a => a.jobId));
  const counts = {
    total: apps.length,
    active: apps.filter(a => !["Rejected", "Withdrawn", "Hired"].includes(a.status)).length,
    interviews: apps.filter(a => a.status === "Interview Scheduled").length,
    offers: apps.filter(a => a.status === "Offer Extended").length,
  };

  // pull personal info from latest application if available
  const latestApp = apps[0];
  const personalInfo = latestApp?.personal ?? {};

  if (!user) return null;

  const initials = user.name?.split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase() ?? "?";
  const phone = profile?.phone || personalInfo.phone || null;
  const location = profile?.location || personalInfo.location || null;
  const linkedin = profile?.linkedin || personalInfo.linkedin || null;
  const currentTitle = profile?.title || personalInfo.currentTitle || latestApp?.experience?.currentTitle || null;
  const currentCompany = personalInfo.currentCompany || latestApp?.experience?.currentCompany || null;
  const experience = latestApp?.experience?.experience || null;
  const skills: string[] = profile?.skills?.length ? profile.skills
    : typeof latestApp?.experience?.skills === "string" && latestApp.experience.skills
      ? latestApp.experience.skills.split(",").map((s: string) => s.trim()).filter(Boolean)
      : [];

  const navItems = [
    { id: "applications", icon: LayoutDashboard, label: "My Applications", count: counts.total },
    { id: "jobs",         icon: Briefcase,       label: "Browse Jobs",     count: jobs.length },
    { id: "profile",     icon: User,            label: "My Profile",      count: null },
  ];

  return (
    <div className="min-h-screen bg-[#EAF8FC] flex">

      {/* ── Sidebar ── */}
      <aside className="hidden lg:flex w-64 bg-[#123B60] flex-col fixed inset-y-0 left-0 z-20">

        {/* Logo */}
        <div className="flex h-28 items-center justify-center border-b border-white/10 px-2">
          <BrandLogo className="h-auto w-[160px] object-center" />
        </div>

        {/* Candidate Profile Card */}
        <div className="px-4 py-4 border-b border-white/10">
          {/* Avatar + name */}
          <div className="flex items-center gap-3 mb-4">
            <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#1686D9] to-[#16BDEB] flex items-center justify-center text-white font-bold text-sm shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-white text-sm font-semibold truncate">{user.name || "Candidate"}</p>
              {currentTitle && <p className="text-white/40 text-xs truncate">{currentTitle}{currentCompany ? ` · ${currentCompany}` : ""}</p>}
            </div>
          </div>

          {/* Info rows */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs text-white/50">
              <Mail className="h-3.5 w-3.5 shrink-0 text-white/30" />
              <span className="truncate">{user.email}</span>
            </div>
            {phone && (
              <div className="flex items-center gap-2 text-xs text-white/50">
                <Phone className="h-3.5 w-3.5 shrink-0 text-white/30" />
                <span className="truncate">{phone}</span>
              </div>
            )}
            {location && (
              <div className="flex items-center gap-2 text-xs text-white/50">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-white/30" />
                <span className="truncate">{location}</span>
              </div>
            )}
            {experience && (
              <div className="flex items-center gap-2 text-xs text-white/50">
                <Briefcase className="h-3.5 w-3.5 shrink-0 text-white/30" />
                <span className="truncate">{experience} experience</span>
              </div>
            )}
            {linkedin && (
              <div className="flex items-center gap-2 text-xs text-white/50">
                <User className="h-3.5 w-3.5 shrink-0 text-white/30" />
                <a href={linkedin.startsWith("http") ? linkedin : `https://${linkedin}`} target="_blank" rel="noreferrer" className="truncate hover:text-white/80 transition-colors">
                  LinkedIn Profile
                </a>
              </div>
            )}
          </div>

          {/* Mini stats */}
          <div className="grid grid-cols-3 gap-2 mt-4">
            {[
              { label: "Applied",    value: counts.total },
              { label: "Active",     value: counts.active },
              { label: "Interviews", value: counts.interviews },
            ].map(s => (
              <div key={s.label} className="bg-white/5 rounded-lg px-2 py-2 text-center">
                <div className="text-white font-bold text-base">{s.value}</div>
                <div className="text-white/40 text-[9px] mt-0.5">{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => setTab(item.id as any)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                tab === item.id ? "bg-[#1686D9] text-white" : "text-white/60 hover:text-white hover:bg-white/5"
              }`}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              <span className="flex-1 text-left">{item.label}</span>
              <span className={`text-xs px-1.5 py-0.5 rounded-full font-bold ${tab === item.id ? "bg-white/20 text-white" : "bg-white/10 text-white/50"}`}>
                {item.count ?? ""}
              </span>
            </button>
          ))}
        </nav>

        {/* Sign out */}
        <div className="px-3 pb-5">
          <button onClick={logout} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/50 hover:text-red-400 hover:bg-red-500/10 transition-colors">
            <LogOut className="h-4 w-4 shrink-0" /> Sign Out
          </button>
        </div>
      </aside>

      {/* ── Main ── */}
      <div className="flex-1 lg:ml-64 flex flex-col">

        {/* Mobile header */}
        <header className="lg:hidden bg-[#123B60] px-4 h-14 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-2">
            <BrandLogo className="h-auto w-[72px] object-center" />
          </div>
          <button onClick={logout} className="text-sm text-white/60 flex items-center gap-1.5">
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        </header>

        {/* Mobile candidate info bar */}
        <div className="lg:hidden bg-[#123B60] border-t border-white/10 px-4 py-3 flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#1686D9] to-[#16BDEB] flex items-center justify-center text-white font-bold text-xs shrink-0">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-white text-xs font-semibold truncate">{user.name}</p>
            <p className="text-white/40 text-[10px] truncate">{user.email}</p>
          </div>
          <div className="flex gap-3 text-center shrink-0">
            <div><div className="text-white font-bold text-sm">{counts.total}</div><div className="text-white/40 text-[9px]">Applied</div></div>
            <div><div className="text-white font-bold text-sm">{counts.active}</div><div className="text-white/40 text-[9px]">Active</div></div>
          </div>
        </div>

        {/* Mobile tabs */}
        <div className="lg:hidden bg-white border-b border-gray-200 px-4 flex gap-2 py-2">
          {navItems.map(t => (
            <button key={t.id} onClick={() => setTab(t.id as any)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${tab === t.id ? "bg-[#1686D9] text-white" : "text-gray-500 bg-gray-100"}`}>
              {t.label}
            </button>
          ))}
        </div>

        <main className="flex-1 p-4 lg:p-6 max-w-4xl w-full mx-auto">

          {/* ── MY APPLICATIONS ── */}
          {tab === "applications" && (
            <>
              {/* Page title */}
              <div className="mb-5">
                <h1 className="text-xl font-bold text-[#123B60]">My Applications</h1>
                <p className="text-sm text-gray-400 mt-0.5">
                  {counts.active > 0
                    ? `${counts.active} active application${counts.active > 1 ? "s" : ""} in progress`
                    : "No active applications — browse open jobs to apply"}
                </p>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
                {[
                  { label: "Total Applied",  value: counts.total,      color: "text-[#123B60]",  border: "border-gray-200" },
                  { label: "In Progress",    value: counts.active,     color: "text-blue-600",   border: "border-blue-100" },
                  { label: "Interviews",     value: counts.interviews, color: "text-indigo-600", border: "border-indigo-100" },
                  { label: "Offers",         value: counts.offers,     color: "text-orange-500", border: "border-orange-100" },
                ].map(s => (
                  <div key={s.label} className={`bg-white rounded-xl border ${s.border} p-4`}>
                    <div className={`text-2xl font-black ${s.color}`}>{s.value}</div>
                    <div className="text-xs text-gray-400 mt-0.5">{s.label}</div>
                  </div>
                ))}
              </div>

              {/* Filter */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex gap-1.5">
                  {(["all", "active", "closed"] as const).map(f => (
                    <button key={f} onClick={() => setFilter(f)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${filter === f ? "bg-[#123B60] text-white" : "bg-white border border-gray-200 text-gray-500 hover:border-gray-300"}`}>
                      {f}
                    </button>
                  ))}
                </div>
                <button onClick={() => setTab("jobs")} className="text-xs text-[#1686D9] font-semibold hover:underline flex items-center gap-1">
                  <Briefcase className="h-3 w-3" /> Browse Jobs
                </button>
              </div>

              {/* Application list */}
              {filtered.length === 0 ? (
                <div className="bg-white rounded-2xl border border-gray-200 py-16 text-center">
                  <FileText className="h-10 w-10 mx-auto mb-3 text-gray-200" />
                  <p className="font-semibold text-gray-400">No applications found</p>
                  <p className="text-sm text-gray-300 mt-1 mb-4">Browse open roles and apply today</p>
                  <button onClick={() => setTab("jobs")} className="px-5 py-2 bg-[#1686D9] text-white text-sm font-semibold rounded-xl hover:bg-[#116cae]">
                    View Open Jobs
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {filtered.map(app => {
                    const job = jobMap[app.jobId];
                    return (
                      <div key={app.id} className="bg-white rounded-2xl border border-gray-200 p-4 hover:border-gray-300 transition-colors">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              <h3 className="font-bold text-[#123B60] text-sm">{app.role}</h3>
                              <StatusBadge status={app.status} />
                            </div>
                            <div className="flex items-center gap-3 text-xs text-gray-400 flex-wrap">
                              {(job?.loc || job?.location) && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{job?.loc || job?.location}</span>}
                              {job?.type && <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{job?.type}</span>}
                              <span>Applied {new Date(app.appliedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
                            </div>

                            {app.status === "Interview Scheduled" && app.interviewDate && (
                              <div className="mt-2 flex items-center gap-2 bg-indigo-50 border border-indigo-100 rounded-lg px-3 py-2 text-xs text-indigo-700">
                                <CalendarDays className="h-3.5 w-3.5 shrink-0" />
                                <span><strong>{app.interviewType || "Interview"}</strong> on {new Date(app.interviewDate).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}</span>
                                {app.interviewLink && <a href={app.interviewLink} target="_blank" rel="noreferrer" className="ml-auto font-semibold underline">Join</a>}
                              </div>
                            )}
                            {app.status === "Offer Extended" && (
                              <div className="mt-2 flex items-center gap-2 bg-orange-50 border border-orange-100 rounded-lg px-3 py-2 text-xs text-orange-700">
                                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                                <span>You have a pending offer — review and respond.</span>
                                <Link to="/candidate/application/$id" params={{ id: app.id }} className="ml-auto font-semibold underline">View</Link>
                              </div>
                            )}
                            {app.status === "Rejected" && (
                              <div className="mt-2 flex items-center gap-2 bg-red-50 border border-red-100 rounded-lg px-3 py-2 text-xs text-red-600">
                                <XCircle className="h-3.5 w-3.5 shrink-0" />
                                <span>Not selected this time. Keep applying!</span>
                                <button onClick={() => setTab("jobs")} className="ml-auto font-semibold underline">Browse Jobs</button>
                              </div>
                            )}
                            {app.status === "Hired" && (
                              <div className="mt-2 flex items-center gap-2 bg-green-50 border border-green-100 rounded-lg px-3 py-2 text-xs text-green-700">
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                                <span>Congratulations! You've been hired. 🎉</span>
                              </div>
                            )}
                          </div>

                          <div className="flex flex-col gap-1.5 shrink-0">
                            <Link to="/candidate/application/$id" params={{ id: app.id }}>
                              <button className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-medium text-gray-600 hover:border-[#1686D9] hover:text-[#1686D9] transition-colors whitespace-nowrap">
                                View Details <ChevronRight className="h-3 w-3" />
                              </button>
                            </Link>
                            {!["Rejected", "Withdrawn", "Hired"].includes(app.status) && (
                              <button onClick={() => setWithdrawId(app.id)} className="px-3 py-1.5 rounded-lg text-xs font-medium text-red-400 hover:bg-red-50 transition-colors">
                                Withdraw
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* ── BROWSE JOBS ── */}
          {tab === "jobs" && (
            <>
              <div className="mb-5">
                <h2 className="text-xl font-bold text-[#123B60]">Open Positions</h2>
                <p className="text-sm text-gray-400 mt-0.5">{jobs.length} role{jobs.length !== 1 ? "s" : ""} currently open</p>
              </div>

              {jobs.length === 0 ? (
                <div className="bg-white rounded-2xl border border-gray-200 py-16 text-center">
                  <Bell className="h-10 w-10 mx-auto mb-3 text-gray-200" />
                  <p className="font-semibold text-gray-400">No open positions right now</p>
                  <p className="text-sm text-gray-300 mt-1">Check back soon — new roles are posted regularly.</p>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {jobs.map(job => {
                    const alreadyApplied = appliedJobIds.has(job.id);
                    const appliedApp = apps.find(a => a.jobId === job.id);
                    return (
                      <div key={job.id} className="bg-white rounded-2xl border border-gray-200 p-4 flex flex-col hover:border-gray-300 transition-colors">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <h3 className="font-bold text-[#123B60] text-sm leading-snug">{job.title || job.role}</h3>
                          {alreadyApplied
                            ? <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700 font-semibold shrink-0 flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> Applied</span>
                            : <span className="text-xs px-2 py-0.5 rounded-full bg-[#1686D9]/10 text-[#1686D9] font-semibold shrink-0">Hiring</span>
                          }
                        </div>

                        <div className="flex flex-wrap gap-1.5 mb-3">
                          {(job.loc || job.location) && <span className="flex items-center gap-1 text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full"><MapPin className="h-3 w-3" />{job.loc || job.location}</span>}
                          {job.type && <span className="flex items-center gap-1 text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full"><Clock className="h-3 w-3" />{job.type}</span>}
                          {job.dept && <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">{job.dept}</span>}
                        </div>

                        {job.description && <p className="text-xs text-gray-400 line-clamp-2 mb-3 flex-1">{job.description}</p>}

                        {alreadyApplied && appliedApp ? (
                          <div className="space-y-2">
                            <div className="flex items-center gap-2 bg-green-50 border border-green-100 rounded-lg px-3 py-2 text-xs text-green-700">
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                              <span>Status: <strong>{appliedApp.status}</strong></span>
                            </div>
                            <Link to="/candidate/application/$id" params={{ id: appliedApp.id }}>
                              <button className="w-full py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:border-[#1686D9] hover:text-[#1686D9] transition-colors">
                                View My Application
                              </button>
                            </Link>
                          </div>
                        ) : (
                          <Link to="/apply" search={{ jobId: job.id, role: job.role }}>
                            <button className="w-full py-2 rounded-xl bg-[#1686D9] hover:bg-[#116cae] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors">
                              Apply Now <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          </Link>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* ── MY PROFILE ── */}
          {tab === "profile" && (
            <ProfileTab user={user} onNameUpdate={name => setUser((u: any) => ({ ...u, name }))} onProfileUpdate={p => setProfile(prev => ({ ...prev, ...p }))} />
          )}
        </main>
      </div>

      {/* Withdraw dialog */}
      <Dialog open={!!withdrawId} onOpenChange={() => setWithdrawId(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Withdraw Application?</DialogTitle></DialogHeader>
          <p className="text-sm text-gray-500">Are you sure you want to withdraw? This cannot be undone.</p>
          <DialogFooter>
            <button onClick={() => setWithdrawId(null)} className="px-4 py-2 rounded-lg border border-gray-200 text-sm text-gray-600 hover:bg-gray-50">Cancel</button>
            <button onClick={confirmWithdraw} className="px-4 py-2 rounded-lg bg-red-500 hover:bg-red-600 text-white text-sm font-semibold">Yes, Withdraw</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
