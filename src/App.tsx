import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import ProjectsPage from './pages/ProjectsPage';
import ProjectPage from './pages/ProjectPage';
import CalendarPage from './pages/CalendarPage';
import AuthPage from './pages/AuthPage';
import SettingsPage from './pages/SettingsPage';
import ComparePage from './pages/ComparePage';
import AdminPage from './pages/AdminPage';
import { AuthProvider, useAuth } from './hooks/useAuth';
import PendingApprovalPage from './pages/PendingApprovalPage';

function ProtectedRoute({ children }: { children: JSX.Element }) {
  const { user, profile, loading } = useAuth();
  if (loading) {
    return <div className="text-sm text-slate-400">Loading...</div>;
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (profile && !profile.approved) {
    return <PendingApprovalPage />;
  }
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<AuthPage />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<ProjectsPage />} />
          <Route path="projects/:projectId" element={<ProjectPage />} />
          <Route path="compare" element={<ComparePage />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="admin" element={<AdminPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
