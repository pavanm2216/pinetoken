import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { FileText, Download, Plus, AlertTriangle, CheckCircle2, FileCheck, ShieldCheck, Loader2, Search, ChevronDown, ChevronRight, Eye, XCircle } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { EmployeeMasterData } from "@/components/employee-master-data";
import { getPrivateStorageUrl } from "@/lib/storage";

type CandidateDoc = {
  id: string;
  auth_user_id: string;
  doc_label: string;
  file_name: string;
  file_url: string;
  verified: boolean;
  rejected: boolean;
  created_at: string;
};

type CandidateGroup = {
  auth_user_id: string;
  name: string;
  email: string;
  docs: CandidateDoc[];
};

function CandidateDocumentsTab() {
  const [groups, setGroups] = useState<CandidateGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [acting, setActing] = useState<string | null>(null);
  const [preview, setPreview] = useState<CandidateDoc | null>(null);

  useEffect(() => {
    const channel = supabase
      .channel("hr-docs-realtime")
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "candidate_documents" }, () => {
        fetchDocs();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const fetchDocs = async () => {
    setLoading(true);
    const { data: docs, error } = await supabase
      .from("candidate_documents")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) { toast.error(error.message); setLoading(false); return; }

    let signedDocs: CandidateDoc[];
    try {
      signedDocs = await Promise.all((docs ?? []).map(async (doc: CandidateDoc) => ({
        ...doc,
        file_url: await getPrivateStorageUrl("documents", doc.file_url) ?? "",
      })));
    } catch (signError) {
      toast.error(signError instanceof Error ? signError.message : "Unable to open candidate documents.");
      setLoading(false);
      return;
    }
    const uids = [...new Set(signedDocs.map((d: CandidateDoc) => d.auth_user_id))];
    if (uids.length === 0) { setGroups([]); setLoading(false); return; }

    const { data: emps } = await supabase
      .from("employees")
      .select("auth_user_id, first_name, last_name, email")
      .in("auth_user_id", uids);

    const empMap: Record<string, { name: string; email: string }> = {};
    for (const e of (emps ?? [])) {
      empMap[(e as { auth_user_id: string }).auth_user_id] = {
        name: `${(e as { first_name: string }).first_name} ${(e as { last_name: string }).last_name}`,
        email: (e as { email: string }).email,
      };
    }

    const grouped: Record<string, CandidateGroup> = {};
    for (const doc of signedDocs as CandidateDoc[]) {
      if (!grouped[doc.auth_user_id]) {
        grouped[doc.auth_user_id] = {
          auth_user_id: doc.auth_user_id,
          name: empMap[doc.auth_user_id]?.name ?? doc.auth_user_id,
          email: empMap[doc.auth_user_id]?.email ?? "",
          docs: [],
        };
      }
      grouped[doc.auth_user_id].docs.push(doc);
    }
    setGroups(Object.values(grouped));
    setLoading(false);
  };

  useEffect(() => { fetchDocs(); }, []);

  const updateDoc = async (docId: string, patch: { verified?: boolean; rejected?: boolean }) => {
    setActing(docId);
    const { error } = await supabase.from("candidate_documents").update(patch).eq("id", docId);
    if (error) toast.error(error.message);
    else {
      setGroups((prev) => prev.map((g) => ({
        ...g,
        docs: g.docs.map((d) => d.id === docId ? { ...d, ...patch } : d),
      })));
      if (patch.rejected) toast.info("Document rejected — candidate will be asked to re-upload.");
    }
    setActing(null);
  };

  const toggle = (uid: string) => setExpanded((p) => ({ ...p, [uid]: !p[uid] }));

  const filtered = groups.filter((g) =>
    g.name.toLowerCase().includes(q.toLowerCase()) ||
    g.email.toLowerCase().includes(q.toLowerCase())
  );

  const totalDocs = groups.reduce((s, g) => s + g.docs.length, 0);
  const verifiedDocs = groups.reduce((s, g) => s + g.docs.filter((d) => d.verified).length, 0);
  const rejectedDocs = groups.reduce((s, g) => s + g.docs.filter((d) => d.rejected).length, 0);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-4 gap-3">
        <Card className="p-4">
          <div className="text-xs text-muted-foreground">Candidates</div>
          <div className="text-2xl font-bold mt-1">{groups.length}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-muted-foreground">Total Documents</div>
          <div className="text-2xl font-bold mt-1">{totalDocs}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-muted-foreground">Verified</div>
          <div className="text-2xl font-bold mt-1 text-emerald-600">{verifiedDocs} / {totalDocs}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-muted-foreground">Rejected</div>
          <div className="text-2xl font-bold mt-1 text-rose-600">{rejectedDocs}</div>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search candidates…" className="pl-9 h-9" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="py-10 flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading…
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">No candidate documents found.</div>
          ) : (
            <div className="divide-y">
              {filtered.map((g) => {
                const isOpen = !!expanded[g.auth_user_id];
                const allVerified = g.docs.length > 0 && g.docs.every((d) => d.verified);
                const hasRejected = g.docs.some((d) => d.rejected);
                return (
                  <div key={g.auth_user_id}>
                    <button
                      className="w-full flex items-center gap-3 px-4 py-3 hover:bg-muted/30 transition-colors text-left"
                      onClick={() => toggle(g.auth_user_id)}
                    >
                      {isOpen ? <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" /> : <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />}
                      <div className="flex-1 min-w-0">
                        <EmployeeMasterData authUserId={g.auth_user_id} name={g.name} defaultTab="documents" />
                        <div className="text-xs text-muted-foreground">{g.email}</div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {hasRejected && (
                          <Badge variant="outline" className="text-xs bg-rose-100 text-rose-700">
                            {g.docs.filter((d) => d.rejected).length} rejected
                          </Badge>
                        )}
                        <Badge variant="outline" className={`text-xs ${
                          allVerified ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                        }`}>
                          {g.docs.filter((d) => d.verified).length}/{g.docs.length} verified
                        </Badge>
                      </div>
                    </button>

                    {isOpen && (
                      <div className="bg-muted/20 border-t divide-y">
                        {g.docs.map((doc) => (
                          <div key={doc.id} className="flex items-center gap-2 px-6 py-2.5">
                            <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-medium truncate">{doc.doc_label}</div>
                              <div className="text-xs text-muted-foreground truncate">{doc.file_name}</div>
                            </div>
                            {/* Preview */}
                            <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" title="Preview" onClick={() => setPreview(doc)}>
                              <Eye className="h-3.5 w-3.5" />
                            </Button>
                            {/* Download */}
                            <a href={doc.file_url} target="_blank" rel="noreferrer">
                              <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" title="Download">
                                <Download className="h-3.5 w-3.5" />
                              </Button>
                            </a>
                            {/* Status + actions */}
                            {doc.verified ? (
                              <Badge className="text-xs bg-emerald-100 text-emerald-700 shrink-0" variant="outline">
                                <ShieldCheck className="h-3 w-3 mr-1" /> Verified
                              </Badge>
                            ) : doc.rejected ? (
                              <Badge className="text-xs bg-rose-100 text-rose-700 shrink-0" variant="outline">
                                <XCircle className="h-3 w-3 mr-1" /> Rejected
                              </Badge>
                            ) : (
                              <div className="flex gap-1 shrink-0">
                                <Button
                                  size="sm" variant="outline"
                                  className="h-7 text-xs gap-1 border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                                  disabled={acting === doc.id}
                                  onClick={() => updateDoc(doc.id, { verified: true, rejected: false })}
                                >
                                  {acting === doc.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle2 className="h-3 w-3" />}
                                  Verify
                                </Button>
                                <Button
                                  size="sm" variant="outline"
                                  className="h-7 text-xs gap-1 border-rose-300 text-rose-700 hover:bg-rose-50"
                                  disabled={acting === doc.id}
                                  onClick={() => updateDoc(doc.id, { rejected: true, verified: false })}
                                >
                                  {acting === doc.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <XCircle className="h-3 w-3" />}
                                  Reject
                                </Button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Preview modal */}
      {preview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={() => setPreview(null)}>
          <div className="bg-background rounded-xl shadow-2xl w-full max-w-3xl mx-4 max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3 border-b">
              <div>
                <div className="font-semibold text-sm">{preview.doc_label}</div>
                <div className="text-xs text-muted-foreground">{preview.file_name}</div>
              </div>
              <div className="flex gap-2">
                <a href={preview.file_url} target="_blank" rel="noreferrer">
                  <Button size="sm" variant="outline" className="gap-1.5 h-8"><Download className="h-3.5 w-3.5" /> Download</Button>
                </a>
                <Button size="sm" variant="ghost" className="h-8" onClick={() => setPreview(null)}>Close</Button>
              </div>
            </div>
            <div className="flex-1 overflow-auto p-4 flex items-center justify-center bg-muted/30">
              {/\.(jpg|jpeg|png|gif|webp)$/i.test(preview.file_name) ? (
                <img src={preview.file_url} alt={preview.doc_label} className="max-w-full max-h-[70vh] rounded-lg object-contain" />
              ) : (
                <iframe src={preview.file_url} className="w-full rounded-lg border" style={{ height: "70vh" }} title={preview.doc_label} />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export const Route = createFileRoute("/hr/documents")({ component: HRDocuments });

const letterTypes = [
  { key: "offer", label: "Offer Letter", icon: FileText, desc: "Generate offer letter for new hires" },
  { key: "appointment", label: "Appointment Letter", icon: FileCheck, desc: "Formal appointment confirmation" },
  { key: "experience", label: "Experience Letter", icon: FileText, desc: "Work experience certificate" },
  { key: "relieving", label: "Relieving Letter", icon: FileText, desc: "Relieving letter on separation" },
];

function LetterGenerator({ type }: { type: string }) {
  const cfg = letterTypes.find((l) => l.key === type)!;
  const [empList, setEmpList] = useState<{ id: string; name: string }[]>([]);
  useEffect(() => {
    supabase.from("employees").select("id, first_name, last_name").order("first_name")
      .then(({ data }) => setEmpList((data ?? []).map((e: any) => ({ id: e.id, name: `${e.first_name} ${e.last_name}` }))));
  }, []);
  return (
    <Card>
      <CardHeader><CardTitle>{cfg.label} Generator</CardTitle></CardHeader>
      <CardContent className="space-y-4 max-w-2xl">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Employee</Label>
            <Select><SelectTrigger><SelectValue placeholder="Select employee" /></SelectTrigger>
              <SelectContent>{empList.map((e) => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Date</Label>
            <Input type="date" defaultValue="2026-07-10" />
          </div>
        </div>

        {type === "offer" && (
          <>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5"><Label>Designation</Label><Input placeholder="Software Engineer" /></div>
              <div className="space-y-1.5"><Label>Department</Label><Input placeholder="Engineering" /></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5"><Label>CTC (Annual)</Label><Input placeholder="₹12,00,000" /></div>
              <div className="space-y-1.5"><Label>Joining Date</Label><Input type="date" /></div>
            </div>
          </>
        )}
        {type === "appointment" && (
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5"><Label>Designation</Label><Input placeholder="Software Engineer" /></div>
            <div className="space-y-1.5"><Label>Joining Date</Label><Input type="date" /></div>
          </div>
        )}
        {type === "experience" && (
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5"><Label>From Date</Label><Input type="date" /></div>
            <div className="space-y-1.5"><Label>To Date</Label><Input type="date" /></div>
          </div>
        )}
        {type === "relieving" && (
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5"><Label>Last Working Day</Label><Input type="date" /></div>
            <div className="space-y-1.5"><Label>Reason</Label><Input placeholder="Resignation" /></div>
          </div>
        )}

        <div className="space-y-1.5">
          <Label>Additional Notes</Label>
          <Textarea placeholder="Any additional information to include in the letter…" className="min-h-[80px]" />
        </div>

        <div className="flex gap-3">
          <Button variant="outline" className="flex-1">Preview Letter</Button>
          <Button className="flex-1"><Download className="h-4 w-4 mr-2" /> Generate & Download</Button>
        </div>
      </CardContent>
    </Card>
  );
}

function HRDocuments() {
  const [stats, setStats] = useState({ total: 0, active: 0, expired: 0 });

  useEffect(() => {
    supabase
      .from("candidate_documents")
      .select("verified, rejected")
      .then(({ data }) => {
        if (!data) return;
        const total = data.length;
        const active = data.filter((d: any) => d.verified && !d.rejected).length;
        const expired = data.filter((d: any) => d.rejected).length;
        setStats({ total, active, expired });
      });
  }, []);

  return (
    <PortalShell
      role="hr"
      title="Documents"
      subtitle="Employee documents and letter generation"
      actions={<Button><Plus className="h-4 w-4 mr-2" /> Upload Document</Button>}
    >
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard label="Total Documents" value={String(stats.total)} icon={FileText} />
        <StatCard label="Active" value={String(stats.active)} tone="up" icon={CheckCircle2} />
        <StatCard label="Rejected / Pending" value={String(stats.expired)} tone="down" icon={AlertTriangle} />
      </div>

      <Tabs defaultValue="candidates">
        <TabsList className="flex-wrap h-auto gap-1">
          <TabsTrigger value="candidates">Candidate Documents</TabsTrigger>
          <TabsTrigger value="all">All Documents</TabsTrigger>
          <TabsTrigger value="offer">Offer Letter</TabsTrigger>
          <TabsTrigger value="appointment">Appointment Letter</TabsTrigger>
          <TabsTrigger value="experience">Experience Letter</TabsTrigger>
          <TabsTrigger value="relieving">Relieving Letter</TabsTrigger>
        </TabsList>

        <TabsContent value="candidates">
          <CandidateDocumentsTab />
        </TabsContent>

        <TabsContent value="all">
          <CandidateDocumentsTab />
        </TabsContent>

        {["offer", "appointment", "experience", "relieving"].map((t) => (
          <TabsContent key={t} value={t}><LetterGenerator type={t} /></TabsContent>
        ))}
      </Tabs>
    </PortalShell>
  );
}
