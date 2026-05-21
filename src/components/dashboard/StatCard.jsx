import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

const gradientStyles = {
  blue: 'bg-gradient-to-br from-blue-500 to-blue-600',
  green: 'bg-gradient-to-br from-emerald-500 to-teal-600',
  orange: 'bg-gradient-to-br from-orange-400 to-orange-500',
  purple: 'bg-gradient-to-br from-purple-500 to-purple-600',
  red: 'bg-gradient-to-br from-red-500 to-rose-600',
  indigo: 'bg-gradient-to-br from-indigo-500 to-indigo-600',
};

const iconBackgrounds = {
  blue: 'bg-blue-500/20 text-blue-600',
  green: 'bg-emerald-500/20 text-emerald-600',
  orange: 'bg-orange-500/20 text-orange-600',
  purple: 'bg-purple-500/20 text-purple-600',
  red: 'bg-red-500/20 text-red-600',
  indigo: 'bg-indigo-500/20 text-indigo-600',
};

export default function StatCard({ label, value, icon: Icon, trend, trendUp, color = 'blue' }) {
  const gradient = gradientStyles[color] || gradientStyles.blue;
  const iconBg = iconBackgrounds[color] || iconBackgrounds.blue;
  
  return (
    <Card className="hover:shadow-lg transition-all duration-300 border-0 shadow-md overflow-hidden relative group">
      <div className={`absolute inset-0 ${gradient} opacity-5 group-hover:opacity-10 transition-opacity duration-300`} />
      <CardContent className="p-5 relative">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">{label}</p>
            <p className="text-2xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">{value}</p>
            {trend && (
              <p className={cn("text-xs mt-1 font-medium", trendUp ? "text-emerald-500" : "text-red-500")}>
                {trend}
              </p>
            )}
          </div>
          {Icon && (
            <div className={`w-12 h-12 rounded-2xl ${iconBg} flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform duration-300`}>
              <Icon className="w-6 h-6" />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}