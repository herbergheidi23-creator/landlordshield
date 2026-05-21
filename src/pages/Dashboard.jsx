import React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Link } from 'react-router-dom';
import { Building2, Users, Wrench, AlertTriangle, Clock, DollarSign, FileText, MapPin, Mail, CheckCircle2, PenTool } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import ComplianceScore from '@/components/dashboard/ComplianceScore';
import CountdownCard from '@/components/dashboard/CountdownCard';
import StatCard from '@/components/dashboard/StatCard';
import PortfolioHealth from '@/components/dashboard/PortfolioHealth';
import PageHeader from '@/components/shared/PageHeader';
import { useNavigate } from 'react-router-dom';
import { useUserState } from '@/hooks/useUserState';
import PullToRefresh from '@/components/navigation/PullToRefresh';

function useEntityCount(entity) {
  return useQuery({
    queryKey: [entity],
    queryFn: () => base44.entities[entity].list(),
    initialData: [],
  });
}

export default function Dashboard() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { stateCode, laws, isSet } = useUserState();
  const { data: properties, isLoading: loadingProps } = useEntityCount('Property');
  const { data: tenants, isLoading: loadingTenants } = useEntityCount('Tenant');
  const { data: maintenance, isLoading: loadingMaint } = useEntityCount('MaintenanceRequest');
  const { data: deposits, isLoading: loadingDeposits } = useEntityCount('SecurityDeposit');
  const { data: notices, isLoading: loadingNotices } = useEntityCount('Notice');
  const { data: violations } = useEntityCount('LeaseViolation');
  const { data: entryNotices } = useEntityCount('EntryNotice');
  const { data: rentPayments } = useEntityCount('RentPayment');
  const { data: documents } = useEntityCount('Document');
  const { data: notificationLogs } = useQuery({
    queryKey: ['NotificationLog'],
    queryFn: () => base44.entities.NotificationLog.list(),
    initialData: [],
  });

  const isLoading = loadingProps || loadingTenants || loadingMaint || loadingDeposits || loadingNotices;

  // Automated payment monitoring stats
  const latePayments = rentPayments.filter(p => p.status === 'late');
  const noticesSent = notificationLogs.filter(n => n.notice_type === 'late_rent_notice' && n.status === 'sent');
  const pendingPayments = rentPayments.filter(p => p.status === 'pending');
  const paymentsOverdue = pendingPayments.filter(p => {
    const dueDate = new Date(p.due_date);
    const today = new Date();
    return dueDate < today && Math.floor((today - dueDate) / (1000 * 60 * 60 * 24)) > 10;
  });

  const activeTenants = tenants.filter(t => t.status === 'active');
  const openMaintenance = maintenance.filter(m => !['completed', 'resolved'].includes(m.status));
  const emergencyMaintenance = openMaintenance.filter(m => m.priority === 'high');
  const pendingDeposits = deposits.filter(d => d.status === 'pending');
  const unresolvedViolations = violations.filter(v => !v.resolved);

  // Calculate compliance score
  const calcScore = () => {
    let score = 100;
    // Overdue maintenance reduces score
    const overdueMaint = openMaintenance.filter(m => {
      if (!m.submitted_at) return false;
      const deadline = new Date(m.submitted_at).getTime() + (m.deadline_hours || 72) * 3600000;
      return Date.now() > deadline;
    });
    score -= overdueMaint.length * 15;
    // Pending deposits near deadline
    score -= pendingDeposits.length * 5;
    // Unresolved violations
    score -= unresolvedViolations.length * 3;
    return Math.max(0, Math.min(100, score));
  };

  // Active countdowns for maintenance
  const activeCountdowns = openMaintenance
    .filter(m => m.submitted_at && !['completed', 'resolved'].includes(m.status))
    .map(m => ({
      ...m,
      deadlineISO: new Date(new Date(m.submitted_at).getTime() + (m.deadline_hours || 72) * 3600000).toISOString(),
    }))
    .sort((a, b) => new Date(a.deadlineISO) - new Date(b.deadlineISO))
    .slice(0, 6);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28" />)}
        </div>
        <Skeleton className="h-48" />
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto">
      <PullToRefresh onRefresh={() => queryClient.invalidateQueries({ queryKey: ['Property', 'Tenant', 'MaintenanceRequest', 'SecurityDeposit', 'Notice'] })}>
        <div className="space-y-6 pb-8">
        <PageHeader
        title="Dashboard"
        description="Your property management overview"
      >
        <Badge variant="outline" className="flex items-center gap-1.5 cursor-pointer hover:bg-muted transition-colors text-xs" onClick={() => navigate('/settings')}>
          <MapPin className="w-3 h-3" />
          {isSet ? `${laws.name} laws active` : 'Set your state →'}
        </Badge>
      </PageHeader>

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Properties" value={properties.length} icon={Building2} color="blue" />
        <StatCard label="Active Tenants" value={activeTenants.length} icon={Users} color="green" />
        <StatCard
          label="Open Repairs"
          value={openMaintenance.length}
          icon={Wrench}
          trend={emergencyMaintenance.length > 0 ? `${emergencyMaintenance.length} emergency` : undefined}
          trendUp={false}
          color="orange"
        />
        <StatCard
          label="Pending Deposits"
          value={pendingDeposits.length}
          icon={DollarSign}
          color="purple"
        />
      </div>

      {/* Portfolio Health Summary */}
      <div className="relative">
        <PortfolioHealth properties={properties} tenants={tenants} />
      </div>

      {/* Compliance Score + Countdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="relative">
          <ComplianceScore
            score={calcScore()}
            urgentItems={emergencyMaintenance.length}
            warningItems={pendingDeposits.length + unresolvedViolations.length}
          />
        </div>
        <div className="lg:col-span-2">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Clock className="w-4 h-4 text-accent" />
                Active Compliance Timers
              </CardTitle>
            </CardHeader>
            <CardContent>
              {activeCountdowns.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">
                  No active compliance deadlines — you're on track.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activeCountdowns.map(m => (
                    <Link key={m.id} to="/maintenance">
                      <CountdownCard
                      title={m.title}
                      deadlineISO={m.deadlineISO}
                      icon={m.priority === 'high' ? AlertTriangle : Wrench}
                      type={m.priority === 'high' ? '24hr Emergency' : '72hr Standard'}
                      subtitle={`Submitted ${new Date(m.submitted_at).toLocaleDateString()}`}
                      />
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Automated Late Rent Notices */}
      <Card className="border-2 border-emerald-200 bg-gradient-to-br from-emerald-50 to-white shadow-lg">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2 text-emerald-900">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Automated Late Rent Notices
          </CardTitle>
          <p className="text-xs text-emerald-700">Daily monitoring at 3:00 PM · PDF notices with email delivery</p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 bg-white rounded-lg border border-emerald-100">
              <div className="flex items-center gap-2 mb-1">
                <AlertTriangle className="w-4 h-4 text-red-600" />
                <p className="text-xs font-medium text-emerald-800">Late Payments</p>
              </div>
              <p className="text-2xl font-bold text-red-600">{latePayments.length}</p>
              <p className="text-[10px] text-emerald-600 mt-1">{paymentsOverdue.length} ready for notice</p>
            </div>
            <div className="p-3 bg-white rounded-lg border border-emerald-100">
              <div className="flex items-center gap-2 mb-1">
                <Mail className="w-4 h-4 text-emerald-600" />
                <p className="text-xs font-medium text-emerald-800">Notices Sent</p>
              </div>
              <p className="text-2xl font-bold text-emerald-600">{noticesSent.length}</p>
              <p className="text-[10px] text-emerald-600 mt-1">with PDF attachment</p>
            </div>
            <div className="p-3 bg-white rounded-lg border border-emerald-100">
              <div className="flex items-center gap-2 mb-1">
                <Clock className="w-4 h-4 text-amber-600" />
                <p className="text-xs font-medium text-emerald-800">Next Run</p>
              </div>
              <p className="text-lg font-bold text-amber-600">Today 3PM</p>
              <p className="text-[10px] text-emerald-600 mt-1">America/Denver</p>
            </div>
          </div>
          <div className="mt-3 p-2.5 bg-emerald-100 rounded-lg border border-emerald-200">
            <p className="text-xs text-emerald-800">
              <strong>How it works:</strong> Every day at 3 PM, the system checks for rent payments that are 10+ days late. 
              Tenants automatically receive an email with an official Late Rent Notice PDF attached.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Link to="/documents">
          <Card className="hover:shadow-lg transition-all duration-300 cursor-pointer group border-0 shadow-md bg-gradient-to-br from-emerald-50 to-white">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 flex items-center justify-center shadow-md group-hover:scale-110 transition-transform duration-300">
                <PenTool className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-base text-slate-900">Documents</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  <span className="font-medium text-emerald-600">{documents.filter(d => d.status === 'signed').length}</span> signed · <span className="font-medium text-amber-600">{documents.filter(d => d.status === 'pending_signature').length}</span> pending
                </p>
              </div>
            </CardContent>
          </Card>
        </Link>
        <Link to="/notices">
          <Card className="hover:shadow-lg transition-all duration-300 cursor-pointer group border-0 shadow-md bg-gradient-to-br from-slate-50 to-white">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-md group-hover:scale-110 transition-transform duration-300">
                <FileText className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-base text-slate-900">Notices</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  <span className="font-medium text-blue-600">{notices.filter(n => n.status === 'served').length}</span> served · <span className="font-medium text-slate-600">{notices.filter(n => n.status === 'draft').length}</span> drafts
                </p>
              </div>
            </CardContent>
          </Card>
        </Link>
        <Link to="/violations">
          <Card className="hover:shadow-lg transition-all duration-300 cursor-pointer group border-0 shadow-md bg-gradient-to-br from-rose-50 to-white">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-red-500 to-rose-600 flex items-center justify-center shadow-md group-hover:scale-110 transition-transform duration-300">
                <AlertTriangle className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-base text-slate-900">Lease Violations</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  <span className="font-medium text-red-600">{unresolvedViolations.length}</span> unresolved
                </p>
              </div>
            </CardContent>
          </Card>
        </Link>
        <Link to="/entry-notices">
          <Card className="hover:shadow-lg transition-all duration-300 cursor-pointer group border-0 shadow-md bg-gradient-to-br from-amber-50 to-white">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-md group-hover:scale-110 transition-transform duration-300">
                <Clock className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-base text-slate-900">Entry Notices</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  <span className="font-medium text-amber-600">{entryNotices.filter(e => e.status === 'scheduled').length}</span> upcoming
                </p>
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>
        </div>
      </PullToRefresh>
    </div>
  );
}