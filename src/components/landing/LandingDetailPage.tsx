import { Link } from "@tanstack/react-router";
import { ArrowRight, Check } from "lucide-react";
import { CompanySiteLayout, type CompanyPageKey } from "./CompanySiteLayout";
import { getLandingPageDetail } from "./landing-page-detail-data";

interface LandingDetailPageProps {
  kind: string;
  slug: string;
}

function getActivePage(kind: string): CompanyPageKey {
  if (kind === "service" || kind === "process") return "services";
  if (kind === "solution") return "solutions";
  if (kind === "industry") return "industries";
  return "home";
}

export function LandingDetailPage({ kind, slug }: LandingDetailPageProps) {
  const detail = getLandingPageDetail(kind, slug);

  if (!detail) {
    return (
      <CompanySiteLayout activePage="home">
        <main className="labs-detail-not-found">
          <div className="labs-container">
            <p className="labs-eyebrow">Page not found</p>
            <h1>We could not find those details.</h1>
            <p>Choose a section below to continue exploring PineXtoken Labs.</p>
            <Link to="/" className="labs-button labs-button-primary">
              Back to Home <ArrowRight aria-hidden="true" size={16} />
            </Link>
          </div>
        </main>
      </CompanySiteLayout>
    );
  }

  const Icon = detail.icon;
  const areaHeading =
    detail.kind === "industry"
      ? "Possible digital focus areas"
      : detail.kind === "process"
        ? "Key actions in this stage"
        : "What this includes";

  return (
    <CompanySiteLayout activePage={getActivePage(detail.kind)}>
      <main className="labs-detail-page">
        <section className="labs-detail-page-hero">
          <div className="labs-container labs-detail-page-layout">
            <div className="labs-detail-page-copy">
              <nav className="labs-detail-breadcrumbs" aria-label="Breadcrumb">
                <Link to="/">Home</Link>
                <span aria-hidden="true">/</span>
                <Link to={detail.indexPath}>{detail.indexLabel}</Link>
                <span aria-hidden="true">/</span>
                <span aria-current="page">{detail.title}</span>
              </nav>
              <p className="labs-eyebrow">{detail.category}</p>
              <h1>{detail.title}</h1>
              <p className="labs-detail-page-description">{detail.description}</p>
              {detail.kind === "industry" && (
                <p className="labs-detail-context-note">
                  These are potential areas to explore, not claims about specific
                  clients or past projects.
                </p>
              )}
              <div className="labs-detail-page-actions">
                <Link to="/contact" className="labs-button labs-button-primary">
                  Talk to our team <ArrowRight aria-hidden="true" size={16} />
                </Link>
                <Link to={detail.indexPath} className="labs-button labs-button-outline">
                  View {detail.indexLabel.toLowerCase()}
                </Link>
              </div>
            </div>

            <div
              className="labs-detail-illustration"
              role="img"
              aria-label={`${detail.title} illustration`}
            >
              <span className="labs-detail-illustration-label">
                PineXtoken Labs
              </span>
              <div className="labs-detail-illustration-main">
                <span className="labs-detail-illustration-icon">
                  <Icon aria-hidden="true" size={38} />
                </span>
                <span>
                  <small>{detail.category}</small>
                  <strong>{detail.title}</strong>
                </span>
              </div>
              <div className="labs-detail-illustration-points">
                {detail.details.slice(0, 3).map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="labs-detail-page-section">
          <div className="labs-container">
            <div className="labs-detail-page-section-heading">
              <p className="labs-eyebrow">{detail.category}</p>
              <h2>{areaHeading}</h2>
              <p>{detail.description}</p>
            </div>
            <ul className="labs-detail-page-points">
              {detail.details.map((item) => (
                <li key={item}>
                  <span className="labs-detail-page-check">
                    <Check aria-hidden="true" size={18} />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="labs-detail-page-next">
          <div className="labs-container labs-detail-page-next-inner">
            <div>
              <p className="labs-eyebrow">Next step</p>
              <h2>Would you like to discuss this area?</h2>
              <p>
                Share your requirements with PineXtoken Labs through the business
                enquiry page.
              </p>
            </div>
            <Link to="/contact" className="labs-button labs-button-primary">
              Start a business enquiry <ArrowRight aria-hidden="true" size={16} />
            </Link>
          </div>
        </section>
      </main>
    </CompanySiteLayout>
  );
}
