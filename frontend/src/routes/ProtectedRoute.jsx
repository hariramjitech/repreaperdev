import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthContext } from '../features/auth/context/useAuthContext';
import BrandLoadingScreen from '../components/shared/BrandLoadingScreen';

export const ProtectedRoute = ({ children, requiredRole = null }) => {
  const { isSignedIn, isLoaded, role } = useAuthContext();
  const location = useLocation();

  if (!isLoaded) {
    return <BrandLoadingScreen statusMessage="Loading account..." />;
  }

  if (!isSignedIn) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const hasAccess =
    !requiredRole ||
    role === 'SUPER_ADMIN' ||
    role === requiredRole ||
    (requiredRole !== 'SUPER_ADMIN' && role === 'ADMIN');

  if (!hasAccess) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

export default ProtectedRoute;
