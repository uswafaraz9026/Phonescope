import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, ExternalLink, Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react';
import { adminApi } from '../../lib/adminApi';
import { formatPkr } from '../../lib/format';
import type { AdminBrand } from '../../types/admin';
import type { SmartphoneDTO } from '../../types/api';
import {
  BTN_PRIMARY,
  ConfirmDialog,
  DataPanel,
  EmptyPanel,
  ModalDialog,
  SELECT_CLASS,
  SectionHeader,
  StatusText,
} from './AdminUI';
import { SmartphoneEditor } from './SmartphoneFormModal';

const PAGE_SIZE = 12;

export function SmartphonesModule({
  phones,
  brands,
  draftPhoneIds,
  cloudinaryConfigured,
  globalSearch,
  mode = 'all',
  onReload,
  onAddNew,
  onToast,
}: {
  phones: SmartphoneDTO[];
  brands: AdminBrand[];
  draftPhoneIds: number[];
  cloudinaryConfigured: boolean | null;
  globalSearch: string;
  mode?: 'all' | 'upcoming';
  onReload: () => Promise<void>;
  onAddNew: () => void;
  onToast: (kind: 'success' | 'error' | 'info', text: string) => void;
}) {
  const [brandFilter, setBrandFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState(mode === 'upcoming' ? 'upcoming' : 'all');
  const [publishFilter, setPublishFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [localSearch, setLocalSearch] = useState('');
  const [page, setPage] = useState(1);

  const [editing, setEditing] = useState<SmartphoneDTO | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SmartphoneDTO | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const draftSet = useMemo(() => new Set(draftPhoneIds), [draftPhoneIds]);

  const filtered = useMemo(() => {
    const q = (localSearch || globalSearch).trim().toLowerCase();
    return phones.filter((p) => {
      if (mode === 'upcoming' && p.launchStatus !== 'upcoming' && p.launchStatus !== 'announced') return false;
      if (brandFilter !== 'all' && String(p.brandId) !== brandFilter) return false;
      if (statusFilter !== 'all' && p.launchStatus !== statusFilter) return false;
      const isDraft = draftSet.has(p.id);
      if (publishFilter === 'published' && isDraft) return false;
      if (publishFilter === 'draft' && !isDraft) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.brandName.toLowerCase().includes(q) ||
        p.modelNumber.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q)
      );
    });
  }, [phones, mode, brandFilter, statusFilter, publishFilter, draftSet, localSearch, globalSearch]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleTogglePublish = async (phone: SmartphoneDTO) => {
    const currentlyDraft = draftSet.has(phone.id);
    setBusyId(phone.id);
    try {
      await adminApi.setPhonePublished(phone.id, currentlyDraft);
      onToast('success', currentlyDraft ? `"${phone.name}" published live.` : `"${phone.name}" moved to drafts.`);
      await onReload();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to update publication status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDuplicate = async (phone: SmartphoneDTO) => {
    setBusyId(phone.id);
    try {
      await adminApi.duplicatePhone(phone.id);
      onToast('success', `Duplicated "${phone.name}" as a draft copy.`);
      await onReload();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to duplicate smartphone.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await adminApi.deletePhone(deleteTarget.id);
      onToast('success', `Deleted "${deleteTarget.name}".`);
      setDeleteTarget(null);
      await onReload();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to delete smartphone.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title={mode === 'upcoming' ? 'Upcoming Phones' : 'Smartphones'}
        description={
          mode === 'upcoming'
            ? 'Track pre-launch and announced devices, expected windows, and estimated prices.'
            : 'Manage catalog listings, publish or draft visibility, duplicate entries, and edit specs or pricing.'
        }
        actions={
          <button type="button" onClick={onAddNew} className={BTN_PRIMARY}>
            <Plus className="h-3.5 w-3.5" />
            <span>Add Smartphone</span>
          </button>
        }
      />

      {/* Filter Bar */}
      <DataPanel className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="search"
            value={localSearch}
            onChange={(e) => {
              setLocalSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, model, brand..."
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
          <select
            value={brandFilter}
            onChange={(e) => {
              setBrandFilter(e.target.value);
              setPage(1);
            }}
            className={SELECT_CLASS}
          >
            <option value="all">All Brands</option>
            {brands.map((b) => (
              <option key={b.id} value={String(b.id)}>
                {b.name}
              </option>
            ))}
          </select>
          {mode === 'all' && (
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className={SELECT_CLASS}
            >
              <option value="all">All Launch Statuses</option>
              <option value="released">Released</option>
              <option value="upcoming">Upcoming</option>
              <option value="announced">Announced</option>
            </select>
          )}
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            {(['all', 'published', 'draft'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => {
                  setPublishFilter(f);
                  setPage(1);
                }}
                className={`flex-1 rounded-md py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer ${
                  publishFilter === f
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      </DataPanel>

      {pageItems.length === 0 ? (
        <EmptyPanel
          title="No smartphones match your filters"
          description="Adjust your search or filters, or create a new smartphone entry."
          action={
            <button type="button" onClick={onAddNew} className={BTN_PRIMARY}>
              Add New Smartphone
            </button>
          }
        />
      ) : (
        <DataPanel className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/70 text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Smartphone</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-3 py-3 font-medium">Visibility</th>
                  <th className="px-3 py-3 text-right font-medium">Price PKR</th>
                  <th className="px-3 py-3 text-right font-medium">Views</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {pageItems.map((p) => {
                  const isDraft = draftSet.has(p.id);
                  const isBusy = busyId === p.id;
                  return (
                    <tr
                      key={p.id}
                      className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.mainImage}
                            alt={p.name}
                            referrerPolicy="no-referrer"
                            className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 bg-slate-50 object-cover dark:border-slate-700 dark:bg-slate-800"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
                              {p.name}
                            </p>
                            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                              {p.brandName} · <span className="font-mono">{p.modelNumber}</span>
                              {mode === 'upcoming' && p.releaseDate ? ` · ${p.releaseDate}` : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 capitalize text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {p.launchStatus}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <StatusText
                          label={isDraft ? 'Draft' : 'Published'}
                          tone={isDraft ? 'warning' : 'positive'}
                        />
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-800 whitespace-nowrap dark:text-slate-200">
                        {formatPkr(p.officialPricePkr ?? p.estimatedPricePkr)}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap dark:text-slate-300">
                        {(p.viewCount || 0).toLocaleString('en-US')}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Link
                            to={`/mobiles/${p.slug}`}
                            title="View public page"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setEditing(p)}
                            title="Edit smartphone"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleTogglePublish(p)}
                            title={isDraft ? 'Publish smartphone' : 'Unpublish to draft'}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            {isDraft ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDuplicate(p)}
                            title="Duplicate as draft"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setDeleteTarget(p)}
                            title="Delete smartphone"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-rose-200 text-rose-700 hover:bg-rose-50 dark:border-rose-900/70 dark:text-rose-400 dark:hover:bg-rose-950/50 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-col gap-2 border-t border-slate-200 px-4 py-3 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:text-slate-400">
            <p className="font-mono tabular-nums">
              Showing {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((v) => Math.max(1, v - 1))}
                className="h-8 rounded-md border border-slate-200 px-3 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
              >
                Previous
              </button>
              <span className="font-mono tabular-nums">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((v) => Math.min(totalPages, v + 1))}
                className="h-8 rounded-md border border-slate-200 px-3 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        </DataPanel>
      )}

      {/* Edit Modal */}
      <ModalDialog
        open={Boolean(editing)}
        title={editing ? `Edit ${editing.name}` : 'Edit Smartphone'}
        onClose={() => setEditing(null)}
        wide
      >
        {editing && (
          <SmartphoneEditor
            brands={brands}
            editingPhone={editing}
            cloudinaryConfigured={cloudinaryConfigured}
            onSaved={async () => {
              setEditing(null);
              await onReload();
            }}
            onCancel={() => setEditing(null)}
            onToast={onToast}
          />
        )}
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Smartphone"
        message={`Permanently delete "${deleteTarget?.name}" and its price history from PostgreSQL? This cannot be undone.`}
        confirmLabel="Delete Permanently"
        busy={Boolean(deleteTarget && busyId === deleteTarget.id)}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
