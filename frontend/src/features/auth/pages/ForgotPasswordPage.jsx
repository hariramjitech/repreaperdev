import React, { useState } from 'react';
import { useSignIn } from '@clerk/react';
import { useNavigate, Link } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import { KeyRound, Mail, ArrowRight, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

export const ForgotPasswordPage = () => {
  const { isLoaded, signIn, setActive } = useSignIn();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [step, setStep] = useState('REQUEST'); // 'REQUEST' | 'RESET' | 'SUCCESS'
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Step 1: Send reset email code
  const handleRequestReset = async (e) => {
    e.preventDefault();
    if (!isLoaded) return;
    setIsLoading(true);
    setErrorMessage('');

    try {
      await signIn.create({
        strategy: 'reset_password_email_code',
        identifier: email,
      });
      setStep('RESET');
    } catch (err) {
      console.error('Password reset request error:', err);
      setErrorMessage(err.errors?.[0]?.longMessage || err.message || 'Failed to send reset code.');
    } finally {
      setIsLoading(false);
    }
  };

  // Step 2: Verify code and set new password
  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!isLoaded) return;
    setIsLoading(true);
    setErrorMessage('');

    try {
      const result = await signIn.attemptFirstFactor({
        strategy: 'reset_password_email_code',
        code,
        password,
      });

      if (result.status === 'complete') {
        await setActive({ session: result.createdSessionId });
        setStep('SUCCESS');
        setTimeout(() => {
          navigate('/dashboard');
        }, 2000);
      } else {
        console.warn('Additional factor needed:', result);
        setErrorMessage('Additional verification required. Please sign in normally.');
      }
    } catch (err) {
      console.error('Password reset attempt error:', err);
      setErrorMessage(err.errors?.[0]?.longMessage || err.message || 'Invalid code or password requirements not met.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Recover Account"
      subtitle="Reset your password and regain access to the arena"
    >
      <div className="w-full max-w-sm p-4 xs:p-6 sm:p-8 bg-[#1F1F1F] border border-[#2E2E2E] rounded-2xl shadow-2xl relative font-sans">
        {errorMessage && (
          <div className="mb-6 p-3.5 rounded-md bg-[#141414] border border-[#E10600] flex items-start gap-3 text-red-200 text-xs leading-relaxed">
            <AlertCircle className="w-4 h-4 shrink-0 text-[#E10600] mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {step === 'REQUEST' && (
          <form onSubmit={handleRequestReset} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#FFFFFF] mb-2">
                Athlete Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#A3A3A3] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="athlete@repreaper.com"
                  className="w-full pl-10 pr-4 py-2.5 bg-[#0B0B0B] border border-[#2E2E2E] rounded-md text-sm text-[#FFFFFF] placeholder-[#6B6B6B] focus:border-[#E10600] focus:outline-none focus:ring-1 focus:ring-[#E10600] transition-all min-h-[44px]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || !email}
              className="w-full py-3 px-4 bg-[#E10600] hover:bg-[#C40500] active:bg-[#A80400] disabled:opacity-50 text-white font-semibold uppercase tracking-wider text-xs rounded-md transition-all shadow-md shadow-red-950/40 flex items-center justify-center gap-2 min-h-[44px]"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Dispatching Code...</span>
                </>
              ) : (
                <>
                  <span>Send Reset Code</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="text-center pt-2">
              <Link to="/login" className="text-xs text-[#A3A3A3] hover:text-[#FFFFFF] underline underline-offset-2 transition-colors">
                Remember your password? Return to sign in
              </Link>
            </div>
          </form>
        )}

        {step === 'RESET' && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <p className="text-xs text-[#A3A3A3] mb-4">
              We dispatched a 6-digit verification code to <span className="text-[#FFFFFF] font-medium">{email}</span>.
            </p>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#FFFFFF] mb-1.5">
                Verification Code
              </label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="123456"
                className="w-full px-4 py-2.5 bg-[#0B0B0B] border border-[#2E2E2E] rounded-md text-sm text-[#FFFFFF] font-mono tracking-widest text-center focus:border-[#E10600] focus:outline-none focus:ring-1 focus:ring-[#E10600] min-h-[44px]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#FFFFFF] mb-1.5">
                New Strong Password
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-[#A3A3A3] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-4 py-2.5 bg-[#0B0B0B] border border-[#2E2E2E] rounded-md text-sm text-[#FFFFFF] placeholder-[#6B6B6B] focus:border-[#E10600] focus:outline-none focus:ring-1 focus:ring-[#E10600] min-h-[44px]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || !code || !password}
              className="w-full py-3 px-4 bg-[#E10600] hover:bg-[#C40500] active:bg-[#A80400] disabled:opacity-50 text-white font-semibold uppercase tracking-wider text-xs rounded-md transition-all shadow-md shadow-red-950/40 flex items-center justify-center gap-2 mt-4 min-h-[44px]"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Forging New Password...</span>
                </>
              ) : (
                <span>Confirm & Enter Arena</span>
              )}
            </button>
          </form>
        )}

        {step === 'SUCCESS' && (
          <div className="py-6 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-950/40 border border-emerald-500/40 text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="font-brand text-xl font-bold text-[#FFFFFF]">Password Reborn</h3>
            <p className="text-xs text-[#A3A3A3]">
              Your credentials have been securely updated. Redirecting to your athlete dashboard...
            </p>
          </div>
        )}
      </div>
    </AuthLayout>
  );
};

export default ForgotPasswordPage;
