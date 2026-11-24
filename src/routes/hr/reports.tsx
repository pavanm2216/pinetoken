import { createFileRoute } from "@tanstack/react-router";
import { PortalShell } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Download, FileText, Users, Calendar, DollarSign, TrendingUp, Building2 } from "lucide-react";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, Legend,
} from "recharts";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/hr/reports")({ component: HRReports });

const COLORS = ["#16BDEB", "#1686D9", "#123B60", "#52677C", "#79D7F2", "#B6EAF8"];

function getLast7Months() {
  const months = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - i);
    months.push({ key: d.toISOString().slice(0, 7), label: d.toLocaleString("default", { month: "short" }) });
  }
  return months;
}

function getLast7Days() {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push({ key: d.toISOString().slice(0, 10), label: d.toLocaleDateString("en-IN", { weekday: "short" }) });
  }
  return days;
}

function downloadCSV(filename: string, headers: string[], rows: (string | number)[][]) {
  const csv = [headers, ...rows].map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([csv], { type: "text/csv" })), download: filename });
  a.click();
}

function ExportBar({ title, onCSV }: { title: string; onCSV?: () => void }) {
  return (
    <div className="flex items-center justify-between rounded-lg border p-4 bg-muted/30">
      <div className="flex items-center gap-3">
        <FileText className="h-5 w-5 text-muted-foreground" />
        <div>
          <div className="font-medium text-sm">{title}</div>
          <div className="text-xs text-muted-foreground">Generated on demand</div>
        </div>
      </div>
      {onCSV && (
        <Button size="sm" onClick={onCSV}><Download className="h-4 w-4 mr-1" /> CSV</Button>
      )}
    </div>
  );
}

