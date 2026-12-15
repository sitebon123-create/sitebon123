import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { CustomerProtectedRoute } from './components/account/CustomerProtectedRoute';
import { StoreLayout } from './components/layout/StoreLayout';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminPage } from './pages/AdminPage';
import { ContactPage } from './pages/ContactPage';
import { CustomerAccountPage } from './pages/CustomerAccountPage';
import { CustomerGiftsPage } from './pages/CustomerGiftsPage';
import { CustomerLoginPage } from './pages/CustomerLoginPage';
import { CustomerOrdersPage } from './pages/CustomerOrdersPage';
import { CustomerRegisterPage } from './pages/CustomerRegisterPage';
import { CustomerResetPasswordPage } from './pages/CustomerResetPasswordPage';
import { HomePage } from './pages/HomePage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ProductsPage } from './pages/ProductsPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            <Route
              path="/"
              element={
                <StoreLayout>
                  <HomePage />
                </StoreLayout>
              }
            />
            <Route
              path="/products"
              element={
                <StoreLayout>
                  <ProductsPage />
                </StoreLayout>
              }
            />
            <Route
              path="/products/:id"
              element={
                <StoreLayout>
                  <ProductDetailPage />
                </StoreLayout>
              }
            />
            <Route
              path="/contact"
              element={
                <StoreLayout>
                  <ContactPage />
                </StoreLayout>
              }
            />

            {/* Customer Authentication & Account Routes */}
            <Route
              path="/account/login"
              element={
                <StoreLayout>
                  <CustomerLoginPage />
                </StoreLayout>
              }
            />
            <Route
              path="/account/register"
              element={
                <StoreLayout>
                  <CustomerRegisterPage />
                </StoreLayout>
              }
            />
            <Route
              path="/account/reset-password"
              element={
                <StoreLayout>
                  <CustomerResetPasswordPage />
                </StoreLayout>
              }
            />
            <Route
              path="/account"
              element={
                <StoreLayout>
                  <CustomerProtectedRoute>
                    <CustomerAccountPage />
                  </CustomerProtectedRoute>
                </StoreLayout>
              }
            />
            <Route
              path="/account/orders"
              element={
                <StoreLayout>
                  <CustomerProtectedRoute>
                    <CustomerOrdersPage />
                  </CustomerProtectedRoute>
                </StoreLayout>
              }
            />
            <Route
              path="/account/gifts"
              element={
                <StoreLayout>
                  <CustomerProtectedRoute>
                    <CustomerGiftsPage />
                  </CustomerProtectedRoute>
                </StoreLayout>
              }
            />

            {/* Separate Admin Authentication & Protected Dashboard */}
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </LanguageProvider>
  );
}
