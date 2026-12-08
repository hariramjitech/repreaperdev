import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Menu, X } from 'lucide-react';
import BrandLogo from '../../../components/shared/BrandLogo';
import { useAuthContext } from '../../auth/context/useAuthContext';

const NAV_LINKS = [
  { label: 'Features', href: '#system' },
  { label: 'Muscles', href: '#anatomy' },
  { label: 'Progression', href: '#analytics' },
  { label: 'Badges', href: '#achievements' },
];

export function LandingNavbar() {
  const { isSignedIn } = useAuthContext();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleAnchorClick = (e, href) => {
    e.preventDefault();
    setMobileOpen(false);
    const target = document.querySelector(href);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#080808]/85 backdrop-blur-xl border-b border-white/[0.08]">
      <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center shrink-0 group rounded-md">
          <BrandLogo
            variant="dark"
            iconSize={24}
            wordmarkClassName="h-5 sm:h-6 transition-transform duration-300 group-hover:scale-[1.02]"
          />
        </Link>

        <nav aria-label="Landing navigation" className="hidden md:flex items-center gap-7">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => handleAnchorClick(e, item.href)}
              className="text-sm font-medium text-[#A1A1AA] hover:text-white transition-colors"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2.5 sm:gap-3">
          {isSignedIn ? (
            <Link
              to="/dashboard"
              className="min-h-[38px] px-4 py-2 bg-[#E10600] hover:bg-[#c20500] text-white text-sm font-semibold rounded-lg transition-colors inline-flex items-center gap-2"
            >
              <span>Dashboard</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="hidden sm:inline-flex text-sm font-medium text-[#A1A1AA] hover:text-white px-3 py-2 transition-colors rounded-lg"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="min-h-[38px] px-4 py-2 bg-[#E10600] hover:bg-[#c20500] text-white text-sm font-semibold rounded-lg transition-colors inline-flex items-center gap-2"
              >
                <span>Get started</span>
                <ArrowRight className="w-3.5 h-3.5 hidden sm:inline" />
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden w-9 h-9 flex items-center justify-center rounded-lg bg-white/[0.04] border border-white/[0.1] text-white cursor-pointer"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-white/[0.08] bg-[#0B0B0D] px-4 py-4 space-y-1">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => handleAnchorClick(e, item.href)}
              className="block px-3 py-2.5 rounded-lg text-sm font-medium text-white hover:bg-white/[0.05] transition-colors"
            >
              {item.label}
            </a>
          ))}
          {!isSignedIn && (
            <div className="pt-3 border-t border-white/[0.08] flex flex-col gap-2">
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-lg border border-white/[0.1] bg-white/[0.03] text-white text-sm font-medium flex items-center justify-center"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileOpen(false)}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-[#E10600] text-white text-sm font-semibold flex items-center justify-center gap-2"
              >
                <span>Get started</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}

export default LandingNavbar;
