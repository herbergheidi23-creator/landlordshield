import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export default function CountdownCard({ title, deadlineISO, icon: Icon, type, subtitle, onClick }) {
  const [timeLeft, setTimeLeft] = useState({ hours: 0, minutes: 0, seconds: 0, expired: false });

  useEffect(() => {
    if (!deadlineISO) return;

    const tick = () => {
      const diff = new Date(deadlineISO).getTime() - Date.now();
      if (diff <= 0) {
        setTimeLeft({ hours: 0, minutes: 0, seconds: 0, expired: true });
        return;
      }
      setTimeLeft({
        hours: Math.floor(diff / 3600000),
        minutes: Math.floor((diff % 3600000) / 60000),
        seconds: Math.floor((diff % 60000) / 1000),
        expired: false,
      });
    };

    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [deadlineISO]);

  const urgency = timeLeft.expired
    ? 'expired'
    : timeLeft.hours < 4
    ? 'critical'
    : timeLeft.hours < 12
    ? 'warning'
    : 'normal';

  const urgencyStyles = {
    expired: 'border-red-500/30 bg-red-50',
    critical: 'border-red-400/30 bg-red-50/50',
    warning: 'border-amber-400/30 bg-amber-50/50',
    normal: 'border-border',
  };

  const timerColor = {
    expired: 'text-red-600',
    critical: 'text-red-500',
    warning: 'text-amber-600',
    normal: 'text-foreground',
  };

  return (
    <Card
      className={cn("cursor-pointer transition-all hover:shadow-md", urgencyStyles[urgency])}
      onClick={onClick}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2">
            {Icon && <Icon className={cn("w-4 h-4", urgency === 'expired' ? 'text-red-500' : 'text-muted-foreground')} />}
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{type}</span>
          </div>
          {timeLeft.expired ? (
            <span className="text-xs font-semibold text-red-600 bg-red-100 px-2 py-0.5 rounded-full">OVERDUE</span>
          ) : (
            <div className={cn("font-mono text-sm font-bold tabular-nums", timerColor[urgency])}>
              {String(timeLeft.hours).padStart(2, '0')}:{String(timeLeft.minutes).padStart(2, '0')}:{String(timeLeft.seconds).padStart(2, '0')}
            </div>
          )}
        </div>
        <h4 className="font-semibold text-sm mb-1 line-clamp-1">{title}</h4>
        {subtitle && <p className="text-xs text-muted-foreground line-clamp-1">{subtitle}</p>}
      </CardContent>
    </Card>
  );
}