function FilterBar({ from, to, dept, depts, onFrom, onTo, onDept }: {
  from: string; to: string; dept: string; depts: string[];
  onFrom: (v: string) => void; onTo: (v: string) => void; onDept: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-3 items-end mb-4">
      <div className="space-y-1">
        <Label className="text-xs">From</Label>
        <Input type="date" value={from} onChange={e => onFrom(e.target.value)} className="w-36" />
      </div>
      <div className="space-y-1">
        <Label className="text-xs">To</Label>
        <Input type="date" value={to} onChange={e => onTo(e.target.value)} className="w-36" />
      </div>
      <div className="space-y-1">
        <Label className="text-xs">Department</Label>
        <Select value={dept} onValueChange={onDept}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Departments</SelectItem>
            {depts.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

function AttendanceTab({ depts }: { depts: string[] }) {
  const today = new Date().toISOString().slice(0, 10);
  const weekAgo = new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10);
  const [from, setFrom] = useState(weekAgo);
  const [to, setTo] = useState(today);
  const [dept, setDept] = useState("all");
  const [chartData, setChartData] = useState<{ day: string; present: number; absent: number; leave: number }[]>([]);
  const [totalEmp, setTotalEmp] = useState(0);

  useEffect(() => {
    (async () => {
      const days = getLast7Days();
      let empQ = supabase.from("employees").select("id", { count: "exact", head: true }).eq("status", "Active");
      if (dept !== "all") empQ = empQ.eq("department", dept);
      const { count } = await empQ;
      const total = count ?? 0;
      setTotalEmp(total);

      let attQ = supabase.from("attendance_logs").select("date, auth_user_id, type").eq("type", "check_in").gte("date", from).lte("date", to);
      const { data: attRows } = await attQ;

      let leaveQ = supabase.from("leave_requests").select("from_date, to_date").in("status", ["Approved", "HR Approved", "Admin Approved"]).lte("from_date", to).gte("to_date", from);
      const { data: leaveRows } = await leaveQ;

      const result = days.map(d => {
        const present = new Set((attRows ?? []).filter(r => r.date === d.key).map(r => r.auth_user_id)).size;
        const onLeave = (leaveRows ?? []).filter(r => r.from_date <= d.key && r.to_date >= d.key).length;
        const absent = Math.max(0, total - present - onLeave);
        return { day: d.label, present, absent, leave: onLeave };
      });
      setChartData(result);
    })();
  }, [from, to, dept]);

  return (
    <div className="space-y-4">
      <FilterBar from={from} to={to} dept={dept} depts={depts} onFrom={setFrom} onTo={setTo} onDept={setDept} />
      <Card>
        <CardHeader><CardTitle>Weekly Attendance Breakdown</CardTitle></CardHeader>
        <CardContent>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                <Legend />
                <Bar dataKey="present" fill="hsl(160 84% 39%)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="absent" fill="hsl(0 84% 60%)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="leave" fill="hsl(38 92% 50%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
      <ExportBar title={`Attendance Report — ${from} to ${to}`} onCSV={() =>
        downloadCSV("attendance_report.csv",
          ["Day", "Present", "Absent", "On Leave"],
          chartData.map(r => [r.day, r.present, r.absent, r.leave])
        )
      } />
    </div>
  );
}

function PayrollTab({ depts }: { depts: string[] }) {
  const today = new Date().toISOString().slice(0, 10);
  const [from, setFrom] = useState(today.slice(0, 7) + "-01");
  const [to, setTo] = useState(today);
  const [dept, setDept] = useState("all");
  const [trend, setTrend] = useState<{ month: string; total: number; avg: number }[]>([]);
  const [employees, setEmployees] = useState<{ name: string; dept: string; salary: number }[]>([]);

  useEffect(() => {
    (async () => {
      const months = getLast7Months();
      let q = supabase.from("employees").select("first_name, last_name, department, gross_salary").eq("status", "Active");
      if (dept !== "all") q = q.eq("department", dept);
      const { data } = await q;
      const emps = (data ?? []) as { first_name: string; last_name: string; department: string | null; gross_salary: number | null }[];

      setEmployees(emps.map(e => ({ name: `${e.first_name} ${e.last_name}`, dept: e.department ?? "—", salary: e.gross_salary ?? 0 })));

      const totalSalary = emps.reduce((s, e) => s + (e.gross_salary ?? 0), 0);
      const avgSalary = emps.length > 0 ? Math.round(totalSalary / emps.length) : 0;
      setTrend(months.map(m => ({ month: m.label, total: Math.round(totalSalary / 100000 * 10) / 10, avg: Math.round(avgSalary / 1000) })));
    })();
  }, [dept]);

  return (
    <div className="space-y-4">
      <FilterBar from={from} to={to} dept={dept} depts={depts} onFrom={setFrom} onTo={setTo} onDept={setDept} />
      <Card>
        <CardHeader><CardTitle>Monthly Payroll Cost (₹ Lakhs)</CardTitle></CardHeader>
        <CardContent>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trend}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                <Line type="monotone" dataKey="total" name="Total (₹L)" stroke="hsl(340 82% 52%)" strokeWidth={2} dot />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
      <ExportBar title="Payroll Summary Report" onCSV={() =>
        downloadCSV("payroll_report.csv",
          ["Name", "Department", "Gross Salary (₹)"],
          employees.map(e => [e.name, e.dept, e.salary])
        )
      } />
    </div>
  );
}

function LeaveTab({ depts }: { depts: string[] }) {
  const today = new Date().toISOString().slice(0, 10);
  const [from, setFrom] = useState(today.slice(0, 7) + "-01");
  const [to, setTo] = useState(today);
  const [dept, setDept] = useState("all");
  const [leaves, setLeaves] = useState<{ id: string; employee: string; type: string; days: number; status: string; from_date: string; to_date: string }[]>([]);

  useEffect(() => {
    (async () => {
      const { data: leaveRows } = await supabase
        .from("leave_requests")
        .select("id, type, days, status, from_date, to_date, auth_user_id")
        .gte("from_date", from).lte("to_date", to)
        .order("from_date", { ascending: false });

      const authIds = [...new Set((leaveRows ?? []).map((r: any) => r.auth_user_id).filter(Boolean))];
      let empMap: Record<string, string> = {};
      if (authIds.length > 0) {
        let empQ = supabase.from("employees").select("auth_user_id, first_name, last_name, department");
        if (dept !== "all") empQ = empQ.eq("department", dept);
        const { data: emps } = await empQ;
        for (const e of (emps ?? []) as any[]) {
          if (e.auth_user_id) empMap[e.auth_user_id] = `${e.first_name} ${e.last_name}`;
        }
      }

      const rows = (leaveRows ?? [])
        .filter((r: any) => dept === "all" || empMap[r.auth_user_id])
        .map((r: any) => ({
          id: r.id,
          employee: empMap[r.auth_user_id] ?? "—",
          type: r.type,
          days: r.days,
          status: r.status,
          from_date: r.from_date,
          to_date: r.to_date,
        }));
      setLeaves(rows);
    })();
  }, [from, to, dept]);

  const approvedStatuses = ["Approved", "HR Approved", "Admin Approved"];
  const approved = leaves.filter(r => approvedStatuses.includes(r.status)).length;
  const pending = leaves.filter(r => r.status === "Pending").length;

  return (
    <div className="space-y-4">
      <FilterBar from={from} to={to} dept={dept} depts={depts} onFrom={setFrom} onTo={setTo} onDept={setDept} />
      <Card>
        <CardHeader><CardTitle>Leave Requests Summary</CardTitle></CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-3 mb-4">
            {[
              { label: "Total Requests", value: leaves.length, color: "bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300" },
              { label: "Approved", value: approved, color: "bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300" },
              { label: "Pending", value: pending, color: "bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300" },
            ].map(s => (
              <div key={s.label} className={`rounded-xl p-4 ${s.color}`}>
                <div className="text-2xl font-bold">{s.value}</div>
                <div className="text-sm font-medium mt-0.5">{s.label}</div>
              </div>
            ))}
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {leaves.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No leave requests in this period.</p>
            ) : leaves.map(r => (
              <div key={r.id} className="flex items-center justify-between rounded-lg border p-3 text-sm">
                <div className="font-medium">{r.employee}</div>
                <div className="text-muted-foreground">{r.type} · {r.days}d</div>
                <Badge variant={approvedStatuses.includes(r.status) ? "default" : r.status === "Rejected" ? "destructive" : "secondary"}>{r.status}</Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
      <ExportBar title="Leave Report" onCSV={() =>
        downloadCSV("leave_report.csv",
          ["Employee", "Type", "From", "To", "Days", "Status"],
          leaves.map(r => [r.employee, r.type, r.from_date, r.to_date, r.days, r.status])
        )
      } />
    </div>
  );
}

function EmployeeTab({ depts }: { depts: string[] }) {
  const today = new Date().toISOString().slice(0, 10);
  const [from, setFrom] = useState(today.slice(0, 4) + "-01-01");
  const [to, setTo] = useState(today);
  const [dept, setDept] = useState("all");
  const [monthlyData, setMonthlyData] = useState<{ month: string; hires: number; exits: number }[]>([]);

  useEffect(() => {
    (async () => {
      const months = getLast7Months();
      let q = supabase.from("employees").select("join_date, status, department");
      if (dept !== "all") q = q.eq("department", dept);
      const { data } = await q;
      const emps = (data ?? []) as { join_date: string | null; status: string | null; department: string | null }[];

      const result = months.map(m => ({
        month: m.label,
        hires: emps.filter(e => e.join_date?.startsWith(m.key)).length,
        exits: emps.filter(e => e.status === "Inactive" && e.join_date?.startsWith(m.key)).length,
      }));
      setMonthlyData(result);
    })();
  }, [dept]);

  return (
    <div className="space-y-4">
      <FilterBar from={from} to={to} dept={dept} depts={depts} onFrom={setFrom} onTo={setTo} onDept={setDept} />
      <Card>
        <CardHeader><CardTitle>Hires vs Exits (Last 7 Months)</CardTitle></CardHeader>
        <CardContent>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                <Legend />
                <Bar dataKey="hires" fill="hsl(160 84% 39%)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="exits" fill="hsl(340 82% 52%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
      <ExportBar title="Employee Report" onCSV={() =>
        downloadCSV("employee_report.csv",
          ["Month", "Hires", "Exits"],
          monthlyData.map(r => [r.month, r.hires, r.exits])
        )
      } />
    </div>
  );
}

function DepartmentTab({ depts }: { depts: string[] }) {
  const today = new Date().toISOString().slice(0, 10);
  const [from, setFrom] = useState(today.slice(0, 7) + "-01");
  const [to, setTo] = useState(today);
  const [dept, setDept] = useState("all");
  const [deptData, setDeptData] = useState<{ name: string; value: number }[]>([]);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("employees").select("department").eq("status", "Active");
      const counts: Record<string, number> = {};
      for (const e of (data ?? []) as { department: string | null }[]) {
        const d = e.department ?? "Unassigned";
        counts[d] = (counts[d] ?? 0) + 1;
      }
      setDeptData(Object.entries(counts).map(([name, value]) => ({ name, value })));
    })();
  }, []);

  return (
    <div className="space-y-4">
      <FilterBar from={from} to={to} dept={dept} depts={depts} onFrom={setFrom} onTo={setTo} onDept={setDept} />
      <Card>
        <CardHeader><CardTitle>Headcount by Department</CardTitle></CardHeader>
        <CardContent>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={deptData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={90} paddingAngle={3}>
                  {deptData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
      <ExportBar title="Department Report" onCSV={() =>
        downloadCSV("department_report.csv",
          ["Department", "Headcount"],
          deptData.map(r => [r.name, r.value])
        )
      } />
    </div>
  );
}

function PerformanceTab({ depts }: { depts: string[] }) {
  const today = new Date().toISOString().slice(0, 10);
  const [from, setFrom] = useState(today.slice(0, 4) + "-01-01");
  const [to, setTo] = useState(today);
  const [dept, setDept] = useState("all");
  const [perfData, setPerfData] = useState<{ label: string; value: number }[]>([]);

  useEffect(() => {
    (async () => {
      let q = supabase.from("performance_reviews").select("rating, employee_id");
      const { data } = await q;
      const counts: Record<string, number> = {
        "Outstanding": 0, "Exceeds Expectations": 0, "Meets Expectations": 0, "Needs Improvement": 0,
      };
      for (const r of (data ?? []) as { rating: string | null }[]) {
        const key = r.rating ?? "Meets Expectations";
        if (key in counts) counts[key]++;
        else counts["Meets Expectations"]++;
      }
      setPerfData(Object.entries(counts).map(([label, value]) => ({ label, value })));
    })();
  }, [dept]);

  return (
    <div className="space-y-4">
      <FilterBar from={from} to={to} dept={dept} depts={depts} onFrom={setFrom} onTo={setTo} onDept={setDept} />
      <Card>
        <CardHeader><CardTitle>Performance Rating Distribution</CardTitle></CardHeader>
        <CardContent>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={perfData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis type="number" tick={{ fontSize: 12 }} />
                <YAxis type="category" dataKey="label" width={150} tick={{ fontSize: 12 }} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                <Bar dataKey="value" fill="#1686D9" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
      <ExportBar title="Performance Report" onCSV={() =>
        downloadCSV("performance_report.csv",
          ["Rating", "Count"],
          perfData.map(r => [r.label, r.value])
        )
      } />
    </div>
  );
}

function HRReports() {
  const [depts, setDepts] = useState<string[]>([]);

  useEffect(() => {
    supabase.from("departments").select("name").order("name")
      .then(({ data }) => setDepts((data ?? []).map((d: any) => d.name)));
  }, []);

  return (
    <PortalShell
      role="hr"
      title="Reports"
      subtitle="Analytics and exportable reports across all HR modules"
    >
      <Tabs defaultValue="attendance">
        <TabsList className="flex-wrap h-auto gap-1">
          <TabsTrigger value="attendance"><Calendar className="h-4 w-4 mr-1" /> Attendance</TabsTrigger>
          <TabsTrigger value="payroll"><DollarSign className="h-4 w-4 mr-1" /> Payroll</TabsTrigger>
          <TabsTrigger value="leave"><Calendar className="h-4 w-4 mr-1" /> Leave</TabsTrigger>
          <TabsTrigger value="employee"><Users className="h-4 w-4 mr-1" /> Employee</TabsTrigger>
          <TabsTrigger value="department"><Building2 className="h-4 w-4 mr-1" /> Department</TabsTrigger>
          <TabsTrigger value="performance"><TrendingUp className="h-4 w-4 mr-1" /> Performance</TabsTrigger>
        </TabsList>
        <TabsContent value="attendance"><AttendanceTab depts={depts} /></TabsContent>
        <TabsContent value="payroll"><PayrollTab depts={depts} /></TabsContent>
        <TabsContent value="leave"><LeaveTab depts={depts} /></TabsContent>
        <TabsContent value="employee"><EmployeeTab depts={depts} /></TabsContent>
        <TabsContent value="department"><DepartmentTab depts={depts} /></TabsContent>
        <TabsContent value="performance"><PerformanceTab depts={depts} /></TabsContent>
      </Tabs>
    </PortalShell>
  );
}
