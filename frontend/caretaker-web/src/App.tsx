import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/auth';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { Home } from './pages/Home';
import { ActiveSession } from './pages/ActiveSession';
import { JobHistory } from './pages/JobHistory';

function RequireCaretaker() {
  const { isAuthenticated, isCaretaker } = useAuth();
  if (!isAuthenticated || !isCaretaker) return <Navigate to="/login" replace />;
  return <Layout />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route element={<RequireCaretaker />}>
            <Route path="/" element={<Home />} />
            <Route path="/bookings/:id" element={<ActiveSession />} />
            <Route path="/history" element={<JobHistory />} />
          </Route>

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
