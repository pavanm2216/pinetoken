import { createFileRoute } from "@tanstack/react-router";
import { PortalShell } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Lock, Bell, Shield, Smartphone, Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";

export const Route = createFileRoute("/employee/settings")({ component: EmployeeSettings });

const notificationSettings = [
  { id: "leave_approval", label: "Leave approvals", desc: "When your leave is approved or rejected", email: true, push: true, sms: false },
  { id: "payslip", label: "Payslip available", desc: "When a new payslip is generated", email: true, push: true, sms: false },
  { id: "task_assigned", label: "Task assigned", desc: "When a new task is assigned to you", email: false, push: true, sms: false },
  { id: "announcements", label: "Company announcements", desc: "New company-wide announcements", email: true, push: false, sms: false },
  { id: "ticket_update", label: "Support ticket updates", desc: "When your ticket status changes", email: true, push: true, sms: true },
  { id: "birthday", label: "Birthday reminders", desc: "Colleague birthday notifications", email: false, push: true, sms: false },
  { id: "training_due", label: "Training due reminders", desc: "Reminders for upcoming training deadlines", email: true, push: true, sms: false },
];

function EmployeeSettings() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState(notificationSettings);
  const [showPwd, setShowPwd] = useState<Record<string, boolean>>({});
  const [pwd, setPwd] = useState({ current: "", new: "", confirm: "" });
  const [saving, setSaving] = useState(false);

  const toggle = (id: string, channel: "email" | "push" | "sms") => {
    setNotifications(notifications.map((n) => n.id === id ? { ...n, [channel]: !n[channel] } : n));
  };

  const handlePasswordUpdate = async () => {
    if (!pwd.current) return toast.error("Enter your current password");
    if (pwd.new.length < 8) return toast.error("New password must be at least 8 characters");
    if (pwd.new !== pwd.confirm) return toast.error("Passwords do not match");

    setSaving(true);
    // Re-authenticate with current password first
    const { error: signInErr } = await supabase.auth.signInWithPassword({
      email: user!.email,
      password: pwd.current,
    });
    if (signInErr) { setSaving(false); return toast.error("Current password is incorrect"); }

    // Update to new password
    const { error: updateErr } = await supabase.auth.updateUser({ password: pwd.new });
    if (updateErr) { setSaving(false); return toast.error(updateErr.message); }

    setSaving(false);
    setPwd({ current: "", new: "", confirm: "" });
    toast.success("Password updated successfully");
  };

  return (
    <PortalShell role="employee" title="Settings" subtitle="Password, notifications and security">
      <Tabs defaultValue="password">
        <TabsList>
          <TabsTrigger value="password" className="gap-1"><Lock className="h-3.5 w-3.5" /> Password</TabsTrigger>
          <TabsTrigger value="notifications" className="gap-1 hidden"><Bell className="h-3.5 w-3.5" /> Notifications</TabsTrigger>
          <TabsTrigger value="security" className="gap-1 hidden"><Shield className="h-3.5 w-3.5" /> Security</TabsTrigger>
        </TabsList>

        <TabsContent value="password">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Lock className="h-4 w-4" /> Change Password</CardTitle></CardHeader>
            <CardContent className="max-w-md space-y-4">
              {[
                { key: "current", label: "Current password", placeholder: "Enter current password" },
                { key: "new", label: "New password", placeholder: "Min 8 characters" },
                { key: "confirm", label: "Confirm new password", placeholder: "Repeat new password" },
              ].map(f => (
                <div key={f.key} className="space-y-2">
                  <Label>{f.label}</Label>
                  <div className="relative">
                    <Input
                      type={showPwd[f.key] ? "text" : "password"}
                      placeholder={f.placeholder}
                      className="pr-9"
                      value={pwd[f.key as keyof typeof pwd]}
                      onChange={e => setPwd(p => ({ ...p, [f.key]: e.target.value }))}
                    />
                    <button type="button" onClick={() => setShowPwd(s => ({ ...s, [f.key]: !s[f.key] }))} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                      {showPwd[f.key] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              ))}
              <div className="text-xs text-muted-foreground space-y-1">
                <div>Password must contain:</div>
                <ul className="list-disc list-inside space-y-0.5 ml-2">
                  <li>At least 8 characters</li>
                  <li>One uppercase letter</li>
                  <li>One number</li>
                  <li>One special character</li>
                </ul>
              </div>
              <Button onClick={handlePasswordUpdate} disabled={saving}>
                {saving ? "Updating…" : "Update Password"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Bell className="h-4 w-4" /> Notification Preferences</CardTitle>
              <p className="text-sm text-muted-foreground">Choose how you want to be notified for each event.</p>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-4 gap-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-4 px-1">
                <div className="col-span-2">Event</div>
                <div className="text-center">Email</div>
                <div className="text-center">Push</div>
              </div>
              <div className="space-y-1">
                {notifications.map((n, i) => (
                  <div key={n.id}>
                    {i > 0 && <Separator className="my-3" />}
                    <div className="grid grid-cols-4 gap-4 items-center px-1">
                      <div className="col-span-2">
                        <div className="text-sm font-medium">{n.label}</div>
                        <div className="text-xs text-muted-foreground">{n.desc}</div>
                      </div>
                      <div className="flex justify-center">
                        <Switch checked={n.email} onCheckedChange={() => toggle(n.id, "email")} />
                      </div>
                      <div className="flex justify-center">
                        <Switch checked={n.push} onCheckedChange={() => toggle(n.id, "push")} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-6">
                <Button>Save Preferences</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><Smartphone className="h-4 w-4" /> Two-Factor Authentication</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between rounded-lg border p-4">
                  <div>
                    <div className="font-medium text-sm">Authenticator App</div>
                    <div className="text-xs text-muted-foreground">Google Authenticator or Authy</div>
                  </div>
                  <Switch />
                </div>
                <div className="flex items-center justify-between rounded-lg border p-4">
                  <div>
                    <div className="font-medium text-sm">SMS OTP</div>
                    <div className="text-xs text-muted-foreground">+91 98765 ••••10</div>
                  </div>
                  <Switch defaultChecked />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><Shield className="h-4 w-4" /> Active Sessions</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {[
                  { device: "MacBook Pro — Chrome", location: "Bengaluru, IN", time: "Now", current: true },
                  { device: "iPhone 15 Pro — Safari", location: "Bengaluru, IN", time: "2h ago", current: false },
                  { device: "Windows PC — Edge", location: "Pune, IN", time: "3d ago", current: false },
                ].map((s) => (
                  <div key={s.device} className="flex items-center justify-between rounded-lg border p-3">
                    <div>
                      <div className="text-sm font-medium">{s.device}</div>
                      <div className="text-xs text-muted-foreground">{s.location} · {s.time}</div>
                    </div>
                    {s.current
                      ? <span className="text-xs text-emerald-600 font-medium">Current</span>
                      : <Button variant="ghost" size="sm" className="text-rose-600 hover:text-rose-700">Revoke</Button>}
                  </div>
                ))}
                <Button variant="outline" className="w-full text-rose-600 hover:text-rose-700">Sign out all other sessions</Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

      </Tabs>
    </PortalShell>
  );
}
