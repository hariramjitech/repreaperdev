import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import BrandLogo from '../../../components/shared/BrandLogo';
import ThemeToggle from '../../../components/shared/ThemeToggle';

export const AuthLayout = ({ children, mode, title, subtitle }) => {
  const location = useLocation();

  const currentMode =
    mode ||
    (location.pathname.startsWith('/register')
      ? 'register'
      : location.pathname.startsWith('/forgot-password')
      ? 'forgot-password'
      : 'login');

  const defaultTitles = {
    login:            { title: 'Sign in',           subtitle: 'Access your workouts, nutrition log, and rankings.' },
    register:         { title: 'Create account',    subtitle: 'Start logging workouts and tracking your progress.' },
    'forgot-password':{ title: 'Reset password',    subtitle: 'Recover access to your RepReaper account.' },
  };

  const resolvedTitle    = title    ?? defaultTitles[currentMode]?.title;
  const resolvedSubtitle = subtitle ?? defaultTitles[currentMode]?.subtitle;

  return (
    <div className="min-h-screen lg:h-screen w-full bg-app text-ink flex flex-col lg:flex-row font-sans">
      {/* Left editorial panel (desktop) */}
      <div className="hidden lg:flex lg:w-5/12 xl:w-1/2 h-full flex-col justify-between p-10 xl:p-14 border-r border-line bg-surface select-none">
        <div>
          <Link to="/" className="inline-flex items-center">
            <BrandLogo iconSize={28} wordmarkClassName="h-7" />
          </Link>
        </div>

        <div className="max-w-md my-auto space-y-8">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-2 mb-4">
              <span className="w-4 h-[2px] bg-brand" />
              <span>RepReaper Training System</span>
            </div>
            <h1 className="font-display text-3xl xl:text-4xl font-bold tracking-tight text-ink leading-tight">
              Train consistently.
              <br />
              <span className="text-brand">Measure every rep.</span>
            </h1>
            <p className="mt-3 text-sm text-ink-2 leading-relaxed">
              Built for disciplined training on the gym floor, transparent progressive overload, and verified strength rankings.
            </p>
          </div>

          <div className="border-t border-line divide-y divide-line">
            {[
              { title: 'Fast workout logger',  desc: 'Offline-capable set logging, rest timer, and barbell plate calculator.' },
              { title: 'Verified competitions', desc: 'Open leaderboards and private gym events scored by volume or DOTS.' },
              { title: 'No streak penalties',  desc: 'Rest days and scheduled deloads protect your rank.' },
            ].map((item) => (
              <div key={item.title} className="py-3.5">
                <h4 className="text-sm font-semibold text-ink">{item.title}</h4>
                <p className="text-xs text-ink-2 mt-0.5">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="text-xs text-muted flex items-center justify-between pt-4 border-t border-line">
          <span>RepReaper</span>
          <span>© 2026 RepReaper Inc.</span>
        </div>
      </div>

      {/* Right form panel */}
      <div className="w-full lg:w-7/12 xl:w-1/2 min-h-screen lg:min-h-0 flex flex-col justify-between p-4 sm:p-6 lg:p-10 overflow-y-auto bg-app">
        <div className="flex items-center justify-between gap-3 shrink-0">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-ink-2 hover:text-ink transition-colors py-1.5 px-2.5 rounded-lg hover:bg-surface-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Home</span>
          </Link>

          <div className="lg:hidden">
            <BrandLogo iconSize={22} wordmarkClassName="h-5" />
          </div>

          <ThemeToggle />
        </div>

        <div className="w-full max-w-[420px] mx-auto my-auto py-6 flex flex-col items-center">
          {(currentMode === 'login' || currentMode === 'register') && (
            <div className="flex p-1 bg-surface-2 rounded-lg border border-line mb-5 w-full max-w-[260px] select-none">
              <Link
                to="/login"
                className={`flex-1 py-1.5 text-center text-xs font-semibold rounded-md transition-colors ${
                  currentMode === 'login'
                    ? 'bg-surface text-ink shadow-[var(--shadow-card)] border border-line'
                    : 'text-ink-2 hover:text-ink'
                }`}
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className={`flex-1 py-1.5 text-center text-xs font-semibold rounded-md transition-colors ${
                  currentMode === 'register'
                    ? 'bg-brand text-white'
                    : 'text-ink-2 hover:text-ink'
                }`}
              >
                Sign up
              </Link>
            </div>
          )}

          <div className="w-full bg-surface border border-line rounded-xl shadow-[var(--shadow-card)] p-5 sm:p-7">
            {resolvedTitle && (
              <div className="text-center mb-5">
                <h2 className="text-xl font-bold text-ink">
                  {resolvedTitle}
                </h2>
                {resolvedSubtitle && (
                  <p className="mt-1 text-xs text-ink-2 leading-relaxed">
                    {resolvedSubtitle}
                  </p>
                )}
              </div>
            )}
            <div className="w-full flex justify-center">{children}</div>
          </div>
        </div>

        <div className="text-center text-xs text-muted pt-2 shrink-0">
          By continuing, you agree to our{' '}
          <Link to="/terms" className="text-ink-2 hover:text-ink underline underline-offset-2">
            Terms
          </Link>{' '}
          and{' '}
          <Link to="/privacy-policy" className="text-ink-2 hover:text-ink underline underline-offset-2">
            Privacy Policy
          </Link>.
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
