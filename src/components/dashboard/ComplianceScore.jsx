import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Shield, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function ComplianceScore({ score, urgentItems, warningItems }) {
  const getColor = () => {
    if (score >= 90) return { bg: 'bg-emerald-500', text: 'text-emerald-500', label: 'Excellent' };
    if (score >= 70) return { bg: 'bg-amber-500', text: 'text-amber-500', label: 'Needs Attention' };
    return { bg: 'bg-red-500', text: 'text-red-500', label: 'At Risk' };
  };

  const color = getColor();
  const circumference = 2 * Math.PI * 54;
  const dashOffset = circumference - (score / 100) * circumference;

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-6">
        <div className="flex items-center gap-6">
          <div className="relative w-32 h-32 shrink-0">
            <svg className="w-32 h-32 -rotate-90" viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="54" fill="none" strokeWidth="8" className="stroke-muted" />
              <circle
                cx="60" cy="60" r="54" fill="none" strokeWidth="8"
                strokeLinecap="round"
                className={cn("transition-all duration-1000", color.bg.replace('bg-', 'stroke-'))}
                style={{ strokeDasharray: circumference, strokeDashoffset: dashOffset }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold">{score}%</span>
              <span className="text-[10px] text-muted-foreground font-medium">{color.label}</span>
            </div>
          </div>
          <div className="space-y-3 flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-primary" />
              <h3 className="font-semibold text-lg">Compliance Score</h3>
            </div>
            {urgentItems > 0 && (
              <div className="flex items-center gap-2 text-sm text-red-500">
                <XCircle className="w-4 h-4 shrink-0" />
                <span>{urgentItems} urgent action{urgentItems > 1 ? 's' : ''} required</span>
              </div>
            )}
            {warningItems > 0 && (
              <div className="flex items-center gap-2 text-sm text-amber-500">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{warningItems} item{warningItems > 1 ? 's' : ''} need attention</span>
              </div>
            )}
            {urgentItems === 0 && warningItems === 0 && (
              <div className="flex items-center gap-2 text-sm text-emerald-500">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>All compliance requirements met</span>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}