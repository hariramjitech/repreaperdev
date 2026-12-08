import React, { useState, useRef, useEffect } from 'react';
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
  const [step, setStep] = useState('REQUEST');
  const [isLoading, setIsLoading] = useState(false);
  const redirectTimeoutRef = useRef(null);

  useEffect(() => () => {
    if (redirectTimeoutRef.current) {
      clearTimeout(redirectTimeoutRef.current);
    }
  }, []);
  const [errorMessage, setErrorMessage] = useState('');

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
        redirectTimeoutRef.current = setTimeout(() => {
          navigate('/dashboard');
        }, 2000);
      } else {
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
      mode="forgot-password"
      title="Reset password"
      subtitle="Enter your email to receive a verification code."
    >
      <div className="w-full">
        {errorMessage && (
          <div className="mb-5 p-3.5 rounded-lg rr-alert-danger flex items-start gap-3 text-xs leading-relaxed">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {step === 'REQUEST' && (
          <form onSubmit={handleRequestReset} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-ink-2 mb-1.5">
                Email address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-10 pr-4 py-2.5 bg-input border border-line-strong rounded-lg text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none min-h-[42px]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || !email}
              className="w-full py-2.5 px-4 bg-brand hover:bg-brand-hover disabled:opacity-50 text-white font-semibold text-sm rounded-lg transition-colors flex items-center justify-center gap-2 min-h-[42px] cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Sending code...</span>
                </>
              ) : (
                <>
                  <span>Send reset code</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="text-center pt-2">
              <Link to="/login" className="text-xs text-ink-2 hover:text-ink underline underline-offset-2 transition-colors">
                Back to sign in
              </Link>
            </div>
          </form>
        )}

        {step === 'RESET' && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <p className="text-xs text-ink-2 mb-2 leading-relaxed">
              We sent a 6-digit verification code to <span className="text-ink font-medium">{email}</span>.
            </p>

            <div>
              <label className="block text-xs font-medium text-ink-2 mb-1.5">
                Verification code
              </label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="123456"
                className="w-full px-4 py-2.5 bg-input border border-line-strong rounded-lg text-sm text-ink font-mono tracking-widest text-center focus:border-brand focus:outline-none min-h-[42px]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-2 mb-1.5">
                New password
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="w-full pl-10 pr-4 py-2.5 bg-input border border-line-strong rounded-lg text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none min-h-[42px]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || !code || !password}
              className="w-full py-2.5 px-4 bg-brand hover:bg-brand-hover disabled:opacity-50 text-white font-semibold text-sm rounded-lg transition-colors flex items-center justify-center gap-2 mt-2 min-h-[42px] cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Updating password...</span>
                </>
              ) : (
                <span>Update password</span>
              )}
            </button>
          </form>
        )}

        {step === 'SUCCESS' && (
          <div className="py-6 text-center space-y-3">
            <div className="w-12 h-12 mx-auto rounded-lg rr-alert-success flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-semibold text-ink">Password updated</h3>
            <p className="text-xs text-ink-2">
              Redirecting you to your dashboard...
            </p>
          </div>
        )}
      </div>
    </AuthLayout>
  );
};

export default ForgotPasswordPage;
