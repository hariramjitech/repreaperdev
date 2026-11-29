import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthContext } from '../features/auth/context/useAuthContext';
import BrandLoadingScreen from '../components/shared/BrandLoadingScreen';

export const PublicOnlyRoute = ({ children }) => {
  const { isSignedIn, isLoaded } = useAuthContext();
  const location = useLocation();

  if (!isLoaded) {
    return <BrandLoadingScreen statusMessage="Validating Session..." />;
  }

  if (isSignedIn) {
    // If user was trying to access a protected page, navigate there, else /dashboard
    const origin = location.state?.from?.pathname || '/dashboard';
    return <Navigate to={origin} replace />;
  }

  return children;
};

export default PublicOnlyRoute;
