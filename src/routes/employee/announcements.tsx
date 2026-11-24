import { createFileRoute } from "@tanstack/react-router";
import { PortalShell } from "@/components/portal-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Megaphone, Search, Pin } from "lucide-react";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/employee/announcements")({ component: EmployeeAnnouncements });

type Announcement = {
  id: string;
  title: string;
  body: string;
  tag: string;
  pinned: boolean;
  published_at: string;
  target_role: string | null;
};

const tagColors: Record<string, string> = {
  Company:    "bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400",
  Benefits:   "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  Compliance: "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400",
  Holiday:    "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  HR:         "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400",
  Policy:     "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  Payroll:    "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  Onboarding: "bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400",
  Performance:"bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400",
};

function EmployeeAnnouncements() {
  const { user } = useAuth();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeTag, setActiveTag] = useState("All");

  useEffect(() => {
    if (!user) return;
    supabase
      .from("announcements")
      .select("id, title, body, tag, pinned, published_at, target_role")
      .order("pinned", { ascending: false })
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) { console.error(error); setLoading(false); return; }
        const all = (data as Announcement[]) ?? [];
        setAnnouncements(all.filter(a => !a.target_role || a.target_role === "all" || a.target_role === user.role));
        setLoading(false);
      });
  }, [user]);

  const tags = ["All", ...Array.from(new Set(announcements.map((a) => a.tag)))];

  const filtered = announcements.filter((a) =>
    (activeTag === "All" || a.tag === activeTag) &&
    (a.title.toLowerCase().includes(search.toLowerCase()) || a.body.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <PortalShell role="employee" title="Announcements" subtitle="Company-wide updates and notices">
      <div className="flex flex-col md:flex-row gap-3 items-start md:items-center justify-between">
        <div className="flex flex-wrap gap-2">
          {tags.map((t) => (
            <Badge key={t} variant={t === activeTag ? "default" : "outline"} className="cursor-pointer" onClick={() => setActiveTag(t)}>
              {t}
            </Badge>
          ))}
        </div>
        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search announcements…" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {loading ? (
        <p className="text-center py-16 text-sm text-muted-foreground animate-pulse">Loading…</p>
      ) : (
        <div className="space-y-3">
          {filtered.map((a) => (
            <Card key={a.id} className="hover:shadow-sm transition-shadow">
              <CardContent className="pt-5 pb-5">
                <div className="flex gap-4">
                  <div className="h-10 w-10 shrink-0 rounded-full bg-primary/10 text-primary grid place-items-center">
                    {a.pinned ? <Pin className="h-4 w-4" /> : <Megaphone className="h-4 w-4" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <div className="font-semibold">{a.title}</div>
                          {a.pinned && <Badge variant="secondary" className="text-[10px]">📌 Pinned</Badge>}
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">{a.body}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${tagColors[a.tag] || "bg-muted text-muted-foreground"}`}>{a.tag}</span>
                        <span className="text-[11px] text-muted-foreground">{a.published_at?.slice(0, 10)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          {filtered.length === 0 && (
            <div className="text-center py-16 text-muted-foreground">No announcements found</div>
          )}
        </div>
      )}
    </PortalShell>
  );
}
