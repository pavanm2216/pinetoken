import { createFileRoute } from "@tanstack/react-router";
import { SolutionsPage } from "@/components/landing/CompanyPages";

export const Route = createFileRoute("/solutions")({ component: SolutionsPage });
