import { Navigate, Outlet } from 'react-router';
import { useSelector } from 'react-redux';
import { APP_ROUTES } from '../api/endpoints';
import {
  selectAuthInitialized,
  selectIsAuthenticated,
} from '../store/slices/authSlice';

export default function PublicOnlyRoute() {
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const initialized = useSelector(selectAuthInitialized);

  if (!initialized) {
    return (
      <div className="sm-boot-screen" role="status" aria-live="polite">
        <div className="sm-boot-spinner" />
        <p>Loading Soulmate...</p>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to={APP_ROUTES.FEED} replace />;
  }

  return <Outlet />;
}
