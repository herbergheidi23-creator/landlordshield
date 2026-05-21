import React, { useState, useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import BottomTabBar, { primaryTabs } from '../navigation/BottomTabBar.jsx';
import MobileHeader from '../navigation/MobileHeader.jsx';
import { cn } from '@/lib/utils';
import { useAuth } from '@/lib/AuthContext';
import OnboardingModal from '@/components/onboarding/OnboardingModal';

export default function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, checkUserAuth } = useAuth();
  
  // Track navigation stack per tab
  const [tabStacks, setTabStacks] = useState({});
  const [currentTab, setCurrentTab] = useState('/dashboard');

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
    <div className="min-h-screen bg-background flex flex-col" style={{ userSelect: 'none', WebkitUserSelect: 'none' }}>
      {/* Mobile Header */}
      <MobileHeader 
        title={getPageTitle()} 
        showBack={showBack}
        onBack={() => navigate(-1)}
      />
      
      {/* Main Content */}
      <main className="flex-1 overflow-hidden safe-area-bottom">
        <div className="h-full overflow-y-auto pb-[calc(56px + env(safe-area-inset-bottom))]">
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