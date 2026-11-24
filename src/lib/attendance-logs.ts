import { supabase } from "./supabase";
import { getAppMode } from "./demo-mode";

export type AttendanceEventType = "check_in" | "check_out" | "break_start" | "break_end";

export type AttendanceEventInput = {
  userId: string;
  type: AttendanceEventType;
  date: string;
  latitude?: number | null;
  longitude?: number | null;
  accuracy?: number | null;
  loggedAt?: string;
  lateThreshold?: string | null;
  halfDayCutoff?: string | null;
};

export async function recordAttendanceEvent(input: AttendanceEventInput) {
  if (getAppMode() === "demo") {
    return supabase.from("attendance_logs").insert({
      auth_user_id: input.userId,
      type: input.type,
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      accuracy: input.accuracy ?? null,
      logged_at: input.loggedAt ?? new Date().toISOString(),
      date: input.date,
      late_threshold: input.lateThreshold ?? null,
      half_day_cutoff: input.halfDayCutoff ?? null,
    }).select("*").single();
  }

  return supabase.rpc("php_priority_record_attendance_event", {
    p_type: input.type,
    p_latitude: input.latitude ?? null,
    p_longitude: input.longitude ?? null,
    p_accuracy: input.accuracy ?? null,
    p_local_date: input.date,
    p_late_threshold: input.lateThreshold ?? null,
    p_half_day_cutoff: input.halfDayCutoff ?? null,
  });
}

export async function requestAttendanceCorrection(input: {
  userId: string;
  date: string;
  requestedCheckout: string;
  reason?: string;
}) {
  if (getAppMode() === "demo") {
    return supabase.from("attendance_corrections").insert({
      auth_user_id: input.userId,
      date: input.date,
      requested_checkout: input.requestedCheckout,
      reason: input.reason ?? "Missed checkout",
      status: "Pending",
    });
  }

  const localCheckout = new Date(`${input.date}T${input.requestedCheckout}`);
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (Number.isNaN(localCheckout.getTime()) || !timeZone) {
    return { data: null, error: new Error("A valid local checkout date, time, and timezone are required.") };
  }

  return supabase.rpc("php_priority_submit_attendance_correction", {
    p_date: input.date,
    p_requested_checkout: input.requestedCheckout,
    p_time_zone: timeZone,
    p_utc_offset_minutes: localCheckout.getTimezoneOffset(),
    p_reason: input.reason ?? "Missed checkout",
  });
}

export async function reviewAttendanceCorrection(input: {
  correctionId: string;
  decision: "approve" | "reject";
  comment: string;
  reviewerId: string;
  authUserId: string;
  date: string;
  requestedCheckout: string;
}) {
  if (getAppMode() === "demo") {
    if (input.decision === "approve") {
      const { data: existing, error: existingError } = await supabase
        .from("attendance_logs")
        .select("id")
        .eq("auth_user_id", input.authUserId)
        .eq("date", input.date)
        .eq("type", "check_out")
        .maybeSingle();
      if (existingError) return { data: null, error: existingError };

      if (!existing) {
        const time = input.requestedCheckout.length === 8
          ? input.requestedCheckout
          : `${input.requestedCheckout}:00`;
        const { error: logError } = await supabase.from("attendance_logs").insert({
          auth_user_id: input.authUserId,
          type: "check_out",
          logged_at: new Date(`${input.date}T${time}`).toISOString(),
          date: input.date,
          latitude: null,
          longitude: null,
        });
        if (logError) return { data: null, error: logError };
      }
    }

    return supabase.from("attendance_corrections").update({
      status: input.decision === "approve" ? "Approved" : "Rejected",
      hr_comment: input.comment || null,
      reviewed_by: input.reviewerId,
      reviewed_at: new Date().toISOString(),
    }).eq("id", input.correctionId);
  }

  return supabase.rpc("php_priority_review_attendance_correction", {
    p_correction_id: input.correctionId,
    p_decision: input.decision,
    p_comment: input.comment,
  });
}

export async function fetchAttendanceLogs(userId: string, date?: string) {
  const pageSize = 500;
  const logs = [];
  for (let offset = 0; ; offset += pageSize) {
    let query = supabase.from("attendance_logs")
      .select("*")
      .eq("auth_user_id", userId)
      .order("logged_at", { ascending: true })
      .order("id", { ascending: true });
    if (date) query = query.eq("date", date);
    const { data, error } = await query.range(offset, offset + pageSize - 1);
    if (error) throw error;
    logs.push(...(data ?? []));
    if (!data || data.length < pageSize) return logs;
  }
}
