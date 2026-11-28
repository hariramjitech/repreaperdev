import React from 'react';
import { SignUp } from '@clerk/react';
import AuthLayout from '../components/AuthLayout';
import { getClerkAppearance } from '../styles/clerkTheme';
import { useTheme } from '../../../context/ThemeContext';

export const RegisterPage = () => {
  const { isLight } = useTheme();

  return (
    <AuthLayout
      mode="register"
      title="Create your account"
      subtitle="Start tracking your lifts, routines, and daily nutrition."
    >
      <div className="w-full flex justify-center">
        <SignUp
          routing="path"
          path="/register"
          signInUrl="/login"
          fallbackRedirectUrl="/dashboard"
          appearance={getClerkAppearance(isLight)}
        />
      </div>
    </AuthLayout>
  );
};

export default RegisterPage;
