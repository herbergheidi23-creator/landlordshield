import React, { Suspense, lazy } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

// Lazy load all main pages for better initial load performance
export const LazyDashboard = lazy(() => import('@/pages/Dashboard'));
export const LazyProperties = lazy(() => import('@/pages/Properties'));
export const LazyTenants = lazy(() => import('@/pages/Tenants'));
export const LazyMaintenance = lazy(() => import('@/pages/Maintenance'));
export const LazyVendors = lazy(() => import('@/pages/Vendors'));
export const LazyVendorPortal = lazy(() => import('@/pages/VendorPortal'));
export const LazyInspections = lazy(() => import('@/pages/Inspections'));
export const LazyDeposits = lazy(() => import('@/pages/Deposits'));
export const LazyRentStrikes = lazy(() => import('@/pages/RentStrikes'));
export const LazyViolations = lazy(() => import('@/pages/Violations'));
export const LazyNotices = lazy(() => import('@/pages/LegalNotices'));
export const LazyEntryNotices = lazy(() => import('@/pages/EntryNotices'));
export const LazyPricing = lazy(() => import('@/pages/Pricing'));
export const LazySettings = lazy(() => import('@/pages/Settings'));
export const LazyDocumentTemplates = lazy(() => import('@/pages/DocumentTemplates'));
export const LazyLeaseGenerator = lazy(() => import('@/pages/LeaseGenerator'));
export const LazyDocuments = lazy(() => import('@/pages/Documents'));

// Loading fallback component
function PageLoadingFallback() {
  return (
    <div className="space-y-4 p-4">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-32 w-full" />
    </div>
  );
}

// Wrapper for lazy-loaded pages with Suspense
export function LazyPage({ Component, ...props }) {
  return (
    <Suspense fallback={<PageLoadingFallback />}>
      <Component {...props} />
    </Suspense>
  );
}