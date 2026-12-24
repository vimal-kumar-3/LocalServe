import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Award, Download, ExternalLink, Eye, FileText, Lock, Mail, MapPin, Phone } from 'lucide-react';
import { AdminLayout } from '../../components/layout/AppShell';
import { DestructiveButton, PrimaryButton, SecondaryButton } from '../../components/ui/Buttons';
import { StatusStamp } from '../../components/ui/StatusStamp';
import { ConfirmationDialog, Lightbox } from '../../components/ui/Modal';
import { TextAreaField } from '../../components/ui/FormFields';
import { EmptyState } from '../../components/ui/FeedbackStates';
import { useApp } from '../../context/AppContext';
import { adminApi } from '../../api/takumiApi';
import { formatDate } from '../../utils/format';

export function WorkerVerificationDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { workers, categories, updateWorkerVerification, pushToast } = useApp();

  const worker = workers.find((w) => w.id === id);
  const tradeName = categories.find((c) => c.id === worker?.trade)?.name || worker?.categoryName || worker?.trade;

  const [documents, setDocuments] = useState([]);
  const [blobUrls, setBlobUrls] = useState({});
  const [docsLoading, setDocsLoading] = useState(false);
  const [docsError, setDocsError] = useState('');

  const [lightboxItem, setLightboxItem] = useState(null);
  const [dialogType, setDialogType] = useState(null); // 'APPROVE' | 'CORRECTION' | 'REJECT'
  const [note, setNote] = useState('');
  const [noteError, setNoteError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!worker?.id) return;
    let active = true;
    const createdUrls = [];

    setDocsLoading(true);
    setDocsError('');
    setDocuments([]);
    setBlobUrls({});

    adminApi
      .getPrivateDocuments(worker.id)
      .then(async (docs) => {
        if (!active) return;
        const list = Array.isArray(docs) ? docs : [];
        setDocuments(list);

        const entries = await Promise.all(
          list.map(async (doc) => {
            try {
              const blob = await adminApi.fetchDocumentBlob(doc.documentId, false);
              const url = URL.createObjectURL(blob);
              createdUrls.push(url);
              return [doc.documentId, url];
            } catch {
              return [doc.documentId, null];
            }
          })
        );
        if (active) {
          setBlobUrls(Object.fromEntries(entries));
        }
      })
      .catch((err) => {
        if (active) {
          setDocsError(err?.message || 'Could not load uploaded verification documents from server.');
        }
      })
      .finally(() => {
        if (active) setDocsLoading(false);
      });

    return () => {
      active = false;
      createdUrls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [worker?.id]);

  const handleOpenOrDownload = async (doc, download = false) => {
    try {
      const blob = await adminApi.fetchDocumentBlob(doc.documentId, download);
      const url = URL.createObjectURL(blob);
      if (download) {
        const a = document.createElement('a');
        a.href = url;
        a.download = doc.originalFilename || `document-${doc.documentId}`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } else {
        window.open(url, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      pushToast('Document access failed', err?.message || 'Unable to retrieve document.', 'warning');
    }
  };

  if (!worker) {
    return (
      <AdminLayout title="Application not found">
        <EmptyState
          title="Could not find this applicant"
          description="Return to the verification queue to select another application."
          action={<PrimaryButton onClick={() => navigate('/admin/verification')}>Back to queue</PrimaryButton>}
        />
      </AdminLayout>
    );
  }

  const idDocs = documents.filter((d) => d.documentType === 'GOV_ID');
  const certDocs = documents.filter((d) => d.documentType === 'CERTIFICATE');
  const workPhotoDocs = documents.filter((d) => d.documentType === 'WORK_PHOTO');

  const isPdf = (doc) => String(doc?.mimeType || '').toLowerCase().includes('pdf');

  const handleConfirm = async () => {
    if ((dialogType === 'CORRECTION' || dialogType === 'REJECT') && !note.trim()) {
      setNoteError('Please enter a short note so the applicant understands the decision.');
      return;
    }
    setNoteError('');
    setBusy(true);
    try {
      await updateWorkerVerification(worker.id, dialogType, note.trim());
      setDialogType(null);
      setNote('');
    } finally {
      setBusy(false);
    }
  };

  const renderDocCard = (doc, subtitleLabel) => {
    const previewUrl = blobUrls[doc.documentId];
    const pdf = isPdf(doc);
    return (
      <div
        key={doc.documentId}
        className="rounded-takumi-sm border border-sand bg-ivory overflow-hidden flex flex-col"
      >
        {pdf ? (
          <div className="h-40 flex flex-col items-center justify-center bg-white/80 text-brown p-4">
            <FileText className="w-10 h-10 text-terracotta mb-2" />
            <p className="text-xs font-semibold text-center truncate max-w-full">
              {doc.originalFilename || 'PDF Document'}
            </p>
            <p className="text-[11px] text-cocoa mt-0.5">{doc.mimeType}</p>
          </div>
        ) : previewUrl ? (
          <button
            type="button"
            onClick={() =>
              setLightboxItem({
                title: doc.originalFilename || doc.documentType,
                subtitle: subtitleLabel,
                url: previewUrl,
              })
            }
            className="w-full h-40 bg-ivory overflow-hidden hover:opacity-95 transition-opacity"
          >
            <img
              src={previewUrl}
              alt={doc.originalFilename || doc.documentType}
              className="w-full h-full object-contain"
            />
          </button>
        ) : (
          <div className="h-40 flex items-center justify-center text-xs text-cocoa">
            {docsLoading ? 'Loading preview…' : 'Preview unavailable'}
          </div>
        )}

        <div className="px-3 py-2.5 bg-white border-t border-sand flex items-center justify-between gap-2 text-xs">
          <div className="min-w-0">
            <p className="font-semibold text-brown truncate">{doc.originalFilename || doc.documentType}</p>
            <p className="text-[11px] text-cocoa uppercase">{doc.documentType}</p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                !pdf && previewUrl
                  ? setLightboxItem({
                      title: doc.originalFilename || doc.documentType,
                      subtitle: subtitleLabel,
                      url: previewUrl,
                    })
                  : handleOpenOrDownload(doc, false)
              }
              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-sand hover:border-terracotta text-terracotta font-semibold"
              title="Open document"
            >
              {pdf ? <ExternalLink className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              Open
            </button>
            <button
              type="button"
              onClick={() => handleOpenOrDownload(doc, true)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-sand hover:border-brown text-brown font-semibold"
              title="Download document"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <AdminLayout
      title={worker.name}
      subtitle={`${tradeName} applicant · Applied ${formatDate(worker.appliedDate)}`}
      headerActions={<StatusStamp status={worker.applicationStatus} flat />}
    >
      <button
        type="button"
        onClick={() => navigate('/admin/verification')}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-cocoa hover:text-brown mb-5"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to verification queue
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Personal & Work Details */}
          <section className="rounded-takumi bg-white border border-sand p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-brown">
              Personal & trade details
            </h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-cocoa mt-0.5 shrink-0" />
                <div>
                  <dt className="text-xs text-cocoa">Email</dt>
                  <dd className="font-semibold text-brown break-all">{worker.email}</dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-cocoa mt-0.5 shrink-0" />
                <div>
                  <dt className="text-xs text-cocoa">Phone</dt>
                  <dd className="font-semibold text-brown tabular-nums">{worker.phone}</dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Award className="w-4 h-4 text-ochre-deep mt-0.5 shrink-0" />
                <div>
                  <dt className="text-xs text-cocoa">Trade & experience</dt>
                  <dd className="font-semibold text-brown">{tradeName} · {worker.experienceYears} yrs</dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-terracotta mt-0.5 shrink-0" />
                <div>
                  <dt className="text-xs text-cocoa">Service area</dt>
                  <dd className="font-semibold text-brown">{worker.area} ({worker.pinCode})</dd>
                </div>
              </div>
            </dl>
            {worker.bio && (
              <div className="pt-3 border-t border-sand">
                <p className="text-xs text-cocoa mb-1">Applicant introduction</p>
                <p className="text-sm text-brown leading-relaxed">{worker.bio}</p>
              </div>
            )}
            {worker.adminNote && (
              <div className="rounded-takumi-sm bg-terracotta-soft/50 border border-terracotta/30 p-3.5 text-sm">
                <p className="text-xs font-bold uppercase tracking-wider text-terracotta-deep mb-0.5">
                  Latest admin note
                </p>
                <p className="text-brown">{worker.adminNote}</p>
              </div>
            )}
          </section>

          {docsError && (
            <div role="alert" className="rounded-takumi-sm bg-brick-soft border border-brick-border p-4 text-sm text-brick font-medium">
              {docsError}
            </div>
          )}

          {/* Private ID Document Viewer */}
          <section className="rounded-takumi bg-white border border-sand p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-semibold text-brown">
                ID document
              </h2>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-olive-soft text-olive text-xs font-semibold">
                <Lock className="w-3.5 h-3.5" />
                Admin eyes only
              </span>
            </div>

            {docsLoading ? (
              <p className="text-sm text-cocoa">Loading uploaded ID document…</p>
            ) : idDocs.length > 0 ? (
              <div className="grid grid-cols-1 gap-3">
                {idDocs.map((doc) => renderDocCard(doc, `${worker.name} · Private ID document`))}
              </div>
            ) : !docsError ? (
              <p className="text-sm text-cocoa">No document uploaded.</p>
            ) : null}
          </section>

          {/* Certificates & Work Photo Gallery */}
          <section className="rounded-takumi bg-white border border-sand p-5 sm:p-6 space-y-5">
            <div>
              <h2 className="font-display text-xl font-semibold text-brown mb-3">
                Certificates
              </h2>
              {docsLoading ? (
                <p className="text-sm text-cocoa">Loading certificates…</p>
              ) : certDocs.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {certDocs.map((doc) => renderDocCard(doc, 'Trade / experience certificate'))}
                </div>
              ) : !docsError ? (
                <p className="text-sm text-cocoa">No document uploaded.</p>
              ) : null}
            </div>

            <div className="pt-4 border-t border-sand">
              <h2 className="font-display text-xl font-semibold text-brown mb-3">
                Work photo gallery
              </h2>
              {docsLoading ? (
                <p className="text-sm text-cocoa">Loading work sample photos…</p>
              ) : workPhotoDocs.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {workPhotoDocs.map((doc) => renderDocCard(doc, 'Submitted work sample'))}
                </div>
              ) : !docsError ? (
                <p className="text-sm text-cocoa">No document uploaded.</p>
              ) : null}
            </div>
          </section>
        </div>

        {/* Right Sticky Decision Panel */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 rounded-takumi bg-ivory border border-sand-deep p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-xl font-semibold text-brown">
            Verification decision
          </h2>
          <p className="text-sm text-cocoa leading-relaxed">
            Confirm identity clarity and trade readiness before approving this worker to accept customer service tickets.
          </p>

          <div className="space-y-2.5 pt-2">
            <PrimaryButton
              fullWidth
              size="lg"
              onClick={() => {
                setNote('');
                setDialogType('APPROVE');
              }}
            >
              Approve application
            </PrimaryButton>
            <SecondaryButton
              fullWidth
              onClick={() => {
                setNote('');
                setNoteError('');
                setDialogType('CORRECTION');
              }}
            >
              Request correction
            </SecondaryButton>
            <DestructiveButton
              fullWidth
              variant="soft"
              onClick={() => {
                setNote('');
                setNoteError('');
                setDialogType('REJECT');
              }}
            >
              Reject application
            </DestructiveButton>
          </div>
        </aside>
      </div>

      <Lightbox
        open={Boolean(lightboxItem)}
        onClose={() => setLightboxItem(null)}
        title={lightboxItem?.title}
        subtitle={lightboxItem?.subtitle}
        imageUrl={lightboxItem?.url}
      />

      <ConfirmationDialog
        open={Boolean(dialogType)}
        onClose={() => setDialogType(null)}
        onConfirm={handleConfirm}
        loading={busy}
        destructive={dialogType === 'REJECT'}
        title={
          dialogType === 'APPROVE'
            ? 'Approve this worker application?'
            : dialogType === 'CORRECTION'
              ? 'Request application correction?'
              : 'Reject this application?'
        }
        message={
          dialogType === 'APPROVE'
            ? `${worker.name} will become ACTIVE and immediately able to accept ${tradeName} service tickets.`
            : 'Please provide a clear note explaining what the applicant needs to fix or why it was rejected.'
        }
        confirmLabel={
          dialogType === 'APPROVE'
            ? 'Approve worker'
            : dialogType === 'CORRECTION'
              ? 'Send correction request'
              : 'Reject application'
        }
      >
        {(dialogType === 'CORRECTION' || dialogType === 'REJECT') && (
          <TextAreaField
            label="Admin note"
            placeholder="Explain clearly for the applicant…"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            error={noteError}
            required
          />
        )}
      </ConfirmationDialog>
    </AdminLayout>
  );
}
