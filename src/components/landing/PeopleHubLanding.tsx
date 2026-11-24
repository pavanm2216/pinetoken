import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BarChart3,
  BriefcaseBusiness,
  Building2,
  CalendarCheck2,
  CalendarDays,
  Check,
  ClipboardCheck,
  Clock3,
  FileText,
  GraduationCap,
  Layers3,
  MapPin,
  Menu,
  Network,
  ShieldCheck,
  Sparkles,
  UserRound,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import "./people-hub-landing.css";

const modules = [
  { title: "Employee Management", icon: Users },
  { title: "Department Management", icon: Building2 },
  { title: "Designations", icon: BadgeCheck },
  { title: "Teams", icon: Network },
  { title: "Managers", icon: UserRound },
  { title: "Attendance Management", icon: CalendarCheck2 },
  { title: "Leave Management", icon: ClipboardCheck },
  { title: "Shift Management", icon: Clock3 },
  { title: "Holiday Calendar", icon: CalendarDays },
  { title: "Payroll", icon: Wallet },
  { title: "Recruitment", icon: BriefcaseBusiness },
  { title: "Offer Letters", icon: FileText },
  { title: "Performance", icon: BarChart3 },
  { title: "Training", icon: GraduationCap },
];

const benefits = [
  {
    title: "One connected workspace",
    description:
      "Keep everyday people operations together instead of jumping between disconnected tools.",
    icon: Layers3,
  },
  {
    title: "Clear, consistent workflows",
    description:
      "Give employees, managers, and HR teams a more straightforward way to handle routine tasks.",
    icon: Check,
  },
  {
    title: "Useful visibility for teams",
    description:
      "Make employee information, requests, and team activity easier to find and follow.",
    icon: BarChart3,
  },
  {
    title: "A platform that grows with you",
    description: "Bring core HR capabilities into one place as your people and processes evolve.",
    icon: Sparkles,
  },
];

const features = [
  {
    title: "Employee lifecycle",
    description:
      "Organize employee profiles and the information teams need throughout the employee journey.",
    icon: Users,
  },
  {
    title: "Time, attendance & leave",
    description:
      "Connect attendance, shifts, holiday calendars, and leave requests in everyday workflows.",
    icon: CalendarCheck2,
  },
  {
    title: "Payroll & documents",
    description:
      "Keep payroll information, payslips, offer letters, and employee documents accessible.",
    icon: Wallet,
  },
  {
    title: "Recruitment & onboarding",
    description: "Follow candidate progress and coordinate hiring steps through offer letters.",
    icon: BriefcaseBusiness,
  },
  {
    title: "Performance & growth",
    description: "Support performance conversations and employee learning in the same HR platform.",
    icon: BarChart3,
  },
  {
    title: "Role-based experiences",
    description:
      "Give employees, managers, and HR teams access to the workflows relevant to their roles.",
    icon: ShieldCheck,
  },
];

const previewItems = [
  { label: "Employee records", detail: "Profiles and organization" },
  { label: "Time & attendance", detail: "Schedules and check-ins" },
  { label: "People requests", detail: "Leave and approvals" },
];

const courses = [
  { title: "Security Awareness Training 2026", category: "Compliance", duration: "2h" },
  { title: "AWS Cloud Practitioner Essentials", category: "Technical", duration: "8h" },
  { title: "Effective Communication at Work", category: "Soft Skills", duration: "3h" },
  { title: "POSH — Prevention of Sexual Harassment", category: "Compliance", duration: "1.5h" },
  { title: "React 19 — New Features Deep Dive", category: "Technical", duration: "5h" },
  { title: "Leadership Fundamentals", category: "Leadership", duration: "6h" },
];

const navItems = [
  { label: "Home", href: "#home" },
  { label: "About Us", to: "/about" },
  { label: "Services", to: "/services" },
  { label: "Modules", href: "#modules" },
  { label: "Solutions", to: "/solutions" },
  { label: "Expertise", to: "/expertise" },
  { label: "Courses", href: "#courses" },
  { label: "Careers", to: "/careers" },
  { label: "Contact Us", to: "/contact" },
] as const;

