import { createFileRoute } from "@tanstack/react-router";
import { Header } from "@/components/landing/Header";
import { TechStack, Industries, Footer } from "@/components/landing/Sections";

export const Route = createFileRoute("/expertise")({ component: ExpertisePage });

function ExpertisePage() {
  return (
    <div className="min-h-screen bg-[#EAF8FC] font-sans">
      <Header />
      <main>
        <TechStack />
        <Industries />
      </main>
      <Footer />
    </div>
  );
}
