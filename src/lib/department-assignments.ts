import { getAppMode } from "./demo-mode";
import { supabase } from "./supabase";

export async function assignEmployeeDepartment(input: {
  employeeId: string;
  departmentId: string | null;
  departmentName: string | null;
  authUserId?: string | null;
}) {
  if (getAppMode() !== "demo") {
    return supabase.rpc("php_priority_set_employee_department", {
      p_employee_id: input.employeeId,
      p_department_id: input.departmentId,
    });
  }

  const { error } = await supabase
    .from("employees")
    .update({
      department_id: input.departmentId,
      department: input.departmentName,
    })
    .eq("id", input.employeeId);
  if (error) return { error };

  if (input.authUserId) {
    return supabase
      .from("profiles")
      .update({ department: input.departmentName })
      .eq("id", input.authUserId);
  }

  return { error: null };
}
