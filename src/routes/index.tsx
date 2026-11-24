import { createFileRoute } from "@tanstack/react-router";
import { CompanyLanding } from "@/components/landing/CompanyLanding";

export const Route = createFileRoute("/")({ component: CompanyLanding });
