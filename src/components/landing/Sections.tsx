import { useState, useEffect, useRef } from "react";
import { ChevronDown, ChevronUp, Mail, Phone, MapPin, Facebook, X } from "lucide-react";
import { stats, services, expertise, industries, testimonials, faqs } from "./data";
import { BrandLogo } from "@/components/brand-logo";
import type { ServiceDetail } from "./data";

/* ── shared helpers ── */
function SectionLabel({ text }: { text: string }) {
  return (
    <span className="inline-block text-xs font-bold tracking-widest uppercase text-[#1686D9] mb-3">
      {text}
    </span>
  );
}
function SectionHead({ label, title, sub }: { label: string; title: string; sub?: string }) {
  return (
    <div className="text-center mb-12">
      <SectionLabel text={label} />
      <h2 className="text-3xl md:text-4xl font-bold text-[#181818] tracking-tight">{title}</h2>
      {sub && <p className="mt-3 text-gray-500 max-w-2xl mx-auto text-base leading-relaxed">{sub}</p>}
    </div>
  );
}

/* ── animated counter ── */
function useCountUp(target: number, dur = 2000) {
  const [n, setN] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const started = useRef(false);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !started.current) {
        started.current = true;
        const t0 = Date.now();
        const tick = () => {
          const p = Math.min((Date.now() - t0) / dur, 1);
          setN(Math.floor(p * target));
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
    }, { threshold: 0.3 });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [target, dur]);
  return { n, ref };
}

