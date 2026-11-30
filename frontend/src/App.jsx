import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router';
import { SiteProvider } from './context/SiteContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { Spinner } from './components/ui';
import SiteLayout from './components/site/SiteLayout';
import Home from './pages/site/Home';
import Services from './pages/site/Services';
import Gallery from './pages/site/Gallery';
import Book from './pages/site/Book';
import BookingStatus from './pages/site/BookingStatus';
import Reviews from './pages/site/Reviews';
import Contact from './pages/site/Contact';
import NotFound from './pages/site/NotFound';

// The dashboard is loaded on demand so customers never download it.
const AdminLayout = lazy(() => import('./components/admin/AdminLayout'));
const Login = lazy(() => import('./pages/admin/Login'));
const Overview = lazy(() => import('./pages/admin/Overview'));
const Appointments = lazy(() => import('./pages/admin/Appointments'));
const Calendar = lazy(() => import('./pages/admin/Calendar'));
const AdminServices = lazy(() => import('./pages/admin/Services'));
const Stylists = lazy(() => import('./pages/admin/Stylists'));
const AdminGallery = lazy(() => import('./pages/admin/Gallery'));
const AdminReviews = lazy(() => import('./pages/admin/Reviews'));
const Customers = lazy(() => import('./pages/admin/Customers'));
const Settings = lazy(() => import('./pages/admin/Settings'));
const Users = lazy(() => import('./pages/admin/Users'));
const Profile = lazy(() => import('./pages/admin/Profile'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function RequireAuth({ children, adminOnly = false }) {
  const { user, loading, isAdmin } = useAuth();
  const location = useLocation();
  if (loading) return <Spinner className="min-h-screen items-center" />;
  if (!user) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  if (adminOnly && !isAdmin) return <Navigate to="/admin" replace />;
  return children;
}

export default function App() {
  return (
    <ToastProvider>
      <SiteProvider>
        <AuthProvider>
          <ScrollToTop />
          <Suspense fallback={<Spinner className="min-h-screen items-center" />}>
            <Routes>
              <Route element={<SiteLayout />}>
                <Route index element={<Home />} />
                <Route path="services" element={<Services />} />
                <Route path="gallery" element={<Gallery />} />
                <Route path="book" element={<Book />} />
                <Route path="booking/:reference" element={<BookingStatus />} />
                <Route path="booking" element={<BookingStatus />} />
                <Route path="reviews" element={<Reviews />} />
                <Route path="contact" element={<Contact />} />
                <Route path="*" element={<NotFound />} />
              </Route>

              <Route path="admin/login" element={<Login />} />
              <Route path="admin" element={<RequireAuth><AdminLayout /></RequireAuth>}>
                <Route index element={<Overview />} />
                <Route path="appointments" element={<Appointments />} />
                <Route path="calendar" element={<Calendar />} />
                <Route path="customers" element={<Customers />} />
                <Route path="reviews" element={<AdminReviews />} />
                <Route path="gallery" element={<AdminGallery />} />
                <Route path="services" element={<RequireAuth adminOnly><AdminServices /></RequireAuth>} />
                <Route path="stylists" element={<RequireAuth adminOnly><Stylists /></RequireAuth>} />
                <Route path="settings" element={<RequireAuth adminOnly><Settings /></RequireAuth>} />
                <Route path="users" element={<RequireAuth adminOnly><Users /></RequireAuth>} />
                <Route path="profile" element={<Profile />} />
                <Route path="*" element={<Navigate to="/admin" replace />} />
              </Route>
            </Routes>
          </Suspense>
        </AuthProvider>
      </SiteProvider>
    </ToastProvider>
  );
}
