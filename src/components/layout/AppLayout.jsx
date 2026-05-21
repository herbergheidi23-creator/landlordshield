import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import { cn } from '@/lib/utils';
import { useAuth } from '@/lib/AuthContext';
import OnboardingModal from '@/components/onboarding/OnboardingModal';

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const { user, checkUserAuth } = useAuth();

  return (
    <div className="min-h-screen bg-transparent">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />
      <main className={cn(
        "transition-all duration-300 min-h-screen",
        collapsed ? "ml-16" : "ml-64"
      )}>
        <div className="p-6 lg:p-8 max-w-[1400px] mx-auto">
          <Outlet />
        </div>
      </main>
      <OnboardingModal user={user} onComplete={checkUserAuth} />
    </div>
  );
}