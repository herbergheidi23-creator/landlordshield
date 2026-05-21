import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import { Suspense } from 'react';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import AppLayout from '@/components/layout/AppLayout';
import Home from '@/pages/Home';
import TenantPortal from '@/pages/TenantPortal';
import SubscriptionConfirm from '@/pages/SubscriptionConfirm';
import { 
  LazyDashboard, 
  LazyProperties, 
  LazyTenants, 
  LazyMaintenance, 
  LazyVendors, 
  LazyVendorPortal,
  LazyInspections, 
  LazyDeposits, 
  LazyRentStrikes, 
  LazyViolations, 
  LazyNotices, 
  LazyEntryNotices, 
  LazyPricing, 
  LazySettings, 
  LazyDocumentTemplates, 
  LazyLeaseGenerator,
  LazyDocuments,
  LazyPage
} from '@/components/navigation/LazyPages';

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
      <Route path="/tenant-portal" element={<TenantPortal />} />
      <Route path="/subscription-confirm" element={<SubscriptionConfirm />} />
      <Route element={<AppLayout />}>
        <Route path="/" element={<LazyPage Component={LazyDashboard} />} />
        <Route path="/dashboard" element={<LazyPage Component={LazyDashboard} />} />
        <Route path="/properties" element={<LazyPage Component={LazyProperties} />} />
        <Route path="/tenants" element={<LazyPage Component={LazyTenants} />} />
        <Route path="/maintenance" element={<LazyPage Component={LazyMaintenance} />} />
        <Route path="/vendors" element={<LazyPage Component={LazyVendors} />} />
        <Route path="/vendor-portal" element={<LazyPage Component={LazyVendorPortal} />} />
        <Route path="/inspections" element={<LazyPage Component={LazyInspections} />} />
        <Route path="/deposits" element={<LazyPage Component={LazyDeposits} />} />
        <Route path="/rent" element={<LazyPage Component={LazyRentStrikes} />} />
        <Route path="/violations" element={<LazyPage Component={LazyViolations} />} />
        <Route path="/notices" element={<LazyPage Component={LazyNotices} />} />
        <Route path="/entry-notices" element={<LazyPage Component={LazyEntryNotices} />} />
        <Route path="/pricing" element={<LazyPage Component={LazyPricing} />} />
        <Route path="/settings" element={<LazyPage Component={LazySettings} />} />
        <Route path="/templates" element={<LazyPage Component={LazyDocumentTemplates} />} />
        <Route path="/lease-generator" element={<LazyPage Component={LazyLeaseGenerator} />} />
        <Route path="/documents" element={<LazyPage Component={LazyDocuments} />} />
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