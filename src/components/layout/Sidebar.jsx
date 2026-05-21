import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  Users,
  Wrench,
  Users as VendorsIcon,
  Camera,
  DollarSign,
  FileText,
  DoorOpen,
  Shield,
  ChevronLeft,
  ChevronRight,
  Scale,
  CreditCard,
  Settings,
  LayoutTemplate,
  BookOpen
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const navItems = [
  { label: 'Dashboard', icon: LayoutDashboard, path: '/' },
  { label: 'Properties', icon: Building2, path: '/properties' },
  { label: 'Tenants', icon: Users, path: '/tenants' },
  { label: 'Maintenance', icon: Wrench, path: '/maintenance' },
  { label: 'Vendors', icon: VendorsIcon, path: '/vendors' },
  { label: 'Inspections', icon: Camera, path: '/inspections' },
  { label: 'Deposits', icon: DollarSign, path: '/deposits' },
  { label: 'Rent & Strikes', icon: Scale, path: '/rent' },
  { label: 'Violations', icon: FileText, path: '/violations' },
  { label: 'Notices', icon: Shield, path: '/notices' },
  { label: 'Entry Notices', icon: DoorOpen, path: '/entry-notices' },
  { label: 'Doc Templates', icon: LayoutTemplate, path: '/templates' },
  { label: 'Lease Generator', icon: BookOpen, path: '/lease-generator' },
  { label: 'Subscription', icon: CreditCard, path: '/pricing' },
  { label: 'Settings & Help', icon: Settings, path: '/settings' },
];

export default function Sidebar({ collapsed, onToggle }) {
  const location = useLocation();

  return (
    <aside className={cn(
      "fixed left-0 top-0 h-screen bg-sidebar text-sidebar-foreground border-r border-sidebar-border flex flex-col z-50 transition-all duration-300",
      collapsed ? "w-16" : "w-64"
    )}>
      <div className="flex items-center gap-3 px-4 h-16 border-b border-sidebar-border shrink-0">
        <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center shrink-0">
          <Shield className="w-4 h-4 text-accent-foreground" />
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <h1 className="text-sm font-bold tracking-tight truncate">LandlordComply</h1>
            <p className="text-[10px] text-sidebar-foreground/50">Landlord Compliance</p>
          </div>
        )}
      </div>

      <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path || 
            (item.path !== '/' && location.pathname.startsWith(item.path));
          return (
            <Link key={item.path} to={item.path}>
              <div className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200",
                isActive
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
              )}>
                <item.icon className={cn("w-4 h-4 shrink-0", isActive && "text-accent")} />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </div>
            </Link>
          );
        })}
      </nav>

      <div className="p-2 border-t border-sidebar-border">
        <Button
          variant="ghost"
          size="sm"
          onClick={onToggle}
          className="w-full justify-center text-sidebar-foreground/50 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </Button>
      </div>
    </aside>
  );
}