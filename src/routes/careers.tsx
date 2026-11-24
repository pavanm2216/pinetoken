import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { ChevronDown, MapPin, Clock, ArrowRight, UserCircle, X, Briefcase, DollarSign, User, Building2 } from "lucide-react";
import { dbGetJobs, type DBJob } from "@/lib/supabase-hr";
import { Button } from "@/components/ui/button";
import { Header } from "@/components/landing/Header";
import { Footer } from "@/components/landing/Sections";
import { getCandidateUser, type CandidateUser } from "@/lib/candidate-store";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/careers")({ component: CareersPage });

const perks = [
  { icon: "💰", label: "Competitive Pay" },
  { icon: "🏥", label: "Health Insurance" },
  { icon: "🎓", label: "Learning Budget" },
  { icon: "🌍", label: "Remote Options" },
  { icon: "⚡", label: "Fast Growth" },
  { icon: "🏆", label: "Recognition" },
];


const faqs = [
  { q: "What is the hiring process like?", a: "Our process typically involves an initial screening call, a technical/skills assessment, and 2–3 interview rounds with the team and leadership. We aim to complete the process within 2–3 weeks." },
  { q: "Do you support remote work?", a: "Yes! Many of our roles are remote-friendly or hybrid. Each job listing specifies the work arrangement. We have team members across India and globally." },
  { q: "What growth opportunities are available?", a: "We invest heavily in our people. Every employee gets a ₹50,000/year learning budget, access to certifications, mentorship programs, and clear career progression paths." },
  { q: "How do I apply?", a: "Click 'Apply Now' on any role you're interested in. Fill out the short application form and upload your resume. Our HR team will reach out within 5–7 business days." },
  { q: "Do you hire freshers?", a: "For select roles, yes. We run a Graduate Trainee Program for top engineering graduates. Keep an eye on our careers page for those openings." },
];

