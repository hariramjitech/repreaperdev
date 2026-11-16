import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthContext } from '../features/auth/context/AuthContext';
import BrandLoadingScreen from '../components/shared/BrandLoadingScreen';

export const ProtectedRoute = ({ children, requiredRole = null }) => {
  const { isSignedIn, isLoaded, role } = useAuthContext();
  const location = useLocation();

  if (!isLoaded) {
    return <BrandLoadingScreen statusMessage="Summoning Athlete Records..." />;
  }

  if (!isSignedIn) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requiredRole && role !== requiredRole && role !== 'ADMIN' && role !== 'SUPER_ADMIN') {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

export default ProtectedRoute;
