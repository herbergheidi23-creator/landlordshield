import React from 'react';
import { ArrowLeft, Settings, Menu, LayoutDashboard, Users } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export default function MobileHeader({ title, showBack, onBack, showMenu = false, onMenuClick }) {
  const navigate = useNavigate();

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      navigate(-1);
    }
  };

  return (
    <header 
      className={cn(
        "sticky top-0 z-40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border",
        "safe-area-top"
      )}
      style={{ 
        paddingTop: 'env(safe-area-inset-top)',
        userSelect: 'none',
        WebkitUserSelect: 'none'
      }}
    >
      {/* Top navigation bar - always visible */}
      <div className="flex items-center justify-between px-4 h-14 border-b border-border/50">
        <div className="flex items-center gap-1">
          <Link to="/dashboard">
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5 text-xs font-medium"
              aria-label="Dashboard"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span className="hidden sm:inline">Dashboard</span>
            </Button>
          </Link>
          <Link to="/vendors">
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5 text-xs font-medium"
              aria-label="Vendors"
            >
              <Users className="w-4 h-4" />
              <span className="hidden sm:inline">Vendors</span>
            </Button>
          </Link>
        </div>
        <Link to="/settings">
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5 text-xs font-medium"
            aria-label="Settings & Subscription"
          >
            <Settings className="w-4 h-4" />
            <span className="hidden sm:inline">Settings</span>
          </Button>
        </Link>
      </div>

      {/* Secondary bar with page title and back button */}
      <div className="flex items-center gap-3 px-4 h-12">
        {showBack && (
          <Button
            variant="ghost"
            size="icon"
            onClick={handleBack}
            className="shrink-0 touch-manipulation -ml-2"
            aria-label="Go back"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
        )}
        {title && (
          <h1 className="text-base font-semibold truncate flex-1">
            {title}
          </h1>
        )}
      </div>
    </header>
  );
}