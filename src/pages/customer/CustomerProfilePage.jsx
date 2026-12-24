import React, { useState } from 'react';
import { CustomerLayout } from '../../components/layout/AppShell';
import { PrimaryButton } from '../../components/ui/Buttons';
import { FormInput, SelectInput } from '../../components/ui/FormFields';
import { useApp } from '../../context/AppContext';

export function CustomerProfilePage() {
  const { user, areas, updateCustomerProfile } = useApp();
  const [form, setForm] = useState({
    name: user?.name || 'Ananya Nair',
    email: user?.email || 'ananya.nair@example.com',
    phone: user?.phone || '+91 98451 67230',
    defaultAddress: user?.defaultAddress || 'No. 14, 2nd Cross, Defence Colony',
    defaultArea: user?.defaultArea || areas[0]?.name || 'Indiranagar',
    defaultPin: user?.defaultPin || '560038',
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateCustomerProfile(form);
    } finally {
      setSaving(false);
    }
  };

  return (
    <CustomerLayout>
      <div className="max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-terracotta mb-1.5">
          Account settings
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-brown tracking-tight mb-7">
          Your profile
        </h1>

        <form onSubmit={handleSave} className="rounded-takumi-lg ticket-surface p-6 sm:p-8 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormInput
              label="Full name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
            <FormInput
              label="Phone number"
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              required
            />
          </div>

          <FormInput
            label="Email address"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />

          <div className="pt-4 border-t border-sand space-y-4">
            <h2 className="font-display text-lg font-semibold text-brown">
              Saved home address
            </h2>
            <FormInput
              label="Street address"
              value={form.defaultAddress}
              onChange={(e) => setForm({ ...form, defaultAddress: e.target.value })}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <SelectInput
                label="Area"
                value={form.defaultArea}
                onChange={(e) => {
                  const found = areas.find((a) => a.name === e.target.value);
                  setForm({
                    ...form,
                    defaultArea: e.target.value,
                    defaultPin: found ? found.pin : form.defaultPin,
                  });
                }}
                options={areas.map((a) => ({ value: a.name, label: a.name }))}
              />
              <FormInput
                label="PIN code"
                maxLength={6}
                value={form.defaultPin}
                onChange={(e) =>
                  setForm({ ...form, defaultPin: e.target.value.replace(/\D/g, '').slice(0, 6) })
                }
              />
            </div>
          </div>

          <div className="pt-3 flex items-center justify-between gap-4">
            <p className="text-xs text-cocoa">Saved locally in preview mode.</p>
            <PrimaryButton type="submit" loading={saving}>
              Save profile
            </PrimaryButton>
          </div>
        </form>
      </div>
    </CustomerLayout>
  );
}
