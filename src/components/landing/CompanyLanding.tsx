import { useRef } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Layers3,
  Smartphone,
  Users,
  Workflow,
} from "lucide-react";
import { CompanySiteLayout } from "./CompanySiteLayout";
import { CompanyFaq } from "./CompanyFaq";
import {
  companyServices,
  companySolutions,
  deliverySteps,
  supportedIndustries,
} from "./company-content";
import { landingDetailSlug } from "./landing-page-detail-data";

export function CompanyLanding() {
  const featuredProduct = companySolutions.find(
    ({ featured }) => featured,
  );
  const capabilitiesTrackRef = useRef<HTMLDivElement>(null);
  const capabilities = [
    ...companyServices.map((service) => ({
      ...service,
      kind: "service" as const,
      category: "IT service",
    })),
    ...companySolutions.map((solution) => ({
      ...solution,
      kind: "solution" as const,
      category: solution.featured ? "Featured product" : "Software solution",
    })),
  ];

  const scrollCapabilities = (direction: -1 | 1) => {
    const track = capabilitiesTrackRef.current;
    if (!track) return;

    track.scrollBy({
      left: direction * track.clientWidth * 0.8,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  };

  const scrollToAbout = () => {
    document.getElementById("home-about")?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
      block: "start",
    });
  };

  return (
    <CompanySiteLayout activePage="home">
      <main>
        <section className="labs-hero">
          <div className="labs-hero-grid" aria-hidden="true" />
          <div className="labs-hero-glow" aria-hidden="true" />
          <div className="labs-container labs-hero-layout">
            <div className="labs-hero-copy">
              <p className="labs-eyebrow labs-eyebrow-inverse">
                <span className="labs-eyebrow-mark" />
                PineXtoken Labs · IT solutions and software
              </p>
              <h1>
                Technology for the way <span>business moves.</span>
              </h1>
              <p className="labs-hero-description">
                We build software, web and mobile applications, and digital solutions for
                business needs. Pinex Token HRMS is one of our products for workforce
                operations.
              </p>
              <div className="labs-hero-actions">
                <Link to="/contact" className="labs-button labs-button-primary">
                  Start a business enquiry
                  <ArrowRight aria-hidden="true" size={17} />
                </Link>
                <Link to="/services" className="labs-button labs-button-outline">
                  Explore our services
                </Link>
                <button
                  type="button"
                  className="labs-scroll-cue"
                  aria-label="Scroll to the company overview"
                  onClick={scrollToAbout}
                >
                  Scroll to explore
                  <span aria-hidden="true" />
                </button>
              </div>
              <div className="labs-capability-list" aria-label="Core capabilities">
                <span>
                  <Check aria-hidden="true" size={15} /> Software development
                </span>
                <span>
                  <Check aria-hidden="true" size={15} /> Digital solutions
                </span>
                <span>
                  <Check aria-hidden="true" size={15} /> Business systems
                </span>
              </div>
            </div>

            <div className="labs-hero-visual" aria-label="PineXtoken Labs solution areas">
              <div className="labs-visual-topline">
                <span className="labs-visual-mark" />
                <span>PineXtoken Labs</span>
                <span className="labs-visual-topline-label">Digital solutions</span>
              </div>
              <div className="labs-visual-core">
                <span className="labs-visual-core-icon">
                  <Layers3 aria-hidden="true" size={25} />
                </span>
                <div>
                  <span className="labs-visual-overline">Technology</span>
                  <strong>Built around your needs</strong>
                </div>
              </div>
              <div className="labs-visual-connector" aria-hidden="true" />
              <div className="labs-visual-branches">
                <Link
                  to="/details/$kind/$slug"
                  params={{
                    kind: "solution",
                    slug: landingDetailSlug(companySolutions[0].title),
                  }}
                  className="labs-visual-card"
                  aria-label="View custom business software details"
                >
                  <span className="labs-visual-card-icon">
                    <Code2 aria-hidden="true" size={19} />
                  </span>
                  <div>
                    <strong>Software</strong>
                    <small>Web and applications</small>
                  </div>
                </Link>
                <Link
                  to="/details/$kind/$slug"
                  params={{
                    kind: "solution",
                    slug: landingDetailSlug(companySolutions[2].title),
                  }}
                  className="labs-visual-card"
                  aria-label="View digital business workflow details"
                >
                  <span className="labs-visual-card-icon">
                    <Workflow aria-hidden="true" size={19} />
                  </span>
                  <div>
                    <strong>Enterprise solutions</strong>
                    <small>Digital business workflows</small>
                  </div>
                </Link>
                {featuredProduct && (
                  <Link
                    to="/details/$kind/$slug"
                    params={{
                      kind: "solution",
                      slug: landingDetailSlug(featuredProduct.title),
                    }}
                    className="labs-visual-card labs-visual-card-product"
                    aria-label="View Pinex Token HRMS details"
                  >
                    <span className="labs-visual-card-icon">
                      <Users aria-hidden="true" size={19} />
                    </span>
                    <div>
                      <strong>{featuredProduct.title}</strong>
                      <small>People operations product</small>
                    </div>
                    <ArrowUpRight
                      aria-hidden="true"
                      className="labs-visual-arrow"
                      size={17}
                    />
                  </Link>
                )}
              </div>
              <div className="labs-visual-footer">
                <span>From business need</span>
                <span className="labs-visual-footer-line" aria-hidden="true" />
                <span>To digital solution</span>
              </div>
            </div>
          </div>
        </section>

        <section
          className="labs-home-capabilities"
          aria-labelledby="labs-home-capabilities-title"
        >
          <div className="labs-container">
            <div className="labs-home-capabilities-heading">
              <div>
                <p className="labs-eyebrow">Explore PineXtoken Labs</p>
                <h2 id="labs-home-capabilities-title">
                  Services and solutions for your next step.
                </h2>
              </div>
              <div className="labs-capability-controls">
                <button
                  type="button"
                  className="labs-capability-control"
                  aria-label="Scroll services and solutions left"
                  onClick={() => scrollCapabilities(-1)}
                >
                  <ChevronLeft aria-hidden="true" size={20} />
                </button>
                <button
                  type="button"
                  className="labs-capability-control"
                  aria-label="Scroll services and solutions right"
                  onClick={() => scrollCapabilities(1)}
                >
                  <ChevronRight aria-hidden="true" size={20} />
                </button>
              </div>
            </div>
            <div
              className="labs-capability-track"
              ref={capabilitiesTrackRef}
              aria-label="Scrollable IT services and software solutions"
            >
              {capabilities.map((capability) => {
                const Icon = capability.icon;
                return (
                  <Link
                    key={`${capability.kind}-${capability.title}`}
                    to="/details/$kind/$slug"
                    params={{
                      kind: capability.kind,
                      slug: landingDetailSlug(capability.title),
                    }}
                    className="labs-capability-card"
                  >
                    <span className="labs-card-icon">
                      <Icon aria-hidden="true" size={21} />
                    </span>
                    <span className="labs-capability-category">
                      {capability.category}
                    </span>
                    <h3>{capability.title}</h3>
                    <p>{capability.description}</p>
                    <span className="labs-capability-card-link">
                      Explore details
                      <ArrowUpRight aria-hidden="true" size={15} />
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        <section id="home-about" className="labs-section labs-about">
          <div className="labs-container labs-about-layout">
            <div className="labs-reveal">
              <p className="labs-eyebrow">About PineXtoken Labs</p>
              <h2>Software and technology solutions, shaped around business.</h2>
            </div>
            <div className="labs-about-copy labs-reveal">
              <p>
                PineXtoken Labs is an IT solutions and software company. Our work includes
                software development, web and application development, enterprise
                technology, and digital transformation.
              </p>
              <p>
                Pinex Token HRMS is one of our products, alongside our broader software
                capabilities.
              </p>
              <Link to="/about" className="labs-text-link labs-home-inline-link">
                About the company <ArrowUpRight aria-hidden="true" size={15} />
              </Link>
            </div>
          </div>
        </section>

        <section className="labs-section labs-services">
          <div className="labs-container">
            <div className="labs-section-heading labs-reveal">
              <div>
                <p className="labs-eyebrow">Featured IT services</p>
                <h2>Technology that supports the work behind your business.</h2>
              </div>
              <p>
                From individual applications to broader business systems, we help turn
                requirements into practical digital solutions.
              </p>
            </div>
            <div className="labs-service-grid">
              {companyServices.map((service) => {
                const Icon = service.icon;
                return (
                  <Link
                    to="/details/$kind/$slug"
                    params={{
                      kind: "service",
                      slug: landingDetailSlug(service.title),
                    }}
                    className="labs-service-card labs-reveal"
                    key={service.title}
                    aria-label={`View ${service.title} details`}
                  >
                    <span className="labs-card-icon">
                      <Icon aria-hidden="true" size={22} />
                    </span>
                    <h3>{service.title}</h3>
                    <p>{service.description}</p>
                    <span className="labs-text-link">
                      View details <ArrowUpRight aria-hidden="true" size={15} />
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        <section className="labs-section labs-solutions">
          <div className="labs-container">
            <div className="labs-section-heading labs-reveal">
              <div>
                <p className="labs-eyebrow">Software solutions</p>
                <h2>Digital tools shaped around the way work gets done.</h2>
              </div>
              <p>
                Explore software, application, and workflow solutions alongside
                Pinex Token HRMS.
              </p>
            </div>
            <div className="labs-solution-grid">
              {companySolutions
                .filter(({ featured }) => !featured)
                .map((solution) => {
                  const Icon = solution.icon;
                  return (
                    <Link
                      to="/details/$kind/$slug"
                      params={{
                        kind: "solution",
                        slug: landingDetailSlug(solution.title),
                      }}
                      className="labs-solution-card labs-reveal"
                      key={solution.title}
                      aria-label={`View ${solution.title} details`}
                    >
                      <span className="labs-card-icon">
                        <Icon aria-hidden="true" size={22} />
                      </span>
                      <h3>{solution.title}</h3>
                      <p>{solution.description}</p>
                      <span className="labs-text-link">
                        View details <ArrowUpRight aria-hidden="true" size={15} />
                      </span>
                    </Link>
                  );
                })}
            </div>
          </div>
        </section>

        <section className="labs-section labs-home-product-section">
          <div className="labs-container labs-home-product">
            <div className="labs-home-product-copy labs-reveal">
              <p className="labs-eyebrow">Featured product</p>
              <h2>Pinex Token HRMS</h2>
              <p>
                A workforce platform that brings employee management and everyday HR
                workflows into one product.
              </p>
              <ul>
                <li>
                  <Check aria-hidden="true" size={16} /> Employee records and organization
                </li>
                <li>
                  <Check aria-hidden="true" size={16} /> Attendance, leave, and approvals
                </li>
                <li>
                  <Check aria-hidden="true" size={16} /> Payroll and recruitment
                </li>
              </ul>
              <div className="labs-home-product-actions">
                <Link to="/solutions" className="labs-button labs-button-primary">
                  Explore solutions <ArrowRight aria-hidden="true" size={16} />
                </Link>
                <Link to="/login" className="labs-home-login-link">
                  HRMS login
                </Link>
              </div>
            </div>
            {featuredProduct && (
              <Link
                to="/details/$kind/$slug"
                params={{
                  kind: "solution",
                  slug: landingDetailSlug(featuredProduct.title),
                }}
                className="labs-home-product-visual labs-reveal"
                aria-label="View Pinex Token HRMS details"
              >
                <div className="labs-product-visual-heading">
                  <span className="labs-card-icon">
                    <Users aria-hidden="true" size={21} />
                  </span>
                  <div>
                    <strong>People operations</strong>
                    <small>{featuredProduct.title}</small>
                  </div>
                </div>
                <div className="labs-product-workflow">
                  <div>
                    <span className="labs-product-workflow-icon">
                      <Users aria-hidden="true" size={18} />
                    </span>
                    <span>Employee management</span>
                  </div>
                  <div>
                    <span className="labs-product-workflow-icon">
                      <Smartphone aria-hidden="true" size={18} />
                    </span>
                    <span>Attendance and leave</span>
                  </div>
                  <div>
                    <span className="labs-product-workflow-icon">
                      <Workflow aria-hidden="true" size={18} />
                    </span>
                    <span>HR workflows</span>
                  </div>
                </div>
              </Link>
              )}
            </div>
        </section>

        <section className="labs-section labs-industries">
          <div className="labs-container">
            <div className="labs-industry-heading labs-reveal">
              <p className="labs-eyebrow">Industries</p>
              <h2>Technology for different operating contexts.</h2>
              <p>
                These are the industry areas listed in PineXtoken Labs’ current
                service information.
              </p>
              <Link to="/industries" className="labs-text-link">
                View industry areas <ArrowUpRight aria-hidden="true" size={15} />
              </Link>
            </div>
            <div className="labs-industry-grid">
              {supportedIndustries.map((industry) => {
                const Icon = industry.icon;
                return (
                  <Link
                    to="/details/$kind/$slug"
                    params={{
                      kind: "industry",
                      slug: landingDetailSlug(industry.title),
                    }}
                    className="labs-industry-item labs-reveal"
                    key={industry.title}
                    aria-label={`View ${industry.title} digital focus areas`}
                  >
                    <span className="labs-industry-icon">
                      <Icon aria-hidden="true" size={19} />
                    </span>
                    <span>{industry.title}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        <section className="labs-section labs-approach">
          <div className="labs-container">
            <div className="labs-approach-heading labs-reveal">
              <p className="labs-eyebrow">How we work</p>
              <h2>A considered path from business need to digital solution.</h2>
              <p>
                A practical delivery outline: understand the requirement, plan,
                build and validate, then deploy and support.
              </p>
            </div>
            <div className="labs-steps">
              {deliverySteps.map((step, index) => {
                const Icon = step.icon;
                return (
                  <Link
                    to="/details/$kind/$slug"
                    params={{
                      kind: "process",
                      slug: landingDetailSlug(step.title),
                    }}
                    className="labs-step labs-reveal"
                    key={step.title}
                    aria-label={`View ${step.title} details`}
                  >
                    <div className="labs-step-top">
                      <span className="labs-step-icon">
                        <Icon aria-hidden="true" size={20} />
                      </span>
                      <span className="labs-step-number">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </div>
                    <h3>{step.title}</h3>
                    <p>{step.description}</p>
                    <span className="labs-step-more">View details</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        <CompanyFaq />

        <section className="labs-contact">
          <div className="labs-container labs-contact-layout">
            <div className="labs-reveal">
              <p className="labs-eyebrow labs-eyebrow-inverse">Let’s work together</p>
              <h2>Have a technology project in mind?</h2>
              <p>
                Talk to PineXtoken Labs about software development, digital solutions, or
                Pinex Token HRMS.
              </p>
            </div>
            <div className="labs-contact-actions labs-reveal">
              <Link to="/contact" className="labs-button labs-button-primary">
                Contact Us <ArrowRight aria-hidden="true" size={17} />
              </Link>
              <Link to="/solutions" className="labs-home-secondary-link">
                Explore our solutions
              </Link>
            </div>
          </div>
        </section>
      </main>
    </CompanySiteLayout>
  );
}
