import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { ArrowRight, Loader2, CheckCircle2, User, Mail, Lock, Eye, EyeOff, Phone } from "lucide-react";
import { registerCandidate, getCandidateUser } from "@/lib/candidate-store";
import { BrandLogo } from "@/components/brand-logo";

export const Route = createFileRoute("/candidate/register")({ component: CandidateRegister });

function CandidateRegister() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    const prefill = localStorage.getItem("candidate_prefill_email") || "";
    if (prefill) setForm(f => ({ ...f, email: prefill }));
    void getCandidateUser().then(user => {
      if (user) navigate({ to: "/candidate/dashboard" });
    }).catch(err => setError(err instanceof Error ? err.message : "Unable to check your sign-in."));
  }, []);

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirm) { setError("Passwords do not match."); return; }
    if (form.password.length < 6) { setError("Password must be at least 6 characters."); return; }
    setLoading(true);
    try {
      await registerCandidate(form.name.trim(), form.email.trim(), form.password, form.phone.trim());
      localStorage.removeItem("candidate_prefill_email");
      navigate({ to: "/candidate/dashboard" });
    } catch (err: any) {
      setError(err.message ?? "Registration failed. Please try again.");
      setLoading(false);
    }
  };

  const perks = [
    { icon: CheckCircle2, text: "Track all your applications in real-time" },
    { icon: CheckCircle2, text: "Get instant status update notifications" },
    { icon: CheckCircle2, text: "View & manage interview schedules" },
    { icon: CheckCircle2, text: "Accept or decline offers digitally" },
  ];

  return (
    <div className="min-h-screen flex">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-[#123B60] relative overflow-hidden flex-col justify-between p-12">
        {/* background decoration */}
        <div className="absolute inset-0">
          <div className="absolute top-[-80px] right-[-80px] w-[400px] h-[400px] rounded-full bg-[#1686D9]/20 blur-3xl" />
          <div className="absolute bottom-[-60px] left-[-60px] w-[300px] h-[300px] rounded-full bg-[#1686D9]/10 blur-3xl" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-white/[0.02] border border-white/5" />
        </div>

        <div className="relative z-10">
          <Link to="/careers" className="flex items-center gap-3">
            <BrandLogo className="h-auto w-[160px] object-center" />
          </Link>
        </div>

        <div className="relative z-10 space-y-8">
          <div>
            <h2 className="text-4xl font-bold text-white leading-tight">
              Your career journey<br />
              <span className="text-[#1686D9]">starts here.</span>
            </h2>
            <p className="text-white/50 mt-3 text-sm leading-relaxed">
              Join candidates managing their applications with PineXtoken Labs' candidate portal.
            </p>
          </div>

          <div className="space-y-3">
            {perks.map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full bg-[#1686D9]/20 flex items-center justify-center shrink-0">
                  <Icon className="h-3.5 w-3.5 text-[#1686D9]" />
                </div>
                <span className="text-white/70 text-sm">{text}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10">
          <div className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-2xl p-4">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#1686D9] to-[#16BDEB] flex items-center justify-center text-white font-bold text-sm shrink-0">
              TC
            </div>
            <div>
              <p className="text-white text-sm font-medium">Trusted by candidates</p>
              <p className="text-white/40 text-xs">500+ active applications tracked monthly</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 bg-[#EAF8FC] flex flex-col">
        {/* top bar — always visible */}
        <div className="border-b bg-white px-6 h-14 flex items-center justify-between">
          <Link to="/careers" className="flex items-center gap-2.5 lg:invisible">
            <BrandLogo className="h-auto w-[72px] object-center" />
          </Link>
          <span className="text-sm text-gray-500">Already have an account?{" "}
            <Link to="/candidate/login" className="text-[#1686D9] font-semibold hover:underline">Sign in</Link>
          </span>
        </div>

        <div className="flex-1 flex items-center justify-center px-6 py-10">
          <div className="w-full max-w-[420px]">

            <div className="mb-8">
              <h1 className="text-3xl font-bold text-[#123B60]">Create account</h1>
              <p className="text-gray-400 text-sm mt-1.5">Fill in your details to get started</p>
            </div>

            <form onSubmit={submit} className="space-y-4">
              {/* Name */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Jane Smith"
                    value={form.name}
                    onChange={e => set("name", e.target.value)}
                    required
                    className="pl-9 h-11 border-gray-200 focus:border-[#1686D9] focus:ring-[#1686D9]/20 focus:ring-2 rounded-xl"
                  />
                </div>
              </div>

              {/* Email */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    type="email"
                    placeholder="jane@email.com"
                    value={form.email}
                    onChange={e => set("email", e.target.value)}
                    required
                    className="pl-9 h-11 border-gray-200 focus:border-[#1686D9] focus:ring-[#1686D9]/20 focus:ring-2 rounded-xl"
                  />
                </div>
              </div>

              {/* Phone */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Phone Number</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    type="tel"
                    placeholder="+91 9876543210"
                    value={form.phone}
                    onChange={e => set("phone", e.target.value)}
                    className="pl-9 h-11 border-gray-200 focus:border-[#1686D9] focus:ring-[#1686D9]/20 focus:ring-2 rounded-xl"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    type={showPass ? "text" : "password"}
                    placeholder="Min. 6 characters"
                    value={form.password}
                    onChange={e => set("password", e.target.value)}
                    required
                    className="pl-9 pr-10 h-11 border-gray-200 focus:border-[#1686D9] focus:ring-[#1686D9]/20 focus:ring-2 rounded-xl"
                  />
                  <button type="button" onClick={() => setShowPass(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Confirm Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    type={showConfirm ? "text" : "password"}
                    placeholder="Repeat password"
                    value={form.confirm}
                    onChange={e => set("confirm", e.target.value)}
                    required
                    className="pl-9 pr-10 h-11 border-gray-200 focus:border-[#1686D9] focus:ring-[#1686D9]/20 focus:ring-2 rounded-xl"
                  />
                  <button type="button" onClick={() => setShowConfirm(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                  <p className="text-sm text-red-600">{error}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 mt-2 bg-[#1686D9] hover:bg-[#116cae] disabled:opacity-60 text-white font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Create Account <ArrowRight className="h-4 w-4" /></>}
              </button>
            </form>

            <p className="text-center text-xs text-gray-400 mt-6">
              This is the <strong className="text-gray-500">Candidate Portal</strong>. Employee?{" "}
              <Link to="/login" className="text-[#1686D9] hover:underline">Sign in here</Link>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
