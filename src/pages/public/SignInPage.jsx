import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Eye, EyeOff, Lock, Mail, Phone, User as UserIcon } from 'lucide-react';
import { PublicLayout } from '../../components/layout/AppShell';
import { PrimaryButton, SecondaryButton } from '../../components/ui/Buttons';
import { FormInput } from '../../components/ui/FormFields';
import { Modal } from '../../components/ui/Modal';
import { useApp } from '../../context/AppContext';
import { isValidEmail, validatePassword } from '../../utils/validation';
import { cn } from '../../utils/format';

const TAB_CONFIG = {
  customer: {
    label: 'Customer',
    heading: 'Welcome back home.',
    helper: 'Sign in to book trusted local repairs, follow your ticket status, and revisit past jobs.',
    defaultEmail: 'ananya.nair@example.com',
    cta: 'Sign in as Customer',
    redirect: '/customer',
  },
  worker: {
    label: 'Worker',
    heading: 'Ready for today’s jobs.',
    helper: 'View new local job requests, update your visit status, and track completed work.',
    defaultEmail: 'raghav.k@example.com',
    cta: 'Sign in as Worker',
    redirect: '/worker/dashboard',
  },
  admin: {
    label: 'Admin',
    heading: 'Operations desk.',
    helper: 'Manage worker verification, active bookings, service categories, and audit history.',
    defaultEmail: 'ops@takumi.local',
    cta: 'Sign in to Admin',
    redirect: '/admin',
  },
};

