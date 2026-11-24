import type { LucideIcon } from "lucide-react";
import {
  companyServices,
  companySolutions,
  deliverySteps,
  supportedIndustries,
} from "./company-content";

export type LandingDetailKind =
  | "service"
  | "solution"
  | "industry"
  | "process";

export interface LandingPageDetail {
  kind: LandingDetailKind;
  category: string;
  title: string;
  description: string;
  details: string[];
  icon: LucideIcon;
  indexPath: "/services" | "/solutions" | "/industries";
  indexLabel: string;
}

export function landingDetailSlug(title: string) {
  return title
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const landingPageDetails: LandingPageDetail[] = [
  ...companyServices.map(
    (service): LandingPageDetail => ({
      kind: "service",
      category: "IT service",
      title: service.title,
      description: service.description,
      details: service.details,
      icon: service.icon,
      indexPath: "/services",
      indexLabel: "Services",
    }),
  ),
  ...companySolutions.map(
    (solution): LandingPageDetail => ({
      kind: "solution",
      category: solution.featured ? "Featured product" : "Software solution",
      title: solution.title,
      description: solution.description,
      details: solution.details,
      icon: solution.icon,
      indexPath: "/solutions",
      indexLabel: "Solutions",
    }),
  ),
  ...supportedIndustries.map(
    (industry): LandingPageDetail => ({
      kind: "industry",
      category: "Industry",
      title: industry.title,
      description: industry.description,
      details: industry.focusAreas,
      icon: industry.icon,
      indexPath: "/industries",
      indexLabel: "Industries",
    }),
  ),
  ...deliverySteps.map(
    (step): LandingPageDetail => ({
      kind: "process",
      category: "Delivery approach",
      title: step.title,
      description: step.description,
      details: step.details,
      icon: step.icon,
      indexPath: "/services",
      indexLabel: "Services",
    }),
  ),
];

export function getLandingPageDetail(kind: string, slug: string) {
  return landingPageDetails.find(
    (detail) =>
      detail.kind === kind && landingDetailSlug(detail.title) === slug,
  );
}
