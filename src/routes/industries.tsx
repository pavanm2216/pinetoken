import { createFileRoute } from "@tanstack/react-router";
import { IndustriesPage } from "@/components/landing/CompanyPages";

export const Route = createFileRoute("/industries")({
  component: IndustriesPage,
});
