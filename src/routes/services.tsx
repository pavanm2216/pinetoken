import { createFileRoute } from "@tanstack/react-router";
import { ServicesPage } from "@/components/landing/CompanyPages";

export const Route = createFileRoute("/services")({ component: ServicesPage });
