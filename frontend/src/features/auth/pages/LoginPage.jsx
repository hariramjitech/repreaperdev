import React from 'react';
import { SignIn } from '@clerk/react';
import AuthLayout from '../components/AuthLayout';
import { clerkAppearance } from '../styles/clerkTheme';

export const LoginPage = () => {
  return (
    <AuthLayout
      mode="login"
      title="Athlete Sign In"
      subtitle="Enter the arena to track your lifts, PRs, and rank progression."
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
