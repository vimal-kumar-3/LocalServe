import React, { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  LocateFixed,
  MapPin,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { PublicLayout } from '../../components/layout/AppShell';
import { ServiceArtwork } from '../../components/brand/ServiceArtwork';
import { PrimaryButton, SecondaryButton } from '../../components/ui/Buttons';
import { FormInput, SelectInput, TextAreaField, UploadField } from '../../components/ui/FormFields';
import { ServiceAreaMap } from '../../components/ui/ServiceAreaMap';
import { StatusStamp } from '../../components/ui/StatusStamp';
import { useApp } from '../../context/AppContext';
import { TIME_SLOTS, cn, formatCurrency, formatDate, getTodayISO } from '../../utils/format';
import { validateBookingStep1, validateBookingStep2 } from '../../utils/validation';

const STEPS = [
  { num: 1, title: 'What needs fixing?' },
  { num: 2, title: 'Where and when?' },
  { num: 3, title: 'Review ticket' },
];

export function BookingWizardPage() {
  const { categories, areas, user, createBooking, pushToast } = useApp();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const activeCategories = useMemo(() => categories.filter((c) => c.active), [categories]);
  const initialService = searchParams.get('service') || '';
  const initialWork = searchParams.get('work') || '';

  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    categoryId: activeCategories.some((c) => c.id === initialService)
      ? initialService
      : activeCategories[0]?.id || '',
    workType: initialWork,
    description: '',
    photos: [],
    customerName: user?.name || 'Ananya Nair',
    address: user?.defaultAddress || '',
    landmark: '',
    area: user?.defaultArea || areas[0]?.name || '',
    pinCode: user?.defaultPin || areas[0]?.pin || '',
    phone: user?.phone || '',
    coords:
      areas.find((a) => a.name === (user?.defaultArea || areas[0]?.name))?.coords || {
        x: 64,
        y: 42,
      },
    date: getTodayISO(),
    timeSlot: TIME_SLOTS[1],
  });

  const selectedCategory = activeCategories.find((c) => c.id === form.categoryId);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleUseCurrentLocation = () => {
    const matchedArea = areas[0];
    setForm((prev) => ({
      ...prev,
      area: matchedArea.name,
      pinCode: matchedArea.pin,
      coords: matchedArea.coords,
      address: prev.address || 'No. 14, 2nd Cross, Defence Colony',
      landmark: prev.landmark || matchedArea.landmarks[0],
    }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next.area;
      delete next.pinCode;
      delete next.address;
      return next;
    });
    pushToast(
      'Location pinned (preview)',
      `Centered on ${matchedArea.name}. You can tap the map to adjust the pin.`,
      'info'
    );
  };

  const handleNext = () => {
    if (step === 1) {
      const v = validateBookingStep1(form);
      if (Object.keys(v).length > 0) {
        setErrors(v);
        return;
      }
      setErrors({});
      setStep(2);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (step === 2) {
      const v = validateBookingStep2(form);
      if (Object.keys(v).length > 0) {
        setErrors(v);
        return;
      }
      setErrors({});
      setStep(3);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const created = await createBooking(form);
      navigate(`/book/success/${created.id}`, { state: { booking: created } });
    } catch {
      pushToast('Could not create ticket', 'Please review your entries and try again.', 'error');
      setSubmitting(false);
    }
  };

  // Next 6 days for friendly quick date chips
  const dateOptions = useMemo(() => {
    const list = [];
    const base = new Date();
    for (let i = 0; i < 6; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      list.push({
        iso,
        top: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : new Intl.DateTimeFormat('en-IN', { weekday: 'short' }).format(d),
        bottom: new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' }).format(d),
      });
    }
    return list;
  }, []);

  return (
    <PublicLayout hideFooter>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 pb-16">
        {/* Top Back Link */}
        <button
          type="button"
          onClick={() => (step > 1 ? setStep(step - 1) : navigate(-1))}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-cocoa hover:text-brown mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          {step > 1 ? 'Back to previous step' : 'Back'}
        </button>

        {/* Heading & Step Indicator */}
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-terracotta mb-1.5">
            New service ticket · Step {step} of 3
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-brown tracking-tight">
            {STEPS[step - 1].title}
          </h1>

          {/* 3-Step Ticket Progress */}
          <ol className="mt-6 grid grid-cols-3 gap-2 sm:gap-4" aria-label="Booking progress">
            {STEPS.map((s) => {
              const done = step > s.num;
              const current = step === s.num;
              return (
                <li key={s.num}>
                  <button
                    type="button"
                    disabled={s.num > step}
                    onClick={() => s.num < step && setStep(s.num)}
                    className={cn(
                      'w-full text-left flex flex-col gap-2 group',
                      s.num > step ? 'cursor-default' : 'cursor-pointer'
                    )}
                  >
                    <div
                      className={cn(
                        'h-2 rounded-full transition-colors duration-300',
                        done || current ? 'bg-terracotta' : 'bg-sand'
                      )}
                    />
                    <span
                      className={cn(
                        'text-xs font-semibold flex items-center gap-1.5',
                        current ? 'text-brown' : done ? 'text-olive' : 'text-cocoa-light'
                      )}
                    >
                      {done && <Check className="w-3.5 h-3.5 shrink-0" />}
                      <span className="truncate">{s.title}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Step Content */}
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.section
              key="step-1"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="rounded-takumi-lg ticket-surface p-5 sm:p-8 space-y-7"
            >
              {/* Category Selector */}
              <div>
                <p className="text-sm font-semibold text-brown mb-3">
                  Service category <span className="text-terracotta">*</span>
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  {activeCategories.map((cat) => {
                    const selected = form.categoryId === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          updateField('categoryId', cat.id);
                          if (form.categoryId !== cat.id) updateField('workType', '');
                        }}
                        aria-pressed={selected}
                        className={cn(
                          'group rounded-takumi p-3 text-left border transition-all flex flex-col gap-2',
                          selected
                            ? 'bg-terracotta-soft/45 border-terracotta ring-1 ring-terracotta/40'
                            : 'bg-cream/60 border-sand hover:border-sand-deep hover:bg-ivory/70'
                        )}
                      >
                        <ServiceArtwork category={cat} size="md" className="w-full h-20" />
                        <div>
                          <p className="font-display text-sm sm:text-base font-semibold text-brown leading-tight">
                            {cat.name}
                          </p>
                          <p className="text-[11px] text-cocoa tabular-nums mt-0.5">
                            from {formatCurrency(cat.startingPrice)}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
                {errors.categoryId && (
                  <p role="alert" className="text-xs font-medium text-brick mt-2">
                    {errors.categoryId}
                  </p>
                )}
              </div>

              {/* Type of work */}
              <div className="space-y-3">
                <FormInput
                  label="Type of work"
                  required
                  placeholder={
                    selectedCategory?.workTypes?.[0] || 'Describe the repair you need'
                  }
                  value={form.workType}
                  onChange={(e) => updateField('workType', e.target.value)}
                  error={errors.workType}
                />

                {selectedCategory?.workTypes?.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-cocoa mb-2">Common suggestions:</p>
                    <div className="flex flex-wrap gap-2">
                      {selectedCategory.workTypes.map((wt) => {
                        const active = form.workType === wt;
                        return (
                          <button
                            key={wt}
                            type="button"
                            onClick={() => updateField('workType', wt)}
                            className={cn(
                              'px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors',
                              active
                                ? 'bg-brown text-cream border-brown'
                                : 'bg-ivory border-sand text-brown hover:border-terracotta/50'
                            )}
                          >
                            {wt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Optional description */}
              <TextAreaField
                label="Brief description (optional)"
                rows={3}
                placeholder="Share helpful details like brand, noise, room location, or what started happening."
                value={form.description}
                onChange={(e) => updateField('description', e.target.value)}
              />

              {/* Optional photo upload */}
              <UploadField
                label="Photo of the issue (optional)"
                helperText="Add up to 3 clear photos so the assigned professional brings the right tools."
                accept="image/*"
                multiple
                maxFiles={3}
                files={form.photos}
                onChange={(files) => updateField('photos', files)}
              />

              <div className="pt-3 border-t border-sand flex justify-end">
                <PrimaryButton size="lg" onClick={handleNext}>
                  Continue to address & time
                  <ArrowRight className="w-4 h-4" />
                </PrimaryButton>
              </div>
            </motion.section>
          )}

          {step === 2 && (
            <motion.section
              key="step-2"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="rounded-takumi-lg ticket-surface p-5 sm:p-8 space-y-7"
            >
              {/* Address & Contact */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-xl font-semibold text-brown">
                    Service location
                  </h2>
                  <button
                    type="button"
                    onClick={handleUseCurrentLocation}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-terracotta hover:text-terracotta-deep px-3 py-2 rounded-lg bg-terracotta-soft/45 border border-terracotta/25 transition-colors"
                  >
                    <LocateFixed className="w-3.5 h-3.5" />
                    Use current location
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormInput
                    label="House / flat address"
                    required
                    placeholder="No. 14, 2nd Cross, Defence Colony"
                    value={form.address}
                    onChange={(e) => updateField('address', e.target.value)}
                    error={errors.address}
                    className="sm:col-span-2"
                  />
                  <FormInput
                    label="Landmark (optional)"
                    placeholder="Near park gate, opposite bakery"
                    value={form.landmark}
                    onChange={(e) => updateField('landmark', e.target.value)}
                  />
                  <SelectInput
                    label="Area"
                    required
                    value={form.area}
                    onChange={(e) => {
                      const nextArea = areas.find((a) => a.name === e.target.value);
                      updateField('area', e.target.value);
                      if (nextArea) {
                        setForm((prev) => ({
                          ...prev,
                          area: nextArea.name,
                          pinCode: nextArea.pin,
                          coords: nextArea.coords,
                        }));
                      }
                    }}
                    options={areas.map((a) => ({ value: a.name, label: a.name }))}
                    error={errors.area}
                  />
                  <FormInput
                    label="PIN code"
                    required
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="560038"
                    value={form.pinCode}
                    onChange={(e) =>
                      updateField('pinCode', e.target.value.replace(/\D/g, '').slice(0, 6))
                    }
                    error={errors.pinCode}
                  />
                  <FormInput
                    label="Phone number"
                    required
                    type="tel"
                    placeholder="+91 98451 67230"
                    leftIcon={<Phone className="w-4 h-4" />}
                    value={form.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                    error={errors.phone}
                  />
                </div>

                {/* Interactive Map */}
                <ServiceAreaMap
                  coords={form.coords}
                  selectedArea={form.area}
                  addressLabel={form.address}
                  interactive
                  onChangeCoords={(c) => updateField('coords', c)}
                  onAreaSelect={(areaObj) => {
                    setForm((prev) => ({
                      ...prev,
                      area: areaObj.name,
                      pinCode: areaObj.pin,
                    }));
                  }}
                />
              </div>

              {/* Date Selection */}
              <div className="space-y-3 pt-4 border-t border-sand">
                <h2 className="font-display text-xl font-semibold text-brown flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-terracotta" aria-hidden="true" />
                  Preferred date
                </h2>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                  {dateOptions.map((d) => {
                    const selected = form.date === d.iso;
                    return (
                      <button
                        key={d.iso}
                        type="button"
                        onClick={() => updateField('date', d.iso)}
                        aria-pressed={selected}
                        className={cn(
                          'rounded-takumi-sm border px-2 py-3 text-center transition-colors min-h-[62px]',
                          selected
                            ? 'bg-terracotta text-white border-terracotta-deep shadow-button'
                            : 'bg-cream border-sand text-brown hover:border-terracotta/50 hover:bg-ivory'
                        )}
                      >
                        <span className={cn('block text-xs font-semibold', selected ? 'text-white/90' : 'text-cocoa')}>
                          {d.top}
                        </span>
                        <span className="block text-sm font-bold tabular-nums mt-0.5">{d.bottom}</span>
                      </button>
                    );
                  })}
                </div>
                {errors.date && (
                  <p role="alert" className="text-xs font-medium text-brick">
                    {errors.date}
                  </p>
                )}
              </div>

              {/* Time Slot Selection */}
              <div className="space-y-3">
                <h2 className="font-display text-xl font-semibold text-brown flex items-center gap-2">
                  <Clock className="w-5 h-5 text-terracotta" aria-hidden="true" />
                  Preferred arrival window
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {TIME_SLOTS.map((slot) => {
                    const selected = form.timeSlot === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => updateField('timeSlot', slot)}
                        aria-pressed={selected}
                        className={cn(
                          'px-4 py-3 rounded-takumi-sm border text-sm font-semibold transition-colors min-h-[46px] tabular-nums',
                          selected
                            ? 'bg-brown text-cream border-brown'
                            : 'bg-white border-sand-deep text-brown hover:bg-ivory hover:border-cocoa/60'
                        )}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>
                {errors.timeSlot && (
                  <p role="alert" className="text-xs font-medium text-brick">
                    {errors.timeSlot}
                  </p>
                )}
              </div>

              <div className="pt-4 border-t border-sand flex flex-wrap items-center justify-between gap-3">
                <SecondaryButton onClick={() => setStep(1)}>
                  <ArrowLeft className="w-4 h-4" />
                  Back
                </SecondaryButton>
                <PrimaryButton size="lg" onClick={handleNext}>
                  Review service ticket
                  <ArrowRight className="w-4 h-4" />
                </PrimaryButton>
              </div>
            </motion.section>
          )}

          {step === 3 && (
            <motion.section
              key="step-3"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              {/* Signature Printable Service Ticket Summary */}
              <div className="rounded-takumi-lg ticket-surface overflow-hidden">
                <div className="bg-ivory border-b border-sand px-6 py-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <ServiceArtwork category={selectedCategory} size="sm" />
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-cocoa">
                        Draft service ticket
                      </p>
                      <h2 className="font-display text-2xl font-semibold text-brown">
                        {selectedCategory?.name}
                      </h2>
                    </div>
                  </div>
                  <StatusStamp status="REQUESTED" />
                </div>

                <div className="p-6 sm:p-8 space-y-6">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-cocoa">
                      Work requested
                    </p>
                    <p className="text-lg font-semibold text-brown mt-1">{form.workType}</p>
                    {form.description && (
                      <p className="text-sm text-cocoa mt-1.5 leading-relaxed">{form.description}</p>
                    )}
                    {form.photos.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {form.photos.map((p) => (
                          <img
                            key={p.id || p.name}
                            src={p.url}
                            alt={p.name}
                            className="w-16 h-16 rounded-lg object-cover border border-sand"
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="ticket-perforation-x" />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
                    <div className="flex items-start gap-3">
                      <MapPin className="w-4 h-4 text-terracotta mt-0.5 shrink-0" />
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-cocoa">
                          Address
                        </p>
                        <p className="font-semibold text-brown mt-0.5">{form.address}</p>
                        {form.landmark && <p className="text-cocoa">{form.landmark}</p>}
                        <p className="text-cocoa">
                          {form.area} — {form.pinCode}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Calendar className="w-4 h-4 text-terracotta mt-0.5 shrink-0" />
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-cocoa">
                          Date & window
                        </p>
                        <p className="font-semibold text-brown mt-0.5">
                          {formatDate(form.date, { weekday: 'short' })}
                        </p>
                        <p className="text-cocoa tabular-nums">{form.timeSlot}</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Phone className="w-4 h-4 text-terracotta mt-0.5 shrink-0" />
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-cocoa">
                          Contact
                        </p>
                        <p className="font-semibold text-brown mt-0.5">{form.customerName}</p>
                        <p className="text-cocoa tabular-nums">{form.phone}</p>
                      </div>
                    </div>

                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-cocoa">
                        Starting price estimate
                      </p>
                      <p className="font-display text-2xl font-semibold text-brown tabular-nums mt-0.5">
                        {formatCurrency(selectedCategory?.startingPrice)}
                      </p>
                      <p className="text-xs text-cocoa">
                        Final amount confirmed after inspection. Pay after the job.
                      </p>
                    </div>
                  </div>

                  <div className="rounded-takumi-sm bg-ivory/80 border border-sand px-4 py-3 flex items-start gap-3 text-xs text-brown">
                    <ShieldCheck className="w-4 h-4 text-olive shrink-0 mt-0.5" />
                    <p className="leading-relaxed">
                      Your request goes directly to verified local{' '}
                      <strong>{selectedCategory?.name.toLowerCase()}</strong> professionals in{' '}
                      <strong>{form.area}</strong>. The first available professional to accept takes the ticket—no manual browsing required.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <SecondaryButton onClick={() => setStep(2)} disabled={submitting}>
                  <ArrowLeft className="w-4 h-4" />
                  Edit details
                </SecondaryButton>
                <PrimaryButton size="lg" loading={submitting} onClick={handleSubmit}>
                  Book this service
                  <ArrowRight className="w-4 h-4" />
                </PrimaryButton>
              </div>
              <p className="text-xs text-cocoa text-right">
                Preview mode: tickets are saved locally in this browser until backend integration is connected.
              </p>
            </motion.section>
          )}
        </AnimatePresence>
      </div>
    </PublicLayout>
  );
}
