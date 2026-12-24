import React, { useRef, useState } from 'react';
import { Award, Camera, Eye, MapPin, Phone, Save, Star, Trash2 } from 'lucide-react';
import { WorkerLayout } from '../../components/layout/AppShell';
import { PrimaryButton, SecondaryButton } from '../../components/ui/Buttons';
import { FormInput, TextAreaField, UploadField } from '../../components/ui/FormFields';
import { StatusStamp } from '../../components/ui/StatusStamp';
import { Lightbox } from '../../components/ui/Modal';
import { useApp } from '../../context/AppContext';
import { formatDate } from '../../utils/format';

export function WorkerProfilePage() {
  const { user, workers, categories, updateWorkerProfile } = useApp();
  const worker =
    workers.find((w) => (user?.userId != null && w.userId === user.userId) || w.id === user?.id) ||
    workers.find((w) => w.applicationStatus === 'APPROVED') ||
    workers[0];
  const tradeName = categories.find((c) => c.id === worker?.trade)?.name || worker?.trade;

  const pfpInputRef = useRef(null);
  const [avatarUrl, setAvatarUrl] = useState(worker?.avatarUrl || '');
  const [bio, setBio] = useState(worker?.bio || '');
  const [phone, setPhone] = useState(worker?.phone || '');
  const [workPhotos, setWorkPhotos] = useState(worker?.workPhotos || []);
  const [saving, setSaving] = useState(false);
  const [lightbox, setLightbox] = useState(null);

  const initials = String(worker?.name || 'T')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const handlePfpChange = (fileList) => {
    const file = fileList?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      setAvatarUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!worker) return;
    setSaving(true);
    try {
      await updateWorkerProfile(worker.id, {
        avatarUrl,
        bio: bio.trim(),
        phone: phone.trim(),
        workPhotos,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <WorkerLayout>
      <form onSubmit={handleSave} className="max-w-3xl space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-terracotta mb-1.5">
              Professional profile
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-brown tracking-tight">
              {worker?.name}
            </h1>
          </div>
          <StatusStamp status={worker?.applicationStatus} flat />
        </div>

        {/* Profile Photo (PFP) + Identity */}
        <section className="rounded-takumi-lg ticket-surface p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="relative shrink-0 self-start">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={worker?.name}
                  className="w-24 h-24 rounded-2xl object-cover border-2 border-sand-deep bg-ivory"
                />
              ) : (
                <div className="w-24 h-24 rounded-2xl bg-terracotta-soft border-2 border-terracotta/30 flex items-center justify-center font-display text-3xl font-bold text-terracotta-deep">
                  {initials}
                </div>
              )}
              <button
                type="button"
                onClick={() => pfpInputRef.current?.click()}
                aria-label="Upload profile photo"
                className="absolute -bottom-2 -right-2 w-9 h-9 rounded-full bg-terracotta text-white border-2 border-white shadow-sm flex items-center justify-center hover:bg-terracotta-deep transition-colors"
              >
                <Camera className="w-4 h-4" />
              </button>
              <input
                ref={pfpInputRef}
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => handlePfpChange(e.target.files)}
              />
            </div>

            <div className="space-y-2 flex-1 min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-cocoa">{tradeName}</p>
              <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-brown">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-terracotta" /> {worker?.area} ({worker?.pinCode})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-ochre-deep" /> {worker?.experienceYears} yrs experience
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Phone className="w-4 h-4 text-cocoa" /> {phone}
                </span>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <SecondaryButton size="sm" onClick={() => pfpInputRef.current?.click()}>
                  <Camera className="w-3.5 h-3.5" />
                  {avatarUrl ? 'Change photo' : 'Upload profile photo'}
                </SecondaryButton>
                {avatarUrl && (
                  <button
                    type="button"
                    onClick={() => setAvatarUrl('')}
                    className="px-3 py-1.5 text-xs font-semibold text-brick hover:bg-brick-soft rounded-lg transition-colors"
                  >
                    Remove photo
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-5 border-t border-sand">
            <FormInput
              label="Contact phone number"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <div className="grid grid-cols-2 gap-4 rounded-takumi-sm bg-ivory border border-sand px-4 py-2.5 items-center">
              <div>
                <p className="text-[11px] text-cocoa">Jobs done</p>
                <p className="font-display text-xl font-semibold text-brown tabular-nums">
                  {worker?.jobsCompleted ?? 0}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-cocoa">Rating</p>
                <p className="font-display text-xl font-semibold text-brown tabular-nums inline-flex items-center gap-1">
                  {worker?.rating ?? '—'}
                  {worker?.rating != null && <Star className="w-4 h-4 fill-ochre text-ochre" />}
                </p>
              </div>
            </div>
          </div>

          <TextAreaField
            label="Short introduction shown to customers"
            placeholder="Share your specialties and approach to tidy home repairs."
            value={bio}
            onChange={(e) => setBio(e.target.value)}
          />
        </section>

        {/* Previous Work Portfolio Gallery (Visible to assigned customers!) */}
        <section className="rounded-takumi-lg ticket-surface p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="font-display text-xl font-semibold text-brown">
              Previous work photos
            </h2>
            <p className="text-xs text-cocoa mt-1">
              Upload photos of completed repairs. When you accept a customer’s ticket, they can inspect your work right on their booking page.
            </p>
          </div>

          {workPhotos.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
              {workPhotos.map((photo, idx) => (
                <div
                  key={(photo.id || photo.name) + idx}
                  className="group rounded-takumi-sm border border-sand bg-ivory overflow-hidden flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setLightbox({
                        title: photo.caption || photo.name,
                        subtitle: `${worker?.name} · Previous work sample`,
                        url: photo.url,
                      })
                    }
                    className="relative aspect-[4/3] w-full overflow-hidden bg-parchment"
                  >
                    <img
                      src={photo.url}
                      alt={photo.caption || photo.name}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform"
                    />
                    <span className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 text-brown flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Eye className="w-3.5 h-3.5" />
                    </span>
                  </button>
                  <div className="p-2 bg-white border-t border-sand flex items-center gap-1.5">
                    <input
                      type="text"
                      value={photo.caption || ''}
                      placeholder="Add caption…"
                      onChange={(e) => {
                        const val = e.target.value;
                        setWorkPhotos((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, caption: val } : item))
                        );
                      }}
                      className="flex-1 min-w-0 text-xs font-medium text-brown bg-transparent focus:outline-none border-b border-transparent focus:border-terracotta"
                    />
                    <button
                      type="button"
                      onClick={() => setWorkPhotos((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label={`Remove ${photo.name}`}
                      className="p-1 text-cocoa hover:text-brick rounded"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <UploadField
            label="Add more work photos"
            helperText="Up to 6 photos total. JPG or PNG recommended."
            accept="image/*"
            multiple
            maxFiles={6}
            files={[]}
            onChange={(incoming) => {
              const stamped = incoming.map((f) => ({
                ...f,
                caption: f.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' '),
              }));
              setWorkPhotos((prev) => [...prev, ...stamped].slice(0, 6));
            }}
          />

          <div className="pt-3 border-t border-sand flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-cocoa">Saved locally in preview mode.</p>
            <PrimaryButton type="submit" size="lg" loading={saving}>
              <Save className="w-4 h-4" />
              Save profile & work gallery
            </PrimaryButton>
          </div>
        </section>

        {/* Recent Customer Reviews */}
        <section className="rounded-takumi-lg ticket-surface p-6">
          <h2 className="font-display text-xl font-semibold text-brown mb-4">
            Recent customer feedback
          </h2>
          {!worker?.reviews || worker.reviews.length === 0 ? (
            <p className="text-sm text-cocoa">No customer reviews yet.</p>
          ) : (
            <ul className="divide-y divide-sand">
              {worker.reviews.map((r) => (
                <li key={r.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-brown">{r.customerName}</p>
                    <span className="text-xs text-cocoa tabular-nums inline-flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-ochre text-ochre" /> {r.rating} · {formatDate(r.date)}
                    </span>
                  </div>
                  <p className="text-sm text-cocoa mt-1 leading-relaxed">{r.comment}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </form>

      <Lightbox
        open={Boolean(lightbox)}
        onClose={() => setLightbox(null)}
        title={lightbox?.title}
        subtitle={lightbox?.subtitle}
        imageUrl={lightbox?.url}
      />
    </WorkerLayout>
  );
}
