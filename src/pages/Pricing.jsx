import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Check, Zap, Building2, Star } from 'lucide-react';
import { cn } from '@/lib/utils';

const PLANS = [
  {
    id: 'starter',
    name: 'Starter',
    price: 19,
    icon: Building2,
    description: 'Perfect for small landlords',
    features: [
      'Up to 5 properties',
      'Tenant portal',
      'Maintenance tracking',
      'Basic inspections',
      'Entry notices',
      '10-day free trial',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 49,
    icon: Zap,
    popular: true,
    description: 'For growing property portfolios',
    features: [
      'Up to 25 properties',
      'Everything in Starter',
      'Legal notice generation',
      'Rent strike tracking',
      'Security deposit manager',
      'Lease violation tracking',
      'AI-powered documents',
      'Vendor management',
      '10-day free trial',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: 99,
    icon: Star,
    description: 'Unlimited scale & support',
    features: [
      'Unlimited properties',
      'Everything in Pro',
      'Priority support',
      'Custom lease templates',
      'Bulk tenant notifications',
      'Advanced analytics',
      'Dedicated account manager',
      '10-day free trial',
    ],
  },
];

export default function Pricing() {
  const [loading, setLoading] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    base44.functions.invoke('getSubscriptionStatus', {}).then((res) => {
      setSubscription(res.data?.subscription || null);
    }).catch(() => {}).finally(() => setChecking(false));
  }, []);

  const handleSubscribe = async (planId) => {
    setLoading(planId);
    try {
      const res = await base44.functions.invoke('create-checkout', { plan: planId });
      if (res.data?.error) {
        alert('Error: ' + res.data.error);
      } else if (res.data?.redirectUrl) {
        window.location.href = res.data.redirectUrl;
      }
    } catch (err) {
      console.error(err);
      alert('Failed to start checkout. Please try again or contact support.');
    } finally {
      setLoading(null);
    }
  };

  const handleCancel = async () => {
    if (!confirm('Cancel your subscription? You keep access until the end of the billing cycle.')) return;
    try {
      await base44.functions.invoke('cancelSubscription', {});
      alert('Subscription canceled. Access continues until end of billing period.');
      const res = await base44.functions.invoke('getSubscriptionStatus', {});
      setSubscription(res.data?.subscription || null);
    } catch (err) {
      console.error(err);
    }
  };

  if (checking) {
    return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-slate-200 border-t-primary rounded-full animate-spin" /></div>;
  }

  const activeSub = subscription && (subscription.status === 'active' || subscription.status === 'pending');

  return (
    <div className="max-w-5xl mx-auto py-8">
      <div className="text-center mb-10">
        <h1 className="text-3xl font-bold mb-2">Choose Your Plan</h1>
        <p className="text-muted-foreground">Start with a 10-day free trial. No charge during trial. Cancel anytime.</p>
        {activeSub && (
          <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-green-50 border border-green-200 text-green-700 text-sm">
            <Check className="w-4 h-4" />
            You're on the <strong className="capitalize">{subscription.plan}</strong> plan
            {subscription.status === 'pending' && ' (confirming payment…)'}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {PLANS.map((plan) => {
          const isCurrentPlan = activeSub && subscription.plan === plan.id;
          const Icon = plan.icon;
          return (
            <div
              key={plan.id}
              className={cn(
                "relative rounded-2xl border p-6 flex flex-col gap-5 bg-card shadow-sm transition-shadow hover:shadow-md",
                plan.popular && "border-primary shadow-md ring-1 ring-primary/20"
              )}
            >
              {plan.popular && (
                <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground px-3">
                  Most Popular
                </Badge>
              )}
              <div>
                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center mb-3", plan.popular ? "bg-primary text-primary-foreground" : "bg-muted")}>
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="text-xl font-bold">{plan.name}</h2>
                <p className="text-sm text-muted-foreground mt-1">{plan.description}</p>
              </div>

              <div className="flex items-baseline gap-1">
                <span className="text-4xl font-extrabold">${plan.price}</span>
                <span className="text-muted-foreground text-sm">/month</span>
              </div>

              <ul className="space-y-2 flex-1">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-sm">
                    <Check className="w-4 h-4 text-green-500 shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>

              {isCurrentPlan ? (
                <div className="space-y-2">
                  <div className="w-full py-2 text-center rounded-lg bg-green-50 text-green-700 text-sm font-medium border border-green-200">
                    Current Plan
                  </div>
                  {subscription.status === 'active' && (
                    <Button variant="ghost" size="sm" className="w-full text-muted-foreground hover:text-destructive" onClick={handleCancel}>
                      Cancel Subscription
                    </Button>
                  )}
                </div>
              ) : (
                <Button
                  onClick={() => handleSubscribe(plan.id)}
                  disabled={!!loading || (activeSub && subscription.status !== 'canceled' && subscription.status !== 'ended')}
                  variant={plan.popular ? 'default' : 'outline'}
                  className="w-full"
                >
                  {loading === plan.id ? 'Redirecting…' : activeSub ? 'Switch Plan' : 'Get Started'}
                </Button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}