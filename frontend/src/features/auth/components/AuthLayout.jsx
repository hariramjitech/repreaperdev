import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShieldCheck, Dumbbell, Trophy, ArrowLeft } from 'lucide-react';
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
    login:            { title: 'Sign in',            subtitle: 'Access your workouts, nutrition log, and rankings.' },
    register:         { title: 'Create an account',  subtitle: 'Start logging workouts and tracking your progress.' },
    'forgot-password':{ title: 'Reset password',     subtitle: 'Recover access to your RepReaper account.' },
  };

  const resolvedTitle    = title    ?? defaultTitles[currentMode]?.title;
  const resolvedSubtitle = subtitle ?? defaultTitles[currentMode]?.subtitle;

  return (
    <div className="min-h-screen lg:h-screen w-full bg-app text-ink flex flex-col lg:flex-row font-sans">
      {/* Left panel (desktop) */}
      <div className="hidden lg:flex lg:w-5/12 xl:w-1/2 h-full flex-col justify-between p-8 xl:p-12 border-r border-line bg-surface select-none">
        <div>
          <Link to="/" className="inline-flex items-center">
            <BrandLogo iconSize={26} wordmarkClassName="h-4.5" />
          </Link>
        </div>

        <div className="max-w-md my-auto py-6 space-y-6">
          <div>
            <h1 className="font-brand text-3xl xl:text-4xl font-extrabold tracking-tight text-ink leading-tight">
              Train consistently.
              <br />
              <span className="text-brand">See real progress.</span>
            </h1>
            <p className="mt-3 text-sm text-ink-2 leading-relaxed">
              Log your sets and weights at the gym, track progressive overload, and join verified gym events.
            </p>
          </div>

          <div className="space-y-3">
            {[
              { icon: Dumbbell,    title: 'Fast workout logging',   desc: 'Weights, reps, RPE, plate calculator, and rest timers.' },
              { icon: Trophy,      title: 'Gym competitions',       desc: 'Leaderboards scored by total volume or DOTS.' },
              { icon: ShieldCheck, title: 'No streak penalties',    desc: 'Scheduled rest days never drop your progress.' },
            ].map(({ icon: Icon, title: t, desc }) => (
              <div key={t} className="flex items-start gap-3 p-3.5 rounded-xl bg-surface-2 border border-line">
                <div className="p-2 rounded-lg bg-surface border border-line shrink-0">
                  <Icon className="w-4 h-4 text-brand" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-ink">{t}</h4>
                  <p className="text-xs text-ink-2 mt-0.5">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="text-xs text-muted flex items-center justify-between pt-4 border-t border-line">
          <span>RepReaper</span>
          <span>© 2026 RepReaper Inc.</span>
        </div>
      </div>

      {/* Right panel */}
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
            <BrandLogo iconSize={20} />
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <div className="hidden sm:block text-xs text-ink-2">
              {currentMode === 'login' && (
                <span>
                  New here?{' '}
                  <Link to="/register" className="text-ink hover:text-brand font-semibold transition-colors">
                    Sign up
                  </Link>
                </span>
              )}
              {currentMode === 'register' && (
                <span>
                  Have an account?{' '}
                  <Link to="/login" className="text-ink hover:text-brand font-semibold transition-colors">
                    Sign in
                  </Link>
                </span>
              )}
              {currentMode === 'forgot-password' && (
                <Link to="/login" className="text-ink-2 hover:text-ink font-semibold transition-colors">
                  Back to sign in
                </Link>
              )}
            </div>
          </div>
        </div>

        <div className="w-full max-w-[420px] mx-auto my-auto py-6 flex flex-col items-center">
          {(currentMode === 'login' || currentMode === 'register') && (
            <div className="flex p-1 bg-surface-2 rounded-xl border border-line mb-5 w-full max-w-[260px] select-none">
              <Link
                to="/login"
                className={`flex-1 py-1.5 text-center text-xs font-semibold rounded-lg transition-colors ${
                  currentMode === 'login'
                    ? 'bg-surface text-ink shadow-[var(--shadow-card)] border border-line'
                    : 'text-ink-2 hover:text-ink'
                }`}
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className={`flex-1 py-1.5 text-center text-xs font-semibold rounded-lg transition-colors ${
                  currentMode === 'register'
                    ? 'bg-brand text-white'
                    : 'text-ink-2 hover:text-ink'
                }`}
              >
                Sign up
              </Link>
            </div>
          )}

          <div className="w-full bg-surface border border-line rounded-2xl shadow-[var(--shadow-card)] p-5 sm:p-7">
            {resolvedTitle && (
              <div className="text-center mb-5">
                <h2 className="font-brand text-xl font-bold text-ink">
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
