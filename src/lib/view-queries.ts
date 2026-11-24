import { supabase } from "./supabase";

export type EmployeeCompleteView = {
  id: string;
  employee_record_id: string | null;
  auth_user_id: string | null;
  full_name: string;
  emp_id: string | null;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  role: string;
  job_title: string | null;
  location: string | null;
  address: string | null;
  department: string | null;
  department_name: string | null;
  department_head: string | null;
  department_location: string | null;
  join_date: string | null;
  manager: string | null;
  status: string | null;
  employment_type: string | null;
  grade: string | null;
  allocation_status: string | null;
  dob: string | null;
  gender: string | null;
  avatar_url: string | null;
  gross_salary: number | null;
  net_salary: number | null;
  is_in_training: boolean | null;
  training_end_date: string | null;
  assigned_project: string | null;
  created_at: string;
  updated_at: string;
};

/**
 * Fetch all employees from the merged view
 */
export async function fetchAllEmployees() {
  try {
    const { data, error } = await supabase
      .from("employee_complete_view")
      .select("*")
      .order("full_name");

    if (error) throw error;
    return data as EmployeeCompleteView[];
  } catch (error) {
    console.error("Error fetching all employees:", error);
    throw error;
  }
}

/**
 * Fetch employees by role
 */
export async function fetchEmployeesByRole(role: string) {
  try {
    const { data, error } = await supabase
      .from("employee_complete_view")
      .select("*")
      .eq("role", role)
      .order("full_name");

    if (error) throw error;
    return data as EmployeeCompleteView[];
  } catch (error) {
    console.error("Error fetching employees by role:", error);
    throw error;
  }
}

/**
 * Fetch employees by department
 */
export async function fetchEmployeesByDepartment(departmentName: string) {
  try {
    const { data, error } = await supabase
      .from("employee_complete_view")
      .select("*")
      .eq("department_name", departmentName)
      .order("full_name");

    if (error) throw error;
    return data as EmployeeCompleteView[];
  } catch (error) {
    console.error("Error fetching employees by department:", error);
    throw error;
  }
}

/**
 * Fetch employees by allocation status
 */
export async function fetchEmployeesByAllocationStatus(status: string) {
  try {
    const { data, error } = await supabase
      .from("employee_complete_view")
      .select("*")
      .eq("allocation_status", status)
      .order("full_name");

    if (error) throw error;
    return data as EmployeeCompleteView[];
  } catch (error) {
    console.error("Error fetching employees by allocation status:", error);
    throw error;
  }
}

/**
 * Fetch unassigned employees (no department)
 */
export async function fetchUnassignedEmployees() {
  try {
    const { data, error } = await supabase
      .from("employee_complete_view")
      .select("*")
      .is("department_name", null)
      .order("full_name");

    if (error) throw error;
    return data as EmployeeCompleteView[];
  } catch (error) {
    console.error("Error fetching unassigned employees:", error);
    throw error;
  }
}

/**
 * Fetch single employee by ID
 */
export async function fetchEmployeeById(id: string) {
  try {
    const { data, error } = await supabase
      .from("employee_complete_view")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;
    return data as EmployeeCompleteView;
  } catch (error) {
    console.error("Error fetching employee by ID:", error);
    throw error;
  }
}

/**
 * Fetch employees with pagination
 */
export async function fetchEmployeesPaginated(page: number = 1, pageSize: number = 10) {
  try {
    const start = (page - 1) * pageSize;
    const end = start + pageSize - 1;

    const { data, error, count } = await supabase
      .from("employee_complete_view")
      .select("*", { count: "exact" })
      .range(start, end)
      .order("full_name");

    if (error) throw error;
    return {
      data: data as EmployeeCompleteView[],
      total: count || 0,
      page,
      pageSize,
      totalPages: Math.ceil((count || 0) / pageSize),
    };
  } catch (error) {
    console.error("Error fetching employees with pagination:", error);
    throw error;
  }
}

/**
 * Search employees by name or email
 */
export async function searchEmployees(query: string) {
  try {
    const { data, error } = await supabase
      .from("employee_complete_view")
      .select("*")
      .or(`full_name.ilike.%${query}%,email.ilike.%${query}%`)
      .order("full_name");

    if (error) throw error;
    return data as EmployeeCompleteView[];
  } catch (error) {
    console.error("Error searching employees:", error);
    throw error;
  }
}

/**
 * Get employee statistics
 */
export async function getEmployeeStats() {
  try {
    const employees = await fetchAllEmployees();

    const stats = {
      total: employees.length,
      byRole: {
        manager: employees.filter((e) => e.role === "manager").length,
        hr: employees.filter((e) => e.role === "hr").length,
        employee: employees.filter((e) => e.role === "employee").length,
      },
      byStatus: {
        active: employees.filter((e) => e.status === "Active").length,
        onLeave: employees.filter((e) => e.status === "On Leave").length,
        inactive: employees.filter((e) => e.status === "Inactive").length,
      },
      byAllocationStatus: {
        training: employees.filter((e) => e.allocation_status === "Training").length,
        project: employees.filter((e) => e.allocation_status === "Project").length,
        bench: employees.filter((e) => e.allocation_status === "Bench").length,
        none: employees.filter((e) => e.allocation_status === "None").length,
      },
      unassignedDepartments: employees.filter((e) => !e.department_name).length,
      inTraining: employees.filter((e) => e.is_in_training).length,
    };

    return stats;
  } catch (error) {
    console.error("Error getting employee stats:", error);
    throw error;
  }
}
