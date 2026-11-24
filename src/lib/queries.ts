import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase, supabaseAdmin } from "./supabase";
import { fetchAttendanceLogs } from "./attendance-logs";

const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

// ─── Employee profile (per user) ────────────────────────────────────────────
export function useEmployeeProfile(userId: string | undefined) {
  return useQuery({
    queryKey: ["employee-profile", userId],
    enabled: !!userId,
    staleTime: 5 * 60_000, // profile rarely changes — cache 5 mins
    queryFn: async () => {
      const { data } = await supabase
        .from("employees")
        .select(
          "first_name, last_name, department, job_title, location, net_salary, deductions, join_date, emp_id, attendance_start_date",
        )
        .eq("auth_user_id", userId!)
        .single();
      return data;
    },
  });
}

// ─── Today's attendance logs (per user) ─────────────────────────────────────
export function useTodayLogs(userId: string | undefined) {
  return useQuery({
    queryKey: ["today-logs", userId, today()],
    enabled: !!userId,
    staleTime: 30_000, // attendance is time-sensitive — 30s cache
    queryFn: () => fetchAttendanceLogs(userId!, today()),
  });
}

// ─── Leave requests (per user) ───────────────────────────────────────────────
export function useLeaveRequests(userId: string | undefined) {
  return useQuery({
    queryKey: ["leave-requests", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data } = await supabase
        .from("leave_requests")
        .select("id, type, from_date, to_date, days, status")
        .eq("auth_user_id", userId!);
      return data ?? [];
    },
  });
}

// ─── Announcements (shared — same for all users) ─────────────────────────────
export function useAnnouncements(limit = 3) {
  return useQuery({
    queryKey: ["announcements", limit],
    staleTime: 2 * 60_000, // announcements change rarely — 2 min cache
    queryFn: async () => {
      const { data } = await supabase
        .from("announcements")
        .select("id, title, body, tag, created_at")
        .order("created_at", { ascending: false })
        .limit(limit);
      return data ?? [];
    },
  });
}

// ─── Offer letters (per user) ────────────────────────────────────────────────
export function useOfferLetters(userId: string | undefined) {
  return useQuery({
    queryKey: ["offer-letters", userId],
    enabled: !!userId,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data } = await supabase
        .from("offer_letters")
        .select(
          "id, offer_text, sent_at, created_at, sent, template_url, sent_via, salary_components, employee_id",
        )
        .eq("auth_user_id", userId!)
        .order("created_at", { ascending: false });
      return data ?? [];
    },
  });
}

