import { candidates } from "@/lib/mock-data";

export const stages = ["Applied", "Screening", "Shortlisted", "Interview Scheduled", "Offer Extended", "Rejected"];

export const openJobs = [
  { id: "J-01", role: "Senior Backend Engineer", dept: "Engineering", loc: "Remote", type: "Full-time", apps: 48, status: "Active", posted: "2026-06-15", salary: "$120k–$150k", desc: "Build and scale our core backend services.", manager: "Priya Nair" },
  { id: "J-02", role: "Product Designer", dept: "Design", loc: "London", type: "Full-time", apps: 32, status: "Active", posted: "2026-06-20", salary: "$90k–$110k", desc: "Own end-to-end product design across web and mobile.", manager: "Marcus Wei" },
  { id: "J-03", role: "Data Scientist", dept: "Data", loc: "New York", type: "Full-time", apps: 71, status: "Active", posted: "2026-06-10", salary: "$130k–$160k", desc: "Drive data-driven decisions across the business.", manager: "David Chen" },
  { id: "J-04", role: "Sales Engineer", dept: "Sales", loc: "Berlin", type: "Full-time", apps: 22, status: "Active", posted: "2026-07-01", salary: "$100k–$120k", desc: "Bridge technical and commercial teams.", manager: "Tom Larsen" },
  { id: "J-05", role: "DevOps Lead", dept: "Platform", loc: "Bengaluru", type: "Full-time", apps: 39, status: "Paused", posted: "2026-06-05", salary: "$110k–$140k", desc: "Lead our infrastructure and CI/CD pipelines.", manager: "Priya Nair" },
  { id: "J-06", role: "Content Marketer", dept: "Marketing", loc: "Remote", type: "Contract", apps: 55, status: "Active", posted: "2026-06-28", salary: "$60k–$80k", desc: "Create compelling content across all channels.", manager: "Rachel Kim" },
];

export const allApplications = [
  ...candidates,
  { id: "C-08", name: "Priya Menon",  role: "Data Scientist",   stage: "Applied",            source: "Careers Site", rating: 4.0, applied: "2026-07-05" },
  { id: "C-09", name: "Liam O'Brien", role: "DevOps Lead",      stage: "Screening",          source: "LinkedIn",     rating: 4.3, applied: "2026-07-03" },
  { id: "C-10", name: "Zara Ahmed",   role: "Product Designer", stage: "Applied",            source: "Indeed",       rating: 3.8, applied: "2026-07-06" },
];

export const interviews = [
  { candidate: "Riya Shah",    role: "Frontend Engineer", date: "2026-07-14", time: "10:00 AM", interviewer: "Priya Nair",    type: "Technical", status: "Scheduled" },
  { candidate: "Mohamed Ali",  role: "Product Manager",   date: "2026-07-14", time: "2:00 PM",  interviewer: "David Chen",    type: "Final",     status: "Scheduled" },
  { candidate: "Carlos Ruiz",  role: "Data Scientist",    date: "2026-07-15", time: "11:00 AM", interviewer: "Alex Morgan",   type: "Technical", status: "Scheduled" },
  { candidate: "Yuki Sato",    role: "Backend Engineer",  date: "2026-07-16", time: "3:00 PM",  interviewer: "Aisha Rahman",  type: "Peer",      status: "Scheduled" },
  { candidate: "Liam O'Brien", role: "DevOps Lead",       date: "2026-07-17", time: "9:00 AM",  interviewer: "Carlos Mendez", type: "Technical", status: "Pending"   },
];

export type Application = (typeof allApplications)[number];
export type Job = (typeof openJobs)[number];

export const stageBadgeVariant = (stage: string): "default" | "destructive" | "secondary" | "outline" => {
  if (stage === "Hired") return "default";
  if (stage === "Rejected") return "destructive";
  if (stage === "Offer") return "default";
  return "secondary";
};
