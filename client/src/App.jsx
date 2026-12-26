import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import AuthPage from './pages/AuthPage.jsx';
import CitizenDashboard from './pages/CitizenDashboard.jsx';
import MunicipalComplaints from './pages/MunicipalComplaints.jsx';
import ChatWidget from './components/ChatWidget.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  return <Navigate to={user ? (user.role === 'admin' ? '/admin/complaints' : '/dashboard') : '/login'} replace />;
}

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<HomeRedirect />} />
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
        <Route
          path="/dashboard"
          element={<ProtectedRoute role="citizen"><CitizenDashboard /></ProtectedRoute>}
        />
        <Route
          path="/admin"
          element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>}
        />
        <Route
          path="/admin/complaints"
          element={<ProtectedRoute role="admin"><MunicipalComplaints /></ProtectedRoute>}
        />
        <Route path="*" element={<HomeRedirect />} />
      </Routes>
      <ChatWidget />
    </>
  );
}
