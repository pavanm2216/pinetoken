import { createFileRoute } from "@tanstack/react-router";
import { PortalShell } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarPicker } from "@/components/ui/calendar";
import { format, parseISO } from "date-fns";
import { Mail, Phone, MapPin, Briefcase, Calendar, Building2, Plus, X, Loader2, Camera, CalendarIcon } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { getPrivateStorageUrl } from "@/lib/storage";
import { toast } from "sonner";

export const Route = createFileRoute("/employee/profile")({ component: EmployeeProfile });

type EmpRow = {
  id: string;
  emp_id: string | null;
  first_name: string;
  last_name: string;
  phone: string | null;
  department: string | null;
  job_title: string | null;
  location: string | null;
  manager?: string | null;
  join_date: string | null;
  address: string | null;
  // extended — stored in employees row if columns exist, else gracefully null
  dob?: string | null;
  gender?: string | null;
  nationality?: string | null;
  marital_status?: string | null;
  blood_group?: string | null;
  personal_email?: string | null;
  employment_type?: string | null;
  grade?: string | null;
  cost_center?: string | null;
  reports_to?: string | null;
  // JSON columns
  bank_details?: Record<string, string> | null;
  emergency_contacts?: Array<Record<string, string>> | null;
  education?: Array<Record<string, string>> | null;
  work_experience?: Array<Record<string, string>> | null;
  skills?: string[] | null;
};

const DEFAULT_BANK = { holder: "", bank: "", account: "", ifsc: "", branch: "", type: "Savings", pan: "", uan: "" };
const DEFAULT_EMERGENCY = [{ name: "", relation: "", phone: "" }];
const DEFAULT_EDUCATION = [{ degree: "", institution: "", year: "", grade: "" }];
const DEFAULT_EXPERIENCE = [{ role: "", company: "", location: "", period: "" }];

function initials(name: string) {
  return name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2);
}

