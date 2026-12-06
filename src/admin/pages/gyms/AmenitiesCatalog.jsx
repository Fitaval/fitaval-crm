import { useEffect, useState } from 'react';
import { Icon } from '../../components/Icon';
import { Btn } from '../../components/ui/Button';
import { PageHead } from '../../components/ui/PageHead';
import { Switch } from '../../components/ui/Switch';
import { inputCls } from '../../components/ui/styles';
import { useApp } from '../../context/AppContext';
import { adminClient } from '../../api/client';
import {
  AMENITY_MAX_LENGTH,
  FACILITIES,
  SERVICE_LIST,
  THINGS_TO_BRING_LIST,
} from '../../data/gyms';

const CATEGORIES = [
  { id: 'facility', label: 'Facilities', placeholder: 'e.g. WiFi, AC, Parking' },
  { id: 'service', label: 'Services', placeholder: 'e.g. Personal Training' },
  { id: 'things_to_bring', label: 'Things to Bring', placeholder: 'e.g. Water Bottle' },
];

export function AmenitiesCatalog() {
  const { toast } = useApp();
  const [category, setCategory] = useState('facility');
  const [items, setItems] = useState([]);
  const [maxLength, setMaxLength] = useState(AMENITY_MAX_LENGTH);
  const [loading, setLoading] = useState(true);
  const [nameInput, setNameInput] = useState('');
  const [saving, setSaving] = useState(false);

  const loadCatalog = async () => {
    setLoading(true);
    try {
      const res = await adminClient.get('/amenities/');
      const d = res?.data || res;
      if (Array.isArray(d?.items)) {
        setItems(d.items);
      }
      if (Number(d?.max_length) > 0) {
        setMaxLength(Number(d.max_length));
      }
    } catch {
      const fallback = [
        ...FACILITIES.map((n, i) => ({ id: `f-${i}`, name: n, category: 'facility', is_active: true, sort_order: i })),
        ...SERVICE_LIST.map((n, i) => ({ id: `s-${i}`, name: n, category: 'service', is_active: true, sort_order: i })),
        ...THINGS_TO_BRING_LIST.map((n, i) => ({ id: `t-${i}`, name: n, category: 'things_to_bring', is_active: true, sort_order: i })),
      ];
      setItems(fallback);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCatalog();
  }, []);

  const currentItems = items.filter((item) => item.category === category);
  const currentMeta = CATEGORIES.find((c) => c.id === category) || CATEGORIES[0];

  const handleAdd = async (e) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) return;
    if (trimmed.length > maxLength) {
      toast({
        title: 'Character limit exceeded',
        desc: `Keep labels within ${maxLength} characters.`,
        variant: 'destructive',
      });
      return;
    }
    setSaving(true);
    try {
      const res = await adminClient.post('/amenities/', {
        name: trimmed,
        category,
        is_active: true,
        sort_order: currentItems.length,
      });
      const created = res?.data || res;
      setItems((prev) => [...prev, created]);
      setNameInput('');
      toast({ title: 'Option added', desc: `"${trimmed}" added to ${currentMeta.label}.` });
    } catch (err) {
      toast({ title: 'Could not add option', desc: err?.message || 'Error', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item) => {
    const next = !item.is_active;
    setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, is_active: next } : x)));
    try {
      await adminClient.patch(`/amenities/${item.id}/`, { is_active: next });
    } catch (err) {
      setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, is_active: !next } : x)));
      toast({ title: 'Update failed', desc: err?.message || 'Error', variant: 'destructive' });
    }
  };

  const handleDelete = async (item) => {
    const prevItems = items;
    setItems((prev) => prev.filter((x) => x.id !== item.id));
    try {
      await adminClient.delete(`/amenities/${item.id}/`);
      toast({ title: 'Option removed', desc: item.name });
    } catch (err) {
      setItems(prevItems);
      toast({ title: 'Delete failed', desc: err?.message || 'Error', variant: 'destructive' });
    }
  };

  return (
    <div>
      <PageHead
        title="Default Facilities, Services & Things to Bring"
        sub={`Manage short preset options (max ${maxLength} chars) shown to CRM users and gym owners.`}
      />

      <div className="mt-4 flex flex-wrap gap-2">
        {CATEGORIES.map((c) => {
          const count = items.filter((x) => x.category === c.id).length;
          const active = category === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                active
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'border border-border bg-card text-muted-foreground hover:bg-accent'
              }`}
            >
              {c.label} ({count})
            </button>
          );
        })}
      </div>

      <form onSubmit={handleAdd} className="mt-5 flex flex-wrap items-end gap-3 rounded-2xl border border-border bg-card p-4">
        <div className="min-w-[240px] flex-1">
          <div className="mb-1 flex items-center justify-between">
            <label className="text-xs font-semibold text-foreground">
              Add Default {currentMeta.label.replace(/s$/, '')}
            </label>
            <span className="text-xs text-muted-foreground">
              {nameInput.length}/{maxLength}
            </span>
          </div>
          <input
            type="text"
            maxLength={maxLength}
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder={currentMeta.placeholder}
            className={inputCls}
          />
        </div>
        <Btn v="primary" type="submit" disabled={saving || !nameInput.trim()}>
          {saving ? 'Adding...' : 'Add Option'}
        </Btn>
      </form>

      <div className="mt-5 rounded-2xl border border-border bg-card">
        {loading ? (
          <div className="p-8 text-center text-sm text-muted-foreground">Loading options...</div>
        ) : currentItems.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            No default options in {currentMeta.label} yet.
          </div>
        ) : (
          <div className="divide-y divide-border">
            {currentItems.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-foreground">{item.name}</span>
                  <span className="text-xs text-muted-foreground">{item.name.length}/{maxLength}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Switch checked={Boolean(item.is_active)} onChange={() => handleToggleActive(item)} />
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    title="Delete option"
                  >
                    <Icon n="Trash2" size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
