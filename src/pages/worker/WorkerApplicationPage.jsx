import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Lock, Save } from 'lucide-react';
import { PublicLayout } from '../../components/layout/AppShell';
import { PrimaryButton, SecondaryButton } from '../../components/ui/Buttons';
import { FormInput, SelectInput, TextAreaField, UploadField } from '../../components/ui/FormFields';
import { useApp } from '../../context/AppContext';
import { clearWorkerDraft, loadWorkerDraft, saveWorkerDraft } from '../../api/takumiApi';
import { isValidEmail, isValidPhone, isValidPinCode } from '../../utils/validation';
import { cn } from '../../utils/format';

const STEPS = [
  { num: 1, label: 'Account information' },
  { num: 2, label: 'Work details' },
  { num: 3, label: 'Document uploads' },
  { num: 4, label: 'Review & submit' },
];

export function WorkerApplicationPage() {
  const { categories, areas, workers, submitWorkerApplication, pushToast } = useApp();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const editingWorkerId = searchParams.get('edit');
  const existingWorker = editingWorkerId ? workers.find((w) => w.id === editingWorkerId) : null;

  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState(() => {
    if (existingWorker) {
      return {
        name: existingWorker.name || '',
        email: existingWorker.email || '',
        phone: existingWorker.phone || '',
        trade: existingWorker.trade || categories[0]?.id || '',
        experienceYears: String(existingWorker.experienceYears ?? ''),
        area: existingWorker.area || areas[0]?.name || '',
        pinCode: existingWorker.pinCode || areas[0]?.pin || '',
        bio: existingWorker.bio || '',
        idDocuments: existingWorker.idDocument ? [existingWorker.idDocument] : [],
        certificates: existingWorker.certificates || [],
        workPhotos: existingWorker.workPhotos || [],
      };
    }
    const saved = loadWorkerDraft();
    return (
      saved || {
        name: '',
        email: '',
        phone: '',
        password: '',
        trade: categories[0]?.id || 'electrician',
        experienceYears: '',
        area: areas[0]?.name || 'Indiranagar',
        pinCode: areas[0]?.pin || '560038',
        bio: '',
        idDocuments: [],
        certificates: [],
        workPhotos: [],
      }
    );
  });

  // Auto-save draft silently for new applications
  useEffect(() => {
    if (!editingWorkerId) {
      saveWorkerDraft(form);
    }
  }, [form, editingWorkerId]);

  const setField = (k, v) => {
    setForm((prev) => ({ ...prev, [k]: v }));
    if (errors[k]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[k];
        return next;
      });
    }
  };

  const validateStep = (targetStep) => {
    const next = {};
    if (targetStep === 1) {
      if (!form.name.trim()) next.name = 'Enter your full name.';
      if (!isValidEmail(form.email)) next.email = 'Enter a valid email address.';
      if (!isValidPhone(form.phone)) next.phone = 'Enter a valid 10-digit mobile number.';
      if (!editingWorkerId && (!form.password || form.password.length < 6)) {
        next.password = 'Create a password with at least 6 characters.';
      }
    } else if (targetStep === 2) {
      if (!form.trade) next.trade = 'Choose your primary trade.';
      if (!form.experienceYears || Number(form.experienceYears) < 0) {
        next.experienceYears = 'Enter years of hands-on experience.';
      }
      if (!form.area) next.area = 'Select your main service area.';
      if (!isValidPinCode(form.pinCode)) next.pinCode = 'Enter a 6-digit PIN code.';
    } else if (targetStep === 3) {
      if (!form.idDocuments || form.idDocuments.length === 0) {
        next.idDocuments = 'Please upload a clear photo or scan of your government ID.';
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleNext = () => {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(4, s + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveDraft = () => {
    saveWorkerDraft(form);
    pushToast('Draft saved locally', 'You can return anytime on this browser to finish your application.', 'info');
  };

  const handleSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        trade: form.trade,
        experienceYears: Number(form.experienceYears) || 0,
        area: form.area,
        pinCode: form.pinCode.trim(),
        bio: form.bio.trim(),
        idDocument: form.idDocuments[0],
        certificates: form.certificates,
        workPhotos: form.workPhotos,
      };
      const workerId = await submitWorkerApplication(payload, editingWorkerId);
      clearWorkerDraft();
      navigate(`/worker/status?id=${encodeURIComponent(workerId)}`);
    } finally {
      setSubmitting(false);
    }
  };

  const tradeName = categories.find((c) => c.id === form.trade)?.name || form.trade;

  return (
    <PublicLayout>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-12">
        <button
          type="button"
          onClick={() => (step > 1 ? setStep(step - 1) : navigate(-1))}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-cocoa hover:text-brown mb-5"
        >
          <ArrowLeft className="w-4 h-4" />
          {step > 1 ? 'Previous step' : 'Back'}
        </button>

        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-terracotta mb-1.5">
            {existingWorker ? 'Update application' : 'Join Takumi'} · Step {step} of 4
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-brown tracking-tight">
            {STEPS[step - 1].label}
          </h1>

          {existingWorker?.adminNote && (
            <div className="mt-4 rounded-takumi-sm bg-terracotta-soft/55 border border-terracotta/40 px-4 py-3 text-sm text-brown">
              <p className="text-xs font-bold uppercase tracking-wider text-terracotta-deep mb-1">
                Admin note to fix
              </p>
              <p>{existingWorker.adminNote}</p>
            </div>
          )}

          {/* 4-Step Progress Bar */}
          <ol className="mt-6 grid grid-cols-4 gap-2" aria-label="Application steps">
            {STEPS.map((s) => {
              const done = step > s.num;
              const current = step === s.num;
              return (
                <li key={s.num}>
                  <div
                    className={cn(
                      'h-2 rounded-full transition-colors duration-300',
                      done || current ? 'bg-terracotta' : 'bg-sand'
                    )}
                  />
                  <span
                    className={cn(
                      'hidden sm:flex items-center gap-1 text-xs font-semibold mt-2',
                      current ? 'text-brown' : done ? 'text-olive' : 'text-cocoa-light'
                    )}
                  >
                    {done && <Check className="w-3.5 h-3.5 shrink-0" />}
                    <span className="truncate">{s.label}</span>
                  </span>
                </li>
              );
            })}
          </ol>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="rounded-takumi-lg ticket-surface p-6 sm:p-8 space-y-6"
          >
            {step === 1 && (
              <>
                <p className="text-sm text-cocoa leading-relaxed">
                  Tell us how our admin team can reach you during verification and once you begin taking jobs.
                </p>
                <div className="space-y-4">
                  <FormInput
                    label="Full name"
                    required
                    placeholder="e.g., Deepak Sharma"
                    value={form.name}
                    onChange={(e) => setField('name', e.target.value)}
                    error={errors.name}
                  />
                  <FormInput
                    label="Email address"
                    type="email"
                    required
                    placeholder="name@example.com"
                    value={form.email}
                    onChange={(e) => setField('email', e.target.value)}
                    error={errors.email}
                  />
                  <FormInput
                    label="Mobile number"
                    type="tel"
                    required
                    placeholder="+91 98450 00000"
                    hint="Used for job coordination once you accept a customer ticket."
                    value={form.phone}
                    onChange={(e) => setField('phone', e.target.value)}
                    error={errors.phone}
                  />
                  {!editingWorkerId && (
                    <FormInput
                      label="Account password"
                      type="password"
                      required
                      placeholder="Minimum 6 characters"
                      value={form.password || ''}
                      onChange={(e) => setField('password', e.target.value)}
                      error={errors.password}
                    />
                  )}
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <p className="text-sm text-cocoa leading-relaxed">
                  We send you local service tickets that match your trade and service neighborhood.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <SelectInput
                    label="Primary trade"
                    required
                    value={form.trade}
                    onChange={(e) => setField('trade', e.target.value)}
                    options={categories.filter((c) => c.active).map((c) => ({ value: c.id, label: c.name }))}
                    error={errors.trade}
                  />
                  <FormInput
                    label="Years of experience"
                    type="number"
                    min="0"
                    max="60"
                    required
                    placeholder="e.g., 6"
                    value={form.experienceYears}
                    onChange={(e) => setField('experienceYears', e.target.value)}
                    error={errors.experienceYears}
                  />
                  <SelectInput
                    label="Primary service area"
                    required
                    value={form.area}
                    onChange={(e) => {
                      const match = areas.find((a) => a.name === e.target.value);
                      setField('area', e.target.value);
                      if (match) setField('pinCode', match.pin);
                    }}
                    options={areas.map((a) => ({ value: a.name, label: a.name }))}
                    error={errors.area}
                  />
                  <FormInput
                    label="PIN code"
                    required
                    maxLength={6}
                    inputMode="numeric"
                    value={form.pinCode}
                    onChange={(e) => setField('pinCode', e.target.value.replace(/\D/g, '').slice(0, 6))}
                    error={errors.pinCode}
                  />
                </div>
                <TextAreaField
                  label="Short introduction (optional)"
                  placeholder="Example: Residential carpenter focused on door hinges, locks, shelving, and tidy finish work."
                  value={form.bio}
                  onChange={(e) => setField('bio', e.target.value)}
                />
              </>
            )}

            {step === 3 && (
              <>
                {/* Mandatory trustworthy privacy callout */}
                <div className="rounded-takumi-sm bg-olive-soft/80 border border-olive-border px-4 py-3.5 flex items-start gap-3">
                  <Lock className="w-4 h-4 text-olive mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-brown">
                      Only our admin team sees your ID. It is never shown to customers.
                    </p>
                    <p className="text-xs text-cocoa mt-0.5">
                      Make sure all four corners, your photo, and full name are clear and readable.
                    </p>
                  </div>
                </div>

                <UploadField
                  label="Government photo ID"
                  required
                  helperText="Accepted: JPG, PNG, or PDF. Clear daylight photo recommended."
                  files={form.idDocuments}
                  onChange={(files) => setField('idDocuments', files)}
                  error={errors.idDocuments}
                />

                <UploadField
                  label="Trade certificate or workshop letter (optional)"
                  helperText="Add up to 2 documents if you hold a trade license or certification."
                  multiple
                  maxFiles={2}
                  files={form.certificates}
                  onChange={(files) => setField('certificates', files)}
                />

                <UploadField
                  label="Photos of recent work (optional)"
                  helperText="Add up to 3 photos showing tidy installations or completed repairs."
                  accept="image/*"
                  multiple
                  maxFiles={3}
                  files={form.workPhotos}
                  onChange={(files) => setField('workPhotos', files)}
                />
              </>
            )}

            {step === 4 && (
              <>
                <p className="text-sm text-cocoa leading-relaxed">
                  Please check your details before submitting. Our admin team reviews every application carefully.
                </p>

                <div className="rounded-takumi bg-ivory/75 border border-sand p-5 space-y-4 text-sm">
                  <div className="flex justify-between gap-4 border-b border-sand pb-3">
                    <span className="text-cocoa">Full name</span>
                    <span className="font-semibold text-brown text-right">{form.name}</span>
                  </div>
                  <div className="flex justify-between gap-4 border-b border-sand pb-3">
                    <span className="text-cocoa">Contact</span>
                    <span className="font-semibold text-brown text-right">{form.email}<br />{form.phone}</span>
                  </div>
                  <div className="flex justify-between gap-4 border-b border-sand pb-3">
                    <span className="text-cocoa">Trade & experience</span>
                    <span className="font-semibold text-brown text-right">{tradeName} · {form.experienceYears} yrs</span>
                  </div>
                  <div className="flex justify-between gap-4 border-b border-sand pb-3">
                    <span className="text-cocoa">Service area</span>
                    <span className="font-semibold text-brown text-right">{form.area} ({form.pinCode})</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-cocoa">Uploads attached</span>
                    <span className="font-semibold text-brown text-right">
                      {form.idDocuments.length} ID · {form.certificates.length} certificate(s) · {form.workPhotos.length} work photo(s)
                    </span>
                  </div>
                </div>
              </>
            )}

            {/* Footer Navigation */}
            <div className="pt-4 border-t border-sand flex flex-wrap items-center justify-between gap-3">
              {!existingWorker ? (
                <SecondaryButton size="sm" onClick={handleSaveDraft}>
                  <Save className="w-4 h-4" />
                  Save draft
                </SecondaryButton>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-3">
                {step > 1 && (
                  <SecondaryButton onClick={() => setStep(step - 1)} disabled={submitting}>
                    Back
                  </SecondaryButton>
                )}
                {step < 4 ? (
                  <PrimaryButton onClick={handleNext}>
                    Continue
                    <ArrowRight className="w-4 h-4" />
                  </PrimaryButton>
                ) : (
                  <PrimaryButton size="lg" loading={submitting} onClick={handleSubmit}>
                    {existingWorker ? 'Resubmit application' : 'Submit application'}
                    <ArrowRight className="w-4 h-4" />
                  </PrimaryButton>
                )}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </PublicLayout>
  );
}
