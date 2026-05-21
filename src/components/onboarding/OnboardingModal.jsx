import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { US_STATES } from '@/lib/stateLaws';
import { base44 } from '@/api/base44Client';
import { MapPin, User, CheckCircle2, Building2 } from 'lucide-react';

export default function OnboardingModal({ user, onComplete }) {
  const [step, setStep] = useState(1);
  const [displayName, setDisplayName] = useState(user?.full_name || '');
  const [selectedState, setSelectedState] = useState('');
  const [saving, setSaving] = useState(false);

  // Don't show if already completed or state is already set
  const shouldShow = user && !user.onboarding_complete && !user.landlord_state;

  const handleSave = async () => {
    if (!selectedState) return;
    setSaving(true);
    await base44.auth.updateMe({
      landlord_state: selectedState,
      onboarding_complete: true,
    });
    setSaving(false);
    onComplete();
  };

  if (!shouldShow) return null;

  return (
    <Dialog open={true}>
      <DialogContent className="max-w-md" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <div className="flex items-center gap-2 mb-1">
            <Building2 className="w-5 h-5 text-primary" />
            <DialogTitle className="text-lg">Welcome to LandlordComply</DialogTitle>
          </div>
          <p className="text-sm text-muted-foreground">
            Let's set up your account so the app uses the correct laws for your state.
          </p>
        </DialogHeader>

        {step === 1 && (
          <div className="space-y-5 pt-2">
            <div className="space-y-2">
              <Label htmlFor="displayName" className="flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" /> Your Name
              </Label>
              <Input
                id="displayName"
                placeholder="e.g. Jane Smith"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                This is how you'll appear in documents and notices.
                {user?.full_name && ' (Already set from your login — you can leave this as-is.)'}
              </p>
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" /> State Where You Own Rental Properties *
              </Label>
              <Select value={selectedState} onValueChange={setSelectedState}>
                <SelectTrigger>
                  <SelectValue placeholder="Select your state…" />
                </SelectTrigger>
                <SelectContent className="max-h-60">
                  {US_STATES.map(s => (
                    <SelectItem key={s.code} value={s.code}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                This determines deadlines, notice periods, and required procedures throughout the app.
              </p>
            </div>

            {selectedState && (
              <div className="p-3 rounded-lg bg-primary/5 border border-primary/10">
                <p className="text-xs font-medium text-primary mb-1">Selected: {US_STATES.find(s => s.code === selectedState)?.name}</p>
                <p className="text-xs text-muted-foreground">
                  You can change your state at any time from the Settings page.
                </p>
              </div>
            )}

            <Button
              className="w-full"
              disabled={!selectedState || saving}
              onClick={handleSave}
            >
              {saving ? 'Saving…' : 'Continue to Dashboard'}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}