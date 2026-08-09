import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/auth';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { Queue } from './pages/Queue';

function RequireOps() {
  const { isAuthenticated, isOpsVerification } = useAuth();
  if (!isAuthenticated || !isOpsVerification) return <Navigate to="/login" replace />;
  return <Layout />;
}

function RedirectIfSignedIn({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isOpsVerification } = useAuth();
  if (isAuthenticated && isOpsVerification) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route
            path="/login"
            element={
              <RedirectIfSignedIn>
                <Login />
              </RedirectIfSignedIn>
            }
          />

          <Route element={<RequireOps />}>
            <Route path="/" element={<Queue />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
