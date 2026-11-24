import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, AreaChart, Area, PieChart, Pie, Cell, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from "recharts";
import { Calendar, Users, Wallet, FileText } from "lucide-react";
import { supabaseAdmin, supabase } from "@/lib/supabase";
import { getAttendanceStatus, getMissingAttendanceStatus } from "@/lib/queries";
import { toast } from "sonner";
import { EmployeeMasterData } from "@/components/employee-master-data";

export const Route = createFileRoute("/admin/reports")({ component: AdminReports });
const COLORS = ["#16BDEB", "#1686D9", "#123B60", "#52677C", "#79D7F2", "#B6EAF8"];
function AdminReports() {
  const [report, setReport] = useState<any>(null); const [loading, setLoading] = useState(true);
  useEffect(() => {
    let live = true;
    const load = async () => {
      const now = new Date(); const fmt = (d: Date) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; const today = fmt(now); const start = new Date(now); start.setDate(start.getDate()-6);
      const [empR, profileR, logR, leaveR, payrollR, settingsR] = await Promise.all([
        supabaseAdmin.from("employees").select("auth_user_id,status,department,join_date,updated_at").not("auth_user_id","is",null),
        supabaseAdmin.from("profiles").select("id").eq("role","employee").eq("onboarded",true).eq("hr_approved",true),
        supabaseAdmin.from("attendance_logs").select("auth_user_id,type,logged_at,date").gte("date",fmt(start)).lte("date",today).order("logged_at"),
        supabaseAdmin.from("leave_requests").select("id,auth_user_id,applicant_role,employee_name,type,days,from_date,to_date,status").order("created_at",{ascending:false}).limit(10),
        supabaseAdmin.from("payslips").select("period_year,period_month,gross,net").gte("period_year",now.getFullYear()-1),
        supabase.from("hr_settings").select("work_start_time").eq("id","singleton").maybeSingle(),
      ]);
      if (!live) return;
      const error = empR.error ?? profileR.error ?? logR.error ?? leaveR.error ?? payrollR.error;
      if (error) toast.error(`Unable to load reports: ${error.message}`);
      const access = new Set((profileR.data??[]).map((p:any)=>p.id)); const employees=(empR.data??[]).filter((e:any)=>e.status==="Active" && access.has(e.auth_user_id)); const logs=logR.data??[]; const leaves=leaveR.data??[]; const workStart=settingsR.data?.work_start_time??"09:00";
      const attendance=Array.from({length:7},(_,i)=>{const d=new Date(start);d.setDate(d.getDate()+i);const day=fmt(d);const checkins=new Map<string,string>();logs.filter((l:any)=>l.date===day&&l.type==="check_in"&&access.has(l.auth_user_id)).forEach((l:any)=>{if(!checkins.has(l.auth_user_id))checkins.set(l.auth_user_id,l.logged_at);});const onLeave=new Set(leaves.filter((l:any)=>["HR Approved","Admin Approved","Approved"].includes(l.status)&&l.from_date<=day&&l.to_date>=day).map((l:any)=>l.auth_user_id));const present=[...checkins.values()].filter(t=>getAttendanceStatus(t,workStart)!=="Absent").length;return {day:d.toLocaleDateString("default",{weekday:"short"}),present,absent:getMissingAttendanceStatus(day,workStart)==="Absent"?Math.max(0,employees.length-checkins.size-onLeave.size):0,leave:onLeave.size};});
      const months=Array.from({length:7},(_,i)=>new Date(now.getFullYear(),now.getMonth()-6+i,1));const slips=payrollR.data??[];const payroll=months.map(d=>{const rows=slips.filter((p:any)=>Number(p.period_year)===d.getFullYear()&&Number(p.period_month)===d.getMonth()+1);return{month:d.toLocaleString("default",{month:"short"}),gross:rows.reduce((n:number,p:any)=>n+Number(p.gross||0),0)/100000,net:rows.reduce((n:number,p:any)=>n+Number(p.net||0),0)/100000};});
      const hireExit=months.map(d=>{const a=fmt(d);const b=fmt(new Date(d.getFullYear(),d.getMonth()+1,0));return{month:d.toLocaleString("default",{month:"short"}),hires:(empR.data??[]).filter((e:any)=>e.join_date>=a&&e.join_date<=b).length,exits:(empR.data??[]).filter((e:any)=>e.status==="Inactive"&&e.updated_at?.slice(0,10)>=a&&e.updated_at?.slice(0,10)<=b).length};});
      const dept:Record<string,number>={};employees.forEach((e:any)=>{const k=e.department||"Other";dept[k]=(dept[k]??0)+1;});
      setReport({employees,attendance,leaves,dept:Object.entries(dept).map(([name,value])=>({name,value})),payroll,hireExit});setLoading(false);
    }; load(); return()=>{live=false;};
  },[]);
  const r=report;
  return <PortalShell role="admin" title="Reports" subtitle="Live summaries from attendance, employee, leave, and payroll records">
    <div className="grid gap-3 grid-cols-2 md:grid-cols-4"><StatCard label="Active Employees" value={loading?"…":String(r?.employees.length??0)} icon={Users}/><StatCard label="Attendance Records (7d)" value={loading?"…":String(r?.attendance.reduce((n:number,d:any)=>n+d.present+d.absent,0)??0)} icon={Calendar}/><StatCard label="Recent Leave Requests" value={loading?"…":String(r?.leaves.length??0)} icon={FileText}/><StatCard label="Payroll Periods (7m)" value={loading?"…":String(r?.payroll.filter((p:any)=>p.gross||p.net).length??0)} icon={Wallet}/></div>
    <div className="grid gap-4 lg:grid-cols-2"><Card><CardHeader><CardTitle className="text-sm">Attendance (Last 7 Days)</CardTitle></CardHeader><CardContent><div className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={r?.attendance??[]}><CartesianGrid strokeDasharray="3 3" opacity={.15}/><XAxis dataKey="day"/><YAxis/><Tooltip/><Legend/><Bar dataKey="present" fill="#16BDEB" name="Present"/><Bar dataKey="absent" fill="#123B60" name="Absent"/><Bar dataKey="leave" fill="#1686D9" name="Leave"/></BarChart></ResponsiveContainer></div></CardContent></Card>
      <Card><CardHeader><CardTitle className="text-sm">Monthly Hiring and Attrition</CardTitle></CardHeader><CardContent><div className="h-64"><ResponsiveContainer width="100%" height="100%"><AreaChart data={r?.hireExit??[]}><CartesianGrid strokeDasharray="3 3" opacity={.15}/><XAxis dataKey="month"/><YAxis/><Tooltip/><Legend/><Area dataKey="hires" stroke="#16BDEB" fill="#79D7F2" name="Hires"/><Area dataKey="exits" stroke="#123B60" fill="#52677C" name="Exits"/></AreaChart></ResponsiveContainer></div></CardContent></Card>
      <Card><CardHeader><CardTitle className="text-sm">Payroll Trend (₹ Lakhs)</CardTitle></CardHeader><CardContent><div className="h-64"><ResponsiveContainer width="100%" height="100%"><AreaChart data={r?.payroll??[]}><CartesianGrid strokeDasharray="3 3" opacity={.15}/><XAxis dataKey="month"/><YAxis/><Tooltip/><Legend/><Area dataKey="gross" stroke="#1686D9" fill="#79D7F2" name="Gross"/><Area dataKey="net" stroke="#123B60" fill="#52677C" name="Net"/></AreaChart></ResponsiveContainer></div></CardContent></Card>
      <Card><CardHeader><CardTitle className="text-sm">Active Employees by Department</CardTitle></CardHeader><CardContent><div className="h-64"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={r?.dept??[]} dataKey="value" nameKey="name" outerRadius={85} label>{(r?.dept??[]).map((_:any,i:number)=><Cell key={i} fill={COLORS[i%COLORS.length]}/>)}</Pie><Tooltip/><Legend/></PieChart></ResponsiveContainer></div></CardContent></Card>
      <Card className="lg:col-span-2"><CardHeader><CardTitle className="text-sm">Latest Leave Requests</CardTitle></CardHeader><CardContent className="p-0 overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b">{["Employee","Type","From","To","Days","Status"].map(v=><th key={v} className="px-4 py-3 text-left text-xs text-muted-foreground">{v}</th>)}</tr></thead><tbody>{(r?.leaves??[]).map((l:any,i:number)=><tr key={l.id??i} className="border-b"><td className="px-4 py-3"><EmployeeMasterData authUserId={l.auth_user_id} name={l.employee_name??"Employee"} defaultTab="leave"/></td><td className="px-4 py-3">{l.type}</td><td className="px-4 py-3">{l.from_date}</td><td className="px-4 py-3">{l.to_date}</td><td className="px-4 py-3">{l.days}</td><td className="px-4 py-3">{l.status}</td></tr>)}{!loading&&!r?.leaves.length&&<tr><td colSpan={6} className="py-8 text-center text-muted-foreground">No leave records.</td></tr>}</tbody></table></CardContent></Card>
    </div>
  </PortalShell>;
}
