import { useMemo, useState, type FormEvent } from 'react';
import { ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import { adminApi, isSuperAdmin } from '../../lib/adminApi';
import { slugify } from '../../lib/format';
import type { AdminBrand } from '../../types/admin';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  ConfirmDialog,
  DataPanel,
  EmptyPanel,
  INPUT_CLASS,
  LABEL_CLASS,
  ModalDialog,
  SectionHeader,
  TEXTAREA_CLASS,
} from './AdminUI';

export function BrandsModule({
  brands,
  userRole,
  globalSearch,
  onReload,
  onToast,
}: {
  brands: AdminBrand[];
  userRole: string | undefined;
  globalSearch: string;
  onReload: () => Promise<void>;
  onToast: (kind: 'success' | 'error' | 'info', text: string) => void;
}) {
  const canDelete = isSuperAdmin(userRole);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminBrand | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminBrand | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [country, setCountry] = useState('');
  const [description, setDescription] = useState('');
  const [monogram, setMonogram] = useState('');
  const [accentColor, setAccentColor] = useState('#0369a1');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [isPopular, setIsPopular] = useState(false);
  const [displayOrder, setDisplayOrder] = useState('0');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return brands;
    return brands.filter(
      (b) => b.name.toLowerCase().includes(q) || b.country.toLowerCase().includes(q)
    );
  }, [brands, globalSearch]);

  const openCreate = () => {
    setEditing(null);
    setFormError(null);
    setName('');
    setSlug('');
    setCountry('');
    setDescription('');
    setMonogram('');
    setAccentColor('#0369a1');
    setWebsiteUrl('');
    setIsPopular(false);
    setDisplayOrder(String(brands.length + 1));
    setSeoTitle('');
    setSeoDescription('');
    setModalOpen(true);
  };

  const openEdit = (b: AdminBrand) => {
    setEditing(b);
    setFormError(null);
    setName(b.name);
    setSlug(b.slug);
    setCountry(b.country);
    setDescription(b.description);
    setMonogram(b.monogram);
    setAccentColor(b.accentColor || '#0369a1');
    setWebsiteUrl(b.websiteUrl ?? '');
    setIsPopular(b.isPopular);
    setDisplayOrder(String(b.displayOrder ?? 0));
    setSeoTitle(b.seoTitle ?? '');
    setSeoDescription(b.seoDescription ?? '');
    setModalOpen(true);
  };

  const normalizeColor = (raw: string): string => {
    const trimmed = raw.trim();
    if (!trimmed) return '#0369a1';
    const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
    if (/^#[0-9a-fA-F]{3}$/.test(withHash)) {
      const [, r, g, b] = withHash.match(/^#(.)(.)(.)$/)!;
      return `#${r}${r}${g}${g}${b}${b}`;
    }
    return withHash;
  };

  const normalizeWebsite = (raw: string): { value: string | null; error?: string } => {
    const trimmed = raw.trim();
    if (!trimmed) return { value: null };
    const candidate = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)
      ? trimmed
      : trimmed.startsWith('/') && !trimmed.startsWith('//')
        ? trimmed
        : `https://${trimmed}`;
    if (candidate.startsWith('/') && !candidate.startsWith('//')) return { value: candidate };
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        return { value: null, error: 'Website URL must use http:// or https://.' };
      }
      return { value: candidate };
    } catch {
      return { value: null, error: 'Enter a valid website URL (e.g. https://www.honor.com).' };
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedName = name.trim();
    const trimmedCountry = country.trim();
    const trimmedDesc = description.trim();
    const computedSlug = slugify(slug.trim() || trimmedName);

    if (trimmedName.length < 2) {
      const msg = 'Brand name must be at least 2 characters.';
      setFormError(msg);
      onToast('error', msg);
      return;
    }
    if (!computedSlug || computedSlug.length < 2) {
      const msg = 'Please enter a valid English URL slug (at least 2 letters or digits).';
      setFormError(msg);
      onToast('error', msg);
      return;
    }
    if (trimmedCountry.length < 2) {
      const msg = 'Country must be at least 2 characters.';
      setFormError(msg);
      onToast('error', msg);
      return;
    }
    if (trimmedDesc.length < 3) {
      const msg = 'Brand description must be at least 3 characters.';
      setFormError(msg);
      onToast('error', msg);
      return;
    }

    const normalizedColor = normalizeColor(accentColor);
    if (!/^#[0-9a-fA-F]{6}$/.test(normalizedColor)) {
      const msg = 'Accent color must be a valid 6-digit hex color like #0369a1.';
      setFormError(msg);
      onToast('error', msg);
      return;
    }

    const webCheck = normalizeWebsite(websiteUrl);
    if (webCheck.error) {
      setFormError(webCheck.error);
      onToast('error', webCheck.error);
      return;
    }

    const safeOrder = Math.max(0, Math.min(9999, Math.round(Number(displayOrder) || 0)));

    setSaving(true);
    try {
      const payload = {
        name: trimmedName,
        slug: computedSlug,
        country: trimmedCountry,
        description: trimmedDesc,
        monogram: (monogram.trim() || trimmedName.slice(0, 2)).toUpperCase().slice(0, 3),
        accentColor: normalizedColor,
        websiteUrl: webCheck.value,
        isPopular,
        displayOrder: safeOrder,
        seoTitle: seoTitle.trim() || null,
        seoDescription: seoDescription.trim() || null,
      };
      if (editing) {
        await adminApi.updateBrand(editing.id, payload);
        onToast('success', `Updated brand "${payload.name}".`);
      } else {
        await adminApi.createBrand(payload);
        onToast('success', `Created brand "${payload.name}".`);
      }
      setModalOpen(false);
      await onReload();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save brand.';
      setFormError(msg);
      onToast('error', msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await adminApi.deleteBrand(deleteTarget.id);
      onToast('success', `Deleted brand "${deleteTarget.name}".`);
      setDeleteTarget(null);
      await onReload();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to delete brand.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Brands"
        description="Manage smartphone manufacturers, brand monograms, accent colors, ordering, and SEO metadata."
        actions={
          <button type="button" onClick={openCreate} className={BTN_PRIMARY}>
            <Plus className="h-3.5 w-3.5" />
            <span>Add Brand</span>
          </button>
        }
      />

      {filtered.length === 0 ? (
        <EmptyPanel
          title="No brands found"
          description="Create your first brand to start organizing smartphones."
          action={
            <button type="button" onClick={openCreate} className={BTN_PRIMARY}>
              Add Brand
            </button>
          }
        />
      ) : (
        <DataPanel className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/70 text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Brand</th>
                  <th className="px-3 py-3 font-medium">Country</th>
                  <th className="px-3 py-3 text-right font-medium">Phones</th>
                  <th className="px-3 py-3 font-medium">Featured</th>
                  <th className="px-3 py-3 text-right font-medium">Order</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-display text-xs font-bold text-white"
                          style={{ backgroundColor: b.accentColor || '#0369a1' }}
                        >
                          {b.monogram}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-900 dark:text-slate-100">{b.name}</p>
                          <p className="truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                            /brands/{b.slug}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-slate-600 dark:text-slate-300">{b.country}</td>
                    <td className="px-3 py-3 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {b.phoneCount ?? 0}
                    </td>
                    <td className="px-3 py-3 text-slate-600 dark:text-slate-300">
                      {b.isPopular ? 'Popular' : 'Standard'}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-500">
                      {b.displayOrder}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {b.websiteUrl && (
                          <a
                            href={b.websiteUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                            title="Visit official website"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => openEdit(b)}
                          title="Edit brand"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(b)}
                            title="Delete brand"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-rose-200 text-rose-700 hover:bg-rose-50 dark:border-rose-900/70 dark:text-rose-400 dark:hover:bg-rose-950/50 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </DataPanel>
      )}

      <ModalDialog open={modalOpen} title={editing ? `Edit ${editing.name}` : 'Add Brand'} onClose={() => { setModalOpen(false); setFormError(null); }}>
        <form noValidate onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-200">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS}>Brand Name *</label>
              <input
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setFormError(null);
                  if (!editing) {
                    setSlug(slugify(e.target.value));
                    setMonogram(e.target.value.slice(0, 2).toUpperCase());
                  }
                }}
                placeholder="Honor"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Slug</label>
              <input value={slug} onChange={(e) => { setSlug(e.target.value); setFormError(null); }} placeholder="honor" className={`${INPUT_CLASS} font-mono text-xs`} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Country *</label>
              <input value={country} onChange={(e) => { setCountry(e.target.value); setFormError(null); }} placeholder="China" className={INPUT_CLASS} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Monogram (1-3 chars)</label>
              <input maxLength={3} value={monogram} onChange={(e) => setMonogram(e.target.value.toUpperCase())} placeholder="HO" className={`${INPUT_CLASS} font-mono uppercase`} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Accent Color</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={/^#[0-9a-fA-F]{6}$/.test(accentColor) ? accentColor : '#0369a1'}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="h-10 w-12 cursor-pointer rounded border border-slate-200 bg-white p-1 dark:border-slate-700"
                />
                <input value={accentColor} onChange={(e) => { setAccentColor(e.target.value); setFormError(null); }} placeholder="#0369a1" className={`${INPUT_CLASS} font-mono`} />
              </div>
            </div>
            <div>
              <label className={LABEL_CLASS}>Display Order</label>
              <input type="number" min={0} max={9999} value={displayOrder} onChange={(e) => setDisplayOrder(e.target.value)} className={`${INPUT_CLASS} font-mono`} />
            </div>
          </div>
          <div>
            <label className={LABEL_CLASS}>Official Website URL</label>
            <input type="text" inputMode="url" value={websiteUrl} onChange={(e) => { setWebsiteUrl(e.target.value); setFormError(null); }} placeholder="https://www.honor.com" className={INPUT_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Description *</label>
            <textarea rows={3} value={description} onChange={(e) => { setDescription(e.target.value); setFormError(null); }} placeholder="Brief overview of the brand and its smartphone lineup..." className={TEXTAREA_CLASS} />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS}>SEO Title</label>
              <input value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} className={INPUT_CLASS} />
            </div>
            <div>
              <label className={LABEL_CLASS}>SEO Description</label>
              <input value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} className={INPUT_CLASS} />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
            <input type="checkbox" checked={isPopular} onChange={(e) => setIsPopular(e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-brand-600" />
            <span>Mark as popular brand</span>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => { setModalOpen(false); setFormError(null); }} className={BTN_SECONDARY}>Cancel</button>
            <button type="submit" disabled={saving} className={BTN_PRIMARY}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Brand'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Brand"
        message={`Delete "${deleteTarget?.name}"? PostgreSQL will prevent deletion if smartphones are still linked to this brand.`}
        busy={saving}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
