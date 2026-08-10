import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/auth';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { Home } from './pages/Home';
import { NewRecipient } from './pages/NewRecipient';
import { NewBooking } from './pages/NewBooking';
import { BookingDetail } from './pages/BookingDetail';
import { Browse } from './pages/Browse';
import { Chat } from './pages/Chat';
import { ChatThread } from './pages/ChatThread';

/**
 * Gate for the authenticated shell.
 *
 * The role check is a UX affordance, not security — every route behind it is
 * independently enforced by the backend's global JwtAuthGuard and RolesGuard.
 * Its job is to give a caretaker who lands here a clear "wrong app" message
 * instead of a cascade of confusing 403s.
 */
function RequireCareSeeker() {
  const { isAuthenticated, isCareSeeker } = useAuth();
  if (!isAuthenticated || !isCareSeeker) return <Navigate to="/login" replace />;
  return <Layout />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route element={<RequireCareSeeker />}>
            <Route path="/" element={<Home />} />
            <Route path="/book" element={<NewBooking />} />
            <Route path="/browse" element={<Browse />} />
            <Route path="/chat" element={<Chat />} />
            <Route path="/chat/:id" element={<ChatThread />} />
            <Route path="/recipients/new" element={<NewRecipient />} />
            <Route path="/bookings/:id" element={<BookingDetail />} />
          </Route>

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
