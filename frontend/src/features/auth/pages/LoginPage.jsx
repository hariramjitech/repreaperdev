import React from 'react';
import { SignIn } from '@clerk/react';
import AuthLayout from '../components/AuthLayout';
import { getClerkAppearance } from '../styles/clerkTheme';
import { useTheme } from '../../../context/ThemeContext';

export const LoginPage = () => {
  const { isLight } = useTheme();

  return (
    <AuthLayout
      mode="login"
      title="Welcome back"
      subtitle="Sign in to view your workouts, nutrition, and progress."
    >
      <div className="w-full flex justify-center">
        <SignIn
          routing="path"
          path="/login"
          signUpUrl="/register"
          fallbackRedirectUrl="/dashboard"
          appearance={getClerkAppearance(isLight)}
        />
      </div>
    </AuthLayout>
  );
};

export default LoginPage;
