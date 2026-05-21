import React, { useState } from 'react';
import { useAuth } from '@/lib/AuthContext';
import PageHeader from '@/components/shared/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import {
  BookOpen, AlertTriangle, Mail, LogOut, ChevronDown, ChevronUp,
  Building2, Users, Wrench, Camera, DollarSign, FileText, DoorOpen,
  Scale, Shield, CheckCircle2, CreditCard, MapPin, Save, Trash2, X
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { US_STATES, getStateLaws } from '@/lib/stateLaws';
import { base44 } from '@/api/base44Client';

const tutorialSteps = [
  {
    icon: Building2,
    title: '1. Add Your Properties',
    path: '/properties',
    description: 'Start by adding your rental properties. Go to the Properties page and click "Add Property." Enter the address, property type, and whether you own 5 or fewer single-family homes (this affects certain legal notice types). You can upload photos and documents like permits or inspection reports.',
  },
  {
    icon: Users,
    title: '2. Add Your Tenants',
    path: '/tenants',
    description: 'Next, go to the Tenants page and add each tenant. Link them to a property, enter lease start/end dates, rent amount, security deposit, and their email address. The tenant email is used to automatically send notices. Each tenant can receive a portal access code.',
  },
  {
    icon: Scale,
    title: '3. Track Rent & Strikes',
    path: '/rent',
    description: 'Use the Rent & Strikes page to log monthly payments. Payments 10+ days late automatically count as a "strike." Three strikes within a lease term may qualify for a 90-day non-renewal notice. You can reconcile tenant-reported payments here as well.',
  },
  {
    icon: Wrench,
    title: '4. Manage Maintenance Requests',
    path: '/maintenance',
    description: 'Log maintenance requests with priority levels (High, Medium, Low). High priority issues require immediate attention. Track status from pending to in-progress to resolved. Attach photos as evidence, assign contractors, and record completion notes with invoices.',
  },
  {
    icon: Camera,
    title: '5. Conduct Inspections',
    path: '/inspections',
    description: 'Use the Inspections page to record move-in and move-out inspections. Upload photos for each room. Both landlord and tenant can sign off. These records are critical evidence if deposit deductions are disputed.',
  },
  {
    icon: DollarSign,
    title: '6. Manage Security Deposits',
    path: '/deposits',
    description: 'Track deposit returns on the Deposits page. When a tenant moves out, record deductions with photos and invoices as evidence. The system tracks the 30/60-day return deadline based on the lease agreement.',
  },
  {
    icon: FileText,
    title: '7. Document Lease Violations',
    path: '/violations',
    description: 'Record lease violations on the Violations page. You can note whether a violation is a repeat offense and link it to a prior violation. Evidence photos can be attached. Violations are linked to legal notices when applicable.',
  },
  {
    icon: Shield,
    title: '8. Issue Legal Notices',
    path: '/notices',
    description: 'The Legal Notices page lets you generate 10-day, 5-day, 3-day, 90-day no-fault, and 90-day non-renewal notices. Select the tenant, fill in the required details, and the app drafts the notice text using AI. You can then email it directly to the tenant and record how it was served.',
  },
  {
    icon: DoorOpen,
    title: '9. Send Entry Notices',
    path: '/entry-notices',
    description: 'When you need to enter a tenant\'s unit, create an Entry Notice. The app calculates whether your advance notice meets legal minimums (24 hours for general maintenance, 48–72 hours for bedbug inspections). Notices are automatically emailed to the tenant when created.',
  },
  {
    icon: Camera,
    title: '10. Use the Compliance Dashboard',
    path: '/',
    description: 'Your Dashboard shows a real-time compliance score, active maintenance countdowns, and quick links to urgent items. Keep your score high by resolving maintenance on time, returning deposits, and addressing violations.',
  },
];

