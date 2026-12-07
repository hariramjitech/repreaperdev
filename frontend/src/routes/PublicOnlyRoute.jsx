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
    // If user was trying to access a protected page, navigate there (preserving search & hash), else /dashboard
    const from = location.state?.from;
    const origin = from
      ? `${from.pathname || '/dashboard'}${from.search || ''}${from.hash || ''}`
      : '/dashboard';
    return <Navigate to={origin} replace />;
  }

  return children;
};

export default PublicOnlyRoute;
