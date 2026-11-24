import {
  announcements as announcementFixtures,
  assets as assetFixtures,
  candidates as candidateFixtures,
  departments as departmentFixtures,
  designations as designationFixtures,
  employees as employeeFixtures,
  goals as goalFixtures,
  holidays as holidayFixtures,
  hrAnnouncements,
  hrDocuments,
  leaveRequests as leaveFixtures,
  projects as projectFixtures,
  payslips as payslipFixtures,
  tasks as taskFixtures,
} from "@/lib/mock-data";
import type { DemoRole } from "@/lib/demo-mode";

export type DemoRecord = Record<string, unknown>;

const DATA_KEY = "people-hub-demo-data-v1";
const ROLE_EMPLOYEE: Record<DemoRole, string> = {
  admin: "E-1045",
  hr: "E-1044",
  manager: "E-1043",
  employee: "E-1042",
};

function localDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function dateOffset(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return localDate(date);
}

function employeeRows(): DemoRecord[] {
  return employeeFixtures.map((employee) => {
    const [first_name, ...lastParts] = employee.name.split(" ");
    const last_name = lastParts.join(" ");
    const role = employee.id === "E-1045" ? "admin"
      : employee.id === "E-1044" ? "hr"
      : employee.id === "E-1043" ? "manager"
      : "employee";
    return {
      id: employee.id,
      emp_id: employee.id,
      auth_user_id: `demo-user-${employee.id.toLowerCase()}`,
      first_name,
      last_name,
      name: employee.name,
      email: employee.email,
      phone: employee.phone,
      department: employee.department,
      department_id: departmentFixtures.find((department) => department.name === employee.department)?.id ?? null,
      job_title: employee.jobTitle,
      designation_id: designationFixtures.find((designation) => designation.department === employee.department && designation.title === employee.jobTitle)?.id ?? null,
      status: employee.status,
      location: employee.location,
      join_date: employee.id === "E-1070" ? dateOffset(-18)
        : employee.id === "E-1069" ? dateOffset(-42)
        : employee.joined,
      manager: employee.manager,
      salary: employee.salary,
      gross_salary: employee.salary,
      net_salary: Math.round(employee.salary * 0.78),
      gender: employee.gender,
      employment_type: employee.employmentType,
      grade: "L3",
      allocation_status: "Project",
      is_in_training: false,
      role,
      address: `${employee.location}, Sample City`,
      dob: "1992-04-15",
      created_at: `${employee.joined}T09:00:00.000Z`,
      updated_at: new Date().toISOString(),
    };
  });
}

function attendanceRows(employees: DemoRecord[]) {
  const rows: DemoRecord[] = [];
  for (let day = 13; day >= 0; day -= 1) {
    const date = dateOffset(-day);
    const weekday = new Date(`${date}T12:00:00`).getDay();
    if (weekday === 0 || weekday === 6) continue;
    employees.slice(0, 20).forEach((employee, index) => {
      if (index > 0 && (index + day) % 11 === 0) return;
      const late = (index + day) % 7 === 0;
      const checkIn = new Date(`${date}T${late ? "09:18" : "08:55"}:00`);
      const id = String(employee.auth_user_id);
      rows.push({
        id: `demo-att-${date}-${employee.id}`,
        auth_user_id: id,
        employee_id: employee.id,
        type: "check_in",
        logged_at: checkIn.toISOString(),
        date,
        latitude: null,
        longitude: null,
        late_threshold: "09:15",
        half_day_cutoff: "11:00",
      });
      rows.push({
        id: `demo-out-${date}-${employee.id}`,
        auth_user_id: id,
        employee_id: employee.id,
        type: "check_out",
        logged_at: new Date(`${date}T17:30:00`).toISOString(),
        date,
        latitude: null,
        longitude: null,
        late_threshold: "09:15",
        half_day_cutoff: "11:00",
      });
    });
  }
  return rows;
}