export function SignInPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = TAB_CONFIG[searchParams.get('tab')] ? searchParams.get('tab') : 'customer';

  const [tab, setTab] = useState(initialTab);
  const [customerMode, setCustomerMode] = useState('login');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const { signIn, registerCustomer, workers, pushToast } = useApp();
  const navigate = useNavigate();

  const cfg = TAB_CONFIG[tab];

  const handleTabChange = (nextTab) => {
    setTab(nextTab);
    setCustomerMode('login');
    setEmail('');
    setPassword('');
    setErrors({});
    setSearchParams({ tab: nextTab });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (tab === 'customer' && customerMode === 'register') {
      if (!fullName.trim()) nextErrors.fullName = 'Please enter your full name.';
      if (!phone.trim() || phone.trim().length < 10) nextErrors.phone = 'Please enter a valid phone number.';
    }
    if (!isValidEmail(email)) nextErrors.email = 'Please enter a valid email address.';
    const pwErr = validatePassword(password);
    if (pwErr) nextErrors.password = pwErr;

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setLoading(true);
    try {
      if (tab === 'customer' && customerMode === 'register') {
        await registerCustomer({
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          password,
        });
        navigate('/customer');
        return;
      }

      const signedIn = await signIn({ role: tab, email: email.trim(), password });
      if (tab === 'worker' && signedIn?.applicationStatus && signedIn.applicationStatus !== 'APPROVED') {
        navigate(`/worker/status?id=${encodeURIComponent(signedIn.professionalId || signedIn.id)}`);
        return;
      }
      navigate(cfg.redirect);
    } catch {
      // Error toast already shown by AppContext
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    try {
      await signIn({ role: 'customer', email: 'ananya.nair@example.com', name: 'Ananya Nair' });
      navigate('/customer');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = (e) => {
    e.preventDefault();
    if (!isValidEmail(resetEmail)) {
      pushToast('Enter a valid email', 'Please check the address before continuing.', 'warning');
      return;
    }
    setResetSent(true);
    pushToast('Reset preview ready', 'Password reset emails will send once Firebase auth is connected.', 'info');
  };

  return (
    <PublicLayout>
      <div className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-12 sm:py-16 bg-paper-subtle">
        <div className="w-full max-w-md">
          {/* Ticket-style Role Tabs */}
          <div
            role="tablist"
            aria-label="Choose account type"
            className="grid grid-cols-3 gap-1.5 px-2 relative z-10 -mb-[1px]"
          >
            {Object.entries(TAB_CONFIG).map(([key, item]) => {
              const active = tab === key;
              return (
                <button
                  key={key}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => handleTabChange(key)}
                  className={cn(
                    'py-3 px-2 text-sm font-semibold rounded-t-takumi border transition-colors min-h-[46px]',
                    active
                      ? 'bg-white border-sand-deep border-b-white text-brown shadow-[0_-2px_8px_-6px_rgba(89,66,56,0.2)]'
                      : 'bg-ivory/80 border-sand text-cocoa hover:text-brown hover:bg-parchment/70'
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Auth Card */}
          <motion.div
            key={tab}
            initial={{ opacity: 0.7, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
            className="rounded-b-takumi-lg rounded-tr-[6px] bg-white border border-sand-deep shadow-ticket p-6 sm:p-8"
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-terracotta">
              {cfg.label} ticket access
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-brown mt-1">
              {cfg.heading}
            </h1>
            <p className="text-sm text-cocoa mt-2 leading-relaxed">{cfg.helper}</p>

            {/* Customer Sign In / Create Account Toggle */}
            {tab === 'customer' && (
              <div className="mt-5 flex rounded-takumi-sm bg-ivory p-1 border border-sand">
                <button
                  type="button"
                  onClick={() => { setCustomerMode('login'); setErrors({}); }}
                  className={cn(
                    'flex-1 py-2 text-xs font-semibold rounded transition-colors',
                    customerMode === 'login' ? 'bg-white text-brown shadow-sm' : 'text-cocoa hover:text-brown'
                  )}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => { setCustomerMode('register'); setErrors({}); }}
                  className={cn(
                    'flex-1 py-2 text-xs font-semibold rounded transition-colors',
                    customerMode === 'register' ? 'bg-white text-brown shadow-sm' : 'text-cocoa hover:text-brown'
                  )}
                >
                  Create account
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
              {tab === 'customer' && customerMode === 'register' && (
                <>
                  <FormInput
                    label="Full name"
                    type="text"
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    leftIcon={<UserIcon className="w-4 h-4" />}
                    error={errors.fullName}
                    required
                  />
                  <FormInput
                    label="Phone number"
                    type="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    leftIcon={<Phone className="w-4 h-4" />}
                    error={errors.phone}
                    required
                  />
                </>
              )}
              <FormInput
                label="Email address"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                leftIcon={<Mail className="w-4 h-4" />}
                error={errors.email}
                required
              />

              <FormInput
                label="Password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                leftIcon={<Lock className="w-4 h-4" />}
                error={errors.password}
                required
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="p-1.5 text-cocoa hover:text-brown rounded"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                }
              />

              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setResetEmail(email);
                    setResetSent(false);
                    setForgotOpen(true);
                  }}
                  className="text-xs font-semibold text-terracotta hover:text-terracotta-deep transition-colors"
                >
                  Forgot password?
                </button>
              </div>

              <PrimaryButton type="submit" fullWidth size="lg" loading={loading}>
                {tab === 'customer' && customerMode === 'register' ? 'Create Customer Account' : cfg.cta}
                <ArrowRight className="w-4 h-4" />
              </PrimaryButton>
            </form>

            {tab === 'worker' && (
              <div className="mt-6 pt-5 border-t border-sand space-y-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-cocoa mb-2">
                    Quick test accounts
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { label: 'Electrician', email: 'raghav.k@example.com' },
                      { label: 'Painter', email: 'sunil.m@example.com' },
                      { label: 'Plumber', email: 'harish.g@example.com' },
                      { label: 'Pending Applicant', email: 'deepak.s@example.com' },
                    ].map((acc) => (
                      <button
                        key={acc.email}
                        type="button"
                        onClick={() => setEmail(acc.email)}
                        className={cn(
                          'px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors',
                          email === acc.email
                            ? 'bg-brown text-cream border-brown'
                            : 'bg-ivory border-sand text-brown hover:border-terracotta/50'
                        )}
                      >
                        {acc.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="text-center">
                  <p className="text-xs text-cocoa">New to Takumi as a skilled professional?</p>
                  <Link
                    to="/worker/apply"
                    className="inline-flex items-center gap-1 mt-1 text-sm font-semibold text-terracotta hover:text-terracotta-deep"
                  >
                    Apply to join
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            )}

            {tab === 'admin' && (
              <p className="mt-6 pt-4 border-t border-sand text-xs text-cocoa text-center">
                Admin access is provisioned internally. Self sign-up is not available.
              </p>
            )}

            <div className="mt-5 px-3.5 py-2.5 rounded-takumi-sm bg-ivory/80 border border-sand text-[11px] text-cocoa leading-relaxed">
              <strong className="text-brown font-semibold">Frontend preview:</strong> Credentials are pre-filled so you can explore each workspace locally. Real authentication will be connected in the backend phase.
            </div>
          </motion.div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset your password"
        description="Enter your email address to preview the password reset step."
        size="sm"
      >
        {resetSent ? (
          <div className="space-y-4">
            <p className="text-sm text-brown leading-relaxed">
              We noted a reset request for <strong>{resetEmail}</strong>. Once live authentication is connected, a recovery link will be emailed to this address.
            </p>
            <PrimaryButton fullWidth onClick={() => setForgotOpen(false)}>
              Back to sign in
            </PrimaryButton>
          </div>
        ) : (
          <form onSubmit={handleForgotSubmit} className="space-y-4">
            <FormInput
              label="Account email"
              type="email"
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              required
            />
            <div className="flex justify-end gap-2.5 pt-2">
              <SecondaryButton onClick={() => setForgotOpen(false)}>Cancel</SecondaryButton>
              <PrimaryButton type="submit">Continue</PrimaryButton>
            </div>
          </form>
        )}
      </Modal>
    </PublicLayout>
  );
}
