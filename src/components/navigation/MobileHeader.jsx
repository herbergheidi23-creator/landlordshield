import React from 'react';
import { ArrowLeft, Settings, Menu } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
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
        "safe-area-top px-4 h-14 flex items-center gap-3"
      )}
      style={{ 
        paddingTop: 'env(safe-area-inset-top)',
        minHeight: 'calc(14px + env(safe-area-inset-top))',
        userSelect: 'none',
        WebkitUserSelect: 'none'
      }}
    >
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
      {!showBack && (
        <Button
          variant="ghost"
          size="icon"
          onClick={onMenuClick || (() => navigate('/settings'))}
          className="shrink-0 touch-manipulation"
          aria-label="Settings"
        >
          {showMenu ? <Menu className="w-5 h-5" /> : <Settings className="w-5 h-5" />}
        </Button>
      )}
    </header>
  );
}