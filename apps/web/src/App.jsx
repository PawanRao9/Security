import React, { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary, ToastContainer } from '@safetrue/ui';

import { MainLayout } from './components/MainLayout.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import { PortalLayout } from './components/PortalLayout.jsx';

import { HomePage } from './pages/HomePage.jsx';
import { AboutPage } from './pages/AboutPage.jsx';
import { ServicesPage } from './pages/ServicesPage.jsx';
import { ServiceDetailPage } from './pages/ServiceDetailPage.jsx';
import { IndustriesPage } from './pages/IndustriesPage.jsx';
import { WhyChooseUsPage } from './pages/WhyChooseUsPage.jsx';
import { TeamPage } from './pages/TeamPage.jsx';
import { GalleryPage } from './pages/GalleryPage.jsx';
import { TestimonialsPage } from './pages/TestimonialsPage.jsx';
import { CareersPage } from './pages/CareersPage.jsx';
import { JobApplicationPage } from './pages/JobApplicationPage.jsx';
import { FaqsPage } from './pages/FaqsPage.jsx';
import { ContactPage } from './pages/ContactPage.jsx';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage.jsx';
import { TermsPage } from './pages/TermsPage.jsx';
import { RefundPolicyPage } from './pages/RefundPolicyPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';
import { MaintenancePage } from './pages/MaintenancePage.jsx';

import { LoginPage } from './pages/auth/LoginPage.jsx';
import { RegisterPage } from './pages/auth/RegisterPage.jsx';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage.jsx';

import { CustomerDashboardPage } from './pages/portal/DashboardPage.jsx';
import { BookingDetailPage, BookingHistoryPage, CreateBookingPage } from './pages/portal/BookingsPages.jsx';
import { InvoicesPage, NotificationsPage, PaymentHistoryPage } from './pages/portal/PaymentsPages.jsx';
import {
  AccountSettingsPage,
  EditProfilePage,
  MyAddressesPage,
  MyProfilePage,
  SavedPreferencesPage,
} from './pages/portal/AccountPages.jsx';
import {
  PortalBrowseServicesPage,
  PortalRequestQuotePage,
  PortalServiceDetailPage,
  ReviewsRatingsPage,
  SupportTicketsPage,
} from './pages/portal/SupportAndReviewsPages.jsx';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export function App() {
  const isMaintenance = import.meta.env.VITE_MAINTENANCE_MODE === 'true';

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            {isMaintenance ? (
              <Route path="*" element={<MaintenancePage />} />
            ) : (
              <>
                {/* Auth Routes (Always accessible before login) */}
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ForgotPasswordPage />} />

                {/* Authenticated App Routes */}
                <Route
                  element={
                    <ProtectedRoute>
                      <MainLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route path="/" element={<HomePage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/services" element={<ServicesPage />} />
                  <Route path="/services/:slug" element={<ServiceDetailPage />} />
                  <Route path="/industries" element={<IndustriesPage />} />
                  <Route path="/why-choose-us" element={<WhyChooseUsPage />} />
                  <Route path="/team" element={<TeamPage />} />
                  <Route path="/gallery" element={<GalleryPage />} />
                  <Route path="/testimonials" element={<TestimonialsPage />} />
                  <Route path="/careers" element={<CareersPage />} />
                  <Route path="/careers/apply" element={<JobApplicationPage />} />
                  <Route path="/careers/apply/:jobCode" element={<JobApplicationPage />} />
                  <Route path="/faqs" element={<FaqsPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
                  <Route path="/terms-and-conditions" element={<TermsPage />} />
                  <Route path="/refund-cancellation-policy" element={<RefundPolicyPage />} />
                  <Route path="/maintenance" element={<MaintenancePage />} />

                  {/* Customer Portal (All 17 Pages) */}
                  <Route path="/portal" element={<PortalLayout />}>
                    <Route index element={<CustomerDashboardPage />} />
                    <Route path="profile" element={<MyProfilePage />} />
                    <Route path="profile/edit" element={<EditProfilePage />} />
                    <Route path="addresses" element={<MyAddressesPage />} />
                    <Route path="services" element={<PortalBrowseServicesPage />} />
                    <Route path="services/:slug" element={<PortalServiceDetailPage />} />
                    <Route path="request-quote" element={<PortalRequestQuotePage />} />
                    <Route path="book" element={<CreateBookingPage />} />
                    <Route path="bookings" element={<BookingHistoryPage />} />
                    <Route path="bookings/:id" element={<BookingDetailPage />} />
                    <Route path="payments" element={<PaymentHistoryPage />} />
                    <Route path="invoices" element={<InvoicesPage />} />
                    <Route path="preferences" element={<SavedPreferencesPage />} />
                    <Route path="notifications" element={<NotificationsPage />} />
                    <Route path="support" element={<SupportTicketsPage />} />
                    <Route path="reviews" element={<ReviewsRatingsPage />} />
                    <Route path="settings" element={<AccountSettingsPage />} />
                  </Route>

                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </>
            )}
          </Routes>
          <ToastContainer />
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
