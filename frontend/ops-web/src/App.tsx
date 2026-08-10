import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/auth';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { Queue } from './pages/Queue';
import { CaretakerDetail } from './pages/CaretakerDetail';
import { CareRecipientDetail } from './pages/CareRecipientDetail';
import { Dashboard } from './pages/Dashboard';
import { Caretakers } from './pages/Caretakers';

function RequireOps() {
  const { isAuthenticated, isOpsVerification } = useAuth();
  if (!isAuthenticated || !isOpsVerification) return <Navigate to="/login" replace />;
  return <Layout />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route element={<RequireOps />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/caretakers" element={<Caretakers />} />
            <Route path="/verification" element={<Queue />} />
            <Route path="/caretakers/:id" element={<CaretakerDetail />} />
            <Route path="/recipients/:id" element={<CareRecipientDetail />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
