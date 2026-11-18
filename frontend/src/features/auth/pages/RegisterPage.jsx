import React from 'react';
import { SignUp } from '@clerk/react';
import AuthLayout from '../components/AuthLayout';
import { clerkAppearance } from '../styles/clerkTheme';

export const RegisterPage = () => {
  return (
    <AuthLayout
      mode="register"
      title="Forge Your Legacy"
      subtitle="Join India's premier gamified arena. Climb from Trainee to Grim Reaper."
    >
      <div className="w-full flex justify-center">
        <SignUp
          routing="path"
          path="/register"
          signInUrl="/login"
          fallbackRedirectUrl="/dashboard"
          appearance={clerkAppearance}
        />
      </div>
    </AuthLayout>
  );
};

export default RegisterPage;
