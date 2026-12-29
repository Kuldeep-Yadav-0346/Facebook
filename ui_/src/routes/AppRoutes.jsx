import { Navigate, Route, Routes } from 'react-router';
import { APP_ROUTES } from '../api/endpoints';
import SoulmateAuth from '../components/Auth/Login/login';
import AppLayout from '../components/Layout/AppLayout';
import FeedPage from '../pages/FeedPage';
import FriendsPage from '../pages/FriendsPage';
import GroupsPage from '../pages/GroupsPage';
import ProfilePage from '../pages/ProfilePage';
import SettingsPage from '../pages/SettingsPage';
import SparkPage from '../pages/SparkPage';
import ProtectedRoute from './ProtectedRoute';
import PublicOnlyRoute from './PublicOnlyRoute';

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route path={APP_ROUTES.LOGIN} element={<SoulmateAuth initialMode="login" />} />
        <Route path={APP_ROUTES.SIGNUP} element={<SoulmateAuth initialMode="signup" />} />
        <Route path={APP_ROUTES.AUTH} element={<SoulmateAuth initialMode="login" />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path={APP_ROUTES.ROOT} element={<Navigate to={APP_ROUTES.FEED} replace />} />
          <Route path={APP_ROUTES.FEED} element={<FeedPage />} />
          <Route path={APP_ROUTES.FRIENDS} element={<FriendsPage />} />
          <Route path={APP_ROUTES.SPARK} element={<SparkPage />} />
          <Route path={APP_ROUTES.GROUPS} element={<GroupsPage />} />
          <Route path={APP_ROUTES.GROUP_DETAIL()} element={<GroupsPage />} />
          <Route path={APP_ROUTES.MESSAGES} element={<GroupsPage />} />
          <Route path={APP_ROUTES.PROFILE} element={<ProfilePage />} />
          <Route path={APP_ROUTES.SETTINGS} element={<SettingsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to={APP_ROUTES.ROOT} replace />} />
    </Routes>
  );
}
