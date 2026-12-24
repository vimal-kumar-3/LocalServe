import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { LogOut, Menu, User, X } from 'lucide-react';
import { TakumiLogo } from '../brand/TakumiLogo';
import { PrimaryButton, SecondaryButton } from '../ui/Buttons';
import { NotificationDropdown } from '../ui/NotificationDropdown';
import { useApp } from '../../context/AppContext';
import { cn } from '../../utils/format';

export function Header() {
  const { user, signOut } = useApp();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  const role = user?.role;

  const publicLinks = [
    { label: 'Home', to: '/' },
    { label: 'Services', to: '/services' },
    { label: 'How it works', to: '/#how-it-works' },
  ];

  const customerLinks = [
    { label: 'Home', to: '/customer' },
    { label: 'Services', to: '/services' },
    { label: 'My Bookings', to: '/customer/bookings' },
    { label: 'Profile', to: '/customer/profile' },
  ];

  const workerLinks = [
    { label: 'Dashboard', to: '/worker/dashboard' },
    { label: 'Application Status', to: '/worker/status' },
    { label: 'Profile', to: '/worker/profile' },
  ];

  const links =
    role === 'customer' ? customerLinks : role === 'worker' ? workerLinks : publicLinks;

  const isActive = (to) => {
    if (to === '/') return location.pathname === '/' && !location.hash;
    if (to.startsWith('/#')) return location.pathname === '/' && location.hash === to.slice(1);
    return location.pathname === to || (to !== '/customer' && to !== '/worker' && location.pathname.startsWith(to));
  };

  return (
    <header
      className={cn(
        'sticky top-0 z-30 transition-all duration-200 border-b',
        scrolled
          ? 'bg-cream/95 border-sand shadow-[0_6px_20px_-18px_rgba(89,66,56,0.35)]'
          : 'bg-cream border-transparent'
      )}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className={cn('flex items-center justify-between gap-4 transition-all duration-200', scrolled ? 'h-16' : 'h-[72px]')}>
          <Link
            to={role === 'customer' ? '/customer' : role === 'worker' ? '/worker/dashboard' : role === 'admin' ? '/admin' : '/'}
            className="shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta rounded-lg"
            aria-label="Takumi home"
          >
            <TakumiLogo size="sm" />
          </Link>

          {/* Desktop Navigation */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1">
            {links.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  'px-3.5 py-2 rounded-takumi-sm text-sm font-semibold transition-colors',
                  isActive(item.to)
                    ? 'text-terracotta-deep bg-terracotta-soft/50'
                    : 'text-brown/85 hover:text-brown hover:bg-ivory'
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-2.5">
            {user ? (
              <>
                <NotificationDropdown role={user.role} />
                {role === 'customer' && (
                  <PrimaryButton
                    size="sm"
                    onClick={() => navigate('/book')}
                    className="hidden sm:inline-flex"
                  >
                    Book a Service
                  </PrimaryButton>
                )}
                <div className="hidden md:flex items-center gap-2 pl-1">
                  <Link
                    to={role === 'customer' ? '/customer/profile' : role === 'worker' ? '/worker/profile' : '/admin'}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-takumi-sm bg-white border border-sand hover:bg-ivory text-sm font-semibold text-brown transition-colors"
                  >
                    <User className="w-4 h-4 text-terracotta" aria-hidden="true" />
                    <span className="max-w-[120px] truncate">{user.name.split(' ')[0]}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      signOut();
                      navigate('/');
                    }}
                    aria-label="Sign out"
                    title="Sign out"
                    className="w-10 h-10 rounded-takumi-sm border border-sand bg-white hover:bg-ivory text-cocoa hover:text-brown flex items-center justify-center transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </>
            ) : (
              <>
                <Link
                  to="/signin"
                  className="hidden sm:inline-flex items-center px-3.5 py-2 text-sm font-semibold text-brown hover:text-terracotta-deep transition-colors"
                >
                  Sign in
                </Link>
                <PrimaryButton size="sm" onClick={() => navigate('/book')}>
                  Book a Service
                </PrimaryButton>
              </>
            )}

            {/* Mobile menu toggle */}
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
              className="md:hidden w-10 h-10 rounded-takumi-sm border border-sand bg-white hover:bg-ivory flex items-center justify-center text-brown"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile slide-down drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="md:hidden overflow-hidden border-t border-sand bg-cream"
          >
            <nav aria-label="Mobile navigation" className="px-4 py-4 space-y-1.5">
              {links.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    'block px-3.5 py-3 rounded-takumi-sm text-[15px] font-semibold transition-colors',
                    isActive(item.to)
                      ? 'bg-terracotta-soft/70 text-terracotta-deep'
                      : 'text-brown hover:bg-ivory'
                  )}
                >
                  {item.label}
                </Link>
              ))}

              <div className="pt-3 mt-2 border-t border-sand flex flex-col gap-2.5">
                {user ? (
                  <>
                    <div className="px-3.5 py-1 text-xs font-semibold text-cocoa uppercase tracking-wider">
                      Signed in as {user.name} ({user.role})
                    </div>
                    <SecondaryButton
                      fullWidth
                      onClick={() => {
                        signOut();
                        navigate('/');
                      }}
                    >
                      <LogOut className="w-4 h-4" />
                      Sign out
                    </SecondaryButton>
                  </>
                ) : (
                  <>
                    <SecondaryButton fullWidth onClick={() => navigate('/signin')}>
                      Sign in
                    </SecondaryButton>
                    <Link
                      to="/worker/apply"
                      className="text-center text-sm font-semibold text-terracotta py-2"
                    >
                      Join as a local professional
                    </Link>
                  </>
                )}
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
