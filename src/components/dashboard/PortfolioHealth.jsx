import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { DollarSign, Home, Calendar, TrendingUp, TrendingDown } from 'lucide-react';
import { format } from 'date-fns';

export default function PortfolioHealth({ properties, tenants }) {
  // Calculate occupancy
  const rentedUnits = properties.filter(p => p.occupancy_status === 'rented');
  const vacantUnits = properties.filter(p => p.occupancy_status === 'vacant');
  const occupancyRate = properties.length > 0 
    ? Math.round((rentedUnits.length / properties.length) * 100) 
    : 0;

  // Calculate total monthly rental income from active tenants
  const totalMonthlyIncome = tenants
    .filter(t => t.status === 'active')
    .reduce((sum, t) => sum + (t.rent_amount || 0), 0);

  // Find upcoming lease expirations (within 90 days)
  const today = new Date();
  const ninetyDaysFromNow = new Date(today);
  ninetyDaysFromNow.setDate(today.getDate() + 90);

  const expiringLeases = tenants
    .filter(t => t.status === 'active' && t.lease_end)
    .filter(t => {
      const leaseEnd = new Date(t.lease_end);
      return leaseEnd <= ninetyDaysFromNow && leaseEnd >= today;
    })
    .sort((a, b) => new Date(a.lease_end) - new Date(b.lease_end))
    .slice(0, 5);

  const StatBox = ({ icon: Icon, label, value, subtext, trend }) => (
    <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/30">
      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
        <Icon className="w-5 h-5 text-primary" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-xs text-muted-foreground mb-0.5">{label}</div>
        <div className="text-lg font-semibold leading-tight">{value}</div>
        {subtext && <div className="text-xs text-muted-foreground mt-1">{subtext}</div>}
        {trend && (
          <div className={`flex items-center gap-1 text-xs mt-1 ${trend === 'up' ? 'text-green-600' : 'text-red-600'}`}>
            {trend === 'up' ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            <span className="font-medium">{trend === 'up' ? 'Good' : 'Attention needed'}</span>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Portfolio Health Summary</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Key Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <StatBox
            icon={DollarSign}
            label="Monthly Rental Income"
            value={`$${totalMonthlyIncome.toLocaleString()}`}
            subtext="From active leases"
            trend="up"
          />
          <StatBox
            icon={Home}
            label="Occupancy Rate"
            value={`${occupancyRate}%`}
            subtext={`${rentedUnits.length} rented · ${vacantUnits.length} vacant`}
            trend={occupancyRate >= 90 ? 'up' : vacantUnits.length > 0 ? undefined : 'up'}
          />
          <StatBox
            icon={Calendar}
            label="Leases Expiring Soon"
            value={expiringLeases.length}
            subtext="Within 90 days"
            trend={expiringLeases.length > 0 ? undefined : 'up'}
          />
          <StatBox
            icon={TrendingUp}
            label="Total Units"
            value={properties.length}
            subtext={`${properties.filter(p => p.property_type === 'multi_family' || p.property_type === 'apartment').length} multi-unit properties`}
          />
        </div>

        {/* Lease Expirations List */}
        {expiringLeases.length > 0 && (
          <div className="border-t pt-4">
            <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-accent" />
              Upcoming Lease Expirations
            </h4>
            <div className="space-y-2">
              {expiringLeases.map(tenant => {
                const leaseEnd = new Date(tenant.lease_end);
                const daysUntil = Math.ceil((leaseEnd - today) / (1000 * 60 * 60 * 24));
                const urgency = daysUntil <= 30 ? 'destructive' : daysUntil <= 60 ? 'warning' : 'secondary';
                
                return (
                  <div key={tenant.id} className="flex items-center justify-between p-2.5 rounded-lg border bg-card hover:bg-muted/30 transition-colors">
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm truncate">
                        {tenant.first_name} {tenant.last_name}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {tenant.unit_number ? `Unit ${tenant.unit_number}` : 'Property'} · ${format(leaseEnd, 'MMM d, yyyy')}
                      </div>
                    </div>
                    <Badge variant={urgency} className="flex-shrink-0">
                      {daysUntil} days left
                    </Badge>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Vacant Units Alert */}
        {vacantUnits.length > 0 && (
          <div className="border-t pt-4">
            <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
              <Home className="w-4 h-4 text-orange-500" />
              Vacant Units
            </h4>
            <div className="space-y-2">
              {vacantUnits.slice(0, 3).map(property => (
                <div key={property.id} className="flex items-center justify-between p-2.5 rounded-lg border bg-card">
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm truncate">{property.name}</div>
                    <div className="text-xs text-muted-foreground">{property.address}</div>
                  </div>
                  <Badge variant="secondary" className="flex-shrink-0">
                    Vacant
                  </Badge>
                </div>
              ))}
              {vacantUnits.length > 3 && (
                <div className="text-xs text-muted-foreground text-center pt-2">
                  +{vacantUnits.length - 3} more vacant units
                </div>
              )}
            </div>
          </div>
        )}

        {/* Empty State */}
        {properties.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <Home className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm">No properties added yet</p>
            <p className="text-xs mt-1">Add your first property to see portfolio metrics</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}