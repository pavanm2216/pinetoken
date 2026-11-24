import { createFileRoute } from "@tanstack/react-router";
import { PortalShell } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { User, Lock, Bell, Palette, Eye, EyeOff, Loader2, Camera } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { getPrivateStorageUrl } from "@/lib/storage";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/profile")({ component: AdminProfile });

function AdminProfile() {
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);
  const [changingPw, setChangingPw] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({ firstName: "", lastName: "", phone: "" });
  const [pwFields, setPwFields] = useState({ current: "", newPw: "", confirm: "" });
  const [showPw, setShowPw] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!user) return;
    const parts = user.name?.split(" ") ?? [];
    setForm({ firstName: parts[0] ?? "", lastName: parts.slice(1).join(" ") ?? "", phone: "" });
    void (async () => {
      const { data, error } = await supabase.from("profiles").select("avatar_url").eq("id", user.id).single();
      if (error) throw error;
      if (data.avatar_url) setAvatarUrl(await getPrivateStorageUrl("avatars", data.avatar_url));
    })().catch((error) => toast.error(error instanceof Error ? error.message : "Unable to load avatar."));
    supabase.from("employees").select("phone").eq("auth_user_id", user.id).maybeSingle().then(({ data }) => {
      if (data?.phone) setForm((f) => ({ ...f, phone: data.phone }));
    });
  }, [user]);

  async function uploadAvatar(file: File) {
    if (!user) return;
    setUploadingAvatar(true);
    try {
      const ext = file.name.split(".").pop() || "img";
      const path = `${user.id}/avatar.${ext}`;
      const { error: uploadError } = await supabase.storage.from("avatars").upload(path, file, { upsert: true });
      if (uploadError) throw new Error(uploadError.message);
      const signedUrl = await getPrivateStorageUrl("avatars", path);
      const { error: dbError } = await supabase.from("profiles").update({ avatar_url: path }).eq("id", user.id);
      if (dbError) throw new Error(dbError.message);
      setAvatarUrl(signedUrl);
      toast.success("Avatar updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Avatar upload failed.");
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function saveProfile() {
    if (!user) return;
    setSaving(true);
    const name = `${form.firstName} ${form.lastName}`.trim();
    const [profileRes, empRes] = await Promise.all([
      supabase.from("profiles").update({ name }).eq("id", user.id),
      supabase.from("employees").update({ phone: form.phone || null }).eq("auth_user_id", user.id),
    ]);
    setSaving(false);
    if (profileRes.error) { toast.error(profileRes.error.message); return; }
    if (empRes.error) { toast.error(empRes.error.message); return; }
    // Refresh auth session so useAuth re-fetches the updated profile name
    await supabase.auth.refreshSession();
    toast.success("Profile updated");
  }

  async function changePassword() {
    if (pwFields.newPw !== pwFields.confirm) { toast.error("Passwords do not match"); return; }
    if (pwFields.newPw.length < 6) { toast.error("Password must be at least 6 characters"); return; }
    setChangingPw(true);
    const { error } = await supabase.auth.updateUser({ password: pwFields.newPw });
    setChangingPw(false);
    if (error) toast.error(error.message);
    else { toast.success("Password updated"); setPwFields({ current: "", newPw: "", confirm: "" }); }
  }

  if (!user) return null;

  const pwLabels: Record<string, string> = { current: "Current Password", newPw: "New Password", confirm: "Confirm New Password" };

  return (
    <PortalShell role="admin" title="Profile" subtitle="Manage your account, preferences, and security">
      <Tabs defaultValue="info">
        <TabsList>
          <TabsTrigger value="info">Profile Info</TabsTrigger>
          <TabsTrigger value="password">Change Password</TabsTrigger>
          <TabsTrigger value="preferences">Preferences</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
        </TabsList>

        <TabsContent value="info">
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-1">
              <CardContent className="p-6 flex flex-col items-center text-center gap-4">
                <div className="relative inline-block">
                  <Avatar className="h-20 w-20">
                    {avatarUrl && <img src={avatarUrl} alt={user.name} className="h-full w-full object-cover rounded-full" />}
                    <AvatarFallback className="text-2xl font-bold bg-gradient-to-br from-violet-500 to-indigo-500 text-white">
                      {user.name.split(" ").map((s) => s[0]).join("").toUpperCase().slice(0, 2)}
                    </AvatarFallback>
                  </Avatar>
                  <button onClick={() => fileInputRef.current?.click()}
                    className="absolute bottom-0 right-0 h-7 w-7 rounded-full bg-primary text-white flex items-center justify-center shadow hover:bg-primary/90 transition-colors">
                    {uploadingAvatar ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5" />}
                  </button>
                  <input ref={fileInputRef} type="file" accept="image/*" className="hidden"
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadAvatar(f); }} />
                </div>
                <div>
                  <div className="font-bold text-lg">{user.name}</div>
                  <div className="text-sm text-muted-foreground">{user.email}</div>
                  <Badge className="mt-2 bg-violet-100 text-violet-700 dark:bg-violet-900/20 dark:text-violet-400" variant="outline">Super Admin</Badge>
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader><CardTitle className="flex items-center gap-2"><User className="h-4 w-4" /> Personal Information</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2"><Label>First Name</Label><Input value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} /></div>
                  <div className="grid gap-2"><Label>Last Name</Label><Input value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} /></div>
                </div>
                <div className="grid gap-2"><Label>Email</Label><Input value={user.email} disabled /></div>
                <div className="grid gap-2"><Label>Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 98765 43210" /></div>
                <div className="grid gap-2"><Label>Department</Label><Input value={user.department ?? "Platform"} disabled /></div>
                <div className="grid gap-2"><Label>Designation</Label><Input value={user.jobTitle ?? "Super Admin"} disabled /></div>
                <Button disabled={saving} onClick={saveProfile}>
                  {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />} Save Changes
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="password">
          <Card className="max-w-md">
            <CardHeader><CardTitle className="flex items-center gap-2"><Lock className="h-4 w-4" /> Change Password</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              {(Object.keys(pwFields) as Array<keyof typeof pwFields>).map((key) => (
                <div key={key} className="grid gap-2">
                  <Label>{pwLabels[key]}</Label>
                  <div className="relative">
                    <Input type={showPw[key] ? "text" : "password"} className="pr-9"
                      value={pwFields[key]} onChange={(e) => setPwFields({ ...pwFields, [key]: e.target.value })} />
                    <button type="button" onClick={() => setShowPw((s) => ({ ...s, [key]: !s[key] }))}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                      {showPw[key] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              ))}
              <Button disabled={changingPw} onClick={changePassword}>
                {changingPw && <Loader2 className="h-4 w-4 mr-2 animate-spin" />} Update Password
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="preferences">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><Palette className="h-4 w-4" /> Appearance</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-2"><Label>Theme</Label>
                  <Select defaultValue="system">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="light">Light</SelectItem>
                      <SelectItem value="dark">Dark</SelectItem>
                      <SelectItem value="system">System</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2"><Label>Language</Label>
                  <Select defaultValue="en">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="en">English</SelectItem>
                      <SelectItem value="hi">Hindi</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2"><Label>Date Format</Label>
                  <Select defaultValue="dmy">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="dmy">DD/MM/YYYY</SelectItem>
                      <SelectItem value="mdy">MM/DD/YYYY</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="notifications">
          <Card className="max-w-lg">
            <CardHeader><CardTitle className="flex items-center gap-2"><Bell className="h-4 w-4" /> Notification Preferences</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {([
                ["Email — Leave requests", true],
                ["Email — Payroll alerts", true],
                ["Email — Document expiry", true],
                ["Push — New announcements", true],
                ["Push — Attendance alerts", false],
                ["Push — System alerts", true],
              ] as [string, boolean][]).map(([label, val]) => (
                <div key={label} className="flex items-center justify-between rounded-lg border p-3">
                  <span className="text-sm">{label}</span>
                  <Switch defaultChecked={val} />
                </div>
              ))}
              <Button className="mt-2">Save Preferences</Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </PortalShell>
  );
}
