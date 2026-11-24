import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { GraduationCap, BookOpen, Users, CheckCircle, Plus, Search } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/training")({ component: AdminTraining });

type TrainingCourse = {
  id: string;
  title: string;
  category: string;
  enrolled: number;
  completed: number;
  due: string;
  mandatory: boolean;
};

const DEMO_COURSES_KEY = "people-hub-demo-training-v1";
const initialCourses: TrainingCourse[] = [
  { id: "TR-01", title: "Security Awareness Training", category: "Compliance", enrolled: 29, completed: 24, due: "2026-12-20", mandatory: true },
  { id: "TR-02", title: "Leadership Essentials", category: "Leadership", enrolled: 10, completed: 7, due: "2026-12-31", mandatory: false },
  { id: "TR-03", title: "React & TypeScript Advanced", category: "Technical", enrolled: 8, completed: 4, due: "2027-01-15", mandatory: false },
  { id: "TR-04", title: "POSH Awareness", category: "Compliance", enrolled: 29, completed: 27, due: "2026-12-31", mandatory: true },
  { id: "TR-05", title: "Effective Communication", category: "Soft Skills", enrolled: 18, completed: 12, due: "2027-01-15", mandatory: false },
  { id: "TR-06", title: "Data Privacy & GDPR", category: "Compliance", enrolled: 29, completed: 25, due: "2026-12-25", mandatory: true },
];

const categoryColor: Record<string, string> = {
  Compliance: "bg-rose-100 text-rose-700 dark:bg-rose-900/20 dark:text-rose-400",
  Leadership: "bg-violet-100 text-violet-700 dark:bg-violet-900/20 dark:text-violet-400",
  Technical: "bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400",
  "Soft Skills": "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400",
};

