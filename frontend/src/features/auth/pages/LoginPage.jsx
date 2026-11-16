import React from 'react';
import { SignIn } from '@clerk/react';
import AuthLayout from '../components/AuthLayout';
import { clerkAppearance } from '../styles/clerkTheme';

export const LoginPage = () => {
  return (
    <AuthLayout
      title="Athlete Sign In"
      subtitle="Sign in to track your PRs, claim daily quests, and dominate the leaderboards."
    >
      <div className="w-full flex justify-center">
        <SignIn
          routing="path"
          path="/login"
          signUpUrl="/register"
          fallbackRedirectUrl="/dashboard"
          appearance={clerkAppearance}
        />
      </div>
    </AuthLayout>
  );
};

export default LoginPage;