// ─── HR workforce stats (shared — same for all HR users) ─────────────────────
export function useWorkforceStats() {
  return useQuery({
    queryKey: ["workforce-stats", today()],
    staleTime: 60_000,
    queryFn: async () => {
      const [
        { count: total },
        { data: checkins },
        { count: pending },
        { data: empDepts },
        { data: hiresData },
        { data: exitsData },
        { count: openCount },
        { data: onLeaveToday },
        { count: accessCount },
        { data: timings },
      ] = await Promise.all([
        supabase
          .from("employees")
          .select("*", { count: "exact", head: true })
          .eq("status", "Active"),
        supabase
          .from("attendance_logs")
          .select("auth_user_id, logged_at")
          .eq("date", today())
          .eq("type", "check_in"),
        supabase
          .from("leave_requests")
          .select("*", { count: "exact", head: true })
          .eq("status", "Pending"),
        supabase.from("employees").select("department").eq("status", "Active"),
        supabase.from("employees").select("join_date"),
        supabase.from("employees").select("updated_at, status").eq("status", "Inactive"),
        supabase
          .from("recruitment_jobs")
          .select("*", { count: "exact", head: true })
          .eq("status", "Active"),
        supabase
          .from("leave_requests")
          .select("auth_user_id")
          .eq("status", "HR Approved")
          .lte("from_date", today())
          .gte("to_date", today()),
        supabase
          .from("profiles")
          .select("*", { count: "exact", head: true })
          .eq("onboarded", true)
          .eq("hr_approved", true),
        supabase.from("hr_settings").select("work_start_time").eq("id", "singleton").single(),
      ]);

      const workStartTime = (timings as any)?.work_start_time ?? "09:00";
      const totalCount = total ?? 0;
      const accessibleCount = accessCount ?? 0;
      const checkinByUser = new Map<string, string>();
      for (const row of (checkins ?? []) as any[]) {
        if (!checkinByUser.has(row.auth_user_id))
          checkinByUser.set(row.auth_user_id, row.logged_at);
      }
      const checkinSet = new Set(checkinByUser.keys());
      const presentCount = [...checkinByUser.values()].filter(
        (loggedAt) => getAttendanceStatus(loggedAt, workStartTime) !== "Absent",
      ).length;
      const onLeaveTodaySet = new Set((onLeaveToday ?? []).map((r: any) => r.auth_user_id));
      const onLeaveCount = onLeaveTodaySet.size;
      const lateCount = [...checkinByUser.values()].filter(
        (loggedAt) => getAttendanceStatus(loggedAt, workStartTime) === "Late",
      ).length;
      const missingStatus = getMissingAttendanceStatus(today(), workStartTime);

      const deptMap: Record<string, number> = {};
      (empDepts ?? []).forEach((e: any) => {
        const d = e.department || "Other";
        deptMap[d] = (deptMap[d] ?? 0) + 1;
      });

      // Last 7 months hires vs exits
      const months = Array.from({ length: 7 }, (_, i) => {
        const d = new Date();
        d.setDate(1);
        d.setMonth(d.getMonth() - (6 - i));
        const start = d.toISOString().slice(0, 10);
        const end = new Date(d.getFullYear(), d.getMonth() + 1, 0).toISOString().slice(0, 10);
        return { month: d.toLocaleString("default", { month: "short" }), start, end };
      });

      const monthlyHeadcount = months.map((m) => ({
        month: m.month,
        hires: (hiresData ?? []).filter((e: any) => e.join_date >= m.start && e.join_date <= m.end)
          .length,
        exits: (exitsData ?? []).filter(
          (e: any) => e.updated_at >= m.start && e.updated_at <= m.end,
        ).length,
      }));

      return {
        totalHeadcount: totalCount,
        presentCount,
        absentCount:
          missingStatus === "Absent"
            ? Math.max(0, accessibleCount - presentCount - onLeaveCount)
            : 0,
        lateCount,
        pendingLeaveCount: pending ?? 0,
        deptSplit: Object.entries(deptMap)
          .map(([name, value]) => ({ name, value }))
          .sort((a, b) => b.value - a.value),
        monthlyHeadcount,
        newHiresThisMonth: monthlyHeadcount[6]?.hires ?? 0,
        newHiresLastMonth: monthlyHeadcount[5]?.hires ?? 0,
        exAttrition: (exitsData ?? []).length,
        openPositions: openCount ?? 0,
      };
    },
  });
}

// ─── Attendance status helper ───────────────────────────────────────────────
// workStart format: "HH:MM"
export function getAttendanceStatus(
  loggedAt: string,
  workStart: string,
): "Present" | "Late" | "Half Day" | "Absent" {
  const checkinTime = new Date(loggedAt);
  const [sh, sm] = workStart.split(":").map(Number);
  const base = new Date(checkinTime);
  base.setHours(sh, sm, 0, 0);
  const diffMins = (checkinTime.getTime() - base.getTime()) / 60000;
  if (diffMins <= 10) return "Present"; // 10-minute grace period
  if (diffMins < 3 * 60) return "Late";
  if (diffMins < 3 * 60 + 30) return "Half Day";
  return "Absent";
}

export function getMissingAttendanceStatus(
  date: string,
  workStart: string,
): "Absent" | "Not Checked In" {
  const now = new Date();
  const localDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  if (date < localDate) return "Absent";
  if (date > localDate) return "Not Checked In";
  const [startHour, startMinute] = workStart.split(":").map(Number);
  const cutoff = startHour * 60 + startMinute + 210;
  return now.getHours() * 60 + now.getMinutes() >= cutoff ? "Absent" : "Not Checked In";
}

