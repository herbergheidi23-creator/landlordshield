import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { 
  Building2, 
  Shield, 
  Clock, 
  FileText, 
  Users, 
  Wrench, 
  CheckCircle2, 
  ArrowRight,
  Star,
  Zap,
  AlertTriangle,
  Mail,
  Phone,
  Menu,
  X
} from 'lucide-react';
import { useState } from 'react';

export default function Home() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const features = [
    {
      icon: FileText,
      title: 'Legal Document Generation',
      description: 'Auto-generate state-compliant notices, lease agreements, and legal documents in seconds.',
      color: 'blue',
    },
    {
      icon: Shield,
      title: 'Compliance Tracking',
      description: 'Never miss a deadline with automated compliance timers for maintenance, deposits, and notices.',
      color: 'green',
    },
    {
      icon: Clock,
      title: 'Maintenance Management',
      description: 'Track requests, dispatch contractors, and meet legal response timeframes automatically.',
      color: 'amber',
    },
    {
      icon: Users,
      title: 'Tenant Portal',
      description: 'Give tenants their own portal to submit requests, view notices, and communicate securely.',
      color: 'purple',
    },
    {
      icon: Wrench,
      title: 'Inspection Tools',
      description: 'Digital move-in/move-out inspections with photo documentation and GPS verification.',
      color: 'blue',
    },
    {
      icon: AlertTriangle,
      title: 'Violation Tracking',
      description: 'Document lease violations, track repeat offenses, and generate proper legal notices.',
      color: 'red',
    },
  ];

  const benefits = [
    {
      icon: CheckCircle2,
      title: '100% State-Compliant',
      description: 'Documents automatically follow your state\'s landlord-tenant laws and required timeframes.',
    },
    {
      icon: Zap,
      title: 'Save 10+ Hours/Month',
      description: 'Automate repetitive tasks like late notices, lease renewals, and maintenance coordination.',
    },
    {
      icon: Star,
      title: 'Professional & Branded',
      description: 'Send polished, branded documents that build trust with tenants and contractors.',
    },
  ];

  const stats = [
    { value: '500+', label: 'Landlords Served' },
    { value: '10,000+', label: 'Properties Managed' },
    { value: '99%', label: 'Compliance Rate' },
    { value: '24/7', label: 'Platform Availability' },
  ];

  return (
    <div className="min-h-screen">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-border/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <Building2 className="w-6 h-6 text-primary" />
              <span className="font-bold text-xl">LandlordShield</span>
            </div>
            
            <div className="hidden md:flex items-center gap-8">
              <a href="#features" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Features</a>
              <a href="#benefits" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Benefits</a>
              <a href="#pricing" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Pricing</a>
              <Button asChild>
                <Link to="/properties">Launch App</Link>
              </Button>
            </div>

            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-border/50 bg-white">
            <div className="px-4 py-4 space-y-4">
              <a href="#features" className="block text-sm text-muted-foreground hover:text-foreground">Features</a>
              <a href="#benefits" className="block text-sm text-muted-foreground hover:text-foreground">Benefits</a>
              <a href="#pricing" className="block text-sm text-muted-foreground hover:text-foreground">Pricing</a>
              <Button asChild className="w-full">
                <Link to="/properties">Launch App</Link>
              </Button>
            </div>
          </div>
        )}
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary/5 via-white to-accent/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-32">
          <div className="text-center max-w-4xl mx-auto">
            <Badge className="mb-6 bg-primary/10 text-primary hover:bg-primary/15" variant="secondary">
              ✨ Trusted by 500+ Landlords
            </Badge>
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-6">
              Property Management That's{' '}
              <span className="text-primary bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                Actually Compliant
              </span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              Generate legal documents, track compliance deadlines, and manage tenants—all while staying 100% 
              compliant with your state's landlord-tenant laws.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" onClick={() => window.location.href = '/pricing'} className="text-base px-8">
                Start Free Trial <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
              <Button size="lg" variant="outline" onClick={() => window.location.href = '/pricing'} className="text-base px-8">
                View Pricing
              </Button>
            </div>
          </div>
        </div>
        
        {/* Decorative Elements */}
        <div className="absolute inset-0 bg-grid-slate-100 [mask-image:linear-gradient(0deg,white,rgba(255,255,255,0.6))] -z-10" />
      </section>

      {/* Stats Section */}
      <section className="py-16 border-y border-border/50 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-primary mb-2">{stat.value}</div>
                <div className="text-sm text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 md:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Everything You Need to Stay Compliant</h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Powerful tools designed specifically for landlord compliance and tenant management.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature) => {
              const colorClasses = {
                blue: 'bg-blue-100 text-blue-600',
                green: 'bg-emerald-100 text-emerald-600',
                amber: 'bg-amber-100 text-amber-600',
                purple: 'bg-purple-100 text-purple-600',
                red: 'bg-red-100 text-red-600',
              };
              const Icon = feature.icon;
              
              return (
                <Card key={feature.title} className="border-border/50 hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <div className={`w-12 h-12 rounded-xl ${colorClasses[feature.color]} flex items-center justify-center mb-4`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
                    <p className="text-muted-foreground">{feature.description}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section id="benefits" className="py-20 md:py-28 bg-gradient-to-br from-primary/5 via-white to-accent/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Why Landlords Choose Us</h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Built by landlords, for landlords. We understand the challenges you face.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {benefits.map((benefit) => {
              const Icon = benefit.icon;
              return (
                <div key={benefit.title} className="text-center">
                  <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                    <Icon className="w-8 h-8 text-primary" />
                  </div>
                  <h3 className="text-xl font-semibold mb-2">{benefit.title}</h3>
                  <p className="text-muted-foreground">{benefit.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 md:py-28">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-6">Ready to Simplify Property Management?</h2>
          <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
            Join hundreds of landlords who trust LandlordShield to keep their properties compliant and their tenants happy.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" asChild className="text-base px-8">
              <Link to="/pricing">Start Your 10-Day Free Trial</Link>
            </Button>
            <Button size="lg" variant="outline" asChild className="text-base px-8">
              <a href="mailto:heidiherberg71@gmail.com?subject=LandlordShield - Sales Inquiry">
                <Mail className="w-4 h-4 mr-2" /> Contact Sales
              </a>
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/50 bg-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Building2 className="w-6 h-6 text-primary" />
                <span className="font-bold text-xl">LandlordShield</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Professional property management software for compliant landlords.
              </p>
            </div>
            
            <div>
              <h4 className="font-semibold mb-4">Product</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link to="/pricing" className="hover:text-foreground transition-colors">Pricing</Link></li>
                <li><a href="#features" className="hover:text-foreground transition-colors">Features</a></li>
                <li><Link to="/pricing" className="hover:text-foreground transition-colors">Pricing</Link></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold mb-4">Legal</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-foreground transition-colors">Privacy Policy</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">Terms of Service</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">Disclaimer</a></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold mb-4">Contact</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-center gap-2">
                  <Mail className="w-4 h-4" />
                  heidiherberg71@gmail.com
                </li>
                <li className="flex items-center gap-2">
                  <Phone className="w-4 h-4" />
                  (555) 123-4567
                </li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-border/50 mt-12 pt-8 text-center text-sm text-muted-foreground">
            <p>&copy; {new Date().getFullYear()} LandlordShield. All rights reserved.</p>
            <p className="mt-2 text-xs">
              Disclaimer: This software is for informational purposes only and does not constitute legal advice.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}