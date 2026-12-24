import React, { useState } from 'react';
import { Pencil, Plus, Save, X } from 'lucide-react';
import { AdminLayout } from '../../components/layout/AppShell';
import { ServiceIcon } from '../../components/brand/ServiceArtwork';
import { PrimaryButton, SecondaryButton } from '../../components/ui/Buttons';
import { FormInput, SelectInput, TextAreaField } from '../../components/ui/FormFields';
import { StatusStamp } from '../../components/ui/StatusStamp';
import { Modal } from '../../components/ui/Modal';
import { useApp } from '../../context/AppContext';
import { formatCurrency } from '../../utils/format';

export function CategoriesPricesPage() {
  const { categories, updateCategory, addCategory } = useApp();
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState({});
  const [savingId, setSavingId] = useState(null);

  const [addOpen, setAddOpen] = useState(false);
  const [newCat, setNewCat] = useState({ name: '', icon: 'wrench', startingPrice: '299', description: '' });
  const [adding, setAdding] = useState(false);

  const startEdit = (cat) => {
    setEditingId(cat.id);
    setDraft({
      name: cat.name,
      startingPrice: String(cat.startingPrice),
      description: cat.description,
    });
  };

  const handleSave = async (catId) => {
    if (!draft.name?.trim()) return;
    setSavingId(catId);
    try {
      await updateCategory(catId, {
        name: draft.name.trim(),
        startingPrice: Math.max(0, Number(draft.startingPrice) || 0),
        description: draft.description.trim(),
      });
      setEditingId(null);
    } finally {
      setSavingId(null);
    }
  };

  const handleToggleActive = async (cat) => {
    setSavingId(cat.id);
    try {
      await updateCategory(cat.id, { active: !cat.active });
    } finally {
      setSavingId(null);
    }
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (!newCat.name.trim() || !newCat.description.trim()) return;
    setAdding(true);
    try {
      await addCategory(newCat);
      setNewCat({ name: '', icon: 'wrench', startingPrice: '299', description: '' });
      setAddOpen(false);
    } finally {
      setAdding(false);
    }
  };

  return (
    <AdminLayout
      title="Categories & starting prices"
      subtitle="Update service descriptions, starting estimates, and availability inline."
      headerActions={
        <PrimaryButton size="sm" onClick={() => setAddOpen(true)}>
          <Plus className="w-4 h-4" />
          Add category
        </PrimaryButton>
      }
    >
      <div className="space-y-4">
        {categories.map((cat) => {
          const isEditing = editingId === cat.id;
          const isBusy = savingId === cat.id;

          return (
            <div
              key={cat.id}
              className="rounded-takumi bg-white border border-sand p-5 sm:p-6 transition-colors"
            >
              {isEditing ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <FormInput
                      label="Category name"
                      value={draft.name}
                      onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                      className="sm:col-span-2"
                    />
                    <FormInput
                      label="Starting price (₹)"
                      type="number"
                      min="0"
                      value={draft.startingPrice}
                      onChange={(e) => setDraft({ ...draft, startingPrice: e.target.value })}
                    />
                  </div>
                  <TextAreaField
                    label="Description"
                    rows={2}
                    value={draft.description}
                    onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  />
                  <div className="flex flex-wrap justify-end gap-2.5 pt-2">
                    <SecondaryButton size="sm" onClick={() => setEditingId(null)} disabled={isBusy}>
                      <X className="w-4 h-4" />
                      Cancel
                    </SecondaryButton>
                    <PrimaryButton size="sm" loading={isBusy} onClick={() => handleSave(cat.id)}>
                      <Save className="w-4 h-4" />
                      Save changes
                    </PrimaryButton>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start gap-4 min-w-0 flex-1">
                    <div className="w-11 h-11 rounded-xl bg-ivory border border-sand flex items-center justify-center text-terracotta shrink-0">
                      <ServiceIcon icon={cat.icon} className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="font-display text-xl font-semibold text-brown">{cat.name}</h2>
                        <StatusStamp status={cat.active ? 'ACTIVE' : 'INACTIVE'} size="sm" flat />
                      </div>
                      <p className="text-sm text-cocoa mt-1 leading-relaxed">{cat.description}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 md:shrink-0 pt-3 md:pt-0 border-t md:border-t-0 border-sand">
                    <div className="mr-2">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-cocoa">
                        Starting
                      </p>
                      <p className="font-display text-xl font-semibold text-brown tabular-nums">
                        {formatCurrency(cat.startingPrice)}
                      </p>
                    </div>
                    <SecondaryButton size="sm" onClick={() => startEdit(cat)} disabled={isBusy}>
                      <Pencil className="w-3.5 h-3.5" />
                      Edit
                    </SecondaryButton>
                    <SecondaryButton size="sm" onClick={() => handleToggleActive(cat)} loading={isBusy}>
                      {cat.active ? 'Deactivate' : 'Activate'}
                    </SecondaryButton>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add service category"
        size="md"
      >
        <form onSubmit={handleAddSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormInput
              label="Category name"
              required
              placeholder="e.g., Appliance Repair"
              value={newCat.name}
              onChange={(e) => setNewCat({ ...newCat, name: e.target.value })}
            />
            <FormInput
              label="Starting price (₹)"
              type="number"
              required
              value={newCat.startingPrice}
              onChange={(e) => setNewCat({ ...newCat, startingPrice: e.target.value })}
            />
          </div>
          <SelectInput
            label="Icon"
            value={newCat.icon}
            onChange={(e) => setNewCat({ ...newCat, icon: e.target.value })}
            options={[
              { value: 'wrench', label: 'Wrench (general)' },
              { value: 'zap', label: 'Electrical' },
              { value: 'droplets', label: 'Plumbing' },
              { value: 'hammer', label: 'Carpentry' },
              { value: 'paintbrush', label: 'Painting' },
              { value: 'wind', label: 'Cooling / AC' },
            ]}
          />
          <TextAreaField
            label="Short description"
            required
            placeholder="Describe the types of repairs covered under this trade."
            value={newCat.description}
            onChange={(e) => setNewCat({ ...newCat, description: e.target.value })}
          />
          <div className="flex justify-end gap-2.5 pt-2">
            <SecondaryButton onClick={() => setAddOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton type="submit" loading={adding}>Add category</PrimaryButton>
          </div>
        </form>
      </Modal>
    </AdminLayout>
  );
}
