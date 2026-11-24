import { createFileRoute } from "@tanstack/react-router";
import { PortalShell, StatCard } from "@/components/portal-shell";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Star, Briefcase, Users, TrendingUp, Plus, ChevronRight } from "lucide-react";
import { useState } from "react";
import { JobsTab } from "./recruitment/-JobsTab";
import { ApplicationsTab } from "./recruitment/-ApplicationsTab";
import { PipelineTab } from "./recruitment/-PipelineTab";
import { ScheduleTab } from "./recruitment/-ScheduleTab";
import { ResumeTab } from "./recruitment/-ResumeTab";
import { OnboardingTab } from "./recruitment/-OnboardingTab";
import { RecruitmentProvider, useRecruitment } from "./recruitment/-RecruitmentContext";

export const Route = createFileRoute("/hr/recruitment")({ component: HRRecruitment });

const PIPELINE_STEPS = [
  { key: "jobs",        label: "Job Posting" },
  { key: "applications", label: "Applications" },
  { key: "pipeline",    label: "Pipeline" },
  { key: "schedule",    label: "Interviews" },
  { key: "resume",      label: "Resume Review" },
  { key: "onboarding",  label: "Onboarding" },
];

function PipelineStepper({ active, onChange }: { active: string; onChange: (k: string) => void }) {
  const activeIdx = PIPELINE_STEPS.findIndex((s) => s.key === active);
  return (
    <div className="flex items-center gap-0 overflow-x-auto pb-1">
      {PIPELINE_STEPS.map((step, i) => {
        const done = i < activeIdx;
        const current = i === activeIdx;
        return (
          <div key={step.key} className="flex items-center shrink-0">
            <button
              onClick={() => onChange(step.key)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                current
                  ? "bg-fuchsia-600 text-white shadow-sm"
                  : done
                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              <span className={`h-4 w-4 rounded-full text-[10px] grid place-items-center font-bold ${
                current ? "bg-white/20" : done ? "bg-emerald-200 dark:bg-emerald-800" : "bg-background"
              }`}>{i + 1}</span>
              {step.label}
            </button>
            {i < PIPELINE_STEPS.length - 1 && (
              <ChevronRight className="h-3.5 w-3.5 text-muted-foreground mx-0.5 shrink-0" />
            )}
          </div>
        );
      })}
    </div>
  );
}

function HRRecruitmentInner() {
  const [postJobOpen, setPostJobOpen] = useState(false);
  const [tab, setTab] = useState("jobs");
  const { jobs, applications } = useRecruitment();

  const openRoles = jobs.filter(j => j.status === "Active" || j.status === "Open").length;
  const inPipeline = applications.length;
  const offered = applications.filter(a => a.stage === "Offer Extended" || a.stage === "Offer").length;
  const hired = applications.filter(a => a.stage === "Hired").length;
  const offerAcceptance = offered + hired > 0 ? Math.round((hired / (offered + hired)) * 100) : 0;

  return (
    <PortalShell
      role="hr"
      title="Recruitment"
      subtitle={`Applicant tracking · ${openRoles} open role${openRoles !== 1 ? "s" : ""}`}
      actions={
        <Button onClick={() => setPostJobOpen(true)}>
          <Plus className="h-4 w-4 mr-2" /> Post New Job
        </Button>
      }
    >
      <div className="grid gap-4 md:grid-cols-4">
        <StatCard label="Open Roles" value={String(openRoles)} icon={Briefcase} />
        <StatCard label="Candidates in Pipeline" value={String(inPipeline)} icon={Users} />
        <StatCard label="Time to Hire" value="—" icon={TrendingUp} />
        <StatCard label="Offer Acceptance" value={offerAcceptance > 0 ? `${offerAcceptance}%` : "—"} icon={Star} />
      </div>

      <PipelineStepper active={tab} onChange={setTab} />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="flex-wrap h-auto gap-1">
          <TabsTrigger value="jobs">Jobs</TabsTrigger>
          <TabsTrigger value="applications">Applications</TabsTrigger>
          <TabsTrigger value="pipeline">Pipeline</TabsTrigger>
          <TabsTrigger value="schedule">Interview Schedule</TabsTrigger>
          <TabsTrigger value="resume">Resume Upload</TabsTrigger>
          <TabsTrigger value="onboarding">Onboarding</TabsTrigger>
        </TabsList>

        <TabsContent value="jobs"><JobsTab postJobOpen={postJobOpen} onPostJobClose={() => setPostJobOpen(false)} /></TabsContent>
        <TabsContent value="applications"><ApplicationsTab /></TabsContent>
        <TabsContent value="pipeline"><PipelineTab /></TabsContent>
        <TabsContent value="schedule"><ScheduleTab /></TabsContent>
        <TabsContent value="resume"><ResumeTab /></TabsContent>
        <TabsContent value="onboarding"><OnboardingTab /></TabsContent>
      </Tabs>
    </PortalShell>
  );
}

function HRRecruitment() {
  return (
    <RecruitmentProvider>
      <HRRecruitmentInner />
    </RecruitmentProvider>
  );
}
