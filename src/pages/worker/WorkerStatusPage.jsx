import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowRight, Ban, CheckCircle2, Clock, ShieldAlert } from 'lucide-react';
import { WorkerLayout } from '../../components/layout/AppShell';
import { PrimaryButton, SecondaryButton } from '../../components/ui/Buttons';
import { StatusStamp } from '../../components/ui/StatusStamp';
import { useApp } from '../../context/AppContext';
import { cn, formatDate } from '../../utils/format';

const STATUS_COPY = {
  PENDING: {
    icon: Clock,
    heading: 'Your application is under review.',
    body: 'Our admin team is checking your trade details and private ID document. You will see an update here as soon as the review is complete.',
    accent: 'text-ochre-deep bg-ochre-soft border-ochre/40',
  },
  NEEDS_CORRECTION: {
    icon: AlertCircle,
    heading: 'A quick update is needed.',
    body: 'Please review the note from our admin team below and update your application so we can finish verifying your profile.',
    accent: 'text-terracotta-deep bg-terracotta-soft border-terracotta/40',
  },
  REJECTED: {
    icon: ShieldAlert,
    heading: 'Application not approved.',
    body: 'Your application could not be approved at this time. Review the reason below.',
    accent: 'text-brick bg-brick-soft border-brick-border',
  },
  APPROVED: {
    icon: CheckCircle2,
    heading: 'You are verified and ready for jobs.',
    body: 'Your profile has been approved by our admin team. Head to your dashboard to review and accept local job requests.',
    accent: 'text-olive bg-olive-soft border-olive-border',
  },
  BLOCKED: {
    icon: Ban,
    heading: 'Your account is currently paused.',
    body: 'Access to new job requests has been temporarily suspended by operations. Check the note below for details.',
    accent: 'text-brick bg-brick-soft border-brick-border',
  },
};

export function WorkerStatusPage() {
  const { workers, user, categories, refreshWorkerProfile } = useApp();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [loadingStatus, setLoadingStatus] = useState(false);

  useEffect(() => {
    let active = true;
    if (user?.role === 'worker') {
      setLoadingStatus(true);
      refreshWorkerProfile().finally(() => {
        if (active) setLoadingStatus(false);
      });
    }
    return () => {
      active = false;
    };
  }, [user?.role, refreshWorkerProfile]);

  const queryId = searchParams.get('id');
  const activeWorker =
    workers.find((w) => queryId && (w.id === queryId || String(w.userId) === queryId)) ||
    workers.find((w) => (user?.userId != null && w.userId === user.userId) || w.id === user?.id) ||
    (user?.role === 'worker' ? workers[0] : null);

  const rawStatus =
    activeWorker?.applicationStatus ||
    (user?.role === 'worker' ? user?.applicationStatus : null) ||
    'PENDING';
  const currentStatus = String(rawStatus).toUpperCase();
  const cfg = STATUS_COPY[currentStatus] || STATUS_COPY.PENDING;
  const Icon = cfg.icon;
  const tradeName = categories.find((c) => c.id === activeWorker?.trade)?.name || activeWorker?.trade;

  return (
    <WorkerLayout>
      <div className="max-w-2xl mx-auto">
        <div className="rounded-takumi-lg ticket-surface overflow-hidden">
          <div className="bg-ivory/80 border-b border-sand p-6 sm:p-8 flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className={cn('w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0', cfg.accent)}>
                <Icon className="w-6 h-6" strokeWidth={1.8} />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-cocoa">
                  Worker application status
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-semibold text-brown mt-1 leading-tight">
                  {loadingStatus && !activeWorker ? 'Checking latest status…' : cfg.heading}
                </h1>
              </div>
            </div>
            <StatusStamp status={currentStatus} />
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            <p className="text-sm sm:text-base text-cocoa leading-relaxed">{cfg.body}</p>

            {/* Admin Note when applicable */}
            {(currentStatus === 'NEEDS_CORRECTION' || currentStatus === 'REJECTED' || currentStatus === 'BLOCKED') &&
              activeWorker?.adminNote && (
                <div className="rounded-takumi-sm bg-cream border border-sand-deep p-4">
                  <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-cocoa mb-1">
                    Note from admin team
                  </p>
                  <p className="text-sm font-medium text-brown leading-relaxed">
                    {activeWorker.adminNote}
                  </p>
                </div>
              )}

            {/* Applicant snapshot */}
            {activeWorker && (
              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t border-sand text-sm">
                <div>
                  <dt className="text-xs text-cocoa">Applicant</dt>
                  <dd className="font-semibold text-brown mt-0.5">{activeWorker.name}</dd>
                </div>
                <div>
                  <dt className="text-xs text-cocoa">Trade</dt>
                  <dd className="font-semibold text-brown mt-0.5">{tradeName}</dd>
                </div>
                <div>
                  <dt className="text-xs text-cocoa">Submitted</dt>
                  <dd className="font-semibold text-brown mt-0.5 tabular-nums">
                    {formatDate(activeWorker.appliedDate)}
                  </dd>
                </div>
              </dl>
            )}

            {/* Action strictly appropriate to status */}
            <div className="pt-3 flex flex-wrap gap-3">
              {currentStatus === 'NEEDS_CORRECTION' && (
                <PrimaryButton
                  size="lg"
                  onClick={() => navigate(`/worker/apply?edit=${encodeURIComponent(activeWorker?.id || '')}`)}
                >
                  Fix my application
                  <ArrowRight className="w-4 h-4" />
                </PrimaryButton>
              )}
              {currentStatus === 'APPROVED' && (
                <PrimaryButton size="lg" onClick={() => navigate('/worker/dashboard')}>
                  Go to worker dashboard
                  <ArrowRight className="w-4 h-4" />
                </PrimaryButton>
              )}
              {(currentStatus === 'PENDING' || currentStatus === 'REJECTED' || currentStatus === 'BLOCKED') && (
                <SecondaryButton onClick={() => navigate('/')}>
                  Return home
                </SecondaryButton>
              )}
            </div>
          </div>
        </div>
      </div>
    </WorkerLayout>
  );
}
