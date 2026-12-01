import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Departments from './pages/Departments';
import Employees from './pages/Employees';
import Concepts from './pages/Concepts';
import Payrolls from './pages/Payrolls';
import PayrollDetail from './pages/PayrollDetail';
import Positions from './pages/Positions';
import Loans from './pages/Loans';
import Profiles from './pages/Profiles';
import Permissions from './pages/Permissions';

function PrivateRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="login-page">Cargando…</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/"
            element={
              <PrivateRoute>
                <Layout />
              </PrivateRoute>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="departments" element={<Departments />} />
            <Route path="positions" element={<Positions />} />
            <Route path="employees" element={<Employees />} />
            <Route path="concepts" element={<Concepts />} />
            <Route path="payrolls" element={<Payrolls />} />
            <Route path="payrolls/:id" element={<PayrollDetail />} />
            <Route path="loans" element={<Loans />} />
            <Route path="profiles" element={<Profiles />} />
            <Route path="permissions" element={<Permissions />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