export function PeopleHubLanding() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const previousScrollBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = "smooth";

    const revealItems = document.querySelectorAll<HTMLElement>(".ph-landing .ph-reveal");

    if (typeof IntersectionObserver === "undefined") {
      revealItems.forEach((item) => item.classList.add("is-visible"));
      return () => {
        root.style.scrollBehavior = previousScrollBehavior;
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 },
    );

    revealItems.forEach((item) => observer.observe(item));

    return () => {
      observer.disconnect();
      root.style.scrollBehavior = previousScrollBehavior;
    };
  }, []);

  const closeMobileMenu = () => setMobileMenuOpen(false);

  return (
    <div className="ph-landing min-h-screen bg-white text-[#071B33]">
      <header className="absolute inset-x-0 top-0 z-30">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-5 px-5 py-5 sm:px-8 lg:px-10">
          <a
            href="#home"
            aria-label="Pinex Token HRMS home"
            className="inline-flex shrink-0 items-center gap-3"
          >
            <span className="rounded-xl bg-white p-1.5 shadow-lg shadow-black/10">
              <BrandLogo className="h-[64px] w-[96px] object-contain sm:h-[70px] sm:w-[105px]" />
            </span>
            <span className="hidden text-left sm:flex sm:flex-col">
              <span className="text-sm font-extrabold tracking-tight text-[#071B33]">
                Pinex Token HRMS
              </span>
              <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-[#607589]">
                By PineXtoken Labs
              </span>
            </span>
          </a>

          <nav aria-label="Main navigation" className="hidden items-center gap-3 xl:flex 2xl:gap-4">
            {navItems.map((item) =>
              "href" in item ? (
                <a
                  key={item.label}
                  href={item.href}
                  className="whitespace-nowrap text-xs font-semibold text-[#52677C] transition hover:text-[#087FCB]"
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.label}
                  to={item.to}
                  className="whitespace-nowrap text-xs font-semibold text-[#52677C] transition hover:text-[#087FCB]"
                >
                  {item.label}
                </Link>
              ),
            )}
            <Link
              to="/login"
              className="rounded-full border border-[#123B60]/20 bg-white/70 px-4 py-2.5 text-xs font-semibold text-[#123B60] transition hover:border-[#087FCB]/45 hover:bg-white"
            >
              Login
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#16BDEB] px-4 py-2.5 text-xs font-bold text-[#071B33] shadow-lg shadow-[#16BDEB]/20 transition hover:-translate-y-0.5 hover:bg-white"
            >
              Sign Up <ArrowUpRight className="h-4 w-4" />
            </Link>
          </nav>

          <button
            type="button"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            className="grid h-11 w-11 place-items-center rounded-xl border border-[#123B60]/15 bg-white/80 text-[#123B60] shadow-sm backdrop-blur xl:hidden"
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="mx-5 max-h-[75vh] overflow-y-auto rounded-2xl border border-[#DDEAF2] bg-white/95 p-3 shadow-2xl shadow-[#071B33]/10 backdrop-blur-xl xl:hidden"
          >
            {navItems.map((item) =>
              "href" in item ? (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={closeMobileMenu}
                  className="block rounded-xl px-4 py-3 text-sm font-medium text-[#123B60] transition hover:bg-[#EAF8FC] hover:text-[#071B33]"
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.label}
                  to={item.to}
                  onClick={closeMobileMenu}
                  className="block rounded-xl px-4 py-3 text-sm font-medium text-[#123B60] transition hover:bg-[#EAF8FC] hover:text-[#071B33]"
                >
                  {item.label}
                </Link>
              ),
            )}
            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-[#E5EEF4] pt-3">
              <Link
                to="/login"
                onClick={closeMobileMenu}
                className="rounded-full border border-[#123B60]/20 px-4 py-2.5 text-center text-sm font-semibold text-[#123B60]"
              >
                Login
              </Link>
              <Link
                to="/register"
                onClick={closeMobileMenu}
                className="rounded-full bg-[#16BDEB] px-4 py-2.5 text-center text-sm font-bold text-[#071B33]"
              >
                Sign Up
              </Link>
            </div>
          </nav>
        )}
      </header>

      <main>
        <section
          id="home"
          className="ph-hero relative flex min-h-[760px] items-center overflow-hidden bg-gradient-to-br from-[#F8FCFE] via-[#F1F9FC] to-[#EAF8FC] pt-28 text-[#071B33] lg:min-h-screen"
        >
          <div className="ph-hero-grid pointer-events-none absolute inset-0" />
          <div className="ph-hero-glow ph-hero-glow-one pointer-events-none absolute" />
          <div className="ph-hero-glow ph-hero-glow-two pointer-events-none absolute" />
          <div aria-hidden="true" className="ph-particle ph-particle-one" />
          <div aria-hidden="true" className="ph-particle ph-particle-two" />
          <div aria-hidden="true" className="ph-particle ph-particle-three" />
          <div aria-hidden="true" className="ph-particle ph-particle-four" />

          <div className="relative mx-auto grid w-full max-w-7xl items-center gap-14 px-5 pb-20 pt-10 sm:px-8 lg:grid-cols-[1.02fr_0.98fr] lg:gap-10 lg:px-10 lg:pb-24 lg:pt-20">
            <div className="relative z-10 max-w-2xl">
              <div className="ph-hero-copy inline-flex items-center gap-2 rounded-full border border-[#16BDEB]/30 bg-white/75 px-4 py-2 text-xs font-bold uppercase tracking-[0.17em] text-[#087FCB] shadow-sm backdrop-blur">
                <Sparkles className="h-4 w-4" />
                People operations, brought together
              </div>
              <p className="mt-7 text-sm font-semibold tracking-wide text-[#607589]">
                PineXtoken Labs Private Limited presents
              </p>
              <h1 className="ph-hero-copy ph-hero-copy-delay mt-3 text-5xl font-black leading-[1.03] tracking-[-0.045em] sm:text-6xl lg:text-7xl">
                Pinex Token
                <span className="block bg-gradient-to-r from-[#087FCB] via-[#16BDEB] to-[#123B60] bg-clip-text text-transparent">
                  Pro
                </span>
              </h1>
              <p className="mt-6 max-w-xl text-lg font-medium leading-8 text-[#123B60] sm:text-xl">
                A clearer, more connected way to manage your people and the work that supports them.
              </p>
              <p className="mt-4 max-w-xl text-sm leading-7 text-[#52677C] sm:text-base">
                Bring employee information, attendance, leave, payroll, recruitment, and development
                into one modern HR workspace.
              </p>

              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Link
                  to="/register"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#16BDEB] px-7 py-3.5 text-sm font-extrabold text-[#071B33] shadow-xl shadow-[#16BDEB]/20 transition hover:-translate-y-0.5 hover:bg-white"
                >
                  Get Started <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center rounded-full border border-[#123B60]/20 bg-white/75 px-7 py-3.5 text-sm font-bold text-[#123B60] shadow-sm backdrop-blur transition hover:border-[#087FCB]/45 hover:bg-white"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center justify-center rounded-full px-5 py-3.5 text-sm font-semibold text-[#52677C] transition hover:text-[#16BDEB]"
                >
                  Create an account <ArrowUpRight className="ml-1 h-4 w-4" />
                </Link>
              </div>

              <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-medium text-[#607589]">
                <span className="inline-flex items-center gap-2">
                  <Check className="h-4 w-4 text-[#16BDEB]" />
                  For HR teams
                </span>
                <span className="inline-flex items-center gap-2">
                  <Check className="h-4 w-4 text-[#16BDEB]" />
                  For managers
                </span>
                <span className="inline-flex items-center gap-2">
                  <Check className="h-4 w-4 text-[#16BDEB]" />
                  For employees
                </span>
              </div>
            </div>

            <div className="ph-hero-preview relative mx-auto w-full max-w-xl">
              <div className="ph-orbit ph-orbit-one" />
              <div className="ph-orbit ph-orbit-two" />
              <div className="relative rounded-[1.75rem] border border-white/90 bg-white/65 p-3 shadow-[0_28px_75px_rgba(18,59,96,0.14)] backdrop-blur-xl sm:p-5">
                <div className="rounded-[1.25rem] bg-[#F7FBFF] p-4 text-[#071B33] sm:p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-[10px] font-extrabold uppercase tracking-[0.17em] text-[#087FCB]">
                        Pinex Token HRMS · Preview
                      </p>
                      <h2 className="mt-2 text-xl font-extrabold tracking-tight sm:text-2xl">
                        People overview
                      </h2>
                      <p className="mt-1 text-xs text-[#64788D]">
                        A connected view of your workforce
                      </p>
                    </div>
                    <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#EAF8FC] text-[#087FCB]">
                      <Users className="h-5 w-5" />
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
                    {[
                      { title: "People", icon: Users },
                      { title: "Attendance", icon: CalendarCheck2 },
                      { title: "Requests", icon: ClipboardCheck },
                    ].map(({ title, icon: Icon }) => (
                      <div
                        key={title}
                        className="rounded-xl border border-[#DDEAF3] bg-white p-3 sm:p-4"
                      >
                        <Icon className="h-4 w-4 text-[#087FCB]" />
                        <p className="mt-3 text-[11px] font-bold text-[#123B60] sm:text-xs">
                          {title}
                        </p>
                        <p className="mt-1 text-[10px] text-[#8191A2]">Workspace</p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 grid gap-4 sm:grid-cols-[1.15fr_0.85fr]">
                    <div className="rounded-xl border border-[#DDEAF3] bg-white p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs font-bold text-[#123B60]">Team activity</p>
                          <p className="mt-1 text-[10px] text-[#8191A2]">
                            HR workflows at a glance
                          </p>
                        </div>
                        <span className="rounded-full bg-[#EAF8FC] px-2.5 py-1 text-[9px] font-bold uppercase tracking-wide text-[#087FCB]">
                          Overview
                        </span>
                      </div>
                      <div className="mt-5 flex h-20 items-end gap-1.5">
                        {[35, 54, 42, 67, 51, 79, 58, 91, 63, 76, 52, 86].map((height, index) => (
                          <span
                            key={index}
                            className="ph-chart-bar flex-1 rounded-t-md bg-gradient-to-t from-[#087FCB] to-[#16BDEB]"
                            style={{
                              height: `${height}%`,
                              opacity: 0.45 + index * 0.04,
                            }}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="rounded-xl bg-gradient-to-br from-[#EAF8FC] to-[#DDF3FA] p-4 text-[#123B60]">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold">Quick access</p>
                        <ArrowUpRight className="h-4 w-4 text-[#087FCB]" />
                      </div>
                      <div className="mt-4 space-y-3">
                        {previewItems.map((item) => (
                          <div key={item.label} className="border-t border-[#123B60]/10 pt-2.5">
                            <p className="text-[10px] font-bold">{item.label}</p>
                            <p className="mt-0.5 text-[9px] text-[#607589]">{item.detail}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center gap-3 rounded-xl border border-[#DDEAF3] bg-white px-4 py-3">
                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#EAF8FC] text-[#087FCB]">
                      <ShieldCheck className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold text-[#123B60]">
                        Built around your people
                      </p>
                      <p className="mt-0.5 text-[10px] text-[#8191A2]">
                        A focused view for every role
                      </p>
                    </div>
                    <span className="h-2 w-2 rounded-full bg-[#16BDEB]" />
                  </div>
                </div>
              </div>
              <div className="ph-float-chip absolute -left-2 top-10 hidden items-center gap-2 rounded-2xl border border-[#DDEAF2] bg-white/95 px-4 py-3 text-xs font-semibold text-[#123B60] shadow-xl shadow-[#071B33]/10 backdrop-blur sm:flex">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-[#EAF8FC] text-[#087FCB]">
                  <Layers3 className="h-4 w-4" />
                </span>
                Connected workflows
              </div>
            </div>
          </div>

          <a
            href="#about"
            className="absolute bottom-7 left-1/2 hidden -translate-x-1/2 items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#607589] transition hover:text-[#087FCB] md:flex"
          >
            Explore the platform <span className="ph-scroll-line" />
          </a>
        </section>

        <section id="about" className="scroll-mt-24 bg-white px-5 py-20 sm:px-8 lg:px-10 lg:py-28">
          <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div className="ph-reveal">
              <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#087FCB]">
                About Pinex Token HRMS
              </p>
              <h2 className="mt-4 text-3xl font-black leading-tight tracking-tight text-[#071B33] sm:text-4xl lg:text-5xl">
                People operations, connected in one place.
              </h2>
            </div>
            <div className="ph-reveal ph-reveal-delay">
              <p className="text-base leading-8 text-[#52677C]">
                Pinex Token HRMS brings the everyday work of HR into a single platform. Organize
                employee information and connect attendance, leave, payroll, recruitment, and
                employee development with clear workflows for HR teams, managers, and employees.
              </p>
              <div className="mt-7 grid gap-3 sm:grid-cols-2">
                {[
                  "One workspace for people operations",
                  "Connected employee workflows",
                  "Useful views for different roles",
                  "Tools for the employee lifecycle",
                ].map((item) => (
                  <div
                    key={item}
                    className="flex items-start gap-2.5 text-sm font-semibold text-[#123B60]"
                  >
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#087FCB]" />
                    {item}
                  </div>
                ))}
              </div>
              <div className="mt-8 flex flex-col gap-5 rounded-3xl border border-[#DDEAF2] bg-[#F3FAFD] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div className="flex items-start gap-4">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white text-[#087FCB] shadow-sm">
                    <MapPin aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-sm font-extrabold text-[#071B33]">Our Office Location</h3>
                    <p className="mt-1 text-sm font-medium text-[#52677C]">Ardente Office One</p>
                    <p className="mt-1 max-w-md text-sm leading-6 text-[#52677C]">
                      Hoodi Main Rd, Hoodi, Mahadevapura, Bengaluru, Karnataka 560048
                    </p>
                  </div>
                </div>
                <a
                  href="https://maps.google.com/maps/place//data=!4m2!3m1!1s0x3bae119729f41d8d:0x49fc37a26ed23914"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl border border-[#B9D7E8] bg-white px-4 py-2.5 text-sm font-bold text-[#087FCB] transition hover:border-[#087FCB] hover:bg-[#EAF8FC] sm:self-center"
                >
                  View on Google Maps
                  <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>
        </section>

        <section
          id="modules"
          className="scroll-mt-24 bg-[#F3FAFD] px-5 py-20 sm:px-8 lg:px-10 lg:py-28"
        >
          <div className="mx-auto max-w-7xl">
            <div className="ph-reveal mx-auto max-w-2xl text-center">
              <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#087FCB]">
                A connected HRMS
              </p>
              <h2 className="mt-4 text-3xl font-black tracking-tight text-[#071B33] sm:text-4xl lg:text-5xl">
                The right tools for every part of the employee journey.
              </h2>
              <p className="mt-4 text-base leading-7 text-[#607589]">
                Bring essential people workflows together, from employee records and attendance to
                payroll, hiring, and growth.
              </p>
            </div>

            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {modules.map(({ title, icon: Icon }, index) => (
                <article
                  key={title}
                  className="ph-reveal ph-module-card group rounded-2xl border border-[#DDEAF2] bg-white p-5 shadow-[0_8px_30px_rgba(7,27,51,0.035)]"
                  style={{ transitionDelay: `${(index % 4) * 55}ms` }}
                >
                  <div className="flex items-center justify-between">
                    <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#EAF8FC] text-[#087FCB] transition duration-300 group-hover:bg-[#087FCB] group-hover:text-white">
                      <Icon className="h-5 w-5" />
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-[#A7B8C6] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#087FCB]" />
                  </div>
                  <h3 className="mt-5 text-sm font-bold leading-6 text-[#123B60]">{title}</h3>
                  <div className="mt-4 h-px w-full bg-gradient-to-r from-[#16BDEB]/45 to-transparent" />
                  <p className="mt-3 text-xs font-medium uppercase tracking-wide text-[#8A9BAC]">
                    Pinex Token HRMS module
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section
          id="courses"
          className="ph-courses scroll-mt-24 relative overflow-hidden bg-gradient-to-b from-[#F4FAFD] to-[#EAF8FC] px-5 py-20 text-[#071B33] sm:px-8 lg:px-10 lg:py-28"
        >
          <div className="ph-courses-glow ph-courses-glow-one pointer-events-none absolute" />
          <div className="ph-courses-glow ph-courses-glow-two pointer-events-none absolute" />
          <div className="relative mx-auto max-w-7xl">
            <div className="ph-reveal mx-auto max-w-3xl text-center">
              <p className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.18em] text-[#087FCB]">
                <GraduationCap className="h-4 w-4" />
                Learning & development
              </p>
              <h2 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl lg:text-5xl">
                Keep learning in motion.
              </h2>
              <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-[#52677C] sm:text-base">
                Explore learning paths already represented in the Pinex Token HRMS training
                experience, from compliance and technical skills to communication and leadership.
              </p>
            </div>

            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {courses.map((course, index) => (
                <article
                  key={course.title}
                  className="ph-reveal ph-course-card group relative overflow-hidden rounded-2xl border border-[#DDEAF2] bg-white p-6 shadow-[0_8px_30px_rgba(7,27,51,0.04)]"
                  style={{ transitionDelay: `${(index % 3) * 70}ms` }}
                >
                  <div className="ph-course-card-glow pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                  <div className="relative">
                    <div className="flex items-center justify-between gap-3">
                      <span className="rounded-full border border-[#16BDEB]/25 bg-[#EAF8FC] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#087FCB]">
                        {course.category}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#607589]">
                        <Clock3 className="h-3.5 w-3.5" />
                        {course.duration}
                      </span>
                    </div>
                    <div className="mt-8 grid h-11 w-11 place-items-center rounded-xl bg-[#EAF8FC] text-[#087FCB] transition duration-300 group-hover:bg-[#16BDEB] group-hover:text-[#071B33]">
                      <GraduationCap className="h-5 w-5" />
                    </div>
                    <h3 className="mt-5 min-h-14 text-lg font-bold leading-7 text-[#123B60]">
                      {course.title}
                    </h3>
                    <div className="mt-5 flex items-center justify-between border-t border-[#E5EEF4] pt-4 text-xs font-semibold text-[#607589]">
                      <span>Pinex Token HRMS learning path</span>
                      <ArrowUpRight className="h-4 w-4 text-[#63D9F3] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section
          id="why-people-hub"
          className="scroll-mt-24 overflow-hidden bg-[#F8FBFD] px-5 py-20 text-[#071B33] sm:px-8 lg:px-10 lg:py-28"
        >
          <div className="relative mx-auto max-w-7xl">
            <div className="ph-section-glow pointer-events-none absolute -right-36 -top-32 h-96 w-96 rounded-full" />
            <div className="ph-reveal relative mx-auto max-w-2xl text-center">
              <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#087FCB]">
                Why Pinex Token HRMS
              </p>
              <h2 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl lg:text-5xl">
                Less friction in the work behind great teams.
              </h2>
              <p className="mt-4 text-base leading-7 text-[#52677C]">
                A thoughtful HR workspace helps your people spend less time searching for answers
                and more time moving work forward.
              </p>
            </div>

            <div className="relative mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {benefits.map(({ title, description, icon: Icon }, index) => (
                <article
                  key={title}
                  className="ph-reveal ph-benefit-card rounded-2xl border border-[#DDEAF2] bg-white p-6 shadow-[0_8px_30px_rgba(7,27,51,0.035)]"
                  style={{ transitionDelay: `${index * 70}ms` }}
                >
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#EAF8FC] text-[#087FCB]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-5 text-base font-bold text-[#123B60]">{title}</h3>
                  <p className="mt-3 text-sm leading-6 text-[#607589]">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section
          id="features"
          className="scroll-mt-24 bg-white px-5 py-20 sm:px-8 lg:px-10 lg:py-28"
        >
          <div className="mx-auto max-w-7xl">
            <div className="ph-reveal grid gap-5 md:grid-cols-[0.8fr_1.2fr] md:items-end">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#087FCB]">
                  Key capabilities
                </p>
                <h2 className="mt-4 text-3xl font-black tracking-tight text-[#071B33] sm:text-4xl">
                  Designed around the way people work.
                </h2>
              </div>
              <p className="max-w-2xl text-sm leading-7 text-[#607589] md:justify-self-end">
                From daily employee needs to organization-wide processes, Pinex Token HRMS helps bring
                the important pieces of people management into focus.
              </p>
            </div>

            <div className="mt-10 grid gap-x-8 gap-y-4 md:grid-cols-2 lg:grid-cols-3">
              {features.map(({ title, description, icon: Icon }, index) => (
                <article
                  key={title}
                  className="ph-reveal ph-feature-row flex gap-4 border-t border-[#E5EEF4] py-6"
                  style={{ transitionDelay: `${(index % 3) * 65}ms` }}
                >
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#EAF8FC] text-[#087FCB]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-[#123B60]">{title}</h3>
                    <p className="mt-2 text-sm leading-6 text-[#718397]">{description}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="px-5 pb-20 sm:px-8 lg:px-10 lg:pb-28">
          <div className="ph-reveal ph-cta relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] border border-[#DDEAF2] bg-gradient-to-br from-[#EAF8FC] via-[#F4FAFD] to-[#DFF4FB] px-6 py-12 text-[#071B33] shadow-[0_20px_60px_rgba(7,27,51,0.08)] sm:px-10 sm:py-14 lg:px-16">
            <div className="ph-cta-glow pointer-events-none absolute -right-16 -top-32 h-96 w-96 rounded-full" />
            <div className="relative flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
              <div className="max-w-2xl">
                <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#087FCB]">
                  Your people, one connected place
                </p>
                <h2 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl">
                  Make room for better people operations.
                </h2>
                <p className="mt-4 text-sm leading-7 text-[#52677C]">
                  Sign in to your workspace or create an account to get started with Pinex Token HRMS.
                </p>
              </div>
              <div className="relative flex shrink-0 flex-col gap-3 sm:flex-row">
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-[#123B60]/20 bg-white/60 px-6 py-3 text-sm font-bold text-[#123B60] transition hover:border-[#087FCB]/45 hover:bg-white"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#16BDEB] px-6 py-3 text-sm font-extrabold text-[#071B33] shadow-lg shadow-[#16BDEB]/20 transition hover:-translate-y-0.5 hover:bg-white"
                >
                  Sign Up <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E6EEF4] bg-[#F8FBFD] px-5 py-10 sm:px-8 lg:px-10">
        <div className="mx-auto grid max-w-7xl gap-8 md:grid-cols-[1fr_auto_1.2fr] md:items-start">
          <div>
            <Link
              to="/"
              aria-label="Pinex Token HRMS home"
              className="inline-flex rounded-lg bg-white p-1.5"
            >
              <BrandLogo className="h-[72px] w-[108px] object-contain" />
            </Link>
            <p className="mt-4 text-sm font-bold text-[#123B60]">PineXtoken Labs Private Limited</p>
            <p className="mt-1 text-sm text-[#73869A]">Pinex Token HRMS</p>
          </div>
          <div className="text-sm text-[#607589]">
            <p className="font-bold text-[#123B60]">Explore</p>
            <div className="mt-3 grid gap-2">
              <Link to="/about" className="transition hover:text-[#087FCB]">
                About Us
              </Link>
              <Link to="/services" className="transition hover:text-[#087FCB]">
                Services
              </Link>
              <Link to="/solutions" className="transition hover:text-[#087FCB]">
                Solutions
              </Link>
              <a href="#modules" className="transition hover:text-[#087FCB]">
                HRMS Modules
              </a>
              <a href="#courses" className="transition hover:text-[#087FCB]">
                Courses
              </a>
              <Link to="/contact" className="transition hover:text-[#087FCB]">
                Contact Us
              </Link>
            </div>
          </div>
          <div className="grid gap-5 text-sm text-[#607589] sm:grid-cols-2 md:justify-items-end">
            <div>
              <p className="font-bold text-[#123B60]">Contact</p>
              <a href="tel:+919493945440" className="mt-3 block transition hover:text-[#087FCB]">
                +91 9493945440
              </a>
              <span className="mt-2 block">connect@pinextoken labs private limited</span>
            </div>
            <div className="sm:max-w-xs">
              <p className="font-bold text-[#123B60]">Office</p>
              <p className="mt-3 leading-6">
                Ardente Office One, Hoodi Main Rd, Hoodi, Mahadevapura, Bengaluru, Karnataka 560048
              </p>
            </div>
          </div>
        </div>
        <div className="mx-auto mt-8 flex max-w-7xl flex-col gap-3 border-t border-[#E4EDF3] pt-5 text-xs text-[#8A9BAC] sm:flex-row sm:items-center sm:justify-between">
          <span>
            © {new Date().getFullYear()} PineXtoken Labs Private Limited. All rights reserved.
          </span>
          <Link to="/login" className="font-semibold transition hover:text-[#087FCB]">
            Pinex Token HRMS Login
          </Link>
        </div>
      </footer>
    </div>
  );
}
