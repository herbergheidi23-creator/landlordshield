import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider } from '@/lib/AuthContext';
import ProtectedRoute from '@/components/ProtectedRoute';
import AppLayout from '@/components/layout/AppLayout';
import Home from '@/pages/Home';
import TenantPortal from '@/pages/TenantPortal';
import SubscriptionConfirm from '@/pages/SubscriptionConfirm';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';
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

const unauthenticatedRedirect = <Navigate to="/login" replace />;

function App() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <Routes>
            {/* Public auth routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            {/* Public pages (no auth required) */}
            <Route path="/tenant-portal" element={<TenantPortal />} />
            <Route path="/subscription-confirm" element={<SubscriptionConfirm />} />

            {/* Authenticated app routes — gated by ProtectedRoute */}
            <Route element={<ProtectedRoute unauthenticatedElement={unauthenticatedRedirect} />}>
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
            </Route>

            <Route path="*" element={<PageNotFound />} />
          </Routes>
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App