function seedDemoData(): Record<string, DemoRecord[]> {
  const employees = employeeRows();
  const employeeByName = new Map(employees.map((employee) => [employee.name, employee]));
  const departments = departmentFixtures.map((department) => ({
    ...department,
    employees: employees.filter((employee) => employee.department === department.name).length,
  }));
  const teams = departmentFixtures.map((department) => ({
    id: `TEAM-${department.id}`,
    name: `${department.name} Team`,
    department: department.name,
    department_id: department.id,
    lead: department.head,
    member_ids: employees.filter((employee) => employee.department === department.name).map((employee) => employee.id),
  }));
  for (const employee of employees) {
    const team = teams.find((candidate) => candidate.department === employee.department);
    employee.team_id = team?.id ?? null;
  }
  const profiles = employees.map((employee) => ({
    id: employee.auth_user_id,
    name: employee.name,
    email: employee.email,
    role: employee.role,
    department: employee.department,
    job_title: employee.job_title,
    onboarded: true,
    hr_approved: true,
    must_change_password: false,
    avatar_url: null,
  }));
  const leaveRequests = leaveFixtures.map((leave, index) => {
    const employee = employeeByName.get(leave.employee);
    return {
      id: leave.id,
      auth_user_id: employee?.auth_user_id ?? null,
      employee_id: employee?.id ?? null,
      employee_name: leave.employee,
      applicant_role: employee?.role ?? "employee",
      type: leave.type,
      from_date: dateOffset(index === 1 ? -5 : 4 + index),
      to_date: dateOffset(index === 1 ? -4 : 4 + index + leave.days - 1),
      days: leave.days,
      status: leave.status,
      reason: leave.reason,
      created_at: new Date(Date.now() - (index + 1) * 86_400_000).toISOString(),
    };
  });
  const announcements = [
    ...announcementFixtures.map((item, index) => ({
      id: `demo-ann-${index + 1}`,
      title: item.title,
      body: item.body,
      tag: item.tag,
      created_at: `${dateOffset(-index)}T10:00:00.000Z`,
    })),
    ...hrAnnouncements.map((item, index) => ({
      id: `demo-hr-ann-${index + 1}`,
      title: item.title,
      body: item.body,
      tag: item.tag,
      created_at: `${dateOffset(-index - announcementFixtures.length)}T10:00:00.000Z`,
    })),
  ];
  const projects = projectFixtures.map((project, index) => ({
    ...project,
    title: project.name,
    due_date: dateOffset([18, 35, 50, -2, -25][index] ?? 30),
    owner: project.assignees[0] ?? "Priya Nair",
    created_at: new Date().toISOString(),
  }));
  const tasks = taskFixtures.map((task, index) => ({
    ...task,
    due_date: dateOffset(index === 4 ? -1 : index + 2),
    employee_id: employeeByName.get(task.assignee)?.id ?? null,
    auth_user_id: employeeByName.get(task.assignee)?.auth_user_id ?? null,
  }));
  const candidates = candidateFixtures.map((candidate, index) => ({
    ...candidate,
    role: candidate.role,
    applied: dateOffset(-index * 3),
    job_id: `demo-job-${candidate.role.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    personal: { email: `${candidate.name.toLowerCase().replace(/\s+/g, ".")}@example.test` },
    experience: {},
  }));
  const recruitmentJobs = [
    { id: "demo-job-frontend", role: "Frontend Engineer", dept: "Engineering", loc: "Bengaluru", type: "Full-time", apps: 18, positions: 2, status: "Active", posted: dateOffset(-20), last_date: dateOffset(15), salary: "₹12-18 LPA", description: "Build accessible, reliable web experiences." },
    { id: "demo-job-product", role: "Product Manager", dept: "Product", loc: "Remote", type: "Full-time", apps: 12, positions: 1, status: "Active", posted: dateOffset(-12), last_date: dateOffset(22), salary: "₹18-24 LPA", description: "Shape the roadmap for our people platform." },
    { id: "demo-job-data", role: "Data Scientist", dept: "Engineering", loc: "Hyderabad", type: "Full-time", apps: 9, positions: 1, status: "Active", posted: dateOffset(-8), last_date: dateOffset(28), salary: "₹16-22 LPA", description: "Turn people analytics into clear decisions." },
  ];
  const attendance = attendanceRows(employees);
  const payslips = employees.flatMap((employee) =>
    [0, 1, 2, 3, 4, 5].map((monthsAgo) => {
      const periodDate = new Date();
      periodDate.setDate(1);
      periodDate.setMonth(periodDate.getMonth() - monthsAgo);
      const gross = Math.round(Number(employee.salary) / 12);
      return {
        id: `demo-slip-${employee.id}-${periodDate.getFullYear()}-${periodDate.getMonth() + 1}`,
        employee_id: employee.id,
        auth_user_id: employee.auth_user_id,
        employee_name: employee.name,
        period: periodDate.toLocaleString("en", { month: "long", year: "numeric" }),
        period_year: periodDate.getFullYear(),
        period_month: periodDate.getMonth() + 1,
        gross,
        deductions: Math.round(gross * 0.22),
        net: Math.round(gross * 0.78),
        status: monthsAgo === 0 ? "Pending" : "Paid",
        components: [],
        payroll_mode: "standard",
        generated_at: new Date(periodDate.getFullYear(), periodDate.getMonth() + 1, 0).toISOString(),
        paid_at: new Date(periodDate.getFullYear(), periodDate.getMonth() + 1, 0).toISOString(),
        created_at: new Date(periodDate.getFullYear(), periodDate.getMonth() + 1, 0).toISOString(),
      };
    }),
  );
  const performance = goalFixtures.map((goal, index) => ({
    id: `demo-review-${index + 1}`,
    title: goal.title,
    employee_name: goal.owner,
    auth_user_id: employeeByName.get(goal.owner)?.auth_user_id ?? null,
    progress: goal.progress,
    rating: Math.max(3, Math.round(goal.progress / 20)),
    status: goal.status,
    due_date: goal.due,
    review_period: "FY 2026",
  }));

  return {
    employees,
    profiles,
    employee_complete_view: employees.map((employee) => ({
      ...employee,
      full_name: employee.name,
      department_name: employee.department,
      department_head: departments.find((department) => department.name === employee.department)?.head ?? null,
      department_location: employee.location,
      assigned_project: projects.find((project) => project.assignees.includes(String(employee.name)))?.name ?? null,
    })),
    departments,
    designations: designationFixtures,
    teams,
    leave_requests: leaveRequests,
    leave_types: [
      { id: "leave-annual", name: "Annual Leave", days: 20, days_per_year: 20, carry_forward: true },
      { id: "leave-casual", name: "Casual Leave", days: 8, days_per_year: 8, carry_forward: false },
      { id: "leave-sick", name: "Sick Leave", days: 10, days_per_year: 10, carry_forward: false },
      { id: "leave-wfh", name: "Work From Home", days: 24, days_per_year: 24, carry_forward: false },
    ],
    attendance_logs: attendance,
    attendance_corrections: [
      { id: "demo-correction-1", auth_user_id: employees[0].auth_user_id, employee_name: employees[0].name, date: dateOffset(-2), reason: "Forgot to check out", status: "Pending" },
      { id: "demo-correction-2", auth_user_id: employees[8].auth_user_id, employee_name: employees[8].name, date: dateOffset(-4), reason: "Incorrect check-in time", status: "Pending" },
    ],
    payslips,
    offer_letters: employees.slice(0, 3).map((employee, index) => ({
      id: `demo-offer-${index + 1}`,
      employee_id: employee.id,
      auth_user_id: employee.auth_user_id,
      offer_text: "Fictional demo offer letter",
      sent: true,
      status: "accepted",
      sent_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      salary_components: [],
    })),
    recruitment_jobs: recruitmentJobs,
    recruitment_candidates: candidates.map((candidate) => ({
      ...candidate,
      id: candidate.id,
      job_id: candidate.job_id,
      name: candidate.name,
      stage: candidate.stage,
      source: candidate.source,
      rating: candidate.rating,
      applied: candidate.applied,
    })),
    candidate_users: candidates.map((candidate) => ({
      id: `demo-candidate-${candidate.id}`,
      name: candidate.name,
      email: String((candidate.personal as DemoRecord).email),
      phone: null,
      created_at: `${candidate.applied}T10:00:00.000Z`,
      source: "candidate",
    })),
    candidate_applications: candidates.map((candidate) => ({
      id: `demo-app-${candidate.id}`,
      candidate_id: `demo-user-${candidate.id}`,
      job_id: candidate.job_id,
      status: candidate.stage,
      applied_at: candidate.applied,
    })),
    candidate_documents: hrDocuments.map((document) => ({
      id: document.id,
      name: document.name,
      type: document.type,
      employee_name: document.employee,
      verified: document.status === "Active",
      created_at: `${document.date}T10:00:00.000Z`,
    })),
    recruitment_interviews: candidates.slice(0, 4).map((candidate, index) => ({
      id: `demo-interview-${index + 1}`,
      candidate_id: candidate.id,
      candidate: candidate.name,
      role: candidate.role,
      date: dateOffset(index + 1),
      time: `${10 + index}:00`,
      interviewer: ["Priya Nair", "Jordan Blake", "Marcus Wei", "David Chen"][index],
      type: index % 2 ? "Technical" : "Screening",
      status: "Scheduled",
    })),
    recruitment_onboarding_tasks: [
      { candidate_id: "C-06", task: "Collect signed offer letter", done: true },
      { candidate_id: "C-06", task: "Verify references", done: false },
      { candidate_id: "C-06", task: "Prepare onboarding plan", done: false },
    ],
    recruitment_stage_activity: [
      { id: "demo-stage-1", candidate_id: "C-02", candidate_name: "Mohamed Ali", from_stage: "Interview", to_stage: "Offer Extended", moved_by: "Jordan Blake", moved_by_email: "jordan.blake@example.test", moved_at: new Date().toISOString() },
      { id: "demo-stage-2", candidate_id: "C-06", candidate_name: "Fatima Khan", from_stage: "Final Interview", to_stage: "Hired", moved_by: "Jordan Blake", moved_by_email: "jordan.blake@example.test", moved_at: new Date(Date.now() - 86_400_000).toISOString() },
    ],
    performance_reviews: performance,
    projects,
    tasks,
    assets: assetFixtures.map((asset) => ({
      ...asset,
      assigned_to: asset.assignedTo === "—" ? null : asset.assignedTo,
      serial_number: asset.serial,
      assigned_date: asset.assigned === "—" ? null : asset.assigned,
    })),
    announcements,
    documents: hrDocuments.map((document) => ({
      id: document.id,
      name: document.name,
      type: document.type,
      employee_name: document.employee,
      status: document.status,
      created_at: `${document.date}T10:00:00.000Z`,
      expires_at: document.expiry === "—" ? null : document.expiry,
    })),
    holidays: holidayFixtures,
    hr_settings: [{
      id: "singleton",
      work_start_time: "09:00",
      work_end_time: "17:30",
      monthly_leave_quota: 2,
      leave_casual: 12,
      leave_sick: 10,
      leave_annual: 20,
    }],
    support_tickets: [
      { id: "demo-ticket-1", subject: "New starter equipment", category: "IT", status: "Open", priority: "Normal", created_at: new Date().toISOString() },
      { id: "demo-ticket-2", subject: "Update bank details", category: "Payroll", status: "In Progress", priority: "High", created_at: new Date(Date.now() - 86_400_000).toISOString() },
    ],
    support_replies: [],
  };
}

function mergeRows(seedRows: DemoRecord[], savedRows: DemoRecord[] | undefined) {
  const rows = new Map(seedRows.map((row) => [String(row.id), row]));
  for (const row of savedRows ?? []) {
    if (row.id != null) rows.set(String(row.id), { ...rows.get(String(row.id)), ...row });
  }
  return [...rows.values()];
}

function synchronizeOrganizationData(data: Record<string, DemoRecord[]>) {
  data.departments = mergeRows(
    departmentFixtures.map((department) => ({ ...department })),
    data.departments,
  );
  data.designations = mergeRows(
    designationFixtures.map((designation) => ({ ...designation })),
    data.designations,
  );
  data.teams = mergeRows(
    departmentFixtures.map((department) => ({
      id: `TEAM-${department.id}`,
      name: `${department.name} Team`,
      department: department.name,
      department_id: department.id,
      lead: department.head,
      member_ids: [],
    })),
    data.teams,
  );

  const departmentsByName = new Map(data.departments.map((row) => [String(row.name), row]));
  const employees = data.employees ?? [];
  const seenIds = new Set<string>();
  const names = new Map(employees.map((employee) => [
    `${String(employee.first_name ?? "")} ${String(employee.last_name ?? "")}`.trim().toLocaleLowerCase(),
    employee,
  ]));
  const fixtureById = new Map(employeeFixtures.map((employee) => [employee.id, employee]));

  data.employees = employees.map((employee, index) => {
    const fixture = fixtureById.get(String(employee.id));
    const employeeId = String(employee.id ?? `E-DEMO-${index + 1}`);
    const uniqueId = seenIds.has(employeeId) ? `E-DEMO-${index + 1}-${employeeId}` : employeeId;
    seenIds.add(uniqueId);
    const fallbackDepartment = fixture?.department ?? String(data.departments[0]?.name ?? "");
    const departmentName = departmentsByName.has(String(employee.department))
      ? String(employee.department)
      : fallbackDepartment;
    const department = departmentsByName.get(departmentName);
    const jobTitle = String(employee.job_title ?? fixture?.jobTitle ?? "Employee");
    let designation = data.designations.find((row) =>
      row.department === departmentName && row.title === jobTitle,
    );
    if (!designation) {
      const baseId = `DG-${`${departmentName}-${jobTitle}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
      const id = data.designations.some((row) => row.id === baseId) ? `${baseId}-${Date.now()}-${index}` : baseId;
      designation = { id, title: jobTitle, department: departmentName, level: "L3", employees: 0 };
      data.designations.push(designation);
    }
    const team = data.teams.find((row) => row.id === employee.team_id && row.department === departmentName)
      ?? data.teams.find((row) => row.department === departmentName);
    const managerName = String(employee.manager ?? fixture?.manager ?? "—");
    const manager = managerName === "—" ? undefined : names.get(managerName.toLocaleLowerCase());
    const validStatuses = new Set(["Active", "On Leave", "Probation", "Inactive"]);
    const status = validStatuses.has(String(employee.status)) ? employee.status : fixture?.status ?? "Active";
    return {
      ...employee,
      id: uniqueId,
      name: `${String(employee.first_name ?? "")} ${String(employee.last_name ?? "")}`.trim(),
      emp_id: employee.emp_id && !employees.some((other, otherIndex) => otherIndex !== index && other.emp_id === employee.emp_id)
        ? employee.emp_id
        : uniqueId,
      department: departmentName,
      department_id: department?.id ?? null,
      job_title: jobTitle,
      designation_id: designation.id,
      manager: manager ? managerName : fixture?.manager && fixture.manager !== "—" ? fixture.manager : "—",
      manager_id: manager?.id ?? null,
      team_id: team?.id ?? null,
      status,
    };
  });

  const designationCounts = new Map<string, number>();
  const teamMembers = new Map<string, string[]>();
  for (const employee of data.employees) {
    const designationKey = `${employee.department}\u0000${employee.job_title}`;
    designationCounts.set(designationKey, (designationCounts.get(designationKey) ?? 0) + 1);
    const teamId = String(employee.team_id ?? "");
    if (teamId) teamMembers.set(teamId, [...(teamMembers.get(teamId) ?? []), String(employee.id)]);
  }
  data.departments = data.departments.map((department) => ({
    ...department,
    employees: data.employees.filter((employee) => employee.department === department.name).length,
  }));
  data.designations = data.designations.map((designation) => ({
    ...designation,
    employees: designationCounts.get(`${designation.department}\u0000${designation.title}`) ?? 0,
  }));
  data.teams = data.teams.map((team) => ({ ...team, member_ids: teamMembers.get(String(team.id)) ?? [] }));
  return data;
}

let cachedData: Record<string, DemoRecord[]> | undefined;

function readData() {
  if (cachedData) return cachedData;
  const seeded = seedDemoData();
  if (typeof window === "undefined") {
    cachedData = seeded;
    return cachedData;
  }
  const saved = window.localStorage.getItem(DATA_KEY);
  if (!saved) {
    cachedData = seeded;
    return cachedData;
  }
  try {
    const parsed: unknown = JSON.parse(saved);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Stored demo data has an invalid shape.");
    }
    const stored = parsed as Record<string, DemoRecord[]>;
    cachedData = synchronizeOrganizationData({
      ...seeded,
      ...stored,
      departments: mergeRows(seeded.departments, stored.departments),
      designations: mergeRows(stored.designations ?? [], seeded.designations),
      teams: mergeRows(seeded.teams, stored.teams),
    });
    return cachedData;
  } catch (error) {
    console.error("Unable to read saved demo data; restoring fictional sample records.", error);
    cachedData = seeded;
    return cachedData;
  }
}

function persistData() {
  if (typeof window !== "undefined" && cachedData) {
    window.localStorage.setItem(DATA_KEY, JSON.stringify(cachedData));
  }
}

export function getDemoRows(table: string) {
  const rows = readData()[table];
  if (!rows) throw new Error(`Demo data is not configured for table "${table}".`);
  return rows;
}

export function getDemoIdentity(role: DemoRole) {
  const employee = employeeRows().find((row) => row.id === ROLE_EMPLOYEE[role]);
  if (!employee) throw new Error(`No demo identity is configured for the ${role} role.`);
  return {
    id: String(employee.auth_user_id),
    name: String(employee.name),
    email: String(employee.email),
    role,
    department: String(employee.department),
    jobTitle: String(employee.job_title),
    onboarded: true,
    hrApproved: true,
  };
}

export function writeDemoRows(table: string, rows: DemoRecord[]) {
  const data = readData();
  if (!data[table]) throw new Error(`Demo data is not configured for table "${table}".`);
  const previousRows = data[table];
  data[table] = rows;
  if (table === "employees") {
    const normalize = (value: unknown) => String(value ?? "").trim().toLocaleLowerCase();
    const managerRenames = new Map<string, string>();
    for (const previous of previousRows) {
      const updated = rows.find((row) => row.id === previous.id);
      if (!updated) continue;
      const previousName = `${String(previous.first_name ?? "")} ${String(previous.last_name ?? "")}`.trim();
      const updatedName = `${String(updated.first_name ?? "")} ${String(updated.last_name ?? "")}`.trim();
      if (previousName !== updatedName) managerRenames.set(normalize(previousName), updatedName);
      if (previous.email && previous.email !== updated.email) managerRenames.set(normalize(previous.email), updatedName);
    }
    data.employees = rows.map((employee) => {
      const updatedName = `${String(employee.first_name ?? "")} ${String(employee.last_name ?? "")}`.trim();
      const manager = managerRenames.get(normalize(employee.manager));
      return { ...employee, name: updatedName, ...(manager ? { manager } : {}) };
    });
    data.profiles = (data.profiles ?? []).map((profile) => {
      const employee = data.employees.find((row) => row.auth_user_id === profile.id);
      return employee
        ? { ...profile, name: employee.name, email: employee.email, department: employee.department, job_title: employee.job_title }
        : profile;
    });
  }
  if (table === "designations") {
    const updatedDesignations = new Map(rows.map((row) => [String(row.id), row]));
    data.employees = data.employees.map((employee) => {
      const designation = updatedDesignations.get(String(employee.designation_id));
      return designation
        ? { ...employee, job_title: designation.title, department: designation.department }
        : employee;
    });
  }
  if (table === "departments") {
    for (const previous of previousRows) {
      const updated = rows.find((row) => row.id === previous.id);
      if (!updated || updated.name === previous.name) continue;
      data.employees = data.employees.map((employee) =>
        employee.department_id === previous.id || employee.department === previous.name
          ? { ...employee, department: updated.name, department_id: updated.id }
          : employee,
      );
      data.designations = data.designations.map((designation) =>
        designation.department === previous.name
          ? { ...designation, department: updated.name }
          : designation,
      );
      data.teams = data.teams.map((team) => team.department === previous.name
        ? {
          ...team,
          name: team.name === `${previous.name} Team` ? `${String(updated.name)} Team` : team.name,
          department: updated.name,
          department_id: updated.id,
          lead: team.lead === previous.head ? updated.head : team.lead,
        }
        : team);
    }
  }
  synchronizeOrganizationData(data);
  persistData();
}

export function createDemoRecord(values: DemoRecord): DemoRecord {
  return {
    ...values,
    id: values.id ?? `demo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    created_at: values.created_at ?? new Date().toISOString(),
    updated_at: values.updated_at ?? new Date().toISOString(),
  };
}

export function persistDemoData() {
  persistData();
}

export function resetDemoData() {
  cachedData = synchronizeOrganizationData(seedDemoData());
  persistData();
}

type DemoResult = { data: DemoRecord | DemoRecord[] | null; error: { message: string; code?: string } | null; count: number | null };
type Filter = { column: string; operator: string; value: unknown };

class DemoQuery implements PromiseLike<DemoResult> {
  private operation: "select" | "insert" | "update" | "delete" | "upsert" = "select";
  private filters: Filter[] = [];
  private orderings: { column: string; ascending: boolean }[] = [];
  private values: DemoRecord[] = [];
  private selection = "*";
  private maxRows: number | undefined;
  private rowRange: [number, number] | undefined;
  private singleResult: "single" | "maybeSingle" | undefined;
  private headOnly = false;
  private onConflict: string | undefined;
  private orFilter: string | undefined;

  constructor(private readonly table: string) {}

  select(columns = "*", options?: { head?: boolean }) {
    this.selection = columns;
    this.headOnly = options?.head ?? false;
    return this;
  }

  insert(values: DemoRecord | DemoRecord[]) {
    this.operation = "insert";
    this.values = (Array.isArray(values) ? values : [values]).map(createDemoRecord);
    return this;
  }

  update(values: DemoRecord) {
    this.operation = "update";
    this.values = [values];
    return this;
  }

  delete() {
    this.operation = "delete";
    return this;
  }

  upsert(values: DemoRecord | DemoRecord[], options?: { onConflict?: string }) {
    this.operation = "upsert";
    this.values = (Array.isArray(values) ? values : [values]).map(createDemoRecord);
    this.onConflict = options?.onConflict;
    return this;
  }

  eq(column: string, value: unknown) { return this.addFilter(column, "eq", value); }
  neq(column: string, value: unknown) { return this.addFilter(column, "neq", value); }
  gt(column: string, value: unknown) { return this.addFilter(column, "gt", value); }
  gte(column: string, value: unknown) { return this.addFilter(column, "gte", value); }
  lt(column: string, value: unknown) { return this.addFilter(column, "lt", value); }
  lte(column: string, value: unknown) { return this.addFilter(column, "lte", value); }
  is(column: string, value: unknown) { return this.addFilter(column, "is", value); }
  not(column: string, operator: string, value: unknown) { return this.addFilter(column, `not-${operator}`, value); }
  in(column: string, values: unknown[]) { return this.addFilter(column, "in", values); }
  ilike(column: string, value: string) { return this.addFilter(column, "ilike", value); }
  like(column: string, value: string) { return this.addFilter(column, "like", value); }
  contains(column: string, value: unknown) { return this.addFilter(column, "contains", value); }
  or(value: string) { this.orFilter = value; return this; }

  order(column: string, options?: { ascending?: boolean }) {
    this.orderings.push({ column, ascending: options?.ascending ?? true });
    return this;
  }

  limit(count: number) { this.maxRows = count; return this; }
  range(from: number, to: number) { this.rowRange = [from, to]; return this; }
  single() { this.singleResult = "single"; return this; }
  maybeSingle() { this.singleResult = "maybeSingle"; return this; }

  then<TResult1 = DemoResult, TResult2 = never>(
    onfulfilled?: ((value: DemoResult) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): PromiseLike<TResult1 | TResult2> {
    return this.execute().then(onfulfilled ?? undefined, onrejected ?? undefined);
  }

  private addFilter(column: string, operator: string, value: unknown) {
    this.filters.push({ column, operator, value });
    return this;
  }

  private execute(): Promise<DemoResult> {
    try {
      let rows = getDemoRows(this.table);
      if (this.operation === "insert") {
        rows = [...rows, ...this.values];
        writeDemoRows(this.table, rows);
        return Promise.resolve(this.result(this.values));
      }
      if (this.operation === "upsert") {
        const keys = (this.onConflict ?? "id").split(",").map((key) => key.trim());
        const updated = [...rows];
        for (const value of this.values) {
          const index = updated.findIndex((row) => keys.every((key) => row[key] === value[key]));
          if (index < 0) updated.push(value);
          else updated[index] = { ...updated[index], ...value, updated_at: new Date().toISOString() };
        }
        writeDemoRows(this.table, updated);
        return Promise.resolve(this.result(this.values));
      }

      const matched = rows.filter((row) => this.matches(row));
      if (this.operation === "update") {
        const ids = new Set(matched.map((row) => row.id));
        const updatedRows = rows.map((row) =>
          ids.has(row.id) ? { ...row, ...this.values[0], updated_at: new Date().toISOString() } : row,
        );
        writeDemoRows(this.table, updatedRows);
        return Promise.resolve(this.result(updatedRows.filter((row) => ids.has(row.id))));
      }
      if (this.operation === "delete") {
        const ids = new Set(matched.map((row) => row.id));
        writeDemoRows(this.table, rows.filter((row) => !ids.has(row.id)));
        return Promise.resolve(this.result(matched));
      }

      for (const ordering of [...this.orderings].reverse()) {
        matched.sort((left, right) => compare(left[ordering.column], right[ordering.column], ordering.ascending));
      }
      const count = matched.length;
      const start = this.rowRange?.[0] ?? 0;
      const end = this.rowRange ? this.rowRange[1] + 1 : this.maxRows;
      let selected = matched.slice(start, end);
      selected = selected.map((row) => projectRow(row, this.selection));
      if (this.headOnly) selected = [];
      return Promise.resolve(this.result(selected, count));
    } catch (error) {
      return Promise.resolve({
        data: null,
        error: { message: error instanceof Error ? error.message : "Demo data operation failed." },
        count: null,
      });
    }
  }

  private result(rows: DemoRecord[], count: number | null = rows.length): DemoResult {
    if (this.singleResult === "single") {
      if (rows.length !== 1) return { data: null, error: { message: "Expected exactly one demo record.", code: "PGRST116" }, count };
      return { data: rows[0], error: null, count };
    }
    if (this.singleResult === "maybeSingle") {
      if (rows.length > 1) return { data: null, error: { message: "Expected at most one demo record.", code: "PGRST116" }, count };
      return { data: rows[0] ?? null, error: null, count };
    }
    return { data: this.headOnly ? null : rows, error: null, count };
  }

  private matches(row: DemoRecord) {
    if (!this.filters.every((filter) => matchesFilter(row[filter.column], filter))) return false;
    if (!this.orFilter) return true;
    return this.orFilter.split(",").some((condition) => {
      const [column, operator, ...parts] = condition.split(".");
      return matchesFilter(row[column], { column, operator, value: parts.join(".") });
    });
  }
}

function matchesFilter(actual: unknown, filter: Filter) {
  const expected = filter.value;
  switch (filter.operator) {
    case "eq": return actual === expected;
    case "neq": return actual !== expected;
    case "is": return expected == null ? actual == null : actual === expected;
    case "not-is": return expected == null ? actual != null : actual !== expected;
    case "gt": return actual != null && expected != null && compareValues(actual, expected) > 0;
    case "gte": return actual != null && expected != null && compareValues(actual, expected) >= 0;
    case "lt": return actual != null && expected != null && compareValues(actual, expected) < 0;
    case "lte": return actual != null && expected != null && compareValues(actual, expected) <= 0;
    case "in": return Array.isArray(expected) && expected.includes(actual);
    case "ilike":
    case "like": return typeof actual === "string" && wildcardMatch(actual, String(expected), filter.operator === "ilike");
    case "contains":
      return Array.isArray(actual) ? actual.includes(expected) : typeof actual === "string" && actual.includes(String(expected));
    default: return true;
  }
}

function wildcardMatch(actual: string, pattern: string, ignoreCase: boolean) {
  const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*").replace(/_/g, ".");
  return new RegExp(`^${escaped}$`, ignoreCase ? "i" : "").test(actual);
}

function compare(left: unknown, right: unknown, ascending: boolean) {
  if (left == null && right == null) return 0;
  if (left == null) return ascending ? -1 : 1;
  if (right == null) return ascending ? 1 : -1;
  const result = String(left).localeCompare(String(right), undefined, { numeric: true });
  return ascending ? result : -result;
}

function compareValues(left: unknown, right: unknown) {
  if (typeof left === "number" && typeof right === "number") return left - right;
  return String(left).localeCompare(String(right), undefined, { numeric: true });
}

function projectRow(row: DemoRecord, selection: string): DemoRecord {
  if (selection === "*" || selection.includes("(*)")) return row;
  const selected: DemoRecord = {};
  for (const item of selection.split(",")) {
    const field = item.trim().split("(")[0].trim();
    if (!field || field.includes("!")) continue;
    const [alias, source] = field.split(":");
    const key = source ?? alias;
    if (key in row) selected[alias ?? key] = row[key];
  }
  return selected;
}

export function createDemoQuery(table: string) {
  return new DemoQuery(table);
}
