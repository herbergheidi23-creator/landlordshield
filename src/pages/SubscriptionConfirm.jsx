import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function SubscriptionConfirm() {
  const [status, setStatus] = useState('pending'); // pending | active | error

  useEffect(() => {
    let attempts = 0;
    const maxAttempts = 20;

    const poll = async () => {
      try {
        const res = await base44.functions.invoke('getSubscriptionStatus', {});
        const sub = res.data?.subscription;
        if (sub?.status === 'active') {
          setStatus('active');
          return;
        }
      } catch {}

      attempts++;
      if (attempts < maxAttempts) {
        setTimeout(poll, 3000);
      } else {
        setStatus('error');
      }
    };

    poll();
  }, []);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="max-w-md w-full text-center bg-card rounded-2xl border shadow-sm p-10">
        {status === 'active' ? (
          <>
            <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-5">
              <CheckCircle2 className="w-8 h-8 text-green-600" />
            </div>
            <h1 className="text-2xl font-bold mb-2">You're all set!</h1>
            <p className="text-muted-foreground mb-6">Your subscription is active. Welcome to LandlordComply.</p>
            <Button asChild className="w-full">
              <Link to="/">
                Go to Dashboard <ArrowRight className="w-4 h-4 ml-1" />
              </Link>
            </Button>
          </>
        ) : status === 'error' ? (
          <>
            <div className="w-16 h-16 rounded-full bg-yellow-100 flex items-center justify-center mx-auto mb-5">
              <Clock className="w-8 h-8 text-yellow-600" />
            </div>
            <h1 className="text-2xl font-bold mb-2">Payment received</h1>
            <p className="text-muted-foreground mb-6">We're still confirming your subscription. This usually takes a moment — check back shortly.</p>
            <Button asChild variant="outline" className="w-full">
              <Link to="/">Back to Dashboard</Link>
            </Button>
          </>
        ) : (
          <>
            <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center mx-auto mb-5">
              <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
            </div>
            <h1 className="text-2xl font-bold mb-2">Confirming your payment…</h1>
            <p className="text-muted-foreground">Please wait while we activate your subscription.</p>
          </>
        )}
      </div>
    </div>
  );
}