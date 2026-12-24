import React from 'react';
import { Route, Routes } from 'react-router-dom';
import { ScrollToTop } from './components/layout/ScrollToTop';
import { ToastContainer } from './components/ui/Toast';
import { ErrorState } from './components/ui/FeedbackStates';

// Public pages
import { LandingPage } from './pages/public/LandingPage';
import { ServicesPage } from './pages/public/ServicesPage';
import { SignInPage } from './pages/public/SignInPage';
import { NotFoundPage } from './pages/public/NotFoundPage';

// Customer pages
import { CustomerHomePage } from './pages/customer/CustomerHomePage';
import { BookingWizardPage } from './pages/customer/BookingWizardPage';
import { BookingSuccessPage } from './pages/customer/BookingSuccessPage';
import { MyBookingsPage } from './pages/customer/MyBookingsPage';
import { BookingDetailPage } from './pages/customer/BookingDetailPage';
import { CustomerProfilePage } from './pages/customer/CustomerProfilePage';

// Worker pages
import { WorkerApplicationPage } from './pages/worker/WorkerApplicationPage';
import { WorkerStatusPage } from './pages/worker/WorkerStatusPage';
import { WorkerDashboardPage } from './pages/worker/WorkerDashboardPage';
import { WorkerJobDetailPage } from './pages/worker/WorkerJobDetailPage';
import { WorkerProfilePage } from './pages/worker/WorkerProfilePage';

// Admin pages
import { AdminOverviewPage } from './pages/admin/AdminOverviewPage';
import { WorkerVerificationPage } from './pages/admin/WorkerVerificationPage';
import { WorkerVerificationDetailPage } from './pages/admin/WorkerVerificationDetailPage';
import { WorkersManagementPage } from './pages/admin/WorkersManagementPage';
import { BookingsManagementPage } from './pages/admin/BookingsManagementPage';
import { CategoriesPricesPage } from './pages/admin/CategoriesPricesPage';
import { AdminPaymentsPage } from './pages/admin/AdminPaymentsPage';
import { AuditLogPage } from './pages/admin/AuditLogPage';

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error('Takumi UI ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-cream flex items-center justify-center p-6">
          <div className="max-w-md w-full">
            <ErrorState
              title="Something didn’t load properly"
              description="Try refreshing the page to return to your workspace."
              onRetry={() => window.location.reload()}
            />
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <AppErrorBoundary>
      <ScrollToTop />
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/signin" element={<SignInPage />} />

        {/* Booking flow (accessible directly from landing & customer home) */}
        <Route path="/book" element={<BookingWizardPage />} />
        <Route path="/book/success/:id" element={<BookingSuccessPage />} />

        {/* Customer routes */}
        <Route path="/customer" element={<CustomerHomePage />} />
        <Route path="/customer/bookings" element={<MyBookingsPage />} />
        <Route path="/customer/bookings/:id" element={<BookingDetailPage />} />
        <Route path="/customer/profile" element={<CustomerProfilePage />} />

        {/* Worker routes */}
        <Route path="/worker/apply" element={<WorkerApplicationPage />} />
        <Route path="/worker/status" element={<WorkerStatusPage />} />
        <Route path="/worker/dashboard" element={<WorkerDashboardPage />} />
        <Route path="/worker/jobs/:id" element={<WorkerJobDetailPage />} />
        <Route path="/worker/profile" element={<WorkerProfilePage />} />

        {/* Admin routes */}
        <Route path="/admin" element={<AdminOverviewPage />} />
        <Route path="/admin/verification" element={<WorkerVerificationPage />} />
        <Route path="/admin/verification/:id" element={<WorkerVerificationDetailPage />} />
        <Route path="/admin/workers" element={<WorkersManagementPage />} />
        <Route path="/admin/bookings" element={<BookingsManagementPage />} />
        <Route path="/admin/payments" element={<AdminPaymentsPage />} />
        <Route path="/admin/categories" element={<CategoriesPricesPage />} />
        <Route path="/admin/audit-log" element={<AuditLogPage />} />

        {/* Fallback */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <ToastContainer />
    </AppErrorBoundary>
  );
}
