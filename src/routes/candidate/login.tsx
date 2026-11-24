import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { ArrowRight, Loader2, Mail, Lock, Eye, EyeOff, ShieldCheck, Bell, CalendarCheck, FileText } from "lucide-react";
import { loginCandidate, getCandidateUser } from "@/lib/candidate-store";
import { supabase } from "@/lib/supabase";
import { BrandLogo } from "@/components/brand-logo";

function ForgotPasswordModal({ onClose }: { onClose: () => void }) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleReset = async () => {
    if (!email) { setError("Enter your email."); return; }
    setLoading(true); setError("");
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/set-password`,
      });
      if (resetError) throw new Error(resetError.message);
      alert("If an account exists for that email, a password reset link has been sent.");
      onClose();
    } catch (err: any) { setError(err.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4">
        <h2 className="font-bold text-[#123B60] text-lg">Reset Password</h2>
        <p className="text-xs text-gray-400">Enter your registered email address. Supabase will email you a secure reset link.</p>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input type="email" placeholder="your@email.com" value={email} onChange={e => setEmail(e.target.value)} className="pl-9 h-11 rounded-xl" />
        </div>

        {error && <p className="text-xs text-red-500 bg-red-50 rounded-lg px-3 py-2">{error}</p>}

        <div className="flex gap-2 pt-1">
          <button onClick={onClose} className="flex-1 h-10 rounded-xl border border-gray-200 text-sm text-gray-500 hover:bg-gray-50">Cancel</button>
          <button
            onClick={handleReset}
            disabled={loading}
            className="flex-1 h-10 rounded-xl bg-[#1686D9] hover:bg-[#116cae] text-white text-sm font-semibold disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Send Reset Link"}
          </button>
        </div>
      </div>
    </div>
  );
}

export const Route = createFileRoute("/candidate/login")({ component: CandidateLogin });

function CandidateLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);

  useEffect(() => {
    const prefill = localStorage.getItem("candidate_prefill_email") || "";
    if (prefill) setEmail(prefill);
    void getCandidateUser().then(user => {
      if (user) navigate({ to: "/candidate/dashboard" });
    }).catch(err => setError(err instanceof Error ? err.message : "Unable to check your sign-in."));
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email || !password) { setError("Please enter your email and password."); return; }
    setLoading(true);
    try {
      await loginCandidate(email.trim(), password);
      localStorage.removeItem("candidate_prefill_email");
      navigate({ to: "/candidate/dashboard" });
    } catch (err: any) {
      setError(err.message ?? "Login failed. Please try again.");
      setLoading(false);
    }
  };

  const perks = [
    { icon: ShieldCheck,    text: "Secure & encrypted candidate portal" },
    { icon: Bell,           text: "Real-time application status updates" },
    { icon: CalendarCheck,  text: "Interview schedule at a glance" },
    { icon: FileText,       text: "Digital offer letter management" },
  ];

  return (
    <div className="min-h-screen flex">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-[#123B60] relative overflow-hidden flex-col justify-between p-12">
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
              Welcome back to<br />
              <span className="text-[#1686D9]">your portal.</span>
            </h2>
            <p className="text-white/50 mt-3 text-sm leading-relaxed">
              Sign in to track your applications, interviews, and offers — all in one place.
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
          <span className="text-sm text-gray-500">New here?{" "}
            <Link to="/candidate/register" className="text-[#1686D9] font-semibold hover:underline">Create account</Link>
          </span>
        </div>

        <div className="flex-1 flex items-center justify-center px-6 py-10">
          <div className="w-full max-w-[420px]">

            <div className="mb-8">
              <h1 className="text-3xl font-bold text-[#123B60]">Sign in</h1>
              <p className="text-gray-400 text-sm mt-1.5">Enter your credentials to access your dashboard</p>
            </div>

            <form onSubmit={submit} className="space-y-4">
              {/* Email */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    type="email"
                    placeholder="jane@email.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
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
                    placeholder="Your password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    required
                    className="pl-9 pr-10 h-11 border-gray-200 focus:border-[#1686D9] focus:ring-[#1686D9]/20 focus:ring-2 rounded-xl"
                  />
                  <button type="button" onClick={() => setShowPass(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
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
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Sign In <ArrowRight className="h-4 w-4" /></>}
              </button>
              <button type="button" onClick={() => setForgotOpen(true)} className="w-full text-center text-sm text-gray-400 hover:text-[#1686D9] transition-colors mt-1">
                Forgot password?
              </button>
            </form>

            {forgotOpen && <ForgotPasswordModal onClose={() => setForgotOpen(false)} />}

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
