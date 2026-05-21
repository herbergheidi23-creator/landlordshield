import React, { useState, useEffect } from 'react';
import { Outlet, useLocation, useNavigate, Link } from 'react-router-dom';
import BottomTabBar, { primaryTabs } from '../navigation/BottomTabBar.jsx';
import MobileHeader from '../navigation/MobileHeader.jsx';
import { cn } from '@/lib/utils';
import { useAuth } from '@/lib/AuthContext';
import OnboardingModal from '@/components/onboarding/OnboardingModal';
import { base44 } from '@/api/base44Client';
import { LayoutDashboard, Settings, CreditCard, BookOpen } from 'lucide-react';

export default function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, checkUserAuth, isAuthenticated, isLoadingAuth } = useAuth();
  
  // Track navigation stack per tab
  const [tabStacks, setTabStacks] = useState({});
  const [currentTab, setCurrentTab] = useState('/dashboard');
  
  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isLoadingAuth && !isAuthenticated) {
      base44.auth.redirectToLogin(window.location.href);
    }
  }, [isAuthenticated, isLoadingAuth]);
  
  // Initialize tab stacks
  useEffect(() => {
    const activeTab = primaryTabs.find(tab => 
      location.pathname === tab.path || 
      (tab.path !== '/dashboard' && location.pathname.startsWith(tab.path))
    );
    
    if (activeTab) {
      setCurrentTab(activeTab.path);
      setTabStacks(prev => ({
        ...prev,
        [activeTab.path]: [...(prev[activeTab.path] || []), location.pathname].slice(-10)
      }));
    }
  }, [location.pathname]);
  
  // Show loading while checking auth
  if (isLoadingAuth || !isAuthenticated) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  const handleTabChange = (tabPath) => {
    const stack = tabStacks[tabPath] || [];
    const currentStackTop = stack[stack.length - 1];
    
    // Re-tap same tab = reset to root
    if (tabPath === currentTab && currentStackTop === tabPath) {
      navigate(tabPath);
      setTabStacks(prev => ({
        ...prev,
        [tabPath]: [tabPath]
      }));
    }
  };

  // Determine if we should show back button
  const activeStack = tabStacks[currentTab] || [];
  const showBack = activeStack.length > 1 && location.pathname !== currentTab;

  // Get page title from path
  const getPageTitle = () => {
    const pathMap = {
      '/dashboard': 'Dashboard',
      '/properties': 'Properties',
      '/tenants': 'Tenants',
      '/maintenance': 'Maintenance',
      '/vendors': 'Vendors',
      '/inspections': 'Inspections',
      '/deposits': 'Deposits',
      '/rent': 'Rent & Strikes',
      '/violations': 'Violations',
      '/notices': 'Legal Notices',
      '/entry-notices': 'Entry Notices',
      '/templates': 'Doc Templates',
      '/lease-generator': 'Lease Generator',
      '/pricing': 'Subscription',
      '/settings': 'Settings'
    };
    
    for (const [path, title] of Object.entries(pathMap)) {
      if (location.pathname.startsWith(path)) {
        return title;
      }
    }
    return '';
  };

  const isTenantPortal = location.pathname === '/tenant-portal';
  const isPublicPage = isTenantPortal || location.pathname === '/subscription-confirm';

  if (isPublicPage) {
    return <Outlet />;
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-50 bg-card border-b shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <LayoutDashboard className="w-4 h-4 text-primary-foreground" />
              </div>
              <span className="font-bold text-lg">LandlordComply</span>
            </div>
            
            <nav className="hidden md:flex items-center gap-1">
              <Link
                to="/dashboard"
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium hover:bg-muted transition-colors"
              >
                <LayoutDashboard className="w-4 h-4" />
                Dashboard
              </Link>
              <Link
                to="/settings"
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium hover:bg-muted transition-colors"
              >
                <Settings className="w-4 h-4" />
                Settings
              </Link>
              <Link
                to="/pricing"
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium hover:bg-muted transition-colors"
              >
                <CreditCard className="w-4 h-4" />
                Subscription
              </Link>
              <a
                href="https://docs.landlordcomply.app"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium hover:bg-muted transition-colors"
              >
                <BookOpen className="w-4 h-4" />
                Documentation
              </a>
            </nav>
            
            <div className="md:hidden">
              <button
                onClick={() => navigate('/settings')}
                className="p-2 rounded-lg hover:bg-muted transition-colors"
              >
                <Settings className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </header>
      
      {/* Mobile Header */}
      <MobileHeader 
        title={getPageTitle()} 
        showBack={showBack}
        onBack={() => navigate(-1)}
        onMenuClick={() => navigate('/settings')}
      />
      
      {/* Main Content */}
      <main className="flex-1 overflow-y-auto safe-area-bottom" style={{ overscrollBehavior: 'none' }}>
        <div className="pb-[calc(56px + env(safe-area-inset-bottom))] min-h-full">
          <div className="p-4 sm:p-6 lg:p-8 max-w-[1400px] mx-auto animate-page-transition">
            <Outlet />
          </div>
        </div>
      </main>

      {/* Bottom Tab Bar (mobile) */}
      <div className="md:hidden">
        <BottomTabBar 
          activeTab={currentTab}
          onTabChange={handleTabChange}
        />
      </div>

      {/* Desktop Sidebar (hidden on mobile) */}
      <div className="hidden md:block">
        {/* Desktop layout can remain here if needed, or be removed for consistency */}
      </div>

      <OnboardingModal user={user} onComplete={checkUserAuth} />
    </div>
  );
}