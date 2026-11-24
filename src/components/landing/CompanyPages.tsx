import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  MapPin,
  Mail,
  Phone,
} from "lucide-react";
import { CompanySiteLayout } from "./CompanySiteLayout";
import {
  companyContactInfo,
  companyServices,
  companySolutions,
  deliverySteps,
  supportedIndustries,
} from "./company-content";
import { CompanyFaq } from "./CompanyFaq";

interface PageHeroProps {
  eyebrow: string;
  title: string;
  description: string;
}

function PageHero({ eyebrow, title, description }: PageHeroProps) {
  return (
    <section className="labs-page-hero">
      <div className="labs-container labs-page-hero-inner">
        <p className="labs-eyebrow labs-eyebrow-inverse">{eyebrow}</p>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
    </section>
  );
}

interface PageCtaProps {
  title: string;
  description: string;
  linkText?: string;
}

function PageCta({
  title,
  description,
  linkText = "Contact Us",
}: PageCtaProps) {
  return (
    <section className="labs-page-section">
      <div className="labs-container">
        <div className="labs-page-cta">
          <div>
            <h2>{title}</h2>
            <p>{description}</p>
          </div>
          <Link to="/contact" className="labs-button labs-button-primary">
            {linkText} <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </div>
      </div>
    </section>
  );
}

