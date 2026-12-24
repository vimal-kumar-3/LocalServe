import React, { useCallback, useEffect, useState } from 'react';
import { Check, Eye, QrCode, RefreshCw, X } from 'lucide-react';
import { AdminLayout } from '../../components/layout/AppShell';
import { DestructiveButton, PrimaryButton, SecondaryButton } from '../../components/ui/Buttons';
import { FormInput, TextAreaField, UploadField } from '../../components/ui/FormFields';
import { Lightbox, Modal } from '../../components/ui/Modal';
import { ResponsiveTable } from '../../components/ui/ResponsiveTable';
import { StatusStamp } from '../../components/ui/StatusStamp';
import { useApp } from '../../context/AppContext';
import { adminApi } from '../../api/takumiApi';
import { cn, formatCurrency, formatDateTime, getTodayISO } from '../../utils/format';

export function AdminPaymentsPage() {
  const { pushToast } = useApp();

  const [payments, setPayments] = useState([]);
  const [settlementOverview, setSettlementOverview] = useState(null);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(false);

  // UPI QR settings state
  const [upiId, setUpiId] = useState('');
  const [payeeName, setPayeeName] = useState('TAKUMI Services');
  const [qrImageUrl, setQrImageUrl] = useState('');
  const [qrFiles, setQrFiles] = useState([]);
  const [instructions, setInstructions] = useState('Scan with GPay, PhonePe, or Paytm and enter your 12-digit UTR.');
  const [savingConfig, setSavingConfig] = useState(false);

  // Modals
  const [lightbox, setLightbox] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [verifyingId, setVerifyingId] = useState(null);

  const [payoutTarget, setPayoutTarget] = useState(null);
  const [payoutMethod, setPayoutMethod] = useState('UPI_BANK_TRANSFER');
  const [payoutRef, setPayoutRef] = useState('');
  const [settling, setSettling] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [payList, cfg, settlements] = await Promise.all([
        adminApi.listPayments(),
        adminApi.getPaymentSettings(),
        adminApi.getSettlements(),
      ]);
      setPayments(Array.isArray(payList) ? payList : []);
      setSettlementOverview(settlements);
      if (cfg?.configured) {
        setUpiId(cfg.upiId || '');
        setPayeeName(cfg.payeeName || 'TAKUMI Services');
        setQrImageUrl(cfg.qrImageUrl || '');
        setInstructions(cfg.instructions || '');
      }
    } catch (err) {
      pushToast('Failed to load payments', err?.message || 'Admin access required.', 'warning');
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (qrFiles[0]?.url) {
      setQrImageUrl(qrFiles[0].url);
    }
  }, [qrFiles]);

  const handleSaveUpiConfig = async (e) => {
    e.preventDefault();
    if (!upiId.trim() || !payeeName.trim() || !qrImageUrl.trim()) {
      pushToast('Missing UPI details', 'Enter UPI ID, Payee Name, and upload a QR code image.', 'warning');
      return;
    }
    setSavingConfig(true);
    try {
      await adminApi.updatePaymentSettings({
        upiId: upiId.trim(),
        payeeName: payeeName.trim(),
        qrImageUrl: qrImageUrl.trim(),
        instructions: instructions.trim(),
      });
      pushToast('UPI QR configuration saved', 'Customers will now see this QR code for Online UPI payments.', 'success');
    } catch (err) {
      pushToast('Save failed', err?.message || 'Could not update UPI configuration.', 'warning');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleApprove = async (paymentId) => {
    setVerifyingId(paymentId);
    try {
      await adminApi.verifyPayment(paymentId, 'APPROVE', null);
      pushToast('Payment approved', 'Marked PAID and recorded 15% commission.', 'success');
      await loadAll();
    } catch (err) {
      pushToast('Approval failed', err?.message || 'Could not approve payment.', 'warning');
    } finally {
      setVerifyingId(null);
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectTarget || !rejectReason.trim()) return;
    setVerifyingId(rejectTarget.paymentId);
    try {
      await adminApi.verifyPayment(rejectTarget.paymentId, 'REJECT', rejectReason.trim());
      setRejectTarget(null);
      setRejectReason('');
      pushToast('Payment rejected', 'Customer has been notified.', 'info');
      await loadAll();
    } catch (err) {
      pushToast('Rejection failed', err?.message || 'Could not reject payment.', 'warning');
    } finally {
      setVerifyingId(null);
    }
  };

  const handleCreateSettlement = async (professionalId) => {
    setSettling(true);
    try {
      const today = getTodayISO();
      await adminApi.createSettlement({
        professionalId,
        periodStart: today,
        periodEnd: today,
        payoutMethod: 'BANK_TRANSFER',
      });
      pushToast('Settlement created', 'Created PENDING payout batch. Record payout once transferred.', 'success');
      await loadAll();
    } catch (err) {
      pushToast('Settlement failed', err?.message || 'Could not create settlement.', 'warning');
    } finally {
      setSettling(false);
    }
  };

  const handleMarkPaidSubmit = async (e) => {
    e.preventDefault();
    if (!payoutTarget || !payoutRef.trim()) return;
    setSettling(true);
    try {
      await adminApi.markSettlementPaid(payoutTarget.settlementId, {
        payoutMethod: payoutMethod.trim(),
        payoutReference: payoutRef.trim(),
      });
      setPayoutTarget(null);
      setPayoutRef('');
      pushToast('Settlement marked PAID', 'Ledger updated.', 'success');
      await loadAll();
    } catch (err) {
      pushToast('Update failed', err?.message || 'Could not mark settlement paid.', 'warning');
    } finally {
      setSettling(false);
    }
  };

  const filteredPayments = payments.filter((p) => {
    if (statusFilter === 'ALL') return true;
    if (statusFilter === 'CASH') return p.paymentMethod === 'CASH';
    return p.paymentStatus === statusFilter;
  });

  return (
    <AdminLayout
      title="Payments & Payouts"
      subtitle="Configure TAKUMI's UPI QR code, verify customer UPI submissions, track cash payments, and settle professional earnings."
      headerActions={
        <SecondaryButton size="sm" onClick={loadAll} loading={loading}>
          <RefreshCw className="w-4 h-4" />
          Refresh
        </SecondaryButton>
      }
    >
      {/* Commission & Earnings Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5 mb-8">
        <div className="rounded-takumi bg-white border border-sand p-5">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-cocoa">TAKUMI Commission (15%)</p>
          <p className="font-display text-3xl font-semibold text-brown tabular-nums mt-2">
            {formatCurrency(settlementOverview?.totalPlatformCommission ?? 0)}
          </p>
        </div>
        <div className="rounded-takumi bg-white border border-sand p-5">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-cocoa">Professional Earnings (85%)</p>
          <p className="font-display text-3xl font-semibold text-brown tabular-nums mt-2">
            {formatCurrency(settlementOverview?.totalProfessionalEarnings ?? 0)}
          </p>
        </div>
        <div className="rounded-takumi bg-white border border-sand p-5">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-cocoa">Total Settled Paid</p>
          <p className="font-display text-3xl font-semibold text-olive tabular-nums mt-2">
            {formatCurrency(settlementOverview?.totalSettledPaid ?? 0)}
          </p>
        </div>
      </div>

      {/* TAKUMI UPI QR Configuration */}
      <section className="rounded-takumi-lg ticket-surface p-5 sm:p-6 mb-8">
        <div className="flex items-center gap-2.5 mb-4">
          <QrCode className="w-5 h-5 text-terracotta" />
          <h2 className="font-display text-xl font-semibold text-brown">
            TAKUMI UPI QR Code Configuration
          </h2>
        </div>

        <form onSubmit={handleSaveUpiConfig} className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormInput
                label="Official TAKUMI UPI ID"
                placeholder="e.g., takumi@icici"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                required
              />
              <FormInput
                label="Payee Name"
                placeholder="e.g., TAKUMI Services"
                value={payeeName}
                onChange={(e) => setPayeeName(e.target.value)}
                required
              />
            </div>
            <UploadField
              label="Upload UPI QR Code Image"
              hint="Upload your official PNG/JPG UPI QR code image"
              accept="image/*"
              files={qrFiles}
              onChange={setQrFiles}
            />
            <TextAreaField
              label="Customer Instructions"
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
            />
            <PrimaryButton type="submit" loading={savingConfig}>
              Save UPI QR Configuration
            </PrimaryButton>
          </div>

          <div className="lg:col-span-4 rounded-takumi-sm bg-ivory/80 border border-sand p-4 flex flex-col items-center text-center">
            <p className="text-[11px] font-bold uppercase tracking-wider text-cocoa mb-2">Active QR Preview</p>
            {qrImageUrl ? (
              <img
                src={qrImageUrl}
                alt="Configured UPI QR"
                className="w-40 h-40 object-contain bg-white rounded-xl border border-sand p-2"
              />
            ) : (
              <div className="w-40 h-40 rounded-xl border border-dashed border-sand-deep flex items-center justify-center text-xs text-cocoa p-4">
                No QR image configured yet
              </div>
            )}
            {upiId && <p className="text-xs font-semibold text-brown mt-2">{upiId}</p>}
          </div>
        </form>
      </section>

      {/* Payment Verification & History */}
      <section className="mb-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold text-brown">
            Payment Submissions & Cash Records
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {['ALL', 'PENDING_VERIFICATION', 'CASH', 'PAID', 'CASH_COLLECTED', 'REJECTED'].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setStatusFilter(f)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors',
                  statusFilter === f
                    ? 'bg-brown text-cream border-brown'
                    : 'bg-white border-sand text-brown hover:bg-ivory'
                )}
              >
                {f.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>

        <ResponsiveTable
          rows={filteredPayments}
          emptyTitle="No payment records found"
          emptyDescription="Customer Cash and Online UPI payments will appear here."
          columns={[
            {
              key: 'ticket',
              label: 'Booking',
              render: (p) => (
                <div>
                  <p className="font-semibold text-brown tabular-nums">{p.ticketNumber}</p>
                  <p className="text-xs text-cocoa">{p.customerName} → {p.professionalName || 'Unassigned'}</p>
                </div>
              ),
            },
            {
              key: 'method',
              label: 'Method / UTR',
              render: (p) => (
                <div>
                  <p className="font-semibold text-brown">{p.paymentMethod === 'CASH' ? 'Cash' : 'UPI QR'}</p>
                  {p.utrNumber && <p className="text-xs text-cocoa tabular-nums">UTR: {p.utrNumber}</p>}
                </div>
              ),
            },
            {
              key: 'amount',
              label: 'Amount / Split',
              render: (p) => (
                <div>
                  <p className="font-semibold text-brown tabular-nums">{formatCurrency(p.grossAmount)}</p>
                  {p.commissionAmount != null && (
                    <p className="text-[11px] text-cocoa tabular-nums">
                      Fee {formatCurrency(p.commissionAmount)} · Pro {formatCurrency(p.professionalAmount)}
                    </p>
                  )}
                </div>
              ),
            },
            {
              key: 'status',
              label: 'Status',
              render: (p) => <StatusStamp status={p.paymentStatus} size="sm" flat />,
            },
            {
              key: 'actions',
              label: 'Actions',
              render: (p) => (
                <div className="flex flex-wrap items-center gap-2">
                  {p.screenshotUrl && (
                    <SecondaryButton
                      size="sm"
                      onClick={() =>
                        setLightbox({
                          title: `UPI Screenshot · ${p.ticketNumber}`,
                          subtitle: `UTR: ${p.utrNumber || 'N/A'}`,
                          url: p.screenshotUrl,
                        })
                      }
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Proof
                    </SecondaryButton>
                  )}
                  {p.paymentStatus === 'PENDING_VERIFICATION' && (
                    <>
                      <PrimaryButton
                        size="sm"
                        loading={verifyingId === p.paymentId}
                        onClick={() => handleApprove(p.paymentId)}
                      >
                        <Check className="w-3.5 h-3.5" />
                        Approve
                      </PrimaryButton>
                      <DestructiveButton
                        size="sm"
                        variant="soft"
                        onClick={() => {
                          setRejectTarget(p);
                          setRejectReason('');
                        }}
                      >
                        <X className="w-3.5 h-3.5" />
                        Reject
                      </DestructiveButton>
                    </>
                  )}
                </div>
              ),
            },
          ]}
          renderMobileCard={(p) => (
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-brown">{p.ticketNumber}</p>
                  <p className="text-xs text-cocoa">{p.customerName} · {p.paymentMethod}</p>
                </div>
                <StatusStamp status={p.paymentStatus} size="sm" flat />
              </div>
              <p className="text-sm font-semibold text-brown">{formatCurrency(p.grossAmount)}</p>
              {p.utrNumber && <p className="text-xs text-cocoa">UTR: {p.utrNumber}</p>}
              {p.paymentStatus === 'PENDING_VERIFICATION' && (
                <div className="flex gap-2 pt-1">
                  <PrimaryButton size="sm" onClick={() => handleApprove(p.paymentId)}>Approve</PrimaryButton>
                  <DestructiveButton size="sm" variant="soft" onClick={() => setRejectTarget(p)}>Reject</DestructiveButton>
                </div>
              )}
            </div>
          )}
        />
      </section>

      {/* Professional Payables & Settlements */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold text-brown">
          Professional Payable Balances & Settlements
        </h2>
        <ResponsiveTable
          rows={settlementOverview?.professionals || []}
          emptyTitle="No settled earnings yet"
          emptyDescription="Once payments are approved or cash is collected, professional balances appear here."
          columns={[
            { key: 'pro', label: 'Professional', render: (r) => <span className="font-semibold text-brown">{r.professionalName}</span> },
            { key: 'gross', label: 'Gross', render: (r) => formatCurrency(r.totalGrossAmount) },
            { key: 'comm', label: 'TAKUMI (15%)', render: (r) => formatCurrency(r.totalCommissionEarned) },
            { key: 'earn', label: 'Pro Share (85%)', render: (r) => formatCurrency(r.totalProfessionalEarnings) },
            { key: 'bal', label: 'Payable Balance', render: (r) => <span className="font-semibold text-brown">{formatCurrency(r.payableBalance)}</span> },
            {
              key: 'act',
              label: 'Settlement',
              render: (r) =>
                Number(r.payableBalance) > 0 ? (
                  <PrimaryButton size="sm" loading={settling} onClick={() => handleCreateSettlement(r.professionalId)}>
                    Create Settlement
                  </PrimaryButton>
                ) : (
                  <span className="text-xs text-cocoa">Settled</span>
                ),
            },
          ]}
        />

        {(settlementOverview?.settlements?.length || 0) > 0 && (
          <ResponsiveTable
            rows={settlementOverview.settlements}
            columns={[
              { key: 'ref', label: 'Reference', render: (s) => <span className="font-semibold text-brown">{s.settlementReference}</span> },
              { key: 'pro', label: 'Professional', render: (s) => s.professionalName },
              { key: 'net', label: 'Net Payout', render: (s) => formatCurrency(s.netPayoutAmount) },
              { key: 'status', label: 'Status', render: (s) => <StatusStamp status={s.settlementStatus} size="sm" flat /> },
              { key: 'at', label: 'Settled At', render: (s) => (s.settledAt ? formatDateTime(s.settledAt) : '—') },
              {
                key: 'act',
                label: 'Action',
                render: (s) =>
                  s.settlementStatus === 'PENDING' && (
                    <PrimaryButton size="sm" onClick={() => setPayoutTarget(s)}>
                      Record Payout
                    </PrimaryButton>
                  ),
              },
            ]}
          />
        )}
      </section>

      <Lightbox
        open={Boolean(lightbox)}
        onClose={() => setLightbox(null)}
        title={lightbox?.title}
        subtitle={lightbox?.subtitle}
        imageUrl={lightbox?.url}
      />

      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title="Reject UPI Payment"
        description={`Provide a clear reason for rejecting UTR ${rejectTarget?.utrNumber || ''}.`}
        size="sm"
      >
        <form onSubmit={handleRejectSubmit} className="space-y-4">
          <TextAreaField
            label="Rejection reason"
            placeholder="e.g., UTR not found in TAKUMI bank statement"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2">
            <SecondaryButton onClick={() => setRejectTarget(null)}>Cancel</SecondaryButton>
            <DestructiveButton type="submit" loading={verifyingId === rejectTarget?.paymentId}>
              Confirm Reject
            </DestructiveButton>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(payoutTarget)}
        onClose={() => setPayoutTarget(null)}
        title="Record Professional Settlement Payout"
        description={`Mark ${payoutTarget?.settlementReference || ''} (${formatCurrency(payoutTarget?.netPayoutAmount ?? 0)}) as PAID.`}
        size="sm"
      >
        <form onSubmit={handleMarkPaidSubmit} className="space-y-4">
          <FormInput
            label="Payout method"
            value={payoutMethod}
            onChange={(e) => setPayoutMethod(e.target.value)}
            required
          />
          <FormInput
            label="Bank / UPI payout reference"
            placeholder="e.g., NEFT-99887766"
            value={payoutRef}
            onChange={(e) => setPayoutRef(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2">
            <SecondaryButton onClick={() => setPayoutTarget(null)}>Cancel</SecondaryButton>
            <PrimaryButton type="submit" loading={settling}>Mark Settlement Paid</PrimaryButton>
          </div>
        </form>
      </Modal>
    </AdminLayout>
  );
}
