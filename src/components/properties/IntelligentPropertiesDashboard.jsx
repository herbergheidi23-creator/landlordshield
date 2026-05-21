import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { base44 } from '@/api/base44Client';
import { 
  DollarSign, 
  Home, 
  Calendar, 
  Wrench, 
  AlertCircle, 
  CheckCircle2, 
  Clock,
  TrendingUp,
  Mail,
  Bell
} from 'lucide-react';
import { format, differenceInDays } from 'date-fns';

export default function IntelligentPropertiesDashboard({ properties, tenants, maintenanceRequests, rentPayments }) {
  const today = new Date();

  // Handle actions
  const handleSendPaymentReminder = async (payment) => {
    try {
      await base44.functions.invoke('sendPaymentReminder', { 
        payment_id: payment.id 
      });
    } catch (error) {
      console.error('Failed to send reminder:', error);
    }
  };

  const handleSendLeaseReminder = async (tenant, daysUntil, property) => {
    const subject = `Lease Expiration Notice - ${property.name}`;
    const body = `Dear ${tenant.first_name} ${tenant.last_name},\n\nYour lease for ${property.address} will expire in ${daysUntil} days on ${new Date(tenant.lease_end).toLocaleDateString()}.\n\nPlease contact us to discuss renewal options.\n\nThank you,\nProperty Management`;
    
    try {
      await base44.integrations.Core.SendEmail({
        to: tenant.email,
        subject,
        body
      });
    } catch (error) {
      console.error('Failed to send lease reminder:', error);
    }
  };

  // Calculate metrics for each property
  const propertyMetrics = useMemo(() => {
    return properties.map(property => {
      // Find active tenants for this property
      const propertyTenants = tenants.filter(t => 
        t.property_id === property.id && t.status === 'active'
      );

      // Calculate occupancy rate
      const totalUnits = property.unit_count || 1;
      const occupiedUnits = propertyTenants.length;
      const occupancyRate = Math.round((occupiedUnits / totalUnits) * 100);

      // Calculate total monthly rent
      const monthlyRent = propertyTenants.reduce((sum, t) => sum + (t.rent_amount || 0), 0);

      // Check lease expiration
      const upcomingExpirations = propertyTenants
        .filter(t => t.lease_end)
        .map(t => {
          const leaseEnd = new Date(t.lease_end);
          const daysUntil = differenceInDays(leaseEnd, today);
          return { tenant: t, daysUntil, leaseEnd };
        })
        .filter(item => item.daysUntil <= 90 && item.daysUntil >= 0)
        .sort((a, b) => a.daysUntil - b.daysUntil);

      // Find pending maintenance requests
      const pendingMaintenance = maintenanceRequests.filter(
        req => req.property_id === property.id && 
        (req.status === 'pending' || req.status === 'in_progress')
      );

      // Check rent payment status
      const currentMonthPayments = rentPayments.filter(p => 
        p.property_id === property.id &&
        new Date(p.due_date).getMonth() === today.getMonth() &&
        new Date(p.due_date).getFullYear() === today.getFullYear()
      );

      const unpaidRent = currentMonthPayments.filter(p => 
        p.status === 'pending' || p.status === 'late' || p.status === 'unpaid'
      );

      const totalUnpaid = unpaidRent.reduce((sum, p) => sum + (p.amount_due - (p.amount_paid || 0)), 0);

      return {
        property,
        occupancyRate,
        occupiedUnits,
        totalUnits,
        monthlyRent,
        upcomingExpirations,
        pendingMaintenance,
        unpaidRent,
        totalUnpaid,
      };
    });
  }, [properties, tenants, maintenanceRequests, rentPayments]);

  // Aggregate metrics
  const totalMonthlyRent = propertyMetrics.reduce((sum, p) => sum + p.monthlyRent, 0);
  const avgOccupancyRate = propertyMetrics.length > 0
    ? Math.round(propertyMetrics.reduce((sum, p) => sum + p.occupancyRate, 0) / propertyMetrics.length)
    : 0;
  const totalPendingMaintenance = propertyMetrics.reduce((sum, p) => sum + p.pendingMaintenance.length, 0);
  const totalUnpaidRent = propertyMetrics.reduce((sum, p) => sum + p.totalUnpaid, 0);
  const propertiesWithExpirations = propertyMetrics.filter(p => p.upcomingExpirations.length > 0).length;

  // Stat Box Component
  const StatBox = ({ icon: Icon, label, value, subtext, color = 'primary' }) => {
    const colorClasses = {
      primary: 'bg-blue-100 text-blue-600',
      emerald: 'bg-emerald-100 text-emerald-600',
      blue: 'bg-blue-100 text-blue-600',
      amber: 'bg-amber-100 text-amber-600',
      purple: 'bg-purple-100 text-purple-600',
    };
    const colorClass = colorClasses[color] || colorClasses.primary;
    
    return (
      <div className="flex items-start gap-3 p-4 rounded-xl bg-gradient-to-br from-white to-muted/20 border border-border/50 shadow-sm">
        <div className={`w-11 h-11 rounded-lg ${colorClass.split(' ')[0]} flex items-center justify-center flex-shrink-0`}>
          <Icon className={`w-5 h-5 ${colorClass.split(' ')[1]}`} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-xs text-muted-foreground mb-0.5">{label}</div>
          <div className="text-xl font-bold leading-tight">{value}</div>
          {subtext && <div className="text-xs text-muted-foreground mt-1 truncate">{subtext}</div>}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Aggregate Metrics */}
      <Card className="border-border/50 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-accent" />
            Portfolio Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatBox
              icon={DollarSign}
              label="Total Monthly Rent"
              value={`$${totalMonthlyRent.toLocaleString()}`}
              subtext="From all active leases"
              color="emerald"
            />
            <StatBox
              icon={Home}
              label="Average Occupancy"
              value={`${avgOccupancyRate}%`}
              subtext={`${propertyMetrics.reduce((sum, p) => sum + p.occupiedUnits, 0)} total occupied units`}
              color="blue"
            />
            <StatBox
              icon={Wrench}
              label="Pending Maintenance"
              value={totalPendingMaintenance}
              subtext="Across all properties"
              color="amber"
            />
            <StatBox
              icon={Calendar}
              label="Lease Expirations"
              value={propertiesWithExpirations}
              subtext="Properties with leases ending in 90 days"
              color="purple"
            />
          </div>
        </CardContent>
      </Card>

      {/* Property-by-Property Metrics */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
          Property Performance
        </h3>
        
        {propertyMetrics.map(({ property, occupancyRate, occupiedUnits, totalUnits, monthlyRent, 
                               upcomingExpirations, pendingMaintenance, unpaidRent, totalUnpaid }) => (
          <Card key={property.id} className="border-border/50 shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-5">
              {/* Property Header */}
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h4 className="font-semibold text-base">{property.name}</h4>
                  <p className="text-xs text-muted-foreground">{property.address}, {property.city}</p>
                </div>
                <Badge variant={occupancyRate === 100 ? 'default' : occupancyRate >= 75 ? 'secondary' : 'destructive'}>
                  {occupancyRate}% Occupied
                </Badge>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                <div className="p-3 rounded-lg bg-muted/30">
                  <div className="text-xs text-muted-foreground mb-1">Monthly Rent</div>
                  <div className="text-lg font-bold text-emerald-600">${monthlyRent.toLocaleString()}</div>
                  <div className="text-xs text-muted-foreground">{occupiedUnits}/{totalUnits} units</div>
                </div>
                
                <div className="p-3 rounded-lg bg-muted/30">
                  <div className="text-xs text-muted-foreground mb-1">Occupancy</div>
                  <div className={`text-lg font-bold ${occupancyRate === 100 ? 'text-emerald-600' : occupancyRate >= 75 ? 'text-amber-600' : 'text-red-600'}`}>
                    {occupancyRate}%
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {totalUnits - occupiedUnits} vacant
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-muted/30">
                  <div className="text-xs text-muted-foreground mb-1">Maintenance</div>
                  <div className={`text-lg font-bold ${pendingMaintenance.length > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                    {pendingMaintenance.length} pending
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {pendingMaintenance.filter(m => m.status === 'pending').length} unresolved
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-muted/30">
                  <div className="text-xs text-muted-foreground mb-1">Unpaid Rent</div>
                  <div className={`text-lg font-bold ${totalUnpaid > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                    ${totalUnpaid.toLocaleString()}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {unpaidRent.length} payment(s)
                  </div>
                </div>
              </div>

              {/* Alerts Section */}
              {(upcomingExpirations.length > 0 || pendingMaintenance.length > 0 || unpaidRent.length > 0) && (
                <div className="border-t pt-3 space-y-3">
                  {/* Lease Expirations */}
                  {upcomingExpirations.length > 0 && (
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <h5 className="text-xs font-semibold text-purple-600 flex items-center gap-1.5">
                          <Calendar className="w-3 h-3" />
                          Lease Expirations ({upcomingExpirations.length})
                        </h5>
                      </div>
                      <div className="space-y-1.5">
                        {upcomingExpirations.slice(0, 3).map(({ tenant, daysUntil, leaseEnd }) => (
                          <div key={tenant.id} className="flex items-center justify-between p-2 rounded-lg bg-purple-50 border border-purple-100">
                            <div className="flex-1 min-w-0">
                              <div className="text-xs font-medium truncate">
                                {tenant.first_name} {tenant.last_name}
                              </div>
                              <div className="text-xs text-purple-600/70">
                                {format(leaseEnd, 'MMM d, yyyy')} · {daysUntil} days left
                              </div>
                            </div>
                            <div className="flex items-center gap-1">
                              <Badge 
                                variant={daysUntil <= 30 ? 'destructive' : daysUntil <= 60 ? 'warning' : 'secondary'}
                                className="text-xs"
                              >
                                {daysUntil}d
                              </Badge>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6 text-purple-600 hover:bg-purple-100"
                                onClick={() => handleSendLeaseReminder(tenant, daysUntil, property)}
                              >
                                <Bell className="w-3 h-3" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Pending Maintenance */}
                  {pendingMaintenance.length > 0 && (
                    <div>
                      <div className="flex items-center gap-1.5 mb-2">
                        <Wrench className="w-3 h-3 text-amber-600" />
                        <h5 className="text-xs font-semibold text-amber-600">
                          Pending Maintenance ({pendingMaintenance.length})
                        </h5>
                      </div>
                      <div className="space-y-1.5">
                        {pendingMaintenance.slice(0, 3).map(req => (
                          <div key={req.id} className="flex items-center justify-between p-2 rounded-lg bg-amber-50 border border-amber-100">
                            <div className="flex-1 min-w-0">
                              <div className="text-xs font-medium truncate">{req.title}</div>
                              <div className="text-xs text-amber-600/70 capitalize">{req.status.replace('_', ' ')}</div>
                            </div>
                            <Badge 
                              variant={req.priority === 'high' ? 'destructive' : req.priority === 'medium' ? 'warning' : 'secondary'}
                              className="text-xs"
                            >
                              {req.priority}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Unpaid Rent */}
                  {unpaidRent.length > 0 && (
                    <div>
                      <div className="flex items-center gap-1.5 mb-2">
                        <AlertCircle className="w-3 h-3 text-red-600" />
                        <h5 className="text-xs font-semibold text-red-600">
                          Unpaid Rent (${totalUnpaid.toLocaleString()})
                        </h5>
                      </div>
                      <div className="space-y-1.5">
                        {unpaidRent.slice(0, 3).map(payment => (
                          <div key={payment.id} className="flex items-center justify-between p-2 rounded-lg bg-red-50 border border-red-100">
                            <div className="flex-1 min-w-0">
                              <div className="text-xs font-medium">
                                ${(payment.amount_due - (payment.amount_paid || 0)).toLocaleString()}
                              </div>
                              <div className="text-xs text-red-600/70">
                                Due: {format(new Date(payment.due_date), 'MMM d')} · {payment.days_late || 0} days late
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6 text-red-600 hover:bg-red-100"
                              onClick={() => handleSendPaymentReminder(payment)}
                            >
                              <Mail className="w-3 h-3" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Empty State - All Good */}
              {upcomingExpirations.length === 0 && pendingMaintenance.length === 0 && unpaidRent.length === 0 && (
                <div className="flex items-center gap-2 text-xs text-emerald-600 bg-emerald-50 p-2 rounded-lg border border-emerald-100">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>All systems normal - no action required</span>
                </div>
              )}
            </CardContent>
          </Card>
        ))}

        {properties.length === 0 && (
          <Card>
            <CardContent className="py-16 text-center">
              <Home className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
              <h3 className="font-semibold mb-1">No properties yet</h3>
              <p className="text-sm text-muted-foreground">Add your first property to see intelligent metrics</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}