function addMinutes(time: string, mins: number) {
  const [h, m] = time.split(":").map(Number);
  const total = h * 60 + m + mins;
  return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export function useWorkTimings() {
  return useQuery({
    queryKey: ["work-timings"],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data } = await supabase
        .from("hr_settings")
        .select("work_start_time, work_end_time")
        .eq("id", "singleton")
        .single();
      const start = data?.work_start_time ?? "09:00";
      const end = data?.work_end_time ?? "18:00";
      return {
        start,
        end,
        late: addMinutes(start, 10),
        halfDay: addMinutes(start, 3 * 60),
        absentCutoff: addMinutes(start, 3 * 60 + 30),
      };
    },
  });
}

// ─── Leave quota (monthly free days from hr_settings) ──────────────────────
export function useLeaveQuota() {
  return useQuery({
    queryKey: ["leave-quota"],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data } = await supabase
        .from("hr_settings")
        .select("monthly_leave_quota, leave_casual, leave_sick, leave_annual")
        .eq("id", "singleton")
        .single();
      return {
        monthlyQuota: data?.monthly_leave_quota ?? 2,
        types: [
          { name: "Casual Leave", days: data?.leave_casual ?? 12 },
          { name: "Sick Leave", days: data?.leave_sick ?? 10 },
          { name: "Annual Leave", days: data?.leave_annual ?? 21 },
        ],
      };
    },
  });
}

// ─── Leave types (shared across all portals) ────────────────────────────────
const FALLBACK_LEAVE_TYPES = [
  { name: "Casual Leave", days: 12 },
  { name: "Sick Leave", days: 10 },
  { name: "Annual Leave", days: 21 },
];

export function useLeaveTypes() {
  return useQuery({
    queryKey: ["leave-types"],
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("leave_types").select("name,days").order("name");
      return !error && data?.length
        ? (data as { name: string; days: number }[])
        : FALLBACK_LEAVE_TYPES;
    },
  });
}

export function useInvalidateLeaveTypes() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["leave-types"] });
}

// ─── HR employees list (paginated) ───────────────────────────────────────────
export function useEmployeesList(page = 0, pageSize = 50) {
  return useQuery({
    queryKey: ["employees-list", page, pageSize],
    staleTime: 30_000,
    queryFn: async () => {
      const from = page * pageSize;
      const to = from + pageSize - 1;
      const { data, count, error } = await supabaseAdmin
        .from("employees")
        .select(
          "id, auth_user_id, first_name, last_name, email, phone, department, job_title, location, join_date, manager, gross_salary, net_salary, status, allocation_status, emp_id, address, deductions, attendance_start_date",
          { count: "exact" },
        )
        .order("created_at", { ascending: false })
        .range(from, to);

      if (error) throw new Error(error.message);

      // fetch onboarded/hr_approved from profiles for employees that have auth_user_id
      const authIds = (data ?? []).map((e: any) => e.auth_user_id).filter(Boolean);
      let profileMap: Record<string, { onboarded: boolean; hr_approved: boolean }> = {};
      if (authIds.length > 0) {
        const { data: profiles } = await supabaseAdmin
          .from("profiles")
          .select("id, onboarded, hr_approved")
          .in("id", authIds);
        for (const p of profiles ?? [])
          profileMap[p.id] = { onboarded: !!p.onboarded, hr_approved: !!p.hr_approved };
      }

      return {
        data: (data ?? []).map((e: any) => ({
          ...e,
          onboarded: profileMap[e.auth_user_id]?.onboarded ?? false,
          hr_approved: profileMap[e.auth_user_id]?.hr_approved ?? false,
        })),
        total: count ?? 0,
      };
    },
  });
}

