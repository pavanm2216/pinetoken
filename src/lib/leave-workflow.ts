import { getAppMode } from "./demo-mode";
import { supabase } from "./supabase";

export type LeaveDecision = "approve" | "reject";
export type LeaveApplicantRole = "employee" | "manager" | "hr";

export async function submitLeaveRequest(input: {
  userId: string;
  userName: string;
  applicantRole: LeaveApplicantRole;
  type: string;
  fromDate: string;
  toDate: string;
  days: number;
  lopDays: number;
  reason: string;
}) {
  if (getAppMode() === "demo") {
    return supabase.from("leave_requests").insert({
      auth_user_id: input.userId,
      employee_name: input.userName,
      applicant_role: input.applicantRole,
      type: input.type,
      from_date: input.fromDate,
      to_date: input.toDate,
      days: input.days,
      lop_days: input.lopDays,
      reason: input.reason,
      status: "Pending",
    });
  }

  return supabase.rpc("php_priority_submit_leave_request", {
    p_type: input.type,
    p_from_date: input.fromDate,
    p_to_date: input.toDate,
    p_days: input.days,
    p_lop_days: input.lopDays,
    p_reason: input.reason,
  });
}

export async function reviewLeaveRequest(input: {
  leaveId: string;
  decision: LeaveDecision;
  comment: string;
  actorId: string;
  actorRole: string;
}) {
  if (getAppMode() !== "demo") {
    return supabase.rpc("php_priority_review_leave_request", {
      p_leave_id: input.leaveId,
      p_decision: input.decision,
      p_comment: input.comment,
    });
  }

  const status = input.decision === "reject"
    ? "Rejected"
    : input.actorRole === "manager"
      ? "Manager Approved"
      : input.actorRole === "hr"
        ? "HR Approved"
        : "Admin Approved";
  const actionFields = input.actorRole === "manager"
    ? { manager_action_by: input.actorId, manager_action_at: new Date().toISOString(), manager_comment: input.comment || null }
    : input.actorRole === "hr"
      ? { hr_action_by: input.actorId, hr_action_at: new Date().toISOString(), hr_comment: input.comment || null }
      : { admin_action_by: input.actorId, admin_action_at: new Date().toISOString(), admin_comment: input.comment || null };

  return supabase.from("leave_requests").update({
    status,
    ...actionFields,
  }).eq("id", input.leaveId);
}

export async function cancelLeaveRequest(leaveId: string, userId: string) {
  if (getAppMode() !== "demo") {
    return supabase.rpc("php_priority_cancel_leave_request", {
      p_leave_id: leaveId,
    });
  }

  return supabase.from("leave_requests")
    .update({ status: "Cancelled", updated_at: new Date().toISOString() })
    .eq("id", leaveId)
    .eq("auth_user_id", userId)
    .eq("status", "Pending");
}
