import { useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, MapPin, Menu, X } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { companyContactInfo } from "./company-content";
import "./company-landing.css";

const navigation = [
  { key: "home", label: "Home", to: "/" },
  { key: "about", label: "About Us", to: "/about" },
  { key: "services", label: "Services", to: "/services" },
  { key: "solutions", label: "Solutions", to: "/solutions" },
  { key: "industries", label: "Industries", to: "/industries" },
  { key: "contact", label: "Contact Us", to: "/contact" },
] as const;

export type CompanyPageKey = (typeof navigation)[number]["key"];

interface CompanySiteLayoutProps {
  activePage: CompanyPageKey;
  children: ReactNode;
}

export function CompanySiteLayout({
  activePage,
  children,
}: CompanySiteLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const revealItems = document.querySelectorAll<HTMLElement>(
      ".labs-landing .labs-reveal",
    );

    if (typeof IntersectionObserver === "undefined") {
      revealItems.forEach((item) => item.classList.add("is-visible"));
      return;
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
    return () => observer.disconnect();
  }, []);

  const closeMobileMenu = () => setMobileMenuOpen(false);

  return (
    <div className="labs-landing">
      <header className="labs-header">
        <div className="labs-container labs-header-inner">
          <Link to="/" className="labs-brand" aria-label="PineXtoken Labs home">
            <span className="labs-brand-logo">
              <BrandLogo className="h-[54px] w-[86px] sm:h-[62px] sm:w-[98px]" />
            </span>
            <span className="labs-brand-copy">
              <strong>PineXtoken Labs</strong>
              <small>Private Limited</small>
            </span>
          </Link>

          <nav className="labs-nav" aria-label="Main navigation">
            {navigation.map((item) => (
              <Link
                key={item.key}
                to={item.to}
                className={`labs-nav-link${item.key === activePage ? " is-active" : ""}`}
                aria-current={item.key === activePage ? "page" : undefined}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="labs-header-actions">
            <Link to="/login" className="labs-login-link">
              HRMS login
            </Link>
            <Link
              to="/register"
              className="labs-button labs-button-primary labs-header-signup"
            >
              Create account
              <ArrowUpRight aria-hidden="true" size={16} />
            </Link>
            <button
              type="button"
              className="labs-menu-toggle"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              aria-controls="labs-mobile-navigation"
              onClick={() => setMobileMenuOpen((open) => !open)}
            >
              {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            id="labs-mobile-navigation"
            className="labs-mobile-nav"
            aria-label="Mobile navigation"
          >
            {navigation.map((item) => (
              <Link
                key={item.key}
                to={item.to}
                onClick={closeMobileMenu}
                className={item.key === activePage ? "is-active" : undefined}
                aria-current={item.key === activePage ? "page" : undefined}
              >
                {item.label}
              </Link>
            ))}
            <div className="labs-mobile-actions">
              <Link to="/login" onClick={closeMobileMenu}>
                HRMS login
              </Link>
              <Link to="/register" onClick={closeMobileMenu}>
                Create account
              </Link>
            </div>
          </nav>
        )}
      </header>

      {children}

      <footer className="labs-footer">
        <div className="labs-container">
          <div className="labs-footer-main">
            <div className="labs-footer-brand">
              <Link to="/" aria-label="PineXtoken Labs home">
                <BrandLogo className="h-[62px] w-[98px]" />
              </Link>
              <p>PineXtoken Labs Private Limited</p>
              <span>IT solutions and software development</span>
            </div>
            <div className="labs-footer-column labs-footer-explore">
              <h2>Explore</h2>
              {navigation.map((item) => (
                <Link to={item.to} key={item.key}>
                  {item.label}
                </Link>
              ))}
            </div>
            <div className="labs-footer-column labs-footer-contact">
              <h2>Get in touch</h2>
              <Link to="/contact">Business enquiries</Link>
              <a href={companyContactInfo.phoneHref}>{companyContactInfo.phone}</a>
              <a href={`mailto:${companyContactInfo.email}`}>{companyContactInfo.email}</a>
              <Link to="/login">Pinex Token HRMS login</Link>
            </div>
            <div className="labs-footer-column labs-footer-location">
              <h2>Office Location</h2>
              <div className="labs-footer-office">
                <div className="labs-footer-office-address">
                  <span className="labs-footer-office-pin">
                    <MapPin aria-hidden="true" size={17} />
                  </span>
                  <div>
                    <strong>{companyContactInfo.officeName}</strong>
                    <span>{companyContactInfo.officeAddress}</span>
                    <span>Plus code: {companyContactInfo.officePlusCode}</span>
                  </div>
                </div>
                <a
                  className="labs-footer-maps-link"
                  href={companyContactInfo.officeMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View on Google Maps
                  <ArrowUpRight aria-hidden="true" size={14} />
                </a>
              </div>
            </div>
          </div>
          <div className="labs-footer-bottom">
            <span>
              © {new Date().getFullYear()} PineXtoken Labs Private Limited. All rights
              reserved.
            </span>
            <Link to="/">Home</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
