import { supabase } from "./supabase";

/**
 * Complete schema mapping for three-table join
 * 
 * PROFILES table columns:
 * - id (uuid), name, role, department, job_title, avatar_url, created_at, updated_at, must_change_password, onboarded, hr_approved
 * 
 * EMPLOYEES table columns:
 * - id (uuid), auth_user_id, first_name, last_name, email, department, job_title, location, address, join_date, manager
 * - gross_salary, net_salary, deductions, status, created_at, updated_at, emp_id, dob, gender
 * - nationality, marital_status, blood_group, personal_email, employment_type, grade, cost_center, reports_to
 * - bank_details, emergency_contacts, education, work_experience, skills, phone, is_in_training, training_end_date
 * - assigned_project, project_start_date, project_end_date, allocation_status
 * 
 * DEPARTMENTS table columns:
 * - id, name, head, location, budget
 * 
 * Join Logic:
 * - profiles.id = employees.auth_user_id (link profile to employee record)
 * - profiles.department = departments.name (link profile to department)
 */

export type CombinedEmployeeData = {
  // From profiles table
  profile_id: string;
  profile_name: string;
  profile_role: string;
  profile_department: string | null;
  profile_job_title: string | null;
  avatar_url: string | null;
  
  // From employees table
  employee_id: string;
  auth_user_id: string;
  emp_id: string | null;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  job_title: string | null;
  location: string | null;
  address: string | null;
  join_date: string | null;
  manager: string | null;
  status: string | null;
  employment_type: string | null;
  grade: string | null;
  allocation_status: string | null;
  dob: string | null;
  gender: string | null;
  
  // From departments table
  department_name: string | null;
  department_head: string | null;
  department_location: string | null;
};

/**
 * Fetch combined employee data from all three tables
 * 
 * SQL equivalent:
 * SELECT 
 *   p.id as profile_id, p.name as profile_name, p.role as profile_role, 
 *   p.department as profile_department, p.job_title as profile_job_title, p.avatar_url,
 *   e.id as employee_id, e.auth_user_id, e.emp_id, e.first_name, e.last_name, e.email, e.phone,
 *   e.job_title, e.location, e.address, e.join_date, e.manager, e.status, e.employment_type,
 *   e.grade, e.allocation_status, e.dob, e.gender,
 *   d.name as department_name, d.head as department_head, d.location as department_location
 * FROM profiles p
 * LEFT JOIN employees e ON p.id = e.auth_user_id
 * LEFT JOIN departments d ON p.department = d.name
 * WHERE p.role != 'admin'
 * ORDER BY p.name
 */
export async function fetchCombinedEmployeeData() {
  try {
    const [profilesRes, employeesRes, departmentsRes] = await Promise.all([
      supabase.from("profiles").select("*").neq("role", "admin").order("name"),
      supabase.from("employees").select("*"),
      supabase.from("departments").select("*"),
    ]);

    if (profilesRes.error) throw profilesRes.error;
    if (employeesRes.error) throw employeesRes.error;
    if (departmentsRes.error) throw departmentsRes.error;

    const profiles = profilesRes.data || [];
    const employees = employeesRes.data || [];
    const departments = departmentsRes.data || [];

    // Create lookup maps
    const employeeMap = new Map();
    employees.forEach((emp: any) => {
      if (emp.auth_user_id) {
        employeeMap.set(emp.auth_user_id, emp);
      }
    });

    const departmentMap = new Map();
    departments.forEach((dept: any) => {
      departmentMap.set(dept.name, dept);
    });

    // Combine data with proper fallbacks
    const combined: CombinedEmployeeData[] = profiles
      .map((profile: any) => {
        const empData = employeeMap.get(profile.id);
        const deptData = profile.department ? departmentMap.get(profile.department) : null;

        // Use employee name if profile name is null
        const displayName = profile.name || 
          (empData ? `${empData.first_name} ${empData.last_name}`.trim() : "");

        return {
          profile_id: profile.id,
          profile_name: displayName,
          profile_role: profile.role,
          profile_department: profile.department || null,
          profile_job_title: profile.job_title || null,
          avatar_url: profile.avatar_url || null,
          employee_id: empData?.id || "",
          auth_user_id: empData?.auth_user_id || profile.id,
          emp_id: empData?.emp_id || null,
          first_name: empData?.first_name || displayName?.split(" ")[0] || "",
          last_name: empData?.last_name || displayName?.split(" ").slice(1).join(" ") || "",
          email: empData?.email || "",
          phone: empData?.phone || null,
          job_title: empData?.job_title || profile.job_title || null,
          location: empData?.location || null,
          address: empData?.address || null,
          join_date: empData?.join_date || null,
          manager: empData?.manager || null,
          status: empData?.status || "Active",
          employment_type: empData?.employment_type || null,
          grade: empData?.grade || null,
          allocation_status: empData?.allocation_status || null,
          dob: empData?.dob || null,
          gender: empData?.gender || null,
          department_name: profile.department || null,
          department_head: deptData?.head || null,
          department_location: deptData?.location || null,
        };
      })
      .filter((emp) => emp.profile_name); // Filter out records with no name

    return combined;
  } catch (error) {
    console.error("Error fetching combined employee data:", error);
    throw error;
  }
}

/**
 * Fetch employees by department
 */
export async function fetchEmployeesByDepartment(departmentName: string) {
  const combined = await fetchCombinedEmployeeData();
  return combined.filter((emp) => emp.department_name === departmentName);
}

/**
 * Fetch unassigned employees (excluding managers, HR, and admin)
 */
export async function fetchUnassignedEmployees() {
  const combined = await fetchCombinedEmployeeData();
  return combined.filter(
    (emp) =>
      !emp.department_name &&
      emp.profile_role &&
      !["manager", "hr", "admin"].includes(emp.profile_role)
  );
}

/**
 * Fetch department heads (managers, HR, admin)
 */
export async function fetchDepartmentHeads() {
  const combined = await fetchCombinedEmployeeData();
  return combined.filter(
    (emp) => emp.profile_role && ["manager", "hr", "admin"].includes(emp.profile_role)
  );
}

/**
 * Fetch single employee with all related data
 */
export async function fetchEmployeeById(profileId: string) {
  const combined = await fetchCombinedEmployeeData();
  return combined.find((emp) => emp.profile_id === profileId);
}

/**
 * Get department statistics
 */
export async function getDepartmentStats() {
  const combined = await fetchCombinedEmployeeData();
  const deptMap = new Map<string, number>();

  combined.forEach((emp) => {
    if (emp.department_name) {
      deptMap.set(emp.department_name, (deptMap.get(emp.department_name) || 0) + 1);
    }
  });

  const unassigned = combined.filter((e) => !e.department_name);

  return {
    totalEmployees: combined.length,
    unassignedEmployees: unassigned.length,
    departmentCounts: Object.fromEntries(deptMap),
    unassignedByRole: {
      managers: unassigned.filter((e) => e.profile_role === "manager").length,
      hr: unassigned.filter((e) => e.profile_role === "hr").length,
      employees: unassigned.filter((e) => e.profile_role === "employee").length,
    },
  };
}

/**
 * Get employees by allocation status
 */
export async function fetchEmployeesByAllocationStatus(status: string) {
  const combined = await fetchCombinedEmployeeData();
  return combined.filter((emp) => emp.allocation_status === status);
}

/**
 * Get employees in training
 */
export async function fetchEmployeesInTraining() {
  try {
    const { data, error } = await supabase
      .from("employees")
      .select("*")
      .eq("is_in_training", true);
    
    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error("Error fetching employees in training:", error);
    throw error;
  }
}
