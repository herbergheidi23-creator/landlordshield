import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BookOpen, Home, User, Calendar, DollarSign } from 'lucide-react';

const VARIABLE_CATEGORIES = {
  tenant: {
    title: 'Tenant Information',
    icon: User,
    color: 'bg-blue-100 text-blue-700',
    variables: [
      { name: 'tenant_name', description: 'Full name (first + last)' },
      { name: 'tenant_first_name', description: 'First name only' },
      { name: 'tenant_last_name', description: 'Last name only' },
      { name: 'tenant_email', description: 'Email address' },
      { name: 'tenant_phone', description: 'Phone number' },
    ],
  },
  property: {
    title: 'Property Information',
    icon: Home,
    color: 'bg-green-100 text-green-700',
    variables: [
      { name: 'property_name', description: 'Property name/identifier' },
      { name: 'property_address', description: 'Street address' },
      { name: 'property_city', description: 'City' },
      { name: 'property_state', description: 'State' },
      { name: 'property_zip', description: 'ZIP code' },
      { name: 'property_full_address', description: 'Complete formatted address' },
      { name: 'unit_number', description: 'Unit number' },
      { name: 'unit_count', description: 'Number of units' },
      { name: 'property_type', description: 'Type (single_family, multi_family, etc.)' },
    ],
  },
  lease: {
    title: 'Lease Terms',
    icon: Calendar,
    color: 'bg-purple-100 text-purple-700',
    variables: [
      { name: 'lease_start', description: 'Lease start date (formatted)' },
      { name: 'lease_end', description: 'Lease end date (formatted)' },
      { name: 'rent_amount', description: 'Monthly rent (formatted with $)' },
      { name: 'security_deposit', description: 'Security deposit (formatted with $)' },
    ],
  },
  landlord: {
    title: 'Landlord Information',
    icon: User,
    color: 'bg-amber-100 text-amber-700',
    variables: [
      { name: 'landlord_name', description: 'Current user full name' },
      { name: 'landlord_email', description: 'Current user email' },
    ],
  },
  system: {
    title: 'System Variables',
    icon: BookOpen,
    color: 'bg-gray-100 text-gray-700',
    variables: [
      { name: 'today_date', description: 'Current date (formatted)' },
      { name: 'current_date', description: 'Current date (formatted)' },
      { name: 'generated_date', description: 'ISO timestamp' },
    ],
  },
};

export default function VariableReference() {
  return (
    <div className="space-y-4">
      <div className="mb-6">
        <h3 className="text-lg font-semibold mb-2">Available Auto-Fill Variables</h3>
        <p className="text-sm text-muted-foreground">
          When you select a tenant, all these fields are automatically populated from your property and tenant records.
          You can also override any values manually or add custom variables.
        </p>
      </div>

      {Object.entries(VARIABLE_CATEGORIES).map(([key, category]) => {
        const Icon = category.icon;
        return (
          <Card key={key}>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Icon className="w-4 h-4" />
                <CardTitle className="text-base">{category.title}</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {category.variables.map(v => (
                  <div key={v.name} className="flex items-start gap-2">
                    <Badge className={`${category.color} font-mono text-[10px] shrink-0`}>
                      {`{{${v.name}}}`}
                    </Badge>
                    <span className="text-xs text-muted-foreground">{v.description}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}