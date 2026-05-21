import React, { useState, useCallback, useRef } from 'react';
import { cn } from '@/lib/utils';

export default function PullToRefresh({ onRefresh, children, className }) {
  const [pulling, setPulling] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [startY, setStartY] = useState(0);
  const [currentY, setCurrentY] = useState(0);
  const containerRef = useRef(null);

  const handleTouchStart = useCallback((e) => {
    if (containerRef.current?.scrollTop === 0) {
      setStartY(e.touches[0].clientY);
      setPulling(true);
    }
  }, []);

  const handleTouchMove = useCallback((e) => {
    if (!pulling) return;
    const y = e.touches[0].clientY;
    const delta = y - startY;
    if (delta > 0) {
      setCurrentY(delta);
      e.preventDefault();
    }
  }, [pulling, startY]);

  const handleTouchEnd = useCallback(async () => {
    if (!pulling) return;
    setPulling(false);
    
    if (currentY > 80) {
      setRefreshing(true);
      try {
        await onRefresh();
      } finally {
        setRefreshing(false);
      }
    }
    setCurrentY(0);
  }, [pulling, currentY, onRefresh]);

  const pullDistance = Math.min(currentY, 120);
  const opacity = Math.min(pullDistance / 100, 1);

  return (
    <div
      ref={containerRef}
      className={cn("relative overflow-y-auto h-full overscroll-none", className)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      style={{ 
        userSelect: 'none', 
        WebkitUserSelect: 'none',
        overscrollBehavior: 'none'
      }}
    >
      {/* Pull indicator */}
      <div 
        className={cn(
          "absolute top-0 left-0 right-0 flex items-center justify-center pointer-events-none transition-opacity",
          pulling ? "opacity-100" : "opacity-0"
        )}
        style={{ 
          transform: `translateY(${-pullDistance - 20}px)`,
          height: `${pullDistance}px`
        }}
      >
        <div 
          className="flex items-center gap-2 text-muted-foreground text-sm"
          style={{ opacity }}
        >
          {refreshing ? (
            <>
              <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              <span>Refreshing...</span>
            </>
          ) : (
            <>
              <span>{pullDistance > 80 ? 'Release to refresh' : 'Pull to refresh'}</span>
              <div 
                className="w-4 h-4 border-2 border-muted-foreground border-t-transparent rounded-full"
                style={{ transform: `rotate(${pullDistance * 3}deg)` }}
              />
            </>
          )}
        </div>
      </div>
      
      {/* Content */}
      <div 
        className={cn("transition-transform duration-200", refreshing && "animate-pulse")}
        style={{ 
          transform: `translateY(${pullDistance}px)`,
          minHeight: '100%'
        }}
      >
        {children}
      </div>
    </div>
  );
}