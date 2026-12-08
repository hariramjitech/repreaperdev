import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuthContext } from '../../auth/context/useAuthContext';
import BrandLogo from '../../../components/shared/BrandLogo';

export function FinalCtaFooter() {
  const { isSignedIn } = useAuthContext();

  return (
    <div className="w-full bg-[#080808]">
      <section className="relative w-full border-b border-white/[0.08] py-20 lg:py-28 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-45"
          style={{
            background:
              'radial-gradient(ellipse 65% 60% at 50% 50%, rgba(225, 6, 0, 0.16), transparent 72%)',
          }}
        />

        <div className="relative z-10 w-full max-w-[1120px] mx-auto px-5 sm:px-8 lg:px-12 text-center space-y-5">
          <h2 className="font-sans text-3xl sm:text-5xl lg:text-6xl font-bold tracking-[-0.03em] leading-[1.08] text-white">
            Start logging your next session.
          </h2>

          <p className="font-sans text-sm sm:text-base text-[#A1A1AA] max-w-lg mx-auto leading-relaxed">
            Free to use, works offline in any gym, and keeps your sets, PRs, and nutrition in one place.
          </p>

          <div className="pt-3 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to={isSignedIn ? '/dashboard' : '/register'}
              className="w-full sm:w-auto min-h-[48px] px-7 py-3 bg-[#E10600] hover:bg-[#c20500] text-white text-sm font-semibold rounded-lg transition-colors inline-flex items-center justify-center gap-2 shadow-[0_12px_28px_-8px_rgba(225,6,0,0.65)]"
            >
              <span>{isSignedIn ? 'Open dashboard' : 'Create free account'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            {!isSignedIn && (
              <Link
                to="/login"
                className="w-full sm:w-auto min-h-[48px] px-6 py-3 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.1] text-white text-sm font-medium rounded-lg transition-colors inline-flex items-center justify-center"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>
      </section>

      <footer className="w-full py-10">
        <div className="w-full max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <BrandLogo variant="dark" showWordmark iconSize={22} wordmarkClassName="h-5" />
            <span className="text-xs text-[#71717A] sm:pl-4 sm:border-l sm:border-white/[0.08]">
              © 2026 RepReaper. All rights reserved.
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#A1A1AA]">
            <a href="#system" className="hover:text-white transition-colors">
              Features
            </a>
            <a href="#anatomy" className="hover:text-white transition-colors">
              Muscles
            </a>
            <a href="#analytics" className="hover:text-white transition-colors">
              Progression
            </a>
            <a href="#achievements" className="hover:text-white transition-colors">
              Badges
            </a>
            <Link to="/about" className="hover:text-white transition-colors">
              About
            </Link>
            <Link to="/terms" className="hover:text-white transition-colors">
              Terms
            </Link>
            <Link to="/privacy-policy" className="hover:text-white transition-colors">
              Privacy
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default FinalCtaFooter;