function JobDetailModal({ job, onClose, alreadyApplied }: { job: DBJob | null; onClose: () => void; alreadyApplied: boolean }) {
  if (!job) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
      <div
        className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-[#123B60] to-[#2d1b3d] rounded-t-2xl p-6">
          <button onClick={onClose} className="absolute top-4 right-4 text-white/60 hover:text-white transition-colors">
            <X className="h-5 w-5" />
          </button>
          <div className="w-12 h-12 rounded-xl bg-[#1686D9] flex items-center justify-center mb-3">
            <Briefcase className="h-6 w-6 text-white" />
          </div>
          <h2 className="text-xl font-bold text-white">{job.role}</h2>
          <p className="text-white/50 text-sm mt-1">{job.dept}</p>
        </div>

        {/* Details */}
        <div className="p-6 space-y-5">
          <div className="grid grid-cols-2 gap-3">
            {[
              { icon: MapPin,     label: "Location",   value: job.loc },
              { icon: Clock,      label: "Type",       value: job.type },
              { icon: DollarSign, label: "Salary",     value: job.salary },
              { icon: User,       label: "Manager",    value: job.manager },
              { icon: Building2,  label: "Department", value: job.dept },
              { icon: Clock,      label: "Posted",     value: job.posted },
            ].filter(d => d.value).map(({ icon: Icon, label, value }) => (
              <div key={label} className="bg-gray-50 rounded-xl p-3">
                <div className="flex items-center gap-1.5 text-xs text-gray-400 mb-1">
                  <Icon className="h-3 w-3" /> {label}
                </div>
                <p className="text-sm font-semibold text-[#123B60]">{value}</p>
              </div>
            ))}
          </div>

          {job.description && (
            <div>
              <h4 className="text-sm font-semibold text-[#123B60] mb-2">Job Description</h4>
              <p className="text-sm text-gray-500 leading-relaxed whitespace-pre-line">{job.description}</p>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-600 hover:bg-gray-50 transition-colors"
            >
              Close
            </button>
            <Link to="/apply" search={{ jobId: job.id, role: job.role }} className={(alreadyApplied || (job.status !== "Active" && job.status !== "Open")) ? "pointer-events-none flex-1" : "flex-1"}>
              <button
                disabled={alreadyApplied || (job.status !== "Active" && job.status !== "Open")}
                className={`w-full py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                  alreadyApplied
                    ? "bg-green-100 text-green-700 cursor-not-allowed"
                    : job.status === "Active" || job.status === "Open"
                    ? "bg-[#1686D9] hover:bg-[#116cae] text-white"
                    : job.status === "Paused"
                    ? "bg-yellow-100 text-yellow-700 cursor-not-allowed"
                    : "bg-gray-100 text-gray-400 cursor-not-allowed"
                }`}
              >
                {alreadyApplied
                  ? "✓ Already Applied"
                  : job.status === "Active" || job.status === "Open"
                  ? <>Apply Now <ArrowRight className="h-4 w-4" /></>
                  : job.status === "Paused"
                  ? "⏸ Temporarily Paused"
                  : "✓ Position Filled"}
              </button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function FAQItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-gray-200 last:border-0">
      <button
        className="w-full flex items-center justify-between py-4 text-left gap-4"
        onClick={() => setOpen(o => !o)}
      >
        <span className="font-medium text-[#123B60] text-sm sm:text-base">{q}</span>
        <ChevronDown className={`h-4 w-4 text-gray-400 shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <p className="pb-4 text-sm text-gray-500 leading-relaxed">{a}</p>
      )}
    </div>
  );
}

function CareersPage() {
  const [candidateUser, setCandidateUser] = useState<CandidateUser | null>(null);
  const [jobs, setJobs] = useState<DBJob[]>([]);
  const [selectedJob, setSelectedJob] = useState<DBJob | null>(null);
  const [appliedJobIds, setAppliedJobIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    let active = true;
    void getCandidateUser().then(async user => {
      if (!active) return;
      setCandidateUser(user);
      if (user) {
        const { data, error } = await supabase.from("candidate_applications")
          .select("job_id").eq("candidate_id", user.id);
        if (error) throw new Error(error.message);
        if (active && data) setAppliedJobIds(new Set(data.map((row: any) => row.job_id).filter(Boolean)));
      }
    }).catch(error => {
      if (active) console.error(error);
    });
    dbGetJobs()
      .then(rows => setJobs(rows.filter(j => !j.status || j.status === "Active" || j.status === "Open" || j.status === "Paused" || j.status === "Closed")))
      .catch(console.error);
    return () => { active = false; };
  }, []);

  const trackBtn = candidateUser ? (
    <Link to="/candidate/dashboard">
      <button className="flex items-center gap-1.5 bg-[#1686D9] hover:bg-[#116cae] text-white text-[13px] font-semibold px-4 py-2 rounded-full transition-colors">
        <UserCircle className="h-3.5 w-3.5" /> My Applications
      </button>
    </Link>
  ) : (
    <Link to="/candidate/login">
      <button className="flex items-center gap-1.5 bg-[#1686D9] hover:bg-[#116cae] text-white text-[13px] font-semibold px-4 py-2 rounded-full transition-colors">
        <UserCircle className="h-3.5 w-3.5" /> Track My Application
      </button>
    </Link>
  );

  return (
    <div className="min-h-screen bg-[#EAF8FC] font-sans">
      <Header extraAction={trackBtn} />
      <JobDetailModal job={selectedJob} onClose={() => setSelectedJob(null)} alreadyApplied={selectedJob ? appliedJobIds.has(selectedJob.id) : false} />

      {/* Hero */}
      <section className="bg-gradient-to-br from-[#123B60] via-[#16213e] to-[#0f3460] text-white py-20 px-4 text-center">
        <div className="max-w-3xl mx-auto">
          <div className="inline-block bg-[#1686D9]/20 text-[#ff6b8a] text-xs font-semibold tracking-widest uppercase px-4 py-1.5 rounded-full mb-5 border border-[#1686D9]/30">
            We're Hiring
          </div>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight mb-4 leading-tight">
            Join Our Team
          </h1>
          <p className="text-white/70 text-lg max-w-xl mx-auto mb-8">
            Build the future of technology with us. We're always looking for talented people.
          </p>
        </div>
      </section>

      {/* Perks */}
      <section className="bg-white border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-4 py-10 grid grid-cols-3 sm:grid-cols-6 gap-6">
          {perks.map(p => (
            <div key={p.label} className="flex flex-col items-center gap-2 text-center">
              <div className="text-3xl">{p.icon}</div>
              <div className="text-xs font-semibold text-[#123B60]">{p.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Job Listings */}
      <section className="max-w-4xl mx-auto px-4 py-14">
        <h2 className="text-2xl font-black text-[#123B60] mb-8 text-center">Open Positions</h2>
        <div className="space-y-4">
          {jobs.length === 0 && (
            <p className="text-center text-gray-400 py-10">No open positions at the moment. Check back soon!</p>
          )}
          {jobs.map(j => {
            const alreadyApplied = appliedJobIds.has(j.id);
            return (
            <div
              key={j.id}
              onClick={() => setSelectedJob(j)}
              className="bg-white rounded-2xl border border-gray-200 shadow-sm hover:shadow-md hover:border-[#1686D9]/30 transition-all p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer"
            >
              <div>
                <h3 className="font-bold text-[#123B60] text-base mb-2">{j.role}</h3>
                <div className="flex items-center gap-4 text-xs text-gray-500 flex-wrap">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3 w-3" /> {j.loc}
                  </span>
                  {j.type && (
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {j.type}
                    </span>
                  )}
                  <span className="bg-green-50 text-green-700 border border-green-200 px-2 py-0.5 rounded-full text-[11px] font-medium">
                    {j.dept ?? "General"}
                  </span>
                </div>
              </div>
              <button
                onClick={e => { e.stopPropagation(); setSelectedJob(j); }}
                className={`flex items-center gap-1.5 text-sm font-semibold px-4 py-2 rounded-xl shrink-0 transition-colors ${
                  alreadyApplied
                    ? "bg-green-100 text-green-700 cursor-not-allowed"
                    : j.status === "Active" || j.status === "Open"
                    ? "bg-[#1686D9] hover:bg-[#116cae] text-white"
                    : j.status === "Paused"
                    ? "bg-yellow-100 text-yellow-700 cursor-not-allowed"
                    : "bg-gray-100 text-gray-400 cursor-not-allowed"
                }`}
                disabled={alreadyApplied || (j.status !== "Active" && j.status !== "Open")}
              >
                {alreadyApplied
                  ? "✓ Already Applied"
                  : j.status === "Active" || j.status === "Open"
                  ? <>{"View & Apply"} <ArrowRight className="h-3.5 w-3.5" /></>
                  : j.status === "Paused"
                  ? "⏸ Temporarily Paused"
                  : "✓ Position Filled"}
              </button>
            </div>
            );
          })}
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-3xl mx-auto px-4 pb-16">
        <h2 className="text-2xl font-black text-[#123B60] mb-6 text-center">FAQ</h2>
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm px-6">
          {faqs.map(f => <FAQItem key={f.q} q={f.q} a={f.a} />)}
        </div>
      </section>

      <Footer />
    </div>
  );
}
