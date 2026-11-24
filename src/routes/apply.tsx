import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useRef, useEffect } from "react";
import { z } from "zod";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Building2, ChevronLeft, ChevronRight, Upload, CheckCircle2, Briefcase, MapPin, Clock, Loader2, Eye, EyeOff, X } from "lucide-react";
import { dbSaveApplication, getCandidateUser, type Application, type CandidateUser } from "@/lib/candidate-store";
import { getAppMode } from "@/lib/demo-mode";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/apply")({
  validateSearch: z.object({ jobId: z.string().optional(), role: z.string().optional() }),
  component: ApplyPage,
});

const STEPS = ["Personal Info", "Experience", "Documents", "Review"];

// ── step indicator ────────────────────────────────────────
function StepIndicator({ current }: { current: number }) {
  return (
    <div className="flex items-center gap-2 mb-8">
      {STEPS.map((s, i) => (
        <div key={s} className="flex items-center gap-2">
          <div className={`flex items-center justify-center h-7 w-7 rounded-full text-xs font-semibold border-2 transition-colors ${
            i < current ? "bg-[#1686D9] border-[#1686D9] text-white" :
            i === current ? "border-[#1686D9] text-[#1686D9]" :
            "border-gray-300 text-gray-400"
          }`}>
            {i < current ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
          </div>
          <span className={`text-sm hidden sm:block ${i === current ? "font-medium text-[#123B60]" : "text-gray-400"}`}>{s}</span>
          {i < STEPS.length - 1 && <div className={`h-px w-8 sm:w-12 ${i < current ? "bg-[#1686D9]" : "bg-gray-200"}`} />}
        </div>
      ))}
    </div>
  );
}

// ── step 1 ────────────────────────────────────────────────
function Step1({ data, onChange }: { data: any; onChange: (k: string, v: string) => void }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label>First Name <span className="text-red-500">*</span></Label>
          <Input placeholder="Jane" value={data.firstName} onChange={e => onChange("firstName", e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Last Name <span className="text-red-500">*</span></Label>
          <Input placeholder="Smith" value={data.lastName} onChange={e => onChange("lastName", e.target.value)} />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>Email Address <span className="text-red-500">*</span></Label>
        <Input type="email" placeholder="jane.smith@email.com" value={data.email} onChange={e => onChange("email", e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label>Phone Number</Label>
        <Input type="tel" placeholder="+91 98765 43210" value={data.phone} onChange={e => onChange("phone", e.target.value)} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label>Current Location <span className="text-red-500">*</span></Label>
          <Input placeholder="City, Country" value={data.location} onChange={e => onChange("location", e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>LinkedIn Profile</Label>
          <Input placeholder="linkedin.com/in/yourname" value={data.linkedin} onChange={e => onChange("linkedin", e.target.value)} />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>Portfolio / Website</Label>
        <Input placeholder="https://yoursite.dev" value={data.portfolio} onChange={e => onChange("portfolio", e.target.value)} />
      </div>
    </div>
  );
}

// ── step 2 ────────────────────────────────────────────────
function Step2({ data, onChange }: { data: any; onChange: (k: string, v: string) => void }) {
  const [skillInput, setSkillInput] = useState("");
  const skills: string[] = data.skills ? data.skills.split(",").map((s: string) => s.trim()).filter(Boolean) : [];
  const isFresher = data.experience === "0–1 years";

  const addSkill = (val: string) => {
    const trimmed = val.trim();
    if (!trimmed || skills.includes(trimmed)) return;
    onChange("skills", [...skills, trimmed].join(", "));
    setSkillInput("");
  };

  const removeSkill = (skill: string) => {
    onChange("skills", skills.filter(s => s !== skill).join(", "));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addSkill(skillInput); }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {!isFresher && (
          <div className="space-y-1.5">
            <Label>Current / Last Job Title</Label>
            <Input placeholder="e.g. Senior Engineer" value={data.currentTitle} onChange={e => onChange("currentTitle", e.target.value)} />
          </div>
        )}
        {!isFresher && (
          <div className="space-y-1.5">
            <Label>Current / Last Company</Label>
            <Input placeholder="e.g. Acme Corp" value={data.currentCompany} onChange={e => onChange("currentCompany", e.target.value)} />
          </div>
        )}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label>Years of Experience <span className="text-red-500">*</span></Label>
          <Select value={data.experience} onValueChange={v => onChange("experience", v)}>
            <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
            <SelectContent>
              {["0–1 years", "1–3 years", "3–5 years", "5–8 years", "8–12 years", "12+ years"].map(x => (
                <SelectItem key={x} value={x}>{x}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {!isFresher && (
          <div className="space-y-1.5">
            <Label>Notice Period</Label>
            <Select value={data.notice} onValueChange={v => onChange("notice", v)}>
              <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
              <SelectContent>
                {["Immediate", "2 weeks", "1 month", "2 months", "3 months"].map(x => (
                  <SelectItem key={x} value={x}>{x}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>
      {!isFresher && (
        <div className="space-y-1.5">
          <Label>Expected Salary</Label>
          <Input placeholder="e.g. ₹12,00,000 / year" value={data.salary} onChange={e => onChange("salary", e.target.value)} />
        </div>
      )}
      <div className="space-y-1.5">
        <Label>How did you hear about us?</Label>
        <Select value={data.source} onValueChange={v => onChange("source", v)}>
          <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
          <SelectContent>
            {["LinkedIn", "Indeed", "Referral", "Company Website", "Twitter / X", "Other"].map(x => (
              <SelectItem key={x} value={x}>{x}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label>Skills <span className="text-red-500">*</span></Label>
        <div className="rounded-md border border-input bg-background px-3 py-2 min-h-[44px] flex flex-wrap gap-1.5 items-center focus-within:ring-2 focus-within:ring-ring">
          {skills.map(s => (
            <span key={s} className="inline-flex items-center gap-1 bg-[#1686D9]/10 text-[#1686D9] text-xs font-medium px-2 py-0.5 rounded-full">
              {s}
              <button type="button" onClick={() => removeSkill(s)} className="hover:text-[#116cae]"><X className="h-3 w-3" /></button>
            </span>
          ))}
          <input
            value={skillInput}
            onChange={e => setSkillInput(e.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={() => addSkill(skillInput)}
            placeholder={skills.length === 0 ? "e.g. React, Node.js, Python — press Enter or comma to add" : "Add more..."}
            className="flex-1 min-w-[160px] text-sm bg-transparent outline-none placeholder:text-muted-foreground"
          />
        </div>
        <p className="text-xs text-muted-foreground">Press Enter or comma after each skill</p>
      </div>
      <div className="space-y-1.5">
        <Label>Cover Letter</Label>
        <textarea
          className="w-full min-h-[100px] rounded-md border border-input bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring"
          placeholder="Tell us why you're excited about this role..."
          value={data.coverLetter}
          onChange={e => onChange("coverLetter", e.target.value)}
        />
      </div>
    </div>
  );
}

// ── step 3 ────────────────────────────────────────────────
function Step3({ data, onChange, onFileChange }: { data: any; onChange: (k: string, v: string) => void; onFileChange: (k: string, f: File | null) => void }) {
  const resumeInputRef = useRef<HTMLInputElement>(null);
  const docsInputRef = useRef<HTMLInputElement>(null);

  const handleDrop = (key: string, e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0] ?? null;
    onFileChange(key, file);
  };

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <Label>Resume / CV <span className="text-red-500">*</span></Label>
        <div
          className="border-2 border-dashed rounded-xl p-8 text-center text-sm text-muted-foreground hover:border-[#1686D9]/50 transition-colors cursor-pointer"
          onClick={() => resumeInputRef.current?.click()}
          onDragOver={e => e.preventDefault()}
          onDrop={e => handleDrop("resume", e)}
        >
          <input ref={resumeInputRef} type="file" accept=".pdf,.docx" className="hidden" onChange={e => onFileChange("resume", e.target.files?.[0] ?? null)} />
          <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
          {data.resume ? (
            <div className="text-[#1686D9] font-medium">{(data.resume as File).name}</div>
          ) : (
            <>
              <div>Drag & drop your resume here</div>
              <div className="text-xs mt-1">PDF or DOCX · Max 5MB</div>
            </>
          )}
          <Button variant="outline" size="sm" className="mt-3" type="button">Browse Files</Button>
        </div>
      </div>
      <div className="space-y-2">
        <Label>Additional Documents <span className="text-muted-foreground text-xs">(optional)</span></Label>
        <div
          className="border-2 border-dashed rounded-xl p-6 text-center text-sm text-muted-foreground hover:border-[#1686D9]/50 transition-colors cursor-pointer"
          onClick={() => docsInputRef.current?.click()}
          onDragOver={e => e.preventDefault()}
          onDrop={e => handleDrop("additionalDocs", e)}
        >
          <input ref={docsInputRef} type="file" accept=".pdf,.docx,.png,.jpg,.jpeg" className="hidden" onChange={e => onFileChange("additionalDocs", e.target.files?.[0] ?? null)} />
          <Upload className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
          {data.additionalDocs ? (
            <div className="text-[#1686D9] font-medium">{(data.additionalDocs as File).name}</div>
          ) : (
            <div>Portfolio, certifications, or work samples</div>
          )}
          <Button variant="outline" size="sm" className="mt-2" type="button">Browse Files</Button>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>Additional Notes</Label>
        <textarea
          className="w-full min-h-[80px] rounded-md border border-input bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring"
          placeholder="Anything else you'd like us to know..."
          value={data.notes}
          onChange={e => onChange("notes", e.target.value)}
        />
      </div>
    </div>
  );
}

// ── step 4 review ─────────────────────────────────────────
function Step4({ personal, experience, role }: { personal: any; experience: any; role: string }) {
  const rows = [
    { label: "Name", value: `${personal.firstName} ${personal.lastName}` },
    { label: "Email", value: personal.email },
    { label: "Phone", value: personal.phone || "—" },
    { label: "Location", value: personal.location },
    { label: "Current Title", value: experience.currentTitle || "—" },
    { label: "Experience", value: experience.experience || "—" },
    { label: "Notice Period", value: experience.notice || "—" },
    { label: "Expected Salary", value: experience.salary || "—" },
    { label: "Source", value: experience.source || "—" },
    { label: "Skills", value: experience.skills || "—" },
  ];
  return (
    <div className="space-y-4">
      <div className="rounded-lg border p-4 bg-muted/30">
        <div className="text-sm font-semibold mb-3">Applying for: <span className="text-[#1686D9]">{role}</span></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2 gap-x-6">
          {rows.map(r => (
            <div key={r.label} className="flex justify-between text-sm border-b border-muted pb-1.5">
              <span className="text-muted-foreground">{r.label}</span>
              <span className="font-medium text-right max-w-[60%] truncate">{r.value}</span>
            </div>
          ))}
        </div>
      </div>
      {experience.coverLetter && (
        <div className="rounded-lg border p-4 bg-muted/30">
          <div className="text-sm font-medium mb-2">Cover Letter</div>
          <p className="text-sm text-muted-foreground whitespace-pre-wrap">{experience.coverLetter}</p>
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        By submitting, you agree your information will be used to process your application. We'll be in touch within 5–7 business days.
      </p>
    </div>
  );
}

// ── auth gate ─────────────────────────────────────────────
function AuthGate({ role, onAuth }: { jobId?: string; role?: string; onAuth: (user: CandidateUser) => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(""); setLoading(true);
    try {
      const { loginCandidate, registerCandidate } = await import("@/lib/candidate-store");
      if (mode === "login") {
        const user = await loginCandidate(form.email.trim(), form.password);
        onAuth(user);
      } else {
        if (form.password !== form.confirm) throw new Error("Passwords do not match.");
        if (form.password.length < 6) throw new Error("Password must be at least 6 characters.");
        const user = await registerCandidate(form.name.trim(), form.email.trim(), form.password, form.phone.trim());
        onAuth(user);
      }
    } catch (err: any) {
      setError(err.message ?? "Something went wrong.");
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-[#EAF8FC] flex flex-col">
      <header className="border-b bg-white sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link to="/careers" className="flex items-center gap-2 font-semibold">
            <Building2 className="h-5 w-5 text-[#1686D9]" />
            <span className="font-black text-[#123B60] text-sm">PineXtoken Labs</span>
          </Link>
          <Link to="/careers"><Button variant="ghost" size="sm"><ChevronLeft className="h-4 w-4 mr-1" /> All Jobs</Button></Link>
        </div>
      </header>
      <div className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          {role && (
            <div className="flex items-center gap-3 mb-6 p-4 rounded-xl border bg-white shadow-sm">
              <div className="h-10 w-10 rounded-lg bg-[#1686D9]/10 grid place-items-center text-[#1686D9] shrink-0">
                <Briefcase className="h-5 w-5" />
              </div>
              <div>
                <div className="font-semibold text-[#123B60]">{role}</div>
                <div className="text-xs text-gray-400 mt-0.5">Sign in or create an account to apply</div>
              </div>
            </div>
          )}
          <div className="bg-white rounded-2xl shadow-sm border p-6">
            <div className="flex rounded-xl bg-muted p-1 mb-6">
              <button onClick={() => { setMode("login"); setError(""); }} className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-colors ${mode === "login" ? "bg-white shadow text-[#123B60]" : "text-muted-foreground"}`}>Sign In</button>
              <button onClick={() => { setMode("register"); setError(""); }} className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-colors ${mode === "register" ? "bg-white shadow text-[#123B60]" : "text-muted-foreground"}`}>Create Account</button>
            </div>
            <form onSubmit={submit} className="space-y-3">
              {mode === "register" && (
                <>
                  <Input placeholder="Full Name" value={form.name} onChange={e => set("name", e.target.value)} required className="h-11 rounded-xl" />
                  <Input type="tel" placeholder="Phone Number" value={form.phone} onChange={e => set("phone", e.target.value)} className="h-11 rounded-xl" />
                </>
              )}
              <Input type="email" placeholder="Email Address" value={form.email} onChange={e => set("email", e.target.value)} required className="h-11 rounded-xl" />
              <div className="relative">
                <Input type={showPass ? "text" : "password"} placeholder="Password" value={form.password} onChange={e => set("password", e.target.value)} required className="h-11 rounded-xl pr-9" />
                <button type="button" onClick={() => setShowPass(v => !v)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground">
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {mode === "register" && (
                <>
                  <div className="relative">
                    <Input type={showConfirm ? "text" : "password"} placeholder="Confirm Password" value={form.confirm} onChange={e => set("confirm", e.target.value)} required className="h-11 rounded-xl pr-9" />
                    <button type="button" onClick={() => setShowConfirm(v => !v)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground">
                      {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </>
              )}
              {error && <p className="text-sm text-red-600 bg-red-50 rounded-xl px-3 py-2">{error}</p>}
              <Button type="submit" disabled={loading} className="w-full h-11 bg-[#1686D9] hover:bg-[#116cae] rounded-xl">
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : mode === "login" ? "Sign In & Continue" : "Create Account & Continue"}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── main page ─────────────────────────────────────────────
function ApplyPage() {
  const { jobId, role } = Route.useSearch();
  const [step, setStep] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [candidateUser, setCandidateUser] = useState<CandidateUser | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [personal, setPersonal] = useState({ firstName: "", lastName: "", email: "", phone: "", location: "", linkedin: "", portfolio: "" });
  const [experience, setExperience] = useState({ currentTitle: "", currentCompany: "", experience: "", notice: "", salary: "", source: "", coverLetter: "", skills: "" });
  const [docs, setDocs] = useState<{ notes: string; resume: File | null; additionalDocs: File | null }>({ notes: "", resume: null, additionalDocs: null });

  // Pre-fill email from logged-in user
  useEffect(() => {
    let active = true;
    void getCandidateUser()
      .then(user => { if (active) setCandidateUser(user); })
      .catch(err => { if (active) alert(err instanceof Error ? err.message : "Unable to check your sign-in."); })
      .finally(() => { if (active) setAuthReady(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (candidateUser) {
      const parts = candidateUser.name.trim().split(" ");
      const firstName = parts[0] ?? "";
      const lastName = parts.length > 1 ? parts.slice(1).join(" ") : "";
      setPersonal(p => ({ ...p, firstName, lastName, email: candidateUser.email }));
    }
  }, [candidateUser]);

  // Show auth gate if not logged in
  if (!authReady) {
    return <div className="min-h-screen bg-[#EAF8FC] grid place-items-center text-sm text-gray-500">Checking sign-in…</div>;
  }
  if (!candidateUser) {
    return <AuthGate jobId={jobId} role={role} onAuth={user => setCandidateUser(user)} />;
  }

  const updatePersonal = (k: string, v: string) => setPersonal(p => ({ ...p, [k]: v }));
  const updateExperience = (k: string, v: string) => setExperience(p => ({ ...p, [k]: v }));
  const updateDocs = (k: string, v: string) => setDocs(p => ({ ...p, [k]: v }));
  const updateDocsFile = (k: string, f: File | null) => setDocs(p => ({ ...p, [k]: f }));

  const canNext = () => {
    if (step === 0) return !!(personal.firstName && personal.lastName && personal.email && personal.location);
    if (step === 1) return !!experience.experience;
    if (step === 2) return !!docs.resume;
    return true;
  };

  const handleSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    const now = new Date().toISOString();
    const appId = `APP-${Date.now()}`;

    try {
    // Duplicate check — always run regardless of jobId
    const dupQuery = supabase.from("candidate_applications")
      .select("id").eq("candidate_id", candidateUser.id);
    if (jobId) dupQuery.eq("job_id", jobId);
    else dupQuery.eq("role", role || "Open Role");
    const { data: existing, error: duplicateError } = await dupQuery.maybeSingle();
    if (duplicateError) throw new Error(duplicateError.message);
    if (existing) { alert("You have already applied for this position."); setSubmitting(false); return; }

    // Resume files remain private; the database stores a Storage path, not a public URL.
    let resumeUrl: string | null = null;
    if (docs.resume && getAppMode() !== "demo") {
      const safeName = docs.resume.name.replace(/\s+/g, "_").replace(/[^a-zA-Z0-9._-]/g, "");
      const path = `${candidateUser.id}/${appId}_${safeName}`;
      const { error: uploadError } = await supabase.storage.from("resumes").upload(path, docs.resume, { upsert: false });
      if (uploadError) throw new Error(`Resume upload failed: ${uploadError.message}`);
      resumeUrl = path;
    }

    const app: Application = {
      id: appId,
      jobId: jobId || "J-00",
      role: role || "Open Role",
      appliedAt: now,
      status: "Applied",
      timeline: [{ stage: "Applied", date: now, note: "Application received. Under review." }],
      personal,
      experience,
      resumeUrl: resumeUrl ?? undefined,
    };

    // The database trigger creates the HR pipeline entry from this application.
    await dbSaveApplication(candidateUser.id, app);

      setSubmitted(true);
    } catch (err: any) {
      alert(err.message ?? "Submission failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-[#EAF8FC] flex flex-col">
        <header className="border-b bg-white">
          <div className="max-w-3xl mx-auto px-4 h-14 flex items-center gap-2 font-semibold">
            <Building2 className="h-5 w-5 text-[#1686D9]" />
            <span className="font-black text-[#123B60]">PineXtoken Labs</span>
          </div>
        </header>
        <div className="flex-1 flex items-center justify-center px-4">
          <div className="text-center max-w-md">
            <div className="h-16 w-16 rounded-full bg-green-100 grid place-items-center mx-auto mb-4">
              <CheckCircle2 className="h-8 w-8 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold mb-2 text-[#123B60]">Application Submitted!</h2>
            <p className="text-gray-500 mb-2">
              Thanks, <strong>{personal.firstName}</strong>! We've received your application for <strong>{role}</strong>.
            </p>
            <p className="text-sm text-gray-400 mb-8">
              Track your application status in real time from your dashboard.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link to="/candidate/dashboard">
                <Button className="bg-[#1686D9] hover:bg-[#116cae] w-full sm:w-auto">Go to Dashboard</Button>
              </Link>
              <Link to="/careers">
                <Button variant="ghost" className="w-full sm:w-auto">View More Jobs</Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#EAF8FC]">
      <header className="border-b bg-white sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link to="/careers" className="flex items-center gap-2 font-semibold">
            <Building2 className="h-5 w-5 text-[#1686D9]" />
            <span className="font-black text-[#123B60] text-sm">PineXtoken Labs</span>
          </Link>
          <Link to="/careers">
            <Button variant="ghost" size="sm"><ChevronLeft className="h-4 w-4 mr-1" /> All Jobs</Button>
          </Link>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-10">
        {role && (
          <div className="flex items-center gap-3 mb-6 p-4 rounded-xl border bg-white shadow-sm">
            <div className="h-10 w-10 rounded-lg bg-[#1686D9]/10 grid place-items-center text-[#1686D9] shrink-0">
              <Briefcase className="h-5 w-5" />
            </div>
            <div>
              <div className="font-semibold text-[#123B60]">{role}</div>
              <div className="flex items-center gap-3 text-xs text-gray-400 mt-0.5">
                <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> Hyderabad / Remote</span>
                <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> Full-time</span>
                <Badge variant="secondary" className="text-xs">{jobId}</Badge>
              </div>
            </div>
          </div>
        )}

        <h1 className="text-2xl font-bold mb-1 text-[#123B60]">Apply for this role</h1>
        <p className="text-gray-400 text-sm mb-6">Fill in the form below — it takes about 5 minutes.</p>

        <StepIndicator current={step} />

        <Card className="shadow-sm">
          <CardContent className="pt-6">
            {step === 0 && <Step1 data={personal} onChange={updatePersonal} />}
            {step === 1 && <Step2 data={experience} onChange={updateExperience} />}
            {step === 2 && <Step3 data={docs} onChange={updateDocs} onFileChange={updateDocsFile} />}
            {step === 3 && <Step4 personal={personal} experience={experience} role={role || "Open Role"} />}
          </CardContent>
        </Card>

        <div className="flex justify-between mt-6">
          <Button variant="outline" onClick={() => setStep(s => s - 1)} disabled={step === 0}>
            <ChevronLeft className="h-4 w-4 mr-1" /> Back
          </Button>
          {step < STEPS.length - 1 ? (
            <Button
              className="bg-[#1686D9] hover:bg-[#116cae]"
              onClick={() => setStep(s => s + 1)}
              disabled={!canNext()}
            >
              Next <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          ) : (
            <Button className="bg-[#1686D9] hover:bg-[#116cae]" onClick={handleSubmit} disabled={submitting}>
              {submitting ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Submitting…</> : <>Submit Application <CheckCircle2 className="h-4 w-4 ml-2" /></>}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
