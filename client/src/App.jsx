import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AdminNavbar from './components/AdminNavbar';
import ScrollToTop from './components/ScrollToTop';
import ProtectedRoute from './components/ProtectedRoute';
import CookieBanner from './components/CookieBanner';
import './styles/editorial.css';
import './styles/admin.css';

// Lazy-loaded routes for smaller initial bundle
const Home = lazy(() => import('./pages/Home'));
const Services = lazy(() => import('./pages/Services'));
const ServiceDetail = lazy(() => import('./pages/ServiceDetail'));
const Gallery = lazy(() => import('./pages/Gallery'));
const Products = lazy(() => import('./pages/Products'));
const ProductDetail = lazy(() => import('./pages/ProductDetail'));
const Booking = lazy(() => import('./pages/Booking'));
const Contact = lazy(() => import('./pages/Contact'));
const Checkout = lazy(() => import('./pages/Checkout'));
const About = lazy(() => import('./pages/About'));
const FAQ = lazy(() => import('./pages/FAQ'));
const Track = lazy(() => import('./pages/Track'));
const Legal = lazy(() => import('./pages/Legal'));
const NotFound = lazy(() => import('./pages/NotFound'));

const AdminLogin = lazy(() => import('./pages/admin/Login'));
const AdminDashboard = lazy(() => import('./pages/admin/Dashboard'));
const AdminAppointments = lazy(() => import('./pages/admin/Appointments'));
const AdminServices = lazy(() => import('./pages/admin/Services'));
const AdminGallery = lazy(() => import('./pages/admin/Gallery'));
const AdminProducts = lazy(() => import('./pages/admin/Products'));
const AdminOrders = lazy(() => import('./pages/admin/Orders'));
const AdminCategories = lazy(() => import('./pages/admin/Categories'));
const AdminMessages = lazy(() => import('./pages/admin/Messages'));
const AdminSettings = lazy(() => import('./pages/admin/Settings'));
const AdminClients = lazy(() => import('./pages/admin/Clients'));
const AdminLogs = lazy(() => import('./pages/admin/Logs'));

const PageLoader = () => (
    <div className="route-loader">
        <div className="loader"></div>
    </div>
);

function AppContent() {
    const ADMIN_PATH = import.meta.env.VITE_ADMIN_PATH;
    const { i18n } = useTranslation();
    const location = useLocation();
    const isAdminRoute = location.pathname.startsWith(ADMIN_PATH);
    const isLoginPage = location.pathname === `${ADMIN_PATH}/login`;

    useEffect(() => {
        document.body.dir = i18n.language === 'ar' ? 'rtl' : 'ltr';
    }, [i18n.language]);

    return (
        <div className={`app-container ${i18n.language === 'ar' ? 'rtl' : ''}`}>
            <ScrollToTop />
            <Toaster position="top-center" toastOptions={{ style: { background: '#333', color: '#fff' } }} />
            {!isAdminRoute && <Navbar />}
            {isAdminRoute && !isLoginPage && <AdminNavbar />}
            <Suspense fallback={<PageLoader />}>
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/about" element={<About />} />
                    <Route path="/services" element={<Services />} />
                    <Route path="/services/:id" element={<ServiceDetail />} />
                    <Route path="/gallery" element={<Gallery />} />
                    <Route path="/products" element={<Products />} />
                    <Route path="/products/:id" element={<ProductDetail />} />
                    <Route path="/faq" element={<FAQ />} />
                    <Route path="/track" element={<Track />} />
                    <Route path="/contact" element={<Contact />} />
                    <Route path="/booking" element={<Booking />} />
                    <Route path="/checkout" element={<Checkout />} />
                    <Route path="/privacy" element={<Legal type="privacy" />} />
                    <Route path="/terms" element={<Legal type="terms" />} />

                    <Route path={ADMIN_PATH} element={<Navigate to={`${ADMIN_PATH}/login`} replace />} />
                    <Route path={`${ADMIN_PATH}/login`} element={<AdminLogin />} />
                    <Route path={`${ADMIN_PATH}/dashboard`} element={<ProtectedRoute adminPath={ADMIN_PATH}><AdminDashboard /></ProtectedRoute>} />
                    <Route path={`${ADMIN_PATH}/appointments`} element={<ProtectedRoute adminPath={ADMIN_PATH}><AdminAppointments /></ProtectedRoute>} />
                    <Route path={`${ADMIN_PATH}/services`} element={<ProtectedRoute adminPath={ADMIN_PATH}><AdminServices /></ProtectedRoute>} />
                    <Route path={`${ADMIN_PATH}/gallery`} element={<ProtectedRoute adminPath={ADMIN_PATH}><AdminGallery /></ProtectedRoute>} />
                    <Route path={`${ADMIN_PATH}/products`} element={<ProtectedRoute adminPath={ADMIN_PATH}><AdminProducts /></ProtectedRoute>} />
                    <Route path={`${ADMIN_PATH}/orders`} element={<ProtectedRoute adminPath={ADMIN_PATH}><AdminOrders /></ProtectedRoute>} />
                    <Route path={`${ADMIN_PATH}/clients`} element={<ProtectedRoute adminPath={ADMIN_PATH}><AdminClients /></ProtectedRoute>} />
                    <Route path={`${ADMIN_PATH}/categories`} element={<ProtectedRoute adminPath={ADMIN_PATH}><AdminCategories /></ProtectedRoute>} />
                    <Route path={`${ADMIN_PATH}/messages`} element={<ProtectedRoute adminPath={ADMIN_PATH}><AdminMessages /></ProtectedRoute>} />
                    <Route path={`${ADMIN_PATH}/settings`} element={<ProtectedRoute adminPath={ADMIN_PATH}><AdminSettings /></ProtectedRoute>} />
                    <Route path={`${ADMIN_PATH}/logs`} element={<ProtectedRoute adminPath={ADMIN_PATH}><AdminLogs /></ProtectedRoute>} />

                    {/* 404 Route - Must be last */}
                    <Route path="*" element={<NotFound />} />
                </Routes>
            </Suspense>
            {!isAdminRoute && <Footer />}
            {!isAdminRoute && <CookieBanner />}
        </div>
    );
}

function App() {
    return (
        <Router>
            <AppContent />
        </Router>
    );
}

export default App;