function AdminTraining() {
  const { mode } = useAuth();
  const [courses, setCourses] = useState<TrainingCourse[]>(initialCourses);
  const [coursesLoaded, setCoursesLoaded] = useState(false);
  const [search, setSearch] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<TrainingCourse | null>(null);
  const [form, setForm] = useState({ title: "", category: "Compliance", enrolled: "0", completed: "0", due: "", mandatory: false });
  const demoMode = mode === "demo";
  const didLoadDemo = useRef(false);

  useEffect(() => {
    if (!demoMode) {
      didLoadDemo.current = false;
      setCoursesLoaded(false);
      setCourses(initialCourses);
      return;
    }

    try {
      const saved = localStorage.getItem(DEMO_COURSES_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (!Array.isArray(parsed) || !parsed.every((course) =>
          course && typeof course.id === "string" && typeof course.title === "string" &&
          typeof course.category === "string" && Number.isInteger(course.enrolled) &&
          Number.isInteger(course.completed) && typeof course.due === "string" &&
          typeof course.mandatory === "boolean" && course.completed <= course.enrolled
        )) {
          throw new Error("Saved course data has an invalid shape.");
        }
        setCourses(parsed as TrainingCourse[]);
      } else {
        setCourses(initialCourses);
      }
      didLoadDemo.current = true;
      setCoursesLoaded(true);
    } catch (error) {
      console.error("Unable to load saved demo training courses", error);
      toast.error("Saved demo training courses could not be loaded.");
      setCourses(initialCourses);
      didLoadDemo.current = true;
      setCoursesLoaded(true);
    }
  }, [demoMode]);

  useEffect(() => {
    if (!demoMode || !coursesLoaded || !didLoadDemo.current) return;
    try {
      localStorage.setItem(DEMO_COURSES_KEY, JSON.stringify(courses));
    } catch (error) {
      console.error("Unable to save demo training courses", error);
      toast.error("Demo training changes could not be saved.");
    }
  }, [courses, coursesLoaded, demoMode]);

  const filtered = courses.filter((c) =>
    c.title.toLowerCase().includes(search.toLowerCase()) ||
    c.category.toLowerCase().includes(search.toLowerCase())
  );

  const totalEnrolled = courses.reduce((a, c) => a + c.enrolled, 0);
  const totalCompleted = courses.reduce((a, c) => a + c.completed, 0);
  const openEditor = (course?: TrainingCourse) => {
    setEditingCourse(course ?? null);
    setForm(course
      ? { title: course.title, category: course.category, enrolled: String(course.enrolled), completed: String(course.completed), due: course.due, mandatory: course.mandatory }
      : { title: "", category: "Compliance", enrolled: "0", completed: "0", due: "", mandatory: false });
    setEditorOpen(true);
  };
  const saveCourse = () => {
    const enrolled = Number(form.enrolled);
    const completed = Number(form.completed);
    if (!form.title.trim() || !form.category.trim() || !form.due) return toast.error("Course title, category, and due date are required.");
    if (!Number.isInteger(enrolled) || !Number.isInteger(completed) || enrolled < 0 || completed < 0 || completed > enrolled) {
      return toast.error("Enter valid enrollment counts; completions cannot exceed enrollments.");
    }
    const course: TrainingCourse = {
      id: editingCourse?.id ?? `TR-${Date.now()}`,
      title: form.title.trim(),
      category: form.category.trim(),
      enrolled,
      completed,
      due: form.due,
      mandatory: form.mandatory,
    };
    setCourses((current) => editingCourse
      ? current.map((item) => item.id === editingCourse.id ? course : item)
      : [...current, course]);
    setEditorOpen(false);
    toast.success(editingCourse ? "Course updated." : "Course created.");
  };
  const deleteCourse = () => {
    if (!editingCourse) return;
    setCourses((current) => current.filter((course) => course.id !== editingCourse.id));
    setEditorOpen(false);
    toast.success("Course removed from demo data.");
  };

  return (
    <PortalShell
      role="admin"
      title="Training"
      subtitle="Manage courses, enrollments, and compliance training"
      actions={<Button size="sm" onClick={() => openEditor()} disabled={!demoMode} title={demoMode ? undefined : "Available in Demo Mode only"}><Plus className="h-4 w-4 mr-1.5" />Add Course</Button>}
    >
      <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
        <StatCard label="Total Courses" value={String(courses.length)} icon={BookOpen} color="bg-violet-100 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400" />
        <StatCard label="Total Enrollments" value={String(totalEnrolled)} icon={Users} color="bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400" />
        <StatCard label="Completions" value={String(totalCompleted)} tone="up" icon={CheckCircle} color="bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400" />
        <StatCard label="Mandatory Courses" value={String(courses.filter((c) => c.mandatory).length)} icon={GraduationCap} color="bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400" />
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search courses…" className="pl-9 h-9" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/30">
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Course</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Category</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Completion</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Due Date</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Mandatory</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id} className="border-b last:border-0 hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-3 font-medium">{c.title}</td>
                  <td className="px-4 py-3">
                    <Badge className={`text-xs ${categoryColor[c.category] ?? "bg-muted text-muted-foreground"}`} variant="outline">{c.category}</Badge>
                  </td>
                  <td className="px-4 py-3 w-48">
                    <div className="flex items-center gap-2">
                      <Progress value={c.enrolled ? (c.completed / c.enrolled) * 100 : 0} className="h-1.5 flex-1" />
                      <span className="text-xs font-medium w-16 shrink-0">{c.completed}/{c.enrolled}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{c.due}</td>
                  <td className="px-4 py-3">
                    {c.mandatory
                      ? <Badge className="text-xs bg-rose-100 text-rose-700 dark:bg-rose-900/20 dark:text-rose-400" variant="outline">Yes</Badge>
                      : <Badge variant="outline" className="text-xs">No</Badge>}
                  </td>
                  <td className="px-4 py-3">
                    <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => openEditor(c)}>{demoMode ? "Manage" : "View"}</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editingCourse ? (demoMode ? "Manage Course" : "Course Details") : "Add Course"}</DialogTitle></DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-2">
              <Label htmlFor="training-title">Course title</Label>
              <Input id="training-title" value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} disabled={!demoMode} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label htmlFor="training-category">Category</Label>
                <Input id="training-category" value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))} disabled={!demoMode} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="training-due">Due date</Label>
                <Input id="training-due" type="date" value={form.due} onChange={(event) => setForm((current) => ({ ...current, due: event.target.value }))} disabled={!demoMode} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="training-enrolled">Enrollments</Label>
                <Input id="training-enrolled" type="number" min="0" value={form.enrolled} onChange={(event) => setForm((current) => ({ ...current, enrolled: event.target.value }))} disabled={!demoMode} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="training-completed">Completions</Label>
                <Input id="training-completed" type="number" min="0" value={form.completed} onChange={(event) => setForm((current) => ({ ...current, completed: event.target.value }))} disabled={!demoMode} />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.mandatory} onChange={(event) => setForm((current) => ({ ...current, mandatory: event.target.checked }))} disabled={!demoMode} />
              Mandatory course
            </label>
          </div>
          <DialogFooter>
            {editingCourse && demoMode && <Button variant="destructive" onClick={deleteCourse}>Delete Course</Button>}
            <Button variant="outline" onClick={() => setEditorOpen(false)}>Close</Button>
            {demoMode && <Button onClick={saveCourse}>Save Course</Button>}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PortalShell>
  );
}