export function AboutPage() {
  return (
    <CompanySiteLayout activePage="about">
      <main>
        <PageHero
          eyebrow="About PineXtoken Labs"
          title="A technology company for practical business needs."
          description="PineXtoken Labs develops software and digital solutions, including web and mobile applications, enterprise technology, and Pinex Token HRMS."
        />
        <section className="labs-page-section">
          <div className="labs-container labs-page-intro">
            <div className="labs-reveal">
              <p className="labs-eyebrow">Company overview</p>
              <h2>Software capabilities, with people and process in view.</h2>
            </div>
            <div className="labs-page-copy labs-reveal">
              <p>
                PineXtoken Labs Private Limited is an IT solutions and software company.
                We work across custom software development, web and application
                development, digital transformation, and enterprise technology solutions.
              </p>
              <p>
                Our work begins with understanding the need and planning a suitable
                solution, then moves through development, validation, deployment, and
                support. Pinex Token HRMS is one product within this broader company
                offering.
              </p>
            </div>
          </div>
        </section>

        <section className="labs-page-section labs-page-section-soft">
          <div className="labs-container">
            <div className="labs-page-section-heading labs-reveal">
              <p className="labs-eyebrow">Purpose and direction</p>
              <h2>What guides our work.</h2>
            </div>
            <div className="labs-page-values">
              <article className="labs-page-value labs-reveal">
                <h3>Mission</h3>
                <p>
                  Build useful software and digital systems that respond to
                  organizations’ practical needs.
                </p>
              </article>
              <article className="labs-page-value labs-reveal">
                <h3>Vision</h3>
                <p>
                  Help organizations make thoughtful use of technology through
                  well-considered software and connected digital experiences.
                </p>
              </article>
            </div>
          </div>
        </section>

        <section className="labs-page-section">
          <div className="labs-container">
            <div className="labs-page-section-heading labs-reveal">
              <p className="labs-eyebrow">Company capabilities</p>
              <h2>From software development to workforce systems.</h2>
              <p>
                These capabilities reflect PineXtoken Labs’ current service and product
                information.
              </p>
            </div>
            <div className="labs-page-card-grid">
              {companyServices.map(({ title, description, icon: Icon }) => (
                <article className="labs-page-card labs-reveal" key={title}>
                  <span className="labs-card-icon">
                    <Icon aria-hidden="true" size={22} />
                  </span>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <PageCta
          title="Explore what PineXtoken Labs can build with you."
          description="See our services or get in touch about a software or technology requirement."
          linkText="Discuss a requirement"
        />
      </main>
    </CompanySiteLayout>
  );
}

export function ServicesPage() {
  return (
    <CompanySiteLayout activePage="services">
      <main>
        <PageHero
          eyebrow="IT services"
          title="Software and digital services for business."
          description="Explore PineXtoken Labs’ software development, web and application development, digital transformation, and enterprise technology capabilities."
        />
        <section className="labs-page-section">
          <div className="labs-container">
            <div className="labs-page-section-heading labs-reveal">
              <p className="labs-eyebrow">Services</p>
              <h2>Technology services, organized around your requirements.</h2>
              <p>
                The scope of each engagement can be discussed through the business
                enquiry form.
              </p>
            </div>
            <div className="labs-page-card-grid">
              {companyServices.map(({ title, description, details, icon: Icon }) => (
                <article className="labs-page-card labs-reveal" key={title}>
                  <span className="labs-card-icon">
                    <Icon aria-hidden="true" size={22} />
                  </span>
                  <h3>{title}</h3>
                  <p>{description}</p>
                  <ul className="labs-page-card-list">
                    {details.map((detail) => (
                      <li key={detail}>
                        <Check aria-hidden="true" size={15} />
                        {detail}
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="labs-page-section labs-page-section-soft">
          <div className="labs-container">
            <div className="labs-page-section-heading labs-reveal">
              <p className="labs-eyebrow">Delivery approach</p>
              <h2>From understanding the need to supporting the solution.</h2>
            </div>
            <div className="labs-page-card-grid">
              {deliverySteps.map(({ title, description, icon: Icon }, index) => (
                <article className="labs-page-card labs-reveal" key={title}>
                  <span className="labs-card-icon">
                    <Icon aria-hidden="true" size={22} />
                  </span>
                  <h3>{`${String(index + 1).padStart(2, "0")} · ${title}`}</h3>
                  <p>{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <CompanyFaq />

        <PageCta
          title="Have a software or technology requirement?"
          description="Share a little about your project and the team can follow up."
          linkText="Make an enquiry"
        />
      </main>
    </CompanySiteLayout>
  );
}

export function SolutionsPage() {
  return (
    <CompanySiteLayout activePage="solutions">
      <main>
        <PageHero
          eyebrow="Products and solutions"
          title="Solutions for digital work and workforce operations."
          description="PineXtoken Labs offers software and enterprise technology capabilities, with Pinex Token HRMS as one of its products."
        />
        <section className="labs-page-section">
          <div className="labs-container">
            <div className="labs-page-section-heading labs-reveal">
              <p className="labs-eyebrow">Solutions</p>
              <h2>Start with the business need.</h2>
              <p>
                Explore software delivery options and the Pinex Token HRMS product.
                Solution scope can be discussed with the team.
              </p>
            </div>
            <div className="labs-page-card-grid">
              {companySolutions.map(({ title, description, details, icon: Icon, featured }) => (
                <article
                  className={`labs-page-card labs-reveal${featured ? " labs-solution-featured" : ""}`}
                  key={title}
                >
                  <span className="labs-card-icon">
                    <Icon aria-hidden="true" size={22} />
                  </span>
                  {featured && <span className="labs-product-label">Featured product</span>}
                  <h3>{title}</h3>
                  <p>{description}</p>
                  <ul className="labs-page-card-list">
                    {details.map((detail) => (
                      <li key={detail}>
                        <Check aria-hidden="true" size={15} />
                        {detail}
                      </li>
                    ))}
                  </ul>
                  {featured && (
                    <div className="labs-solution-actions">
                      <Link to="/login" className="labs-text-link">
                        HRMS login <ArrowUpRight aria-hidden="true" size={15} />
                      </Link>
                      <Link to="/register" className="labs-text-link">
                        Create account <ArrowUpRight aria-hidden="true" size={15} />
                      </Link>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </div>
        </section>
        <PageCta
          title="Discuss a solution for your organization."
          description="Contact PineXtoken Labs to talk about software, enterprise technology, or Pinex Token HRMS."
          linkText="Contact PineXtoken Labs"
        />
      </main>
    </CompanySiteLayout>
  );
}

export function IndustriesPage() {
  return (
    <CompanySiteLayout activePage="industries">
      <main>
        <PageHero
          eyebrow="Industries"
          title="Technology for different operating contexts."
          description="The current PineXtoken Labs service information identifies these industries as areas its technology solutions support."
        />
        <section className="labs-page-section">
          <div className="labs-container">
            <div className="labs-page-intro">
              <div className="labs-reveal">
                <p className="labs-eyebrow">Areas of support</p>
                <h2>Solutions shaped around sector needs.</h2>
              </div>
              <div className="labs-page-copy labs-reveal">
                <p>
                  Business requirements vary by industry. PineXtoken Labs’ service
                  information lists the sectors below as areas of support.
                </p>
                <p>
                  This page describes service areas only; it does not imply specific
                  clients, projects, or prior experience.
                </p>
              </div>
            </div>
            <div className="labs-page-industry-grid labs-industries-page-grid">
              {supportedIndustries.map(({ title, icon: Icon }) => (
                <article className="labs-page-industry labs-reveal" key={title}>
                  <span className="labs-industry-icon">
                    <Icon aria-hidden="true" size={20} />
                  </span>
                  <span>{title}</span>
                </article>
              ))}
            </div>
          </div>
        </section>
        <PageCta
          title="Have a requirement in one of these industries?"
          description="Share the context and goals of your project with PineXtoken Labs."
          linkText="Make a business enquiry"
        />
      </main>
    </CompanySiteLayout>
  );
}

export function ContactPage() {
  const [emailDraft, setEmailDraft] = useState<string | null>(null);

  const prepareEmail = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const company = String(formData.get("company") ?? "").trim();
    const service = String(formData.get("service") ?? "").trim();
    const message = String(formData.get("message") ?? "").trim();
    const subject = `Website enquiry - ${service || "General"}`;
    const body = [
      `Name: ${name}`,
      `Email: ${email}`,
      ...(company ? [`Company: ${company}`] : []),
      ...(service ? [`Service of interest: ${service}`] : []),
      "",
      "Message:",
      message,
    ].join("\n");

    setEmailDraft(
      `mailto:${companyContactInfo.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
    );
  };

  return (
    <CompanySiteLayout activePage="contact">
      <main>
        <PageHero
          eyebrow="Contact PineXtoken Labs"
          title="Tell us what you are looking to build."
          description="Use the enquiry form to prepare a message for PineXtoken Labs about software, digital solutions, or Pinex Token HRMS."
        />
        <section className="labs-page-section labs-page-section-soft">
          <div className="labs-container labs-contact-page-grid">
            <aside className="labs-contact-info-list" aria-label="Contact information">
              <article className="labs-contact-info">
                <span className="labs-industry-icon">
                  <Mail aria-hidden="true" size={19} />
                </span>
                <div>
                  <h3>Email</h3>
                  <a href={`mailto:${companyContactInfo.email}`}>
                    {companyContactInfo.email}
                  </a>
                </div>
              </article>
              <article className="labs-contact-info">
                <span className="labs-industry-icon">
                  <Phone aria-hidden="true" size={19} />
                </span>
                <div>
                  <h3>Phone</h3>
                  <a href={companyContactInfo.phoneHref}>
                    {companyContactInfo.phone}
                  </a>
                </div>
              </article>
              <article className="labs-contact-info">
                <span className="labs-industry-icon">
                  <MapPin aria-hidden="true" size={19} />
                </span>
                <div>
                  <h3>Office</h3>
                  <p>{companyContactInfo.office}</p>
                </div>
              </article>
            </aside>

            <section className="labs-contact-form-panel">
              <h2>Business enquiry</h2>
              <p>
                Submitting prepares an email draft on your device. Review it in your
                email app and send it to the address shown.
              </p>
              <form className="labs-contact-form" onSubmit={prepareEmail}>
                <div className="labs-contact-form-fields">
                  <label>
                    Name
                    <input
                      name="name"
                      autoComplete="name"
                      placeholder="Your name"
                      required
                    />
                  </label>
                  <label>
                    Work email
                    <input
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@company.com"
                      required
                    />
                  </label>
                  <label>
                    Company <span>(optional)</span>
                    <input
                      name="company"
                      autoComplete="organization"
                      placeholder="Organization"
                    />
                  </label>
                  <label>
                    Service of interest
                    <select name="service" defaultValue="">
                      <option value="">Select a service</option>
                      {companyServices.map(({ title }) => (
                        <option key={title} value={title}>
                          {title}
                        </option>
                      ))}
                      <option value="Pinex Token HRMS">Pinex Token HRMS</option>
                    </select>
                  </label>
                </div>
                <label>
                  Message
                  <textarea
                    name="message"
                    placeholder="Tell us about your requirement"
                    required
                  />
                </label>
                <button
                  type="submit"
                  className="labs-button labs-button-primary labs-contact-form-submit"
                >
                  Prepare email <ArrowRight aria-hidden="true" size={16} />
                </button>
                {emailDraft && (
                  <div className="labs-form-status" role="status">
                    <p>
                      Your enquiry draft is ready. Open your email app to review and
                      send it.
                    </p>
                    <a className="labs-email-draft-link" href={emailDraft}>
                      Open email draft <ArrowUpRight aria-hidden="true" size={15} />
                    </a>
                  </div>
                )}
              </form>
            </section>
          </div>
        </section>
      </main>
    </CompanySiteLayout>
  );
}
