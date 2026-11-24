import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { getLoginRedirect, useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2, Eye, EyeOff } from "lucide-react";

export const Route = createFileRoute("/register")({ component: RegisterPage });

function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", company: "PineXtoken Labs" });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const result = await register({ name: form.name, email: form.email, password: form.password });
      if (!result.authenticated) {
        toast.success("Account created. Check your email to confirm it, then sign in.");
        navigate({ to: "/login", search: { email: form.email } });
        return;
      }
      toast.success("Account created successfully.");
      navigate({ to: getLoginRedirect(result.user), replace: true });
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background">
      <div className="flex items-center justify-center p-6 md:p-12 order-2 lg:order-1">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-[#16BDEB] to-[#1686D9] grid place-items-center text-[#123B60] font-bold">P</div>
            <span className="font-semibold">PineXtoken Labs</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Create your account</h1>
          <p className="mt-2 text-sm text-muted-foreground">Start a 14-day free trial. No credit card required.</p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="name">Full name</Label>
                <Input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="company">Company</Label>
                <Input id="company" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} required />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Work email</Label>
              <Input id="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input id="password" type={showPassword ? "text" : "password"} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={4} className="pr-9" />
                <button type="button" onClick={() => setShowPassword(v => !v)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create account"}
            </Button>
            <div className="text-[11px] text-muted-foreground text-center">
              By continuing you agree to our Terms and Privacy Policy.
            </div>
          </form>

          <div className="mt-8 text-sm text-muted-foreground">
            Already have an account? <Link to="/login" className="text-foreground font-medium hover:underline">Sign in</Link>
          </div>
        </div>
      </div>

      <div className="hidden lg:flex relative overflow-hidden bg-gradient-to-br from-fuchsia-600 via-indigo-600 to-sky-500 text-white order-1 lg:order-2">
        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "linear-gradient(135deg, white 1px, transparent 1px), linear-gradient(45deg, white 1px, transparent 1px)", backgroundSize: "40px 40px" }} />
        <div className="relative p-12 flex flex-col justify-center">
          <h2 className="text-4xl font-bold leading-tight">Everything your people team needs, in one place.</h2>
          <ul className="mt-8 space-y-4 text-white/90">
            {["Global payroll in 120+ countries", "Applicant tracking with AI screening", "Goals, reviews and 360° feedback", "Enterprise-grade RBAC and SSO"].map((f) => (
              <li key={f} className="flex items-start gap-3">
                <div className="h-6 w-6 rounded-full bg-white/20 grid place-items-center text-xs mt-0.5">✓</div>
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
