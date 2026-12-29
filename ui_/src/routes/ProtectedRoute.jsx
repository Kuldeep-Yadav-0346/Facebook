import { Navigate, Outlet, useLocation } from 'react-router';
import { useSelector } from 'react-redux';
import { APP_ROUTES } from '../api/endpoints';
import {
  selectAuthInitialized,
  selectIsAuthenticated,
} from '../store/slices/authSlice';

export default function ProtectedRoute() {
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const initialized = useSelector(selectAuthInitialized);
  const location = useLocation();

  if (!initialized) {
    return (
      <div className="sm-boot-screen" role="status" aria-live="polite">
        <div className="sm-boot-spinner" />
        <p>Verifying your Soulmate session...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to={APP_ROUTES.LOGIN} state={{ from: location }} replace />;
  }

  return <Outlet />;
}
