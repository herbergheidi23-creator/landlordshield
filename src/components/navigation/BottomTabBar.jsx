import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  Users,
  Wrench,
  Camera,
  DollarSign,
  FileText,
  Shield,
  Settings,
  CreditCard,
  BookOpen,
  LayoutTemplate
} from 'lucide-react';
import { cn } from '@/lib/utils';

// Primary tabs for bottom navigation (most frequently used)
export const primaryTabs = [
  { label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
  { label: 'Properties', icon: Building2, path: '/properties' },
  { label: 'Tenants', icon: Users, path: '/tenants' },
  { label: 'Maintenance', icon: Wrench, path: '/maintenance' },
  { label: 'Settings', icon: Settings, path: '/settings' },
];

// Secondary routes accessible from dashboard/hamburger menu
export const secondaryRoutes = [
  { label: 'Vendors', icon: Users, path: '/vendors' },
  { label: 'Vendor Portal', icon: Users, path: '/vendor-portal' },
  { label: 'Inspections', icon: Camera, path: '/inspections' },
  { label: 'Deposits', icon: DollarSign, path: '/deposits' },
  { label: 'Rent & Strikes', icon: FileText, path: '/rent' },
  { label: 'Violations', icon: FileText, path: '/violations' },
  { label: 'Notices', icon: Shield, path: '/notices' },
  { label: 'Entry Notices', icon: Shield, path: '/entry-notices' },
  { label: 'Doc Templates', icon: LayoutTemplate, path: '/templates' },
  { label: 'Lease Generator', icon: BookOpen, path: '/lease-generator' },
  { label: 'Subscription', icon: CreditCard, path: '/pricing' },
];

export default function BottomTabBar({ activeTab, onTabChange }) {
  const location = useLocation();

  return (
    <nav 
      className="fixed bottom-0 left-0 right-0 bg-background border-t border-border safe-area-bottom z-50 tab-bar"
      style={{ 
        paddingBottom: 'env(safe-area-inset-bottom)',
        userSelect: 'none',
        WebkitUserSelect: 'none'
      }}
    >
      <div className="flex items-center justify-around min-h-[56px] px-2">
        {primaryTabs.map((tab) => {
          const isActive = location.pathname === tab.path || 
            (tab.path !== '/dashboard' && location.pathname.startsWith(tab.path));
          return (
            <Link 
              key={tab.path} 
              to={tab.path}
              onClick={() => onTabChange?.(tab.path)}
              className="flex flex-col items-center justify-center flex-1 min-w-[64px] py-2 touch-manipulation"
            >
              <tab.icon 
                className={cn(
                  "w-5 h-5 mb-0.5 transition-colors",
                  isActive ? "text-primary" : "text-muted-foreground"
                )} 
              />
              <span className={cn(
                "text-[10px] font-medium transition-colors",
                isActive ? "text-primary" : "text-muted-foreground"
              )}>
                {tab.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}