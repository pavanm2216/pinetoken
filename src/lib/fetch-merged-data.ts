import { supabase } from "./supabase";

/**
 * WAYS TO FETCH MERGED EMPLOYEE DATA
 * 
 * After creating the view or using the JOIN query, you can fetch data in multiple ways
 */

// ============================================================================
// METHOD 1: FETCH FROM THE VIEW (If you created employee_complete_view)
// ============================================================================

export async function fetchFromView() {
  try {
    const { data, error } = await supabase
      .from("employee_complete_view")
      .select("*")
      .order("full_name");

    if (error) throw error;
    return data;
  } catch (error) {
    console.error("Error fetching from view:", error);
    throw error;
  }
}

// With filters
export async function fetchFromViewByRole(role: string) {
  try {
    const { data, error } = await supabase
      .from("employee_complete_view")
      .select("*")
      .eq("role", role)
      .order("full_name");

    if (error) throw error;
    return data;
  } catch (error) {
    console.error("Error fetching from view:", error);
    throw error;
  }
}

// With pagination
export async function fetchFromViewPaginated(page: number = 1, pageSize: number = 10) {
  try {
    const start = (page - 1) * pageSize;
    const end = start + pageSize - 1;

    const { data, error, count } = await supabase
      .from("employee_complete_view")
      .select("*", { count: "exact" })
      .range(start, end)
      .order("full_name");

    if (error) throw error;
    return { data, total: count };
  } catch (error) {
    console.error("Error fetching from view:", error);
    throw error;
  }
}


// ============================================================================
// METHOD 2: FETCH USING RPC (Remote Procedure Call)
// ============================================================================

// First, create a PostgreSQL function in your database:
/*
CREATE OR REPLACE FUNCTION get_all_employees()
RETURNS TABLE (
  id uuid,
  full_name text,
  emp_id text,
  email text,
  role text,
  job_title text,
  department_name text,
  status text,
  allocation_status text
) AS $$
SELECT 
  p.id,
  COALESCE(p.name, CONCAT(e.first_name, ' ', e.last_name)) as full_name,
  e.emp_id,
  e.email,
  p.role,
  COALESCE(e.job_title, p.job_title) as job_title,
  d.name as department_name,
  e.status,
  e.allocation_status
FROM profiles p
LEFT JOIN employees e ON p.id = e.auth_user_id
LEFT JOIN departments d ON p.department = d.name
WHERE p.role != 'admin'
ORDER BY full_name;
$$ LANGUAGE SQL;
*/

export async function fetchUsingRPC() {
  try {
    const { data, error } = await supabase.rpc("get_all_employees");

    if (error) throw error;
    return data;
  } catch (error) {
    console.error("Error fetching using RPC:", error);
    throw error;
  }
}


// ============================================================================
// METHOD 3: FETCH USING RAW SQL (PostgREST)
// ============================================================================

export async function fetchUsingRawSQL() {
  try {
    // Using the JOIN query directly
    const { data, error } = await supabase
      .from("profiles")
      .select(`
        id,
        name,
        role,
        department,
        job_title,
        avatar_url,
        employees (
          id,
          emp_id,
          first_name,
          last_name,
          email,
          phone,
          job_title,
          location,
          address,
          join_date,
          manager,
          status,
          employment_type,
          grade,
          allocation_status,
          dob,
          gender
        ),
        departments (
          id,
          name,
          head,
          location,
          budget
        )
      `)
      .neq("role", "admin")
      .order("name");

    if (error) throw error;
    return data;
  } catch (error) {
    console.error("Error fetching using raw SQL:", error);
    throw error;
  }
}


// ============================================================================
// METHOD 4: FETCH AND MERGE IN JAVASCRIPT (Current approach)
// ============================================================================

export async function fetchAndMergeInJS() {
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

    // Merge data
    const merged = profiles.map((profile: any) => {
      const empData = employeeMap.get(profile.id);
      const deptData = profile.department ? departmentMap.get(profile.department) : null;

      const displayName = profile.name || 
        (empData ? `${empData.first_name} ${empData.last_name}`.trim() : "");

      return {
        id: profile.id,
        full_name: displayName,
        emp_id: empData?.emp_id || null,
        first_name: empData?.first_name || "",
        last_name: empData?.last_name || "",
        email: empData?.email || "",
        phone: empData?.phone || null,
        role: profile.role,
        job_title: empData?.job_title || profile.job_title || null,
        location: empData?.location || null,
        address: empData?.address || null,
        department: profile.department || null,
        department_name: deptData?.name || null,
        department_head: deptData?.head || null,
        department_location: deptData?.location || null,
        join_date: empData?.join_date || null,
        manager: empData?.manager || null,
        status: empData?.status || "Active",
        employment_type: empData?.employment_type || null,
        grade: empData?.grade || null,
        allocation_status: empData?.allocation_status || null,
        dob: empData?.dob || null,
        gender: empData?.gender || null,
        avatar_url: profile.avatar_url || null,
      };
    }).filter((emp) => emp.full_name);

    return merged;
  } catch (error) {
    console.error("Error fetching and merging:", error);
    throw error;
  }
}


// ============================================================================
// USAGE IN REACT COMPONENT
// ============================================================================

/*
import { useEffect, useState } from "react";
import { fetchFromView } from "@/lib/data-queries";

export function EmployeeList() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadEmployees = async () => {
      try {
        // Choose one of the methods above
        const data = await fetchFromView();
        // OR
        // const data = await fetchAndMergeInJS();
        
        setEmployees(data);
      } catch (error) {
        console.error("Failed to load employees:", error);
      } finally {
        setLoading(false);
      }
    };

    loadEmployees();
  }, []);

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      {employees.map((emp) => (
        <div key={emp.id}>
          <h3>{emp.full_name}</h3>
          <p>Email: {emp.email}</p>
          <p>Department: {emp.department_name}</p>
          <p>Role: {emp.role}</p>
          <p>Status: {emp.status}</p>
        </div>
      ))}
    </div>
  );
}
*/


// ============================================================================
// COMPARISON OF METHODS
// ============================================================================

/*
METHOD 1: FETCH FROM VIEW
✅ Pros:
  - Simplest to use
  - Single query
  - Best performance
  - Can add filters easily
❌ Cons:
  - Requires creating view in database first
  - Less flexible

METHOD 2: FETCH USING RPC
✅ Pros:
  - Encapsulates logic in database
  - Reusable
  - Good performance
❌ Cons:
  - Requires creating function in database
  - More setup

METHOD 3: FETCH USING RAW SQL (PostgREST Relations)
✅ Pros:
  - Uses Supabase relations
  - Flexible
  - No extra database setup
❌ Cons:
  - More complex query
  - Nested data structure

METHOD 4: FETCH AND MERGE IN JS
✅ Pros:
  - No database changes needed
  - Full control in JavaScript
  - Easy to debug
❌ Cons:
  - Three separate queries
  - More processing in JavaScript
  - Slower for large datasets

RECOMMENDATION:
- For best performance: Use METHOD 1 (View)
- For flexibility: Use METHOD 4 (JavaScript merge)
- For reusability: Use METHOD 2 (RPC)
*/
