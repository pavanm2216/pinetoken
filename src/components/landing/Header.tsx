import { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ChevronDown, Menu, X, UserCircle } from "lucide-react";
import { navItems } from "./data";
import { BrandLogo } from "@/components/brand-logo";

function PineXtokenLogo() {
  return (
    <Link to="/login" className="flex items-center shrink-0">
      <BrandLogo className="h-auto w-[120px] object-center" />
    </Link>
  );
}

export function Header({ extraAction }: { extraAction?: React.ReactNode } = {}) {
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const dropRef = useRef<HTMLDivElement>(null);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", fn);
    return () => window.removeEventListener("scroll", fn);
  }, []);

  useEffect(() => {
    const fn = (e: MouseEvent) => {
      if (dropRef.current && !dropRef.current.contains(e.target as Node))
        setActiveDropdown(null);
    };
    document.addEventListener("mousedown", fn);
    return () => document.removeEventListener("mousedown", fn);
  }, []);

  const openDrop = (label: string) => {
    if (leaveTimer.current) clearTimeout(leaveTimer.current);
    setActiveDropdown(label);
  };
  const closeDrop = () => {
    leaveTimer.current = setTimeout(() => setActiveDropdown(null), 120);
  };

  return (
    <header className={`sticky top-0 z-50 w-full bg-white transition-all duration-300 ${scrolled ? "shadow-lg shadow-black/8" : "shadow-sm"}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-[76px] flex items-center justify-between">
        <PineXtokenLogo />

        {/* Desktop nav */}
        <nav className="hidden lg:flex items-center" ref={dropRef}>
          {navItems.map((item) => (
            <div key={item.label} className="relative">
              {item.highlight ? (
                <Link
                  to={item.href as any}
                  className="ml-3 flex items-center gap-1.5 bg-[#1686D9] hover:bg-[#116cae] text-white text-[13px] font-semibold px-4 py-2 rounded-full transition-colors"
                >
                  <UserCircle className="h-3.5 w-3.5" />
                  {item.label}
                </Link>
              ) : (
                <>
                  <Link
                    to={item.href as any}
                    className={`flex items-center gap-1 px-4 py-2 text-[14px] font-medium transition-colors ${
                      activeDropdown === item.label ? "text-[#1686D9]" : "text-[#123B60] hover:text-[#1686D9]"
                    }`}
                    onMouseEnter={() => item.dropdown ? openDrop(item.label) : setActiveDropdown(null)}
                    onMouseLeave={() => item.dropdown ? closeDrop() : undefined}
                    onClick={() => setActiveDropdown(null)}
                  >
                    {item.label}
                    {item.label === "Contact US" && (
                      <svg width="18" height="14" viewBox="0 0 18 14" fill="none" className="shrink-0 ml-1">
                        <rect y="0"  width="18" height="2" rx="1" fill="currentColor" />
                        <rect y="6"  width="14" height="2" rx="1" fill="currentColor" />
                        <rect y="12" width="10" height="2" rx="1" fill="currentColor" />
                      </svg>
                    )}
                    {item.dropdown && (
                      <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${activeDropdown === item.label ? "rotate-180 text-[#1686D9]" : "text-gray-400"}`} />
                    )}
                  </Link>

                  {item.dropdown && activeDropdown === item.label && (
                    <div
                      className="absolute top-full left-0 mt-0 w-64 bg-white rounded-b-xl shadow-2xl shadow-black/12 border border-gray-100 border-t-2 border-t-[#1686D9] py-2 z-50"
                      onMouseEnter={() => openDrop(item.label)}
                      onMouseLeave={closeDrop}
                    >
                      {item.dropdown.map((sub) => (
                        <button
                          key={sub.label}
                          onClick={() => { setActiveDropdown(null); navigate({ to: item.href as any }); }}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-600 hover:bg-red-50 hover:text-[#1686D9] transition-colors text-left"
                        >
                          <span className="text-base w-5 text-center shrink-0">{sub.icon}</span>
                          <span className="font-medium">{sub.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
          {extraAction && <div className="ml-3">{extraAction}</div>}
        </nav>
        {/* Mobile hamburger */}
        <Link
          to="/register"
          className="mr-2 inline-flex items-center rounded-full bg-[#1686D9] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#116cae] lg:hidden"
        >
          Sign Up
        </Link>
        <button
          className="lg:hidden p-2 rounded-lg hover:bg-gray-100 transition-colors"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-6 w-6 text-gray-700" /> : <Menu className="h-6 w-6 text-gray-700" />}
        </button>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-gray-100 bg-white shadow-xl">
          <div className="max-w-7xl mx-auto px-4 py-4 space-y-0.5">
            {navItems.map((item) => (
              <Link
                key={item.label}
                to={item.href as any}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                  item.highlight
                    ? "bg-[#1686D9]/10 text-[#1686D9] font-semibold"
                    : "text-gray-700 hover:bg-red-50 hover:text-[#1686D9]"
                }`}
              >
                <span className="flex items-center gap-2">
                  {item.highlight && <UserCircle className="h-4 w-4" />}
                  {item.label}
                </span>
                {item.dropdown && <ChevronDown className="h-4 w-4 text-gray-400" />}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
