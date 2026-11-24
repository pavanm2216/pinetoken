import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth, getLoginRedirect, roleHome } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Loader2, ArrowRight, RefreshCw, Copy, Eye, EyeOff } from "lucide-react";
import { z } from "zod";
import { supabase } from "@/lib/supabase";
import { BrandLogo } from "@/components/brand-logo";

function genPassword() {
  return Array.from(crypto.getRandomValues(new Uint8Array(12)))
    .map(b => "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#".charAt(b % 58))
    .join("");
}

function ChangePasswordDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [email, setEmail] = useState("");
  const [currentPass, setCurrentPass] = useState("");
  const [newPass, setNewPass] = useState(genPassword());
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(true);
  const [verified, setVerified] = useState(false);
  const [loading, setLoading] = useState(false);

  const reset = () => { setEmail(""); setCurrentPass(""); setNewPass(genPassword()); setVerified(false); setShowCurrent(false); setShowNew(true); };
  const handleClose = () => { reset(); onClose(); };

  // Step 1 — verify current password
  const handleVerify = async () => {
    if (!email || !currentPass) { toast.error("Enter your email and current password"); return; }
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password: currentPass });
      if (error) throw new Error("Current password is incorrect.");
      setVerified(true);
      toast.success("Identity verified. Set your new password.");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Step 2 — update to new password (user is already signed in from step 1 verify)
  const handleUpdate = async () => {
    if (newPass.length < 8) { toast.error("Password must be at least 8 characters"); return; }
    setLoading(true);
    try {
      // updateUser works here because handleVerify signed the user in
      const { data: { user: authUser }, error } = await supabase.auth.updateUser({ password: newPass });
      if (error) throw new Error(error.message);

      if (!authUser?.id) throw new Error("Supabase Auth did not confirm the password update.");
      await supabase.auth.signOut();

      toast.success("Password updated! Please log in with your new password.");
      handleClose();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{verified ? "Set New Password" : "Change Password"}</DialogTitle>
        </DialogHeader>

        {!verified ? (
          <div className="space-y-4 py-1">
            <p className="text-xs text-muted-foreground">Enter your email and current password to verify your identity before changing your password.</p>
            <div className="space-y-1.5">
              <Label>Work Email</Label>
              <Input type="email" placeholder="you@company.com" value={email} onChange={e => setEmail(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Current Password</Label>
              <div className="relative">
                <Input type={showCurrent ? "text" : "password"} placeholder="Your current password" value={currentPass} onChange={e => setCurrentPass(e.target.value)} className="pr-9" />
                <button type="button" onClick={() => setShowCurrent(v => !v)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground">
                  {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={handleClose}>Cancel</Button>
              <Button onClick={handleVerify} disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Verify"}
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <div className="space-y-4 py-1">
            <p className="text-xs text-muted-foreground">Generate a new password or click 🔄 to get a different one, then copy and save it.</p>
            <div className="space-y-1.5">
              <Label>New Password</Label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Input type={showNew ? "text" : "password"} value={newPass} onChange={e => setNewPass(e.target.value)} className="pr-9 font-mono text-sm" />
                  <button type="button" onClick={() => setShowNew(v => !v)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground">
                    {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <Button type="button" variant="outline" size="icon" onClick={() => setNewPass(genPassword())} title="Generate new">
                  <RefreshCw className="h-4 w-4" />
                </Button>
                <Button type="button" variant="outline" size="icon" onClick={() => { navigator.clipboard.writeText(newPass); toast.success("Copied!"); }} title="Copy">
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={handleClose}>Cancel</Button>
              <Button onClick={handleUpdate} disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Update Password"}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export const Route = createFileRoute("/login")({
  validateSearch: z.object({ email: z.string().optional() }),
  component: LoginPage,
});

function LoginPage() {
  const { login, setMode, setDemoRole } = useAuth();
  const navigate = useNavigate();
  const { email: prefillEmail } = Route.useSearch();
  const [email, setEmail] = useState(prefillEmail ?? "");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (prefillEmail) setEmail(prefillEmail);
  }, [prefillEmail]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const u = await login(email, password);
      toast.success(`Welcome, ${u.name}!`);
      navigate({ to: getLoginRedirect(u), replace: true });
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background">
      <div className="hidden lg:flex relative overflow-hidden bg-gradient-to-br from-[#16BDEB] via-[#1686D9] to-[#123B60] text-white">
        <div className="absolute inset-0 opacity-30" style={{ backgroundImage: "radial-gradient(circle at 20% 20%, white 1px, transparent 1px)", backgroundSize: "24px 24px" }} />
        <div className="relative flex flex-col justify-between p-12 w-full">
          <div className="flex items-center gap-3">
            <BrandLogo className="h-auto w-[160px] object-center" />
          </div>
          <div>
            <h2 className="text-4xl font-bold leading-tight">The operating system for modern People Ops.</h2>
            <p className="mt-4 text-white/80 max-w-md">Trusted by 8,000+ enterprises across finance, healthcare and tech to run hire-to-retire workflows on a single, secure platform — powered by PineXtoken Labs.</p>
            <div className="mt-8 grid grid-cols-3 gap-4 max-w-md">
              {[["12M+", "Payslips/yr"], ["99.99%", "Uptime SLA"], ["120+", "Countries"]].map(([v, l]) => (
                <div key={l} className="rounded-xl bg-white/10 backdrop-blur p-4">
                  <div className="text-2xl font-bold">{v}</div>
                  <div className="text-xs text-white/70">{l}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="text-xs text-white/80">© 2026 PineXtoken Labs · SOC 2 · ISO 27001 · GDPR</div>
        </div>
      </div>

      <div className="flex items-center justify-center p-6 md:p-12">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-8 flex items-center gap-3">
            <BrandLogo className="h-auto w-[160px] object-center" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Sign in</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {prefillEmail ? "Account created! Enter your password to continue." : "Access your workspace with your work email."}
          </p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Work email</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input id="password" type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} required autoFocus={!!prefillEmail} className="pr-9" />
                <button type="button" onClick={() => setShowPassword(v => !v)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Sign in <ArrowRight className="ml-2 h-4 w-4" /></>}
            </Button>
            <button type="button" onClick={() => setChangePasswordOpen(true)} className="text-sm text-muted-foreground hover:text-foreground underline-offset-4 hover:underline w-full text-center">
              Change password (current password required)
            </button>
          </form>

          <p className="mt-4 text-center text-sm text-muted-foreground">
            New to Pinex Token HRMS?{" "}
            <Link to="/register" className="font-medium text-[#1686D9] hover:underline">
              Sign up
            </Link>
          </p>

          <div className="mt-6 border-t pt-5">
            <p className="mb-3 text-xs text-muted-foreground">
              Explore the workspace with fictional sample records. No employee database is needed.
            </p>
            <Button
              type="button"
              variant="outline"
              className="w-full border-amber-500/50 text-amber-700 hover:bg-amber-500/10 dark:text-amber-300"
              onClick={() => {
                setDemoRole("admin");
                setMode("demo");
                navigate({ to: roleHome.admin, replace: true });
              }}
            >
              Open Demo Mode
            </Button>
          </div>

          <ChangePasswordDialog open={changePasswordOpen} onClose={() => setChangePasswordOpen(false)} />
        </div>
      </div>
    </div>
  );
}