function TutorialStep({ step, index }) {
  const [open, setOpen] = useState(false);
  const Icon = step.icon;
  return (
    <div className="border border-border rounded-lg overflow-hidden">
      <button
        className="w-full flex items-center gap-3 p-4 text-left hover:bg-muted/40 transition-colors"
        onClick={() => setOpen(o => !o)}
      >
        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
          <Icon className="w-4 h-4 text-primary" />
        </div>
        <span className="flex-1 font-medium text-sm">{step.title}</span>
        {open ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
      </button>
      {open && (
        <div className="px-4 pb-4 pl-[3.75rem]">
          <p className="text-sm text-muted-foreground leading-relaxed mb-3">{step.description}</p>
          <Link to={step.path}>
            <Button size="sm" variant="outline">Go to {step.title.replace(/^\d+\.\s/, '')}</Button>
          </Link>
        </div>
      )}
    </div>
  );
}

export default function Settings() {
  const { user, logout, checkUserAuth } = useAuth();
  const [selectedState, setSelectedState] = useState(user?.landlord_state || '');
  const [savingState, setSavingState] = useState(false);
  const [stateSaved, setStateSaved] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const handleSaveState = async () => {
    if (!selectedState) return;
    setSavingState(true);
    await base44.auth.updateMe({ landlord_state: selectedState, onboarding_complete: true });
    await checkUserAuth();
    setSavingState(false);
    setStateSaved(true);
    setTimeout(() => setStateSaved(false), 2000);
  };

  const laws = selectedState ? getStateLaws(selectedState) : null;

  const handleDeleteAccount = async () => {
    setDeletingAccount(true);
    try {
      await base44.functions.invoke('deleteAccount', {});
      toast.success('Account deleted successfully');
      setShowDeleteDialog(false);
      // Redirect to login after successful deletion
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    } catch (error) {
      console.error('Delete account error:', error);
      toast.error(error.response?.data?.details || 'Failed to delete account');
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <div className="space-y-6 w-full max-w-5xl mx-auto px-4 pb-12">
      <PageHeader
        title="Settings & Help"
        description="Manage your account, view tutorial, and legal information"
      />

      {/* Account Section */}
      <Card className="shadow-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-accent" />
            Your Account
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {user && (
            <div className="flex items-center justify-between p-3 bg-muted/40 rounded-lg">
              <div>
                <p className="text-sm font-medium">{user.full_name || user.email}</p>
                <p className="text-xs text-muted-foreground">{user.email}</p>
              </div>
              <Badge variant="outline">{user.role}</Badge>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Link to="/pricing">
              <Button size="sm" variant="outline" className="gap-1.5 touch-manipulation">
                <CreditCard className="w-3.5 h-3.5" /> Manage Subscription
              </Button>
            </Link>
            <Button 
              size="sm" 
              variant="destructive" 
              className="gap-1.5 touch-manipulation"
              onClick={() => setShowDeleteDialog(true)}
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete Account
            </Button>
            <Button size="sm" variant="outline" className="gap-1.5 touch-manipulation" onClick={() => logout()}>
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* State Selection Section */}
      <Card className="shadow-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <MapPin className="w-4 h-4 text-accent" />
            State & Jurisdiction
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Select the state where your rental properties are located. The app will apply that state's deadlines, notice periods, and required procedures.
          </p>
          <div className="flex items-center gap-3">
            <Select value={selectedState} onValueChange={(v) => { setSelectedState(v); setStateSaved(false); }}>
              <SelectTrigger className="max-w-xs">
                <SelectValue placeholder="Select your state…" />
              </SelectTrigger>
              <SelectContent className="max-h-64">
                {US_STATES.map(s => (
                  <SelectItem key={s.code} value={s.code}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button size="sm" onClick={handleSaveState} disabled={!selectedState || savingState} className="gap-1.5">
              {stateSaved ? <CheckCircle2 className="w-3.5 h-3.5 text-green-500" /> : <Save className="w-3.5 h-3.5" />}
              {stateSaved ? 'Saved!' : savingState ? 'Saving…' : 'Save'}
            </Button>
          </div>

          {laws && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="p-3 rounded-lg bg-muted/50 text-xs space-y-1">
                <p className="font-semibold text-foreground">Security Deposit Return</p>
                <p className="text-muted-foreground">{laws.securityDepositReturnDays} days after move-out</p>
              </div>
              <div className="p-3 rounded-lg bg-muted/50 text-xs space-y-1">
                <p className="font-semibold text-foreground">Entry Notice Required</p>
                <p className="text-muted-foreground">
                  {laws.entryNoticeHours === 0 ? 'No statute (use best practice)' : `${laws.entryNoticeHours} hours advance notice`}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-muted/50 text-xs space-y-1">
                <p className="font-semibold text-foreground">Emergency Maintenance</p>
                <p className="text-muted-foreground">{laws.emergencyMaintenanceHours} hours to respond</p>
              </div>
              <div className="p-3 rounded-lg bg-muted/50 text-xs space-y-1">
                <p className="font-semibold text-foreground">No-Fault Notice Period</p>
                <p className="text-muted-foreground">{laws.noFaultNoticeDays} days notice to vacate</p>
              </div>
              <div className="p-3 rounded-lg bg-muted/50 text-xs space-y-1 sm:col-span-2">
                <p className="font-semibold text-foreground">Key Law Notes</p>
                <p className="text-muted-foreground">{laws.notes}</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Tutorial Section */}
      <Card className="shadow-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-accent" />
            How to Use LandlordShield
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            Follow these steps to get the most out of the application. Click any step to expand it.
          </p>
          <div className="space-y-2">
            {tutorialSteps.map((step, i) => (
              <TutorialStep key={i} step={step} index={i} />
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Legal Disclaimer Section */}
      <Card className="border-amber-200 bg-amber-50/50 shadow-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2 text-amber-800">
            <AlertTriangle className="w-4 h-4" />
            Legal Disclaimer
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-amber-900 leading-relaxed">
          <p>
            <strong>LandlordShield is an informational tool only.</strong> This application is designed to help landlords
            organize and track property management tasks and compliance timelines. It does not constitute legal advice,
            legal documentation, or a legal service of any kind.
          </p>
          <p>
            The notices, documents, and text generated within this application are <strong>not official legal documents</strong> and
            have not been reviewed or approved by an attorney. They are provided solely as informational templates to help
            you understand your obligations.
          </p>
          <p>
            <strong>The developer of LandlordShield assumes no responsibility or liability</strong> for any legal action,
            claim, fine, penalty, or adverse outcome — whether brought by or against a landlord or tenant — arising from
            the use of or reliance on information provided by this application.
          </p>
          <p>
            Always consult a licensed attorney in your jurisdiction before taking any legal action or serving official
            legal notices to tenants.
          </p>
          <div className="flex items-center gap-2 pt-1">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span className="text-xs">By using this application, you acknowledge and agree to this disclaimer.</span>
          </div>
        </CardContent>
      </Card>

      {/* Support & Contact Section */}
      <Card className="shadow-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Mail className="w-4 h-4 text-accent" />
            Support & Contact
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <p className="text-muted-foreground">
            Need help with the application or want to cancel your subscription? Reach out directly:
          </p>
          <div className="p-4 bg-muted/40 rounded-lg space-y-2">
            <p className="font-medium">LandlordShield Support</p>
            <p className="flex items-center gap-2 text-muted-foreground">
              <Mail className="w-4 h-4" />
              heidiherberg71@gmail.com
            </p>
          </div>
          <div className="space-y-1.5">
            <p className="font-medium">When emailing, please include:</p>
            <ul className="list-disc list-inside space-y-1 text-muted-foreground">
              <li>Your account email address</li>
              <li>Whether you need help with the app or want to cancel</li>
              <li>A brief description of the issue (if applicable)</li>
            </ul>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button 
              size="sm" 
              variant="destructive" 
              className="gap-1.5"
              onClick={() => window.location.href = 'mailto:heidiherberg71@gmail.com?subject=LandlordShield - Cancel Subscription'}
            >
              <Mail className="w-3.5 h-3.5" /> Request Cancellation
            </Button>
            <Button 
              size="sm" 
              variant="outline" 
              className="gap-1.5"
              onClick={() => window.location.href = 'mailto:heidiherberg71@gmail.com?subject=LandlordShield - Help Request'}
            >
              <Mail className="w-3.5 h-3.5" /> Get Help
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Delete Account Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent className="max-w-[90vw] sm:max-w-md touch-manipulation">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-destructive" />
              Delete Account?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-left">
              This action cannot be undone. This will permanently delete your account,
              all properties, tenants, and data associated with your account.
              <br /><br />
              <strong className="text-destructive">Warning:</strong> All your data will be lost forever.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col sm:flex-row gap-2">
            <AlertDialogCancel className="touch-manipulation min-h-[44px]">
              <X className="w-4 h-4 mr-2" /> Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteAccount}
              disabled={deletingAccount}
              className="bg-destructive hover:bg-destructive/90 touch-manipulation min-h-[44px]"
            >
              {deletingAccount ? 'Deleting...' : 'Delete Account'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}