function EmployeeProfile() {
  const { user } = useAuth();
  const [emp, setEmp] = useState<EmpRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingPersonal, setEditingPersonal] = useState(false);
  const [editingEmergency, setEditingEmergency] = useState(false);
  const [editingBank, setEditingBank] = useState(false);
  const [editingEducation, setEditingEducation] = useState(false);
  const [editingExperience, setEditingExperience] = useState(false);
  const [editingSkills, setEditingSkills] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // editable states
  const [phone, setPhone] = useState("");
  const [personal, setPersonal] = useState<Record<string, string>>({});
  const [bank, setBank] = useState<Record<string, string>>(DEFAULT_BANK);
  const [emergency, setEmergency] = useState<Array<Record<string, string>>>(DEFAULT_EMERGENCY);
  const [education, setEducation] = useState<Array<Record<string, string>>>(DEFAULT_EDUCATION);
  const [experience, setExperience] = useState<Array<Record<string, string>>>(DEFAULT_EXPERIENCE);
  const [skills, setSkills] = useState<string[]>([]);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).single(),
      supabase.from("departments").select("*").order("name"),
      supabase.from("employees").select("*").eq("auth_user_id", user.id).single(),
    ]).then(async ([profileRes, deptsRes, empRes]) => {
      const profile = profileRes.data;
      const depts = deptsRes.data;
      const employee = empRes.data;
      
      if (profile) {
        const manager = profile.department && depts?.find((d: any) => d.name === profile.department)?.head;
        const dept_location = profile.department && depts?.find((d: any) => d.name === profile.department)?.location;
        
        const merged = {
          ...profile,
          ...employee,
          manager,
          dept_location,
        };
        
        setEmp(merged as EmpRow);
        setPhone(merged.phone ?? "");
        setPersonal({
          first_name: merged.name?.split(' ')[0] || merged.first_name || merged.name || "",
          last_name: merged.name?.split(' ').slice(1).join(' ') || merged.last_name || "",
          dob: merged.dob ?? "",
          gender: merged.gender ?? "",
          nationality: merged.nationality ?? "",
          marital_status: merged.marital_status ?? "",
          blood_group: merged.blood_group ?? "",
          personal_email: merged.personal_email ?? "",
          employment_type: merged.employment_type ?? "",
          work_location: merged.location ?? merged.dept_location ?? "",
          grade: merged.grade ?? "",
          cost_center: merged.cost_center ?? "",
          phone: merged.phone ?? "",
        });
        const parseJson = (val: unknown, fallback: unknown) => {
          if (Array.isArray(val) || (typeof val === "object" && val !== null)) return val;
          try { return JSON.parse(val as string || "null") ?? fallback; } catch { return fallback; }
        };
        setBank(parseJson(merged.bank_details, DEFAULT_BANK) as Record<string, string>);
        setEmergency(parseJson(merged.emergency_contacts, DEFAULT_EMERGENCY) as Array<Record<string, string>>);
        setEducation(parseJson(merged.education, DEFAULT_EDUCATION) as Array<Record<string, string>>);
        setExperience(parseJson(merged.work_experience, DEFAULT_EXPERIENCE) as Array<Record<string, string>>);
        const rawSkills = merged.skills;
        setSkills(Array.isArray(rawSkills) ? rawSkills : (typeof rawSkills === "string" ? JSON.parse(rawSkills || "[]") : []));
        if (merged.avatar_url) setAvatarUrl(await getPrivateStorageUrl("avatars", merged.avatar_url));
      }
      setLoading(false);
    }).catch((err) => {
      console.error("Error loading profile:", err);
      setLoading(false);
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

  // Columns that exist in the employees table
  const EMPLOYEE_FIELDS = new Set([
    "first_name", "last_name", "phone", "location", "dob", "gender",
    "nationality", "marital_status", "blood_group", "personal_email",
    "bank_details", "emergency_contacts", "education", "work_experience", "skills",
  ]);

  async function save(patch: Record<string, unknown>) {
    if (!emp) { toast.error("Employee record not found"); return; }
    setSaving(true);
    const serialize = (v: unknown) =>
      Array.isArray(v) || (typeof v === "object" && v !== null) ? JSON.stringify(v) : v;

    const employeePatch = Object.fromEntries(
      Object.entries(patch)
        .filter(([k]) => EMPLOYEE_FIELDS.has(k))
        .map(([k, v]) => [k, serialize(v)])
    );

    const { error } = await supabase.from("employees").update(employeePatch).eq("auth_user_id", user!.id);
    setSaving(false);
    if (error) {
      toast.error(error.message);
    } else {
      setEmp({ ...emp, ...patch } as EmpRow);
      toast.success("Saved successfully");
    }
  }

  if (!user) return null;
  if (loading) return (
    <PortalShell role="employee" title="My Profile" subtitle="Loading…">
      <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
    </PortalShell>
  );

  const fullName = emp ? `${emp.first_name} ${emp.last_name}` : user.name;
  const avatarInitials = initials(fullName);

  return (
    <PortalShell
      role="employee"
      title="My Profile"
      subtitle="Personal details, employment info and more"
    >
      <div className="grid gap-6 lg:grid-cols-4">
        {/* Sidebar */}
        <Card className="lg:col-span-1">
          <CardContent className="pt-6 text-center">
            <div className="relative inline-block">
              <Avatar className="h-24 w-24 mx-auto">
                {avatarUrl && <img src={avatarUrl} alt={fullName} className="h-full w-full object-cover rounded-full" />}
                <AvatarFallback className="text-2xl bg-primary/10 text-primary">{avatarInitials}</AvatarFallback>
              </Avatar>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-0 right-0 h-7 w-7 rounded-full bg-primary text-white flex items-center justify-center shadow hover:bg-primary/90 transition-colors"
              >
                {uploadingAvatar ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5" />}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadAvatar(f); }}
              />
            </div>
            <div className="mt-4 font-semibold text-lg">{fullName}</div>
            <div className="text-sm text-muted-foreground">{emp?.job_title ?? user.jobTitle}</div>
            <div className="mt-3 flex justify-center gap-2 flex-wrap">
              <Badge variant="secondary">{emp?.department ?? user.department ?? "—"}</Badge>
              <Badge variant="outline">{emp?.emp_id ?? "—"}</Badge>
            </div>
            <Separator className="my-4" />
            <div className="space-y-2 text-sm text-left">
              <div className="flex items-center gap-2 text-muted-foreground"><Mail className="h-4 w-4 shrink-0" /> {user.email}</div>
              <div className="flex items-center gap-2 text-muted-foreground"><Phone className="h-4 w-4 shrink-0" /> {emp?.phone ?? "—"}</div>
              <div className="flex items-center gap-2 text-muted-foreground"><MapPin className="h-4 w-4 shrink-0" /> {emp?.location ?? "—"}</div>
                <div className="flex items-center gap-2 text-muted-foreground"><Briefcase className="h-4 w-4 shrink-0" /> Reports to {emp?.manager ?? "—"}</div>
              <div className="flex items-center gap-2 text-muted-foreground"><Calendar className="h-4 w-4 shrink-0" /> Joined {emp?.join_date ? new Date(emp.join_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—"}</div>
              <div className="flex items-center gap-2 text-muted-foreground"><Building2 className="h-4 w-4 shrink-0" /> {emp?.address ?? "—"}</div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs */}
        <div className="lg:col-span-3">
          <Tabs defaultValue="personal">
            <TabsList className="flex-wrap h-auto gap-1">
              <TabsTrigger value="personal">Personal Info</TabsTrigger>
              <TabsTrigger value="emergency">Emergency Contact</TabsTrigger>
              <TabsTrigger value="bank">Bank Details</TabsTrigger>
              <TabsTrigger value="education">Education</TabsTrigger>
              <TabsTrigger value="experience">Experience</TabsTrigger>
              <TabsTrigger value="skills">Skills</TabsTrigger>
            </TabsList>

            {/* ── Personal Info ── */}
            <TabsContent value="personal">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>Personal Information</CardTitle>
                  {!editingPersonal
                    ? <Button size="sm" variant="outline" onClick={() => setEditingPersonal(true)}>Edit</Button>
                    : <div className="flex gap-2">
                        <Button size="sm" variant="ghost" onClick={() => setEditingPersonal(false)}>Cancel</Button>
                        <Button size="sm" disabled={saving} onClick={async () => {
                          await save({
                            first_name: personal.first_name,
                            last_name: personal.last_name,
                            dob: personal.dob || null,
                            gender: personal.gender || null,
                            nationality: personal.nationality || null,
                            marital_status: personal.marital_status || null,
                            blood_group: personal.blood_group || null,
                            personal_email: personal.personal_email || null,
                            location: personal.work_location || null,
                            phone: personal.phone || null,
                          });
                          setEditingPersonal(false);
                        }}>
                          {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null} Save
                        </Button>
                      </div>
                  }
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 md:grid-cols-2">
                    {/* Locked fields — always read-only */}
                    {([
                      ["Work email", user.email],
                      ["Employee ID", emp?.emp_id ?? "—"],
                      ["Date of joining", emp?.join_date ? new Date(emp.join_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—"],
                      ["Department", emp?.department ?? "—"],
                      ["Job title", emp?.job_title ?? "—"],
                      ["Grade", emp?.grade ?? "—"],
                      ["Cost center", emp?.cost_center ?? "—"],
                    ] as [string, string][]).map(([label, value]) => (
                      <div key={label} className="space-y-1">
                        <Label className="text-xs text-muted-foreground">{label} <span className="text-[10px] text-muted-foreground/50">(locked)</span></Label>
                        <div className="h-9 px-3 flex items-center rounded-md bg-muted/40 text-sm text-muted-foreground">{value}</div>
                      </div>
                    ))}

                    {/* Editable fields */}
                    {/* First name */}
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">First name</Label>
                      {editingPersonal
                        ? <Input value={personal.first_name ?? ""} onChange={(e) => setPersonal({ ...personal, first_name: e.target.value })} />
                        : <div className="h-9 px-3 flex items-center rounded-md border bg-background text-sm">{personal.first_name || "—"}</div>}
                    </div>
                    {/* Last name */}
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Last name</Label>
                      {editingPersonal
                        ? <Input value={personal.last_name ?? ""} onChange={(e) => setPersonal({ ...personal, last_name: e.target.value })} />
                        : <div className="h-9 px-3 flex items-center rounded-md border bg-background text-sm">{personal.last_name || "—"}</div>}
                    </div>
                    {/* Date of birth */}
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Date of birth</Label>
                      {editingPersonal
                        ? <Popover>
                            <PopoverTrigger asChild>
                              <Button variant="outline" className="w-full justify-start text-left font-normal">
                                <CalendarIcon className="mr-2 h-4 w-4 text-muted-foreground" />
                                {personal.dob ? format(parseISO(personal.dob), "dd MMM yyyy") : <span className="text-muted-foreground">Pick a date</span>}
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                              <CalendarPicker mode="single" selected={personal.dob ? parseISO(personal.dob) : undefined}
                                onSelect={(d) => setPersonal({ ...personal, dob: d ? format(d, "yyyy-MM-dd") : "" })}
                                captionLayout="dropdown" fromYear={1960} toYear={new Date().getFullYear() - 18} initialFocus />
                            </PopoverContent>
                          </Popover>
                        : <div className="h-9 px-3 flex items-center rounded-md border bg-background text-sm">{personal.dob ? format(parseISO(personal.dob), "dd MMM yyyy") : "—"}</div>}
                    </div>
                    {/* Gender */}
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Gender</Label>
                      {editingPersonal
                        ? <Select value={personal.gender ?? ""} onValueChange={(v) => setPersonal({ ...personal, gender: v })}>
                            <SelectTrigger><SelectValue placeholder="Select gender" /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Male">Male</SelectItem>
                              <SelectItem value="Female">Female</SelectItem>
                              <SelectItem value="Non-binary">Non-binary</SelectItem>
                              <SelectItem value="Prefer not to say">Prefer not to say</SelectItem>
                            </SelectContent>
                          </Select>
                        : <div className="h-9 px-3 flex items-center rounded-md border bg-background text-sm">{personal.gender || "—"}</div>}
                    </div>
                    {/* Nationality */}
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Nationality</Label>
                      {editingPersonal
                        ? <Input value={personal.nationality ?? ""} onChange={(e) => setPersonal({ ...personal, nationality: e.target.value })} />
                        : <div className="h-9 px-3 flex items-center rounded-md border bg-background text-sm">{personal.nationality || "—"}</div>}
                    </div>
                    {/* Marital status */}
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Marital status</Label>
                      {editingPersonal
                        ? <Select value={personal.marital_status ?? ""} onValueChange={(v) => setPersonal({ ...personal, marital_status: v })}>
                            <SelectTrigger><SelectValue placeholder="Select status" /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Single">Single</SelectItem>
                              <SelectItem value="Married">Married</SelectItem>
                              <SelectItem value="Divorced">Divorced</SelectItem>
                              <SelectItem value="Widowed">Widowed</SelectItem>
                            </SelectContent>
                          </Select>
                        : <div className="h-9 px-3 flex items-center rounded-md border bg-background text-sm">{personal.marital_status || "—"}</div>}
                    </div>
                    {/* Blood group */}
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Blood group</Label>
                      {editingPersonal
                        ? <Select value={personal.blood_group ?? ""} onValueChange={(v) => setPersonal({ ...personal, blood_group: v })}>
                            <SelectTrigger><SelectValue placeholder="Select blood group" /></SelectTrigger>
                            <SelectContent>
                              {["A+","A-","B+","B-","AB+","AB-","O+","O-"].map((bg) => (
                                <SelectItem key={bg} value={bg}>{bg}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        : <div className="h-9 px-3 flex items-center rounded-md border bg-background text-sm">{personal.blood_group || "—"}</div>}
                    </div>
                    {/* Personal email */}
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Personal email</Label>
                      {editingPersonal
                        ? <Input type="email" value={personal.personal_email ?? ""} onChange={(e) => setPersonal({ ...personal, personal_email: e.target.value })} />
                        : <div className="h-9 px-3 flex items-center rounded-md border bg-background text-sm">{personal.personal_email || "—"}</div>}
                    </div>
                    {/* Employment type is HR-managed. */}
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Employment type <span className="text-[10px] text-muted-foreground/50">(locked)</span></Label>
                      <div className="h-9 px-3 flex items-center rounded-md border bg-muted/40 text-sm text-muted-foreground">{personal.employment_type || "—"}</div>
                    </div>
                    {/* Work location */}
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Work location</Label>
                      {editingPersonal
                        ? <Input value={personal.work_location ?? ""} onChange={(e) => setPersonal({ ...personal, work_location: e.target.value })} />
                        : <div className="h-9 px-3 flex items-center rounded-md border bg-background text-sm">{personal.work_location || "—"}</div>}
                    </div>
                    {/* Phone number */}
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Phone number</Label>
                      {editingPersonal
                        ? <Input type="tel" value={personal.phone ?? ""} onChange={(e) => setPersonal({ ...personal, phone: e.target.value })} placeholder="+91 98765 43210" />
                        : <div className="h-9 px-3 flex items-center rounded-md border bg-background text-sm">{personal.phone || "—"}</div>}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* ── Emergency ── */}
            <TabsContent value="emergency">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>Emergency Contacts</CardTitle>
                  {!editingEmergency
                    ? <Button size="sm" variant="outline" onClick={() => setEditingEmergency(true)}>Edit</Button>
                    : <div className="flex gap-2">
                        <Button size="sm" variant="ghost" onClick={() => setEditingEmergency(false)}>Cancel</Button>
                        <Button size="sm" disabled={saving} onClick={async () => {
                          await save({ emergency_contacts: emergency });
                          setEditingEmergency(false);
                        }}>
                          {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null} Save
                        </Button>
                      </div>
                  }
                </CardHeader>
                <CardContent className="space-y-4">
                  {emergency.map((c, i) => (
                    <div key={i} className="rounded-xl border p-4 grid gap-3 md:grid-cols-3 relative">
                      {editingEmergency && emergency.length > 1 && (
                        <button className="absolute top-2 right-2 text-muted-foreground hover:text-destructive" onClick={() => setEmergency(emergency.filter((_, j) => j !== i))}>
                          <X className="h-4 w-4" />
                        </button>
                      )}
                      {(["name", "relation", "phone"] as const).map((f) => (
                        <div key={f} className="space-y-1">
                          <Label className="text-xs text-muted-foreground">{f === "relation" ? "Relationship" : f.charAt(0).toUpperCase() + f.slice(1)}</Label>
                          {editingEmergency
                            ? <Input value={c[f] ?? ""} onChange={(e) => {
                                const updated = [...emergency];
                                updated[i] = { ...updated[i], [f]: e.target.value };
                                setEmergency(updated);
                              }} />
                            : <div className="h-9 px-3 flex items-center rounded-md border bg-background text-sm">{c[f] || "—"}</div>}
                        </div>
                      ))}
                    </div>
                  ))}
                  {editingEmergency && (
                    <Button size="sm" variant="outline" onClick={() => setEmergency([...emergency, { name: "", relation: "", phone: "" }])}>
                      <Plus className="h-4 w-4 mr-2" /> Add Contact
                    </Button>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* ── Bank ── */}
            <TabsContent value="bank">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>Bank Details</CardTitle>
                  {!editingBank
                    ? <Button size="sm" variant="outline" onClick={() => setEditingBank(true)}>Edit</Button>
                    : <div className="flex gap-2">
                        <Button size="sm" variant="ghost" onClick={() => setEditingBank(false)}>Cancel</Button>
                        <Button size="sm" disabled={saving} onClick={async () => {
                          await save({ bank_details: bank });
                          setEditingBank(false);
                        }}>
                          {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null} Save
                        </Button>
                      </div>
                  }
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 md:grid-cols-2">
                    {([
                      ["holder", "Account holder name"],
                      ["bank", "Bank name"],
                      ["account", "Account number"],
                      ["ifsc", "IFSC code"],
                      ["branch", "Branch"],
                      ["type", "Account type"],
                      ["pan", "PAN number"],
                      ["uan", "UAN (PF)"],
                    ] as [string, string][]).map(([key, label]) => (
                      <div key={key} className="space-y-1">
                        <Label className="text-xs text-muted-foreground">{label}</Label>
                        {editingBank
                          ? <Input value={bank[key] ?? ""} onChange={(e) => setBank({ ...bank, [key]: e.target.value })} />
                          : <div className="h-9 px-3 flex items-center rounded-md border bg-background text-sm">{bank[key] || "—"}</div>}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* ── Education ── */}
            <TabsContent value="education">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>Education</CardTitle>
                  {!editingEducation
                    ? <Button size="sm" variant="outline" onClick={() => setEditingEducation(true)}>Edit</Button>
                    : <div className="flex gap-2">
                        <Button size="sm" variant="ghost" onClick={() => setEditingEducation(false)}>Cancel</Button>
                        <Button size="sm" disabled={saving} onClick={async () => {
                          await save({ education });
                          setEditingEducation(false);
                        }}>
                          {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null} Save
                        </Button>
                      </div>
                  }
                </CardHeader>
                <CardContent className="space-y-4">
                  {education.map((e, i) => (
                    <div key={i} className="rounded-xl border p-4 grid gap-3 md:grid-cols-4 relative">
                      {editingEducation && education.length > 1 && (
                        <button className="absolute top-2 right-2 text-muted-foreground hover:text-destructive" onClick={() => setEducation(education.filter((_, j) => j !== i))}>
                          <X className="h-4 w-4" />
                        </button>
                      )}
                      <div className="space-y-1 md:col-span-2">
                        <Label className="text-xs text-muted-foreground">Degree / Course</Label>
                        {editingEducation
                          ? <Input value={e.degree ?? ""} onChange={(ev) => { const u = [...education]; u[i] = { ...u[i], degree: ev.target.value }; setEducation(u); }} />
                          : <div className="h-9 px-3 flex items-center rounded-md border bg-background text-sm">{e.degree || "—"}</div>}
                      </div>
                      <div className="space-y-1 md:col-span-2">
                        <Label className="text-xs text-muted-foreground">Institution</Label>
                        {editingEducation
                          ? <Input value={e.institution ?? ""} onChange={(ev) => { const u = [...education]; u[i] = { ...u[i], institution: ev.target.value }; setEducation(u); }} />
                          : <div className="h-9 px-3 flex items-center rounded-md border bg-background text-sm">{e.institution || "—"}</div>}
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Year</Label>
                        {editingEducation
                          ? <Input value={e.year ?? ""} onChange={(ev) => { const u = [...education]; u[i] = { ...u[i], year: ev.target.value }; setEducation(u); }} />
                          : <div className="h-9 px-3 flex items-center rounded-md border bg-background text-sm">{e.year || "—"}</div>}
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Grade / CGPA</Label>
                        {editingEducation
                          ? <Input value={e.grade ?? ""} onChange={(ev) => { const u = [...education]; u[i] = { ...u[i], grade: ev.target.value }; setEducation(u); }} />
                          : <div className="h-9 px-3 flex items-center rounded-md border bg-background text-sm">{e.grade || "—"}</div>}
                      </div>
                    </div>
                  ))}
                  {editingEducation && (
                    <Button size="sm" variant="outline" onClick={() => setEducation([...education, { degree: "", institution: "", year: "", grade: "" }])}>
                      <Plus className="h-4 w-4 mr-2" /> Add
                    </Button>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* ── Experience ── */}
            <TabsContent value="experience">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>Work Experience</CardTitle>
                  {!editingExperience
                    ? <Button size="sm" variant="outline" onClick={() => setEditingExperience(true)}>Edit</Button>
                    : <div className="flex gap-2">
                        <Button size="sm" variant="ghost" onClick={() => setEditingExperience(false)}>Cancel</Button>
                        <Button size="sm" disabled={saving} onClick={async () => {
                          await save({ work_experience: experience });
                          setEditingExperience(false);
                        }}>
                          {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null} Save
                        </Button>
                      </div>
                  }
                </CardHeader>
                <CardContent className="space-y-4">
                  {experience.map((e, i) => (
                    <div key={i} className="rounded-xl border p-4 grid gap-3 md:grid-cols-4 relative">
                      {editingExperience && experience.length > 1 && (
                        <button className="absolute top-2 right-2 text-muted-foreground hover:text-destructive" onClick={() => setExperience(experience.filter((_, j) => j !== i))}>
                          <X className="h-4 w-4" />
                        </button>
                      )}
                      <div className="space-y-1 md:col-span-2">
                        <Label className="text-xs text-muted-foreground">Role</Label>
                        {editingExperience
                          ? <Input value={e.role ?? ""} onChange={(ev) => { const u = [...experience]; u[i] = { ...u[i], role: ev.target.value }; setExperience(u); }} />
                          : <div className="h-9 px-3 flex items-center rounded-md border bg-background text-sm">{e.role || "—"}</div>}
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Company</Label>
                        {editingExperience
                          ? <Input value={e.company ?? ""} onChange={(ev) => { const u = [...experience]; u[i] = { ...u[i], company: ev.target.value }; setExperience(u); }} />
                          : <div className="h-9 px-3 flex items-center rounded-md border bg-background text-sm">{e.company || "—"}</div>}
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Location</Label>
                        {editingExperience
                          ? <Input value={e.location ?? ""} onChange={(ev) => { const u = [...experience]; u[i] = { ...u[i], location: ev.target.value }; setExperience(u); }} />
                          : <div className="h-9 px-3 flex items-center rounded-md border bg-background text-sm">{e.location || "—"}</div>}
                      </div>
                      <div className="space-y-1 md:col-span-2">
                        <Label className="text-xs text-muted-foreground">Period</Label>
                        {editingExperience
                          ? <Input value={e.period ?? ""} onChange={(ev) => { const u = [...experience]; u[i] = { ...u[i], period: ev.target.value }; setExperience(u); }} />
                          : <div className="h-9 px-3 flex items-center rounded-md border bg-background text-sm">{e.period || "—"}</div>}
                      </div>
                    </div>
                  ))}
                  {editingExperience && (
                    <Button size="sm" variant="outline" onClick={() => setExperience([...experience, { role: "", company: "", location: "", period: "" }])}>
                      <Plus className="h-4 w-4 mr-2" /> Add
                    </Button>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* ── Skills ── */}
            <TabsContent value="skills">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>Skills</CardTitle>
                  {!editingSkills
                    ? <Button size="sm" variant="outline" onClick={() => setEditingSkills(true)}>Edit</Button>
                    : <div className="flex gap-2">
                        <Button size="sm" variant="ghost" onClick={() => setEditingSkills(false)}>Cancel</Button>
                        <Button size="sm" disabled={saving} onClick={async () => {
                          // auto-add any pending text in the input
                          const input = document.getElementById("skill-input") as HTMLInputElement;
                          const pending = input?.value.trim();
                          const finalSkills = pending && !skills.includes(pending) ? [...skills, pending] : skills;
                          if (pending) { setSkills(finalSkills); input.value = ""; }
                          await save({ skills: finalSkills });
                          setEditingSkills(false);
                        }}>
                          {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null} Save
                        </Button>
                      </div>
                  }
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {skills.map((s) => (
                      <Badge key={s} variant="secondary" className="gap-1 pr-1 text-sm py-1">
                        {s}
                        {editingSkills && (
                          <button onClick={() => setSkills(skills.filter((x) => x !== s))} className="ml-1 hover:text-destructive">
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </Badge>
                    ))}
                    {skills.length === 0 && <p className="text-sm text-muted-foreground">—</p>}
                  </div>
                  {editingSkills && (
                    <div className="flex gap-2">
                      <Input placeholder="Add a skill…" id="skill-input" className="max-w-xs" onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          const val = (e.target as HTMLInputElement).value.trim();
                          if (val && !skills.includes(val)) { setSkills([...skills, val]); (e.target as HTMLInputElement).value = ""; }
                        }
                      }} />
                      <Button variant="outline" onClick={() => {
                        const input = document.getElementById("skill-input") as HTMLInputElement;
                        const val = input.value.trim();
                        if (val && !skills.includes(val)) { setSkills([...skills, val]); input.value = ""; }
                      }}><Plus className="h-4 w-4" /></Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </PortalShell>
  );
}
