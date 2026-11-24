import { createFileRoute } from "@tanstack/react-router";
import { AboutPage } from "@/components/landing/CompanyPages";

export const Route = createFileRoute("/about")({ component: AboutPage });
