import { createFileRoute } from "@tanstack/react-router";
import { LandingDetailPage } from "@/components/landing/LandingDetailPage";

function LandingDetailRoute() {
  const { kind, slug } = Route.useParams();
  return <LandingDetailPage kind={kind} slug={slug} />;
}

export const Route = createFileRoute("/details/$kind/$slug")({
  component: LandingDetailRoute,
});