/* ══════════════════════════════════════════
   TRUSTED BY STRIP
══════════════════════════════════════════ */
export function TrustedBy() {
  const names = ["Million Minds", "Alchemy", "Express IT", "ICICI Bank", "Deutsche Bank", "OTSI", "Liftaway Solutions", "Silver Space Capital", "Foray Software", "Dynopro"];
  const doubled = [...names, ...names];
  return (
    <div className="bg-white border-b border-gray-100 py-5 overflow-hidden">
      <div className="flex items-center gap-6">
        <span className="text-gray-400 text-[11px] font-bold tracking-widest uppercase whitespace-nowrap shrink-0 pl-6">Trusted by 150+ companies</span>
        <div className="flex-1 overflow-hidden relative">
          {/* fade edges */}
          <div className="absolute left-0 top-0 bottom-0 w-12 bg-gradient-to-r from-white to-transparent z-10 pointer-events-none" />
          <div className="absolute right-0 top-0 bottom-0 w-12 bg-gradient-to-l from-white to-transparent z-10 pointer-events-none" />
          <div className="flex animate-marquee gap-12 w-max">
            {doubled.map((n, i) => (
              <span key={i} className="text-gray-300 font-black text-sm tracking-widest uppercase whitespace-nowrap select-none hover:text-[#1686D9] transition-colors cursor-default">{n}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════
   1. ABOUT US
══════════════════════════════════════════ */
export function AboutStrip() {
  const milestones = [
    { year: "2013", event: "Founded in Hyderabad with a team of 5 engineers" },
    { year: "2015", event: "Expanded to 50+ employees, first international client" },
    { year: "2018", event: "ISO 9001 & ISO 27001 certified, opened US office" },
    { year: "2021", event: "500+ projects milestone, AI/ML practice launched" },
    { year: "2024", event: "150+ global clients, 300+ strong team worldwide" },
  ];
  const values = [
    { icon: "🎯", title: "Client First",      desc: "Every decision starts with what's best for our clients." },
    { icon: "💡", title: "Innovation",         desc: "We embrace emerging tech to deliver future-ready solutions." },
    { icon: "🤝", title: "Integrity",          desc: "Transparent communication and honest partnerships always." },
    { icon: "⚡", title: "Excellence",         desc: "We set high standards and consistently exceed them." },
  ];
  const badges = [
    { icon: "🏆", label: "ISO 9001 Certified" },
    { icon: "🔒", label: "ISO 27001 Compliant" },
    { icon: "🌍", label: "Global Delivery" },
    { icon: "⚡", label: "Agile & DevOps" },
  ];
  return (
    <section id="about" className="bg-white">
      {/* Hero strip */}
      <div className="py-20 border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid lg:grid-cols-2 gap-14 items-center">
            {/* Left */}
            <div>
              <SectionLabel text="About Us" />
              <h2 className="text-3xl md:text-4xl font-bold text-[#181818] tracking-tight mt-1">
                We Are PineXtoken Labs<br />IT Solutions
              </h2>
              <p className="mt-5 text-gray-500 leading-relaxed">
                Founded in 2013, PineXtoken Labs is a premier technology company headquartered in Hyderabad, India. We specialize in delivering end-to-end IT services — from custom software development and cloud solutions to AI automation and IT staffing.
              </p>
              <p className="mt-3 text-gray-500 leading-relaxed">
                With 12+ years of experience, 500+ projects delivered, and 150+ global clients across 20+ industries, we are the trusted technology partner for enterprises that demand excellence.
              </p>
              {/* Badges */}
              <div className="mt-8 grid grid-cols-2 gap-3">
                {badges.map((b) => (
                  <div key={b.label} className="flex items-center gap-3 bg-gray-50 rounded-xl border border-gray-100 p-3.5">
                    <span className="text-xl">{b.icon}</span>
                    <span className="text-sm font-semibold text-[#181818]">{b.label}</span>
                  </div>
                ))}
              </div>
              <button className="mt-8 bg-[#1686D9] hover:bg-[#116cae] text-white font-semibold px-7 py-3 rounded text-sm transition-colors">
                Learn More About Us
              </button>
            </div>
            {/* Right — stats */}
            <div className="grid grid-cols-2 gap-5">
              {[
                { value: "12+",  label: "Years of Experience",   icon: "📅", bg: "bg-[#1686D9]" },
                { value: "500+", label: "Projects Delivered",     icon: "🚀", bg: "bg-[#181818]" },
                { value: "150+", label: "Global Clients",         icon: "🌍", bg: "bg-sky-600" },
                { value: "300+", label: "Team Members",           icon: "👥", bg: "bg-violet-600" },
                { value: "20+",  label: "Industries Served",      icon: "🏭", bg: "bg-green-600" },
                { value: "24/7", label: "Support & Maintenance",  icon: "🛡️", bg: "bg-orange-500" },
              ].map((s) => (
                <div key={s.label} className={`${s.bg} rounded-2xl p-5 text-white flex flex-col gap-1 hover:scale-105 transition-transform cursor-default`}>
                  <span className="text-2xl">{s.icon}</span>
                  <span className="text-2xl font-black mt-1">{s.value}</span>
                  <span className="text-xs text-white/80 font-medium leading-tight">{s.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Mission & Vision */}
      <div className="py-16 bg-[#EAF8FC] border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid md:grid-cols-2 gap-8">
            <div className="bg-white rounded-2xl border border-gray-100 p-8 hover:shadow-lg transition-shadow">
              <div className="h-12 w-12 rounded-xl bg-[#1686D9] flex items-center justify-center text-white text-xl mb-5">🎯</div>
              <h3 className="text-xl font-bold text-[#181818] mb-3">Our Mission</h3>
              <p className="text-gray-500 leading-relaxed">
                To empower businesses worldwide with innovative, reliable, and scalable technology solutions that drive growth, efficiency, and competitive advantage in the digital era.
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-gray-100 p-8 hover:shadow-lg transition-shadow">
              <div className="h-12 w-12 rounded-xl bg-[#181818] flex items-center justify-center text-white text-xl mb-5">🔭</div>
              <h3 className="text-xl font-bold text-[#181818] mb-3">Our Vision</h3>
              <p className="text-gray-500 leading-relaxed">
                To be the most trusted global IT partner — recognized for technical excellence, client success, and our commitment to building a better digital future for every industry we serve.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Core Values */}
      <div className="py-16 border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <SectionHead label="Our Values" title="What Drives Us" />
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {values.map((v) => (
              <div key={v.title} className="text-center p-6 rounded-2xl border border-gray-100 hover:border-[#1686D9]/20 hover:shadow-md transition-all">
                <div className="text-4xl mb-4">{v.icon}</div>
                <h4 className="font-bold text-[#181818] mb-2">{v.title}</h4>
                <p className="text-gray-500 text-sm leading-relaxed">{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Timeline */}
      <div className="py-16 bg-[#EAF8FC]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <SectionHead label="Our Journey" title="12 Years of Excellence" />
          <div className="relative">
            {/* vertical line */}
            <div className="absolute left-[18px] top-0 bottom-0 w-0.5 bg-gray-200" />
            <div className="space-y-6">
              {milestones.map((m, i) => (
                <div key={i} className="flex gap-6 items-start">
                  <div className="shrink-0 h-9 w-9 rounded-full bg-[#1686D9] flex items-center justify-center text-white text-xs font-bold z-10 relative">
                    {i + 1}
                  </div>
                  <div className="bg-white rounded-xl border border-gray-100 px-5 py-4 flex-1 hover:shadow-sm transition-shadow">
                    <span className="text-[#1686D9] font-black text-sm">{m.year}</span>
                    <p className="text-gray-600 text-sm mt-0.5">{m.event}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ══════════════════════════════════════════
   SERVICE DETAIL MODAL
══════════════════════════════════════════ */
function ServiceModal({ service, onClose }: { service: ServiceDetail; onClose: () => void }) {
  const [tab, setTab] = useState<"overview" | "process" | "tech">("overview");

  useEffect(() => {
    const handler = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", handler);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", handler); document.body.style.overflow = ""; };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6" onClick={onClose}>
      <div className="absolute inset-0 bg-black/65 backdrop-blur-sm" />
      <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-2xl flex flex-col" style={{ maxHeight: "calc(100vh - 48px)" }} onClick={(e) => e.stopPropagation()}>

        {/* Header */}
        <div className={`bg-gradient-to-br ${service.color} rounded-t-3xl px-6 pt-5 pb-4 text-white shrink-0`}>
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-xl bg-white/20 flex items-center justify-center text-2xl shrink-0">
              {service.icon}
            </div>
            <div className="flex-1 min-w-0 pr-8">
              <h2 className="text-xl font-black leading-tight">{service.title}</h2>
              <p className="text-white/75 text-xs mt-0.5 leading-relaxed">{service.subtitle}</p>
            </div>
            <button
              onClick={onClose}
              className="absolute top-3 right-3 h-8 w-8 bg-white/20 hover:bg-white/35 rounded-full flex items-center justify-center transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-4 gap-2 mt-4">
            {service.stats.map((s) => (
              <div key={s.label} className="bg-white/15 rounded-lg p-2 text-center">
                <div className="text-sm font-black">{s.value}</div>
                <div className="text-white/65 text-[10px] mt-0.5 leading-tight">{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex bg-gray-50 border-b border-gray-200 shrink-0 rounded-none">
          {(["overview", "process", "tech"] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`flex-1 py-3.5 text-xs font-bold uppercase tracking-widest transition-all ${
                tab === t
                  ? "text-[#1686D9] border-b-2 border-[#1686D9] bg-white"
                  : "text-gray-400 hover:text-gray-600 hover:bg-gray-100"
              }`}>
              {t === "overview" ? "Overview" : t === "process" ? "Our Process" : "Technologies"}
            </button>
          ))}
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto flex-1 p-6 space-y-5">

          {tab === "overview" && (
            <>
              {service.intro.split("\n\n").map((para, i) => (
                <p key={i} className="text-gray-600 text-sm leading-7">{para}</p>
              ))}
              {service.sections.map((sec) => (
                <div key={sec.title}>
                  <h3 className="font-black text-[#181818] text-sm mb-2">{sec.title}</h3>
                  <p className="text-gray-500 text-sm leading-6 mb-2">{sec.body}</p>
                  <p className="text-gray-500 text-sm leading-6">{sec.items.join(", ")}.</p>
                </div>
              ))}
              <div>
                <h3 className="font-black text-[#181818] text-sm mb-3">Industries We Serve</h3>
                <div className="flex flex-wrap gap-2">
                  {service.industries.map((ind) => (
                    <span key={ind} className="bg-gray-100 text-gray-600 text-xs px-3 py-1.5 rounded-full">{ind}</span>
                  ))}
                </div>
              </div>
              <div className={`bg-gradient-to-br ${service.color} rounded-2xl p-5 text-white`}>
                <h3 className="font-black text-sm mb-2">Why Choose PineXtoken Labs?</h3>
                <p className="text-white/85 text-sm leading-7">{service.whyUs}</p>
              </div>
            </>
          )}

          {tab === "process" && (
            <div className="space-y-4">
              {service.process.map((p, i) => (
                <div key={i} className="flex gap-4">
                  <div className={`shrink-0 h-10 w-10 rounded-2xl bg-gradient-to-br ${service.color} flex items-center justify-center text-white text-sm font-black`}>
                    {p.step}
                  </div>
                  <div className="flex-1 border border-gray-100 rounded-2xl px-5 py-4">
                    <div className="font-bold text-[#181818] text-sm mb-1">{p.title}</div>
                    <p className="text-gray-500 text-sm leading-relaxed">{p.desc}</p>
                    {p.items && p.items.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {p.items.map((item) => (
                          <span key={item} className="bg-gray-100 text-gray-600 text-xs px-2.5 py-1 rounded-full">{item}</span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === "tech" && (
            <div className="space-y-5">
              {service.technologies.map((cat) => (
                <div key={cat.category}>
                  <h3 className="font-black text-[#181818] text-sm mb-2">{cat.category}</h3>
                  <div className="flex flex-wrap gap-2">
                    {cat.items.map((item) => (
                      <span key={item} className="bg-gray-100 text-gray-700 text-xs font-semibold px-3 py-1.5 rounded-full">{item}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}


        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════
   2. SERVICES
══════════════════════════════════════════ */
export function ServiceCategories() {
  const [selected, setSelected] = useState<ServiceDetail | null>(null);
  return (
    <section id="services" className="py-20 bg-[#EAF8FC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <SectionHead label="What We Do" title="Our Services" sub="Comprehensive IT services designed to accelerate your digital transformation journey." />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {services.map((s) => (
            <div key={s.title} className="bg-white rounded-2xl border border-gray-100 p-6 hover:shadow-xl hover:-translate-y-2 hover:border-[#1686D9]/20 transition-all duration-300 group flex flex-col">
              <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${s.color} flex items-center justify-center text-2xl mb-5 group-hover:scale-110 transition-transform duration-300`}>
                {s.icon}
              </div>
              <h3 className="font-bold text-[#181818] text-base mb-2 group-hover:text-[#1686D9] transition-colors">{s.title}</h3>
              <p className="text-gray-500 text-sm leading-relaxed flex-1">{s.desc}</p>
              <button
                onClick={() => setSelected(s)}
                className="mt-5 flex items-center gap-1.5 text-[#1686D9] text-xs font-semibold hover:gap-3 transition-all duration-200"
              >
                Learn more <span className="text-base leading-none">→</span>
              </button>
            </div>
          ))}
        </div>
      </div>
      {selected && <ServiceModal service={selected} onClose={() => setSelected(null)} />}
    </section>
  );
}

/* keep old export name working */
export { ServiceCategories as FeaturedServices };

/* ══════════════════════════════════════════
   3. SOLUTIONS + STATS
══════════════════════════════════════════ */
function StatCard({ value, suffix, label }: { value: number; suffix: string; label: string }) {
  const { n, ref } = useCountUp(value);
  return (
    <div ref={ref} className="text-center">
      <div className="text-4xl md:text-5xl font-black text-white">{n.toLocaleString()}{suffix}</div>
      <div className="text-white/60 mt-1.5 text-sm font-medium">{label}</div>
    </div>
  );
}

export function WhyChooseUs() {
  const solutions = [
    { icon: "🚀", title: "Digital Transformation", desc: "End-to-end digitization of your business processes and customer experiences." },
    { icon: "☁️", title: "Cloud Migration",        desc: "Seamless migration to AWS, Azure or GCP with zero downtime and cost optimization." },
    { icon: "🤖", title: "AI Automation",          desc: "Intelligent process automation powered by machine learning and NLP." },
    { icon: "🏭", title: "ERP Solutions",          desc: "Custom ERP platforms that unify operations, finance, HR and supply chain." },
    { icon: "👥", title: "HRMS Platform",          desc: "Modern HR management systems for workforce planning and payroll." },
    { icon: "📊", title: "Data & Analytics",       desc: "BI dashboards and predictive analytics for data-driven decisions." },
  ];
  return (
    <section id="solutions" className="py-20 bg-[#181818] relative overflow-hidden">
      <div className="absolute inset-0 opacity-[0.04]" style={{ backgroundImage: "radial-gradient(circle,white 1px,transparent 1px)", backgroundSize: "40px 40px" }} />
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
        {/* Stats row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-16 pb-16 border-b border-white/10">
          {stats.map((s) => <StatCard key={s.label} {...s} />)}
        </div>
        {/* Solutions grid */}
        <SectionHead label="Solutions" title="What We Deliver" sub="Proven solutions that drive measurable business outcomes." />
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {solutions.map((s) => (
            <div key={s.title} className="bg-white/5 border border-white/10 rounded-2xl p-6 hover:bg-white/10 transition-colors group">
              <div className="text-3xl mb-3">{s.icon}</div>
              <h3 className="font-bold text-white text-base mb-2">{s.title}</h3>
              <p className="text-white/50 text-sm leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ══════════════════════════════════════════
   4. EXPERTISE / TECH STACK
══════════════════════════════════════════ */
export function TechStack() {
  return (
    <section id="expertise" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <SectionHead label="Expertise" title="Technologies We Master" sub="We work with the world's leading technologies to build future-proof solutions." />
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-4">
          {expertise.map((t) => (
            <div key={t.name} className={`${t.bg} ${t.border} border rounded-2xl p-5 flex flex-col items-center justify-center text-center hover:shadow-md hover:-translate-y-1 transition-all duration-300 cursor-pointer`}>
              <div className="w-10 h-10 mb-2" dangerouslySetInnerHTML={{ __html: t.logo }} />
              <div className="text-xs font-semibold text-gray-700 mt-1">{t.name}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ══════════════════════════════════════════
   5. INDUSTRIES
══════════════════════════════════════════ */
export function Industries() {
  return (
    <section id="industries" className="py-20 bg-[#EAF8FC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <SectionHead label="Industries" title="Sectors We Serve" sub="Deep domain expertise across 20+ industries to deliver solutions that truly fit your business." />
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {industries.map((ind) => (
            <div key={ind.title} className="bg-white rounded-2xl border border-gray-100 p-5 text-center hover:shadow-lg hover:-translate-y-1 hover:border-[#1686D9]/20 transition-all duration-300 group cursor-default">
              <div className="text-4xl mb-3 group-hover:scale-110 transition-transform">{ind.icon}</div>
              <div className="font-semibold text-[#181818] text-sm">{ind.title}</div>
              <div className="text-gray-400 text-xs mt-1 leading-tight">{ind.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ══════════════════════════════════════════
   5b. TESTIMONIALS
══════════════════════════════════════════ */
export function TestimonialsSection() {
  const doubled = [...testimonials, ...testimonials];
  return (
    <section className="py-16 bg-[#EAF8FC] overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <SectionHead label="Our Clients" title="Trusted By Leading Companies" sub="We are proud to have partnered with some of the most respected organizations across industries." />
      </div>
      <div className="relative mt-4">
        <div className="absolute left-0 top-0 bottom-0 w-24 bg-gradient-to-r from-[#EAF8FC] to-transparent z-10 pointer-events-none" />
        <div className="absolute right-0 top-0 bottom-0 w-24 bg-gradient-to-l from-[#EAF8FC] to-transparent z-10 pointer-events-none" />
        <div className="flex animate-marquee gap-16 w-max items-center py-4">
          {doubled.map((c, i) => (
            <span key={i} className="text-gray-400 font-bold text-lg whitespace-nowrap select-none hover:text-[#1686D9] transition-colors cursor-default shrink-0">
              {c.name}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ══════════════════════════════════════════
   7. CONTACT
══════════════════════════════════════════ */
export function FAQ() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <section id="faq" className="py-20 bg-white">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <SectionHead label="FAQ" title="Frequently Asked Questions" sub="Everything you need to know about working with PineXtoken Labs." />
        <div className="space-y-3">
          {faqs.map((f, i) => (
            <div key={i} className={`rounded-2xl border transition-all duration-200 overflow-hidden ${open === i ? "border-[#1686D9]/30 shadow-md" : "border-gray-100"}`}>
              <button className="w-full flex items-center justify-between px-6 py-4 text-left" onClick={() => setOpen(open === i ? null : i)}>
                <span className={`font-semibold text-sm ${open === i ? "text-[#1686D9]" : "text-[#181818]"}`}>{f.q}</span>
                {open === i ? <ChevronUp className="h-4 w-4 text-[#1686D9] shrink-0" /> : <ChevronDown className="h-4 w-4 text-gray-400 shrink-0" />}
              </button>
              {open === i && (
                <div className="px-6 pb-5 text-gray-500 text-sm leading-relaxed border-t border-gray-100 pt-3">{f.a}</div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ContactCTA() {
  return (
    <section id="contact" className="py-20 bg-[#181818] relative overflow-hidden">
      <div className="absolute inset-0 opacity-[0.04]" style={{ backgroundImage: "radial-gradient(circle,white 1px,transparent 1px)", backgroundSize: "30px 30px" }} />
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid lg:grid-cols-1 gap-14 items-start">
          {/* Left — info */}
          <div>
            <SectionLabel text="Contact Us" />
            <h2 className="text-3xl md:text-4xl font-bold text-white mt-1">Let's Build Something<br />Great Together</h2>
            <p className="mt-4 text-white/60 leading-relaxed">
              Ready to transform your business with cutting-edge technology? Get in touch with our experts today.
            </p>
            <div className="mt-8 space-y-4">
              {[
                { icon: <Phone className="h-5 w-5" />, label: "Call Us",   value: "+91 9493945440" },
                { icon: <Mail className="h-5 w-5" />,  label: "Email Us",  value: "connect@pinextoken labs private limited" },
                { icon: <MapPin className="h-5 w-5" />, label: "Visit Us", value: "Ardente Office One, Hoodi Main Rd, Hoodi, Mahadevapura, Bengaluru, Karnataka 560048" },
              ].map((c) => (
                <div key={c.label} className="flex items-center gap-4">
                  <div className="h-10 w-10 rounded-xl bg-[#1686D9] flex items-center justify-center text-white shrink-0">{c.icon}</div>
                  <div>
                    <div className="text-white/50 text-xs">{c.label}</div>
                    <div className="text-white font-semibold text-sm">{c.value}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          {/* Right — form */}
        </div>
      </div>
    </section>
  );
}

/* ══════════════════════════════════════════
   FOOTER
══════════════════════════════════════════ */
export function Footer() {
  const links = {
    Company:   ["About Us", "Leadership", "Careers", "Press", "Blog"],
    Services:  ["Software Dev", "IT Consulting", "Cloud Solutions", "AI & ML", "Cyber Security"],
    Solutions: ["Digital Transformation", "Cloud Migration", "AI Automation", "Analytics"],
    Resources: ["Case Studies", "Whitepapers", "Webinars", "Documentation"],
  };
  return (
    <footer className="bg-[#0F0F0F] text-white">
      {/* Top CTA bar */}
      <div className="bg-[#1686D9] py-5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <div className="font-black text-lg">Ready to Transform Your Business?</div>
            <div className="text-white/80 text-sm">Let's build something great together.</div>
          </div>
          <a href="#contact" className="shrink-0 bg-white text-[#1686D9] font-bold px-7 py-3 rounded text-sm hover:bg-gray-100 transition-colors">
            Get In Touch
          </a>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="grid md:grid-cols-6 gap-8">
          {/* Brand */}
          <div className="md:col-span-2">
            <div className="flex items-center gap-3 mb-5">
              <BrandLogo className="h-10 w-24 shrink-0" />
              <div>
                <div className="font-black text-sm tracking-tight">PineXtoken Labs</div>
                <div className="text-[9px] text-gray-400 tracking-widest uppercase">Private Limited</div>
              </div>
            </div>
            <p className="text-gray-400 text-sm leading-relaxed">
              Pinex Token HRMS brings employee information, attendance, leave, payroll, recruitment, and development into one modern HR workspace.
            </p>
            <div className="flex gap-2.5 mt-5">
              <a href="https://www.facebook.com/share/1LJ33p7cAz/" target="_blank" rel="noopener noreferrer" className="h-9 w-9 bg-white/5 hover:bg-[#1686D9] rounded-lg flex items-center justify-center transition-all duration-200 hover:scale-110">
                <Facebook className="h-4 w-4" />
              </a>
            </div>
            <div className="mt-5 space-y-2 text-sm text-gray-400">
              <div className="flex items-center gap-2.5"><Phone className="h-3.5 w-3.5 shrink-0 text-[#1686D9]" /> +91 9493945440</div>
              <div className="flex items-center gap-2.5"><Mail className="h-3.5 w-3.5 shrink-0 text-[#1686D9]" /> connect@pinextoken labs private limited</div>
              <div className="flex items-center gap-2.5"><MapPin className="h-3.5 w-3.5 shrink-0 text-[#1686D9]" /> Ardente Office One, Hoodi Main Rd, Hoodi, Mahadevapura, Bengaluru, Karnataka 560048</div>
            </div>
          </div>
          {/* Link columns */}
          {Object.entries(links).map(([section, items]) => (
            <div key={section}>
              <h4 className="font-bold text-sm mb-4 text-white">{section}</h4>
              <ul className="space-y-2.5">
                {items.map((item) => (
                  <li key={item}>
                    <a href="#" className="text-gray-400 hover:text-[#1686D9] text-sm transition-colors flex items-center gap-1.5 group">
                      <span className="h-0.5 w-3 bg-[#1686D9] opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                      {item}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-gray-500 text-xs">© 2013  PineXtoken Labs. All rights reserved.</p>
          <div className="flex gap-5 text-xs text-gray-500">
            <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-white transition-colors">Cookie Policy</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
