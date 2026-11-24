import { createFileRoute } from "@tanstack/react-router";
import { ContactPage } from "@/components/landing/CompanyPages";

export const Route = createFileRoute("/contact")({ component: ContactPage });