// ─── Active payroll employees (onboarded + hr_approved, for payroll page) ────
export function usePayrollEmployees() {
  return useQuery({
    queryKey: ["payroll-employees"],
    staleTime: 30_000,
    queryFn: async () => {
      // Step 1: get all approved profile IDs
      const { data: profiles } = await supabaseAdmin
        .from("profiles")
        .select("id")
        .eq("onboarded", true)
        .eq("hr_approved", true);
      const approvedIds = (profiles ?? []).map((p: any) => p.id as string);
      if (approvedIds.length === 0) return [];

      // Step 2: get Active employees whose auth_user_id is in approved list
      const { data } = await supabaseAdmin
        .from("employees")
        .select(
          "id, auth_user_id, first_name, last_name, email, department, job_title, emp_id, gross_salary, net_salary, deductions, attendance_start_date, status",
        )
        .eq("status", "Active")
        .in("auth_user_id", approvedIds);
      return (data ?? []).map((e: any) => ({ ...e, onboarded: true, hr_approved: true }));
    },
  });
}

// ─── Departments list (shared) ────────────────────────────────────────────────
export function useDepartments() {
  return useQuery({
    queryKey: ["departments"],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data } = await supabase.from("departments").select("name").order("name");
      return (data ?? []).map((d: any) => d.name as string);
    },
  });
}

// ─── Invalidation helpers ─────────────────────────────────────────────────────
export function useInvalidateTodayLogs(userId: string | undefined) {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["today-logs", userId, today()] });
}

export function useInvalidateEmployees() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["employees-list"] });
}

// ─── Employee salary info (per user) ─────────────────────────────────────────
export function useEmployeePayslipData(userId: string | undefined) {
  return useQuery({
    queryKey: ["employee-payslip", userId],
    enabled: !!userId,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data } = await supabase
        .from("employees")
        .select(
          "first_name, last_name, emp_id, gross_salary, net_salary, deductions, join_date, department, job_title",
        )
        .eq("auth_user_id", userId!)
        .single();
      return data;
    },
  });
}

// ─── Payslips list (per employee) ────────────────────────────────────────────
export function usePayslips(userId: string | undefined) {
  return useQuery({
    queryKey: ["payslips", userId],
    enabled: !!userId,
    staleTime: 60_000,
    queryFn: async () => {
      const { data } = await supabase
        .from("payslips")
        .select(
          "id, period, period_month, period_year, gross, deductions, net, components, payroll_mode, status, generated_at, effective_days, total_working_days, present_days, late_days, half_days, paid_leave_days, lop_leave_days, holiday_days, lop_days",
        )
        .eq("auth_user_id", userId!)
        .order("period_year", { ascending: false })
        .order("period_month", { ascending: false });
      return data ?? [];
    },
  });
}

// ─── All payslips for a period (HR view) ─────────────────────────────────────
export function usePayslipsByPeriod(year: number, month: number) {
  return useQuery({
    queryKey: ["payslips-period", year, month],
    staleTime: 30_000,
    queryFn: async () => {
      const { data } = await supabase
        .from("payslips")
        .select(
          "id, auth_user_id, period, gross, deductions, net, components, payroll_mode, status, generated_at, effective_days, total_working_days, present_days, late_days, half_days, paid_leave_days, lop_leave_days, holiday_days, lop_days",
        )
        .eq("period_year", year)
        .eq("period_month", month)
        .order("generated_at", { ascending: false });
      return data ?? [];
    },
  });
}

// ─── Generate payslips for all active employees (HR action) ──────────────────
export async function generatePayslipsForPeriod(
  year: number,
  month: number,
  generatedBy: string,
): Promise<{ inserted: number; skipped: number; errors: string[] }> {
  const { data: employees, error } = await supabase
    .from("employees")
    .select("auth_user_id, first_name, last_name, deductions, gross_salary, net_salary")
    .eq("status", "Active");

  if (error) throw error;

  const periodDate = new Date(year, month - 1, 1);
  const period = periodDate.toLocaleString("default", { month: "long", year: "numeric" });

  const rows: any[] = [];
  const errors: string[] = [];

  for (const emp of employees ?? []) {
    if (!emp.auth_user_id) continue;
    try {
      let components: { label: string; monthly: number }[] = [];
      if (emp.deductions) {
        const raw = emp.deductions;
        if (Array.isArray(raw)) components = raw;
        else if (typeof raw === "string") {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) components = parsed;
        }
      }
      const totalEntry = components.find((c) => c.label === "Total");
      const grossEntry = components.find((c) => c.label === "Gross Compensation");
      const net = totalEntry?.monthly || Number(emp.net_salary) || 0;
      const gross = grossEntry?.monthly || Number(emp.gross_salary) || 0;
      if (net <= 0) continue;
      rows.push({
        auth_user_id: emp.auth_user_id,
        period,
        period_month: month,
        period_year: year,
        gross,
        deductions: gross - net,
        net,
        components,
        status: "Paid",
        generated_by: generatedBy,
      });
    } catch {
      errors.push(`${emp.first_name} ${emp.last_name}: failed to parse salary`);
    }
  }

  const { data: inserted, error: insertError } = await supabase
    .from("payslips")
    .upsert(rows, { onConflict: "auth_user_id,period_year,period_month", ignoreDuplicates: true })
    .select("id");

  if (insertError) throw insertError;

  return {
    inserted: inserted?.length ?? 0,
    skipped: rows.length - (inserted?.length ?? 0),
    errors,
  };
}

