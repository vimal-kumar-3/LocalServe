import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ClipboardCheck,
  FileText,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Tag,
  Users,
  X,
} from 'lucide-react';
import { Header } from './Header';
import { Footer } from './Footer';
import { BottomNavigation } from './BottomNavigation';
import { TakumiLogo } from '../brand/TakumiLogo';
import { NotificationDropdown } from '../ui/NotificationDropdown';
import { IS_PREVIEW_MODE } from '../../api/takumiApi';
import { useApp } from '../../context/AppContext';
import { cn } from '../../utils/format';

export function PublicLayout({ children, hideFooter = false }) {
  return (
    <div className="min-h-screen flex flex-col bg-cream">
      <Header />
      <main className="flex-1">{children}</main>
      {!hideFooter && <Footer />}
    </div>
  );
}

export function CustomerLayout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-cream pb-20 md:pb-0">
      <Header />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-10">
        {children}
      </main>
      <div className="hidden md:block">
        <Footer />
      </div>
      <BottomNavigation variant="customer" />
    </div>
  );
}

export function WorkerLayout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-cream pb-20 md:pb-0">
      <Header />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-10">
        {children}
      </main>
      <div className="hidden md:block">
        <Footer />
      </div>
      <BottomNavigation variant="worker" />
    </div>
  );
}

const ADMIN_NAV = [
  { label: 'Overview', to: '/admin', icon: LayoutDashboard, exact: true },
  { label: 'Verification', to: '/admin/verification', icon: ShieldCheck },
  { label: 'Workers', to: '/admin/workers', icon: Users },
  { label: 'Bookings', to: '/admin/bookings', icon: ClipboardCheck },
  { label: 'Payments & Payouts', to: '/admin/payments', icon: IndianRupee },
  { label: 'Categories & Prices', to: '/admin/categories', icon: Tag },
  { label: 'Audit Log', to: '/admin/audit-log', icon: FileText },
];

export function AdminLayout({ children, title, subtitle, headerActions }) {
  const { user, signOut, workers } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const pendingCount = workers.filter(
    (w) => w.applicationStatus === 'PENDING' || w.applicationStatus === 'NEEDS_CORRECTION'
  ).length;

  const isNavActive = (item) =>
    item.exact ? location.pathname === item.to : location.pathname.startsWith(item.to);

  const renderNavLinks = (onNavigate) => (
    <nav aria-label="Admin navigation" className="space-y-1">
      {ADMIN_NAV.map((item) => {
        const Icon = item.icon;
        const active = isNavActive(item);
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={cn(
              'flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-takumi-sm text-sm font-semibold transition-colors min-h-[44px]',
              active
                ? 'bg-terracotta-soft/80 text-terracotta-deep border border-terracotta/25'
                : 'text-brown/85 hover:bg-parchment/70 hover:text-brown border border-transparent'
            )}
          >
            <span className="inline-flex items-center gap-3">
              <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.85} aria-hidden="true" />
              <span>{item.label}</span>
            </span>
            {item.to === '/admin/verification' && pendingCount > 0 && (
              <span className="px-1.5 py-0.5 text-[11px] font-bold rounded bg-ochre-soft text-ochre-deep border border-ochre/40 tabular-nums">
                {pendingCount}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-cream">
      {/* Persistent Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 xl:w-72 shrink-0 bg-ivory border-r border-sand sticky top-0 h-screen p-5">
        <Link to="/" className="mb-8 inline-block" aria-label="Return to Takumi homepage">
          <TakumiLogo size="sm" showTagline />
        </Link>

        <p className="px-3.5 mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-cocoa">
          Operations
        </p>
        {renderNavLinks()}

        <div className="mt-auto pt-5 border-t border-sand space-y-2">
          <div className="px-3 py-2 rounded-takumi-sm bg-white border border-sand">
            <p className="text-xs font-bold text-brown truncate">{user?.name || 'Takumi Operations'}</p>
            <p className="text-[11px] text-cocoa truncate">
              {IS_PREVIEW_MODE ? 'Admin preview workspace' : 'Operations Administrator'}
            </p>
          </div>
          <div className="flex items-center justify-between gap-2 px-1">
            <Link to="/" className="text-xs font-semibold text-cocoa hover:text-brown transition-colors">
              Public site
            </Link>
            <button
              type="button"
              onClick={() => {
                signOut();
                navigate('/');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-cocoa hover:text-brick transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div
            className="fixed inset-0 bg-brown-deep/40"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-ivory border-r border-sand h-full p-5 flex flex-col">
            <div className="flex items-center justify-between mb-6">
              <TakumiLogo size="sm" />
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close admin menu"
                className="p-2 rounded-lg text-cocoa hover:bg-parchment"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderNavLinks(() => setSidebarOpen(false))}
            <div className="mt-auto pt-4 border-t border-sand flex items-center justify-between">
              <Link to="/" className="text-xs font-semibold text-cocoa">
                Public site
              </Link>
              <button
                type="button"
                onClick={() => {
                  signOut();
                  navigate('/');
                }}
                className="text-xs font-semibold text-brick inline-flex items-center gap-1"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 bg-cream/95 border-b border-sand px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden w-10 h-10 rounded-takumi-sm border border-sand bg-white flex items-center justify-center text-brown shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="lg:hidden font-display font-semibold text-lg text-brown truncate">
              Takumi Admin
            </span>
            <span className="hidden lg:inline-block text-xs font-semibold tracking-wider uppercase text-cocoa">
              {IS_PREVIEW_MODE ? 'Preview mode · local browser state' : 'Live PostgreSQL backend'}
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <NotificationDropdown role="admin" />
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-7 sm:py-8 max-w-6xl w-full">
          {(title || headerActions) && (
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
              <div>
                {title && (
                  <h1 className="font-display text-2xl sm:text-3xl font-semibold text-brown tracking-tight">
                    {title}
                  </h1>
                )}
                {subtitle && <p className="text-sm text-cocoa mt-1">{subtitle}</p>}
              </div>
              {headerActions && <div className="flex flex-wrap items-center gap-2.5">{headerActions}</div>}
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
