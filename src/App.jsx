import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import AppLayout from '@/components/layout/AppLayout';
import Home from '@/pages/Home';
import Dashboard from '@/pages/Dashboard';
import Properties from '@/pages/Properties';
import Tenants from '@/pages/Tenants';
import Maintenance from '@/pages/Maintenance';
import Vendors from '@/pages/Vendors';
import Inspections from '@/pages/Inspections';
import Deposits from '@/pages/Deposits';
import RentStrikes from '@/pages/RentStrikes';
import Violations from '@/pages/Violations';
import Notices from '@/pages/LegalNotices';
import EntryNotices from '@/pages/EntryNotices';
import TenantPortal from '@/pages/TenantPortal';
import Pricing from '@/pages/Pricing';
import SubscriptionConfirm from '@/pages/SubscriptionConfirm';
import Settings from '@/pages/Settings';
import DocumentTemplates from '@/pages/DocumentTemplates';
import LeaseGenerator from '@/pages/LeaseGenerator';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      // Redirect to login automatically
      navigateToLogin();
      return null;
    }
  }

  // Render the main app
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/tenant-portal" element={<TenantPortal />} />
      <Route path="/subscription-confirm" element={<SubscriptionConfirm />} />
      <Route element={<AppLayout />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/properties" element={<Properties />} />
        <Route path="/tenants" element={<Tenants />} />
        <Route path="/maintenance" element={<Maintenance />} />
        <Route path="/vendors" element={<Vendors />} />
        <Route path="/inspections" element={<Inspections />} />
        <Route path="/deposits" element={<Deposits />} />
        <Route path="/rent" element={<RentStrikes />} />
        <Route path="/violations" element={<Violations />} />
        <Route path="/notices" element={<Notices />} />
        <Route path="/entry-notices" element={<EntryNotices />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/templates" element={<DocumentTemplates />} />
        <Route path="/lease-generator" element={<LeaseGenerator />} />
      </Route>
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};


function App() {

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App