// ─── Payroll context for a period (holidays + leave quota) ──────────────────
export function usePayrollPeriodContext(year: number, month: number) {
  return useQuery({
    queryKey: ["payroll-context", year, month],
    staleTime: 60_000,
    queryFn: async () => {
      const monthStart = `${year}-${String(month).padStart(2, "0")}-01`;
      const lastDay = new Date(year, month, 0).getDate();
      const monthEnd = `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

      const [{ data: holidays }, { data: leaves }, { data: settings }] = await Promise.all([
        supabaseAdmin.from("holidays").select("date").gte("date", monthStart).lte("date", monthEnd),
        supabaseAdmin
          .from("leave_requests")
          .select("auth_user_id, days, status")
          .in("status", ["HR Approved", "Approved"])
          .gte("from_date", monthStart)
          .lte("to_date", monthEnd),
        supabaseAdmin
          .from("hr_settings")
          .select("monthly_leave_quota")
          .eq("id", "singleton")
          .single(),
      ]);

      const holidayDates = (holidays ?? []).map((h: any) => h.date as string);
      const monthlyQuota: number = (settings as any)?.monthly_leave_quota ?? 2;

      // group leaves by auth_user_id
      const leaveMap: Record<string, number> = {};
      for (const l of leaves ?? []) {
        leaveMap[l.auth_user_id] = (leaveMap[l.auth_user_id] ?? 0) + Number(l.days);
      }

      return { holidayDates, monthlyQuota, leaveMap, monthStart, monthEnd };
    },
  });
}

// ─── Per-employee attendance summary for a period ────────────────────────────
export async function fetchEmployeeAttendanceSummary(
  authUserId: string,
  monthStart: string,
  monthEnd: string,
  workStart: string,
): Promise<{
  present: number;
  late: number;
  halfDay: number;
  absent: number;
  totalEligible: number;
}> {
  const { data: logs } = await supabaseAdmin
    .from("attendance_logs")
    .select("date, logged_at, type")
    .eq("auth_user_id", authUserId)
    .eq("type", "check_in")
    .gte("date", monthStart)
    .lte("date", monthEnd);

  const checkinByDate: Record<string, string> = {};
  for (const l of logs ?? []) checkinByDate[l.date] = l.logged_at;

  // count working days in range (Mon–Sat, no holiday check here — done at caller)
  let present = 0,
    late = 0,
    halfDay = 0;
  for (const [, loggedAt] of Object.entries(checkinByDate)) {
    const status = getAttendanceStatus(loggedAt, workStart);
    if (status === "Present") present++;
    else if (status === "Late") late++;
    else if (status === "Half Day") halfDay++;
  }
  const totalEligible = Object.keys(checkinByDate).length;
  const absent = 0; // caller computes absent = effectiveWorkingDays - checkedInDays - leaveDays
  return { present, late, halfDay, absent, totalEligible };
}

export function useInvalidatePayslips() {
  const qc = useQueryClient();
  return (userId?: string) => {
    qc.invalidateQueries({ queryKey: ["payslips", userId] });
    qc.invalidateQueries({ queryKey: ["payslips-period"] });
  };
}
