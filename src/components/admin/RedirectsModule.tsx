import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { adminApi, isSuperAdmin } from '../../lib/adminApi';
import { formatDate } from '../../lib/format';
import type { AdminRedirect } from '../../types/admin';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  ConfirmDialog,
  DataPanel,
  EmptyPanel,
  ErrorPanel,
  INPUT_CLASS,
  LABEL_CLASS,
  ModalDialog,
  SELECT_CLASS,
  SectionHeader,
  TableSkeleton,
} from './AdminUI';

export function RedirectsModule({
  userRole,
  globalSearch,
  onReloadOverview,
  onToast,
}: {
  userRole: string | undefined;
  globalSearch: string;
  onReloadOverview: () => Promise<void>;
  onToast: (kind: 'success' | 'error' | 'info', text: string) => void;
}) {
  const canMutate = isSuperAdmin(userRole);
  const [items, setItems] = useState<AdminRedirect[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminRedirect | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminRedirect | null>(null);
  const [fromPath, setFromPath] = useState('');
  const [toPath, setToPath] = useState('');
  const [statusCode, setStatusCode] = useState<'301' | '302'>('301');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getRedirects();
      setItems(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load redirects.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (r) => r.fromPath.toLowerCase().includes(q) || r.toPath.toLowerCase().includes(q)
    );
  }, [items, globalSearch]);

  const openCreate = () => {
    setEditing(null);
    setFromPath('');
    setToPath('');
    setStatusCode('301');
    setModalOpen(true);
  };

  const openEdit = (r: AdminRedirect) => {
    setEditing(r);
    setFromPath(r.fromPath);
    setToPath(r.toPath);
    setStatusCode(r.statusCode === 302 ? '302' : '301');
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        fromPath: fromPath.trim(),
        toPath: toPath.trim(),
        statusCode: (statusCode === '302' ? 302 : 301) as 301 | 302,
      };
      if (editing) {
        await adminApi.updateRedirect(editing.id, payload);
        onToast('success', 'Redirect rule updated.');
      } else {
        await adminApi.createRedirect(payload);
        onToast('success', 'Redirect rule created.');
      }
      setModalOpen(false);
      await Promise.all([load(), onReloadOverview()]);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to save redirect.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await adminApi.deleteRedirect(deleteTarget.id);
      onToast('success', 'Redirect rule deleted.');
      setDeleteTarget(null);
      await Promise.all([load(), onReloadOverview()]);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to delete redirect.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Redirect Manager"
        description="Manage safe relative 301 and 302 URL redirects served directly by Express."
        actions={
          canMutate && (
            <button type="button" onClick={openCreate} className={BTN_PRIMARY}>
              <Plus className="h-3.5 w-3.5" />
              <span>Add Redirect</span>
            </button>
          )
        }
      />

      {!canMutate && (
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          Read-only view. Creating, editing, and deleting redirect rules requires the Administrator role.
        </div>
      )}

      {loading ? (
        <TableSkeleton rows={5} />
      ) : error ? (
        <ErrorPanel message={error} onRetry={load} />
      ) : filtered.length === 0 ? (
        <EmptyPanel
          title="No redirects configured"
          description="Add a 301 or 302 rule whenever a smartphone or article URL slug changes."
          action={canMutate ? <button type="button" onClick={openCreate} className={BTN_PRIMARY}>Add Redirect</button> : undefined}
        />
      ) : (
        <DataPanel className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/70 text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-medium">From Path</th>
                  <th className="px-3 py-3 font-medium">Destination Path</th>
                  <th className="px-3 py-3 font-medium">Code</th>
                  <th className="px-3 py-3 font-medium">Created</th>
                  {canMutate && <th className="px-4 py-3 text-right font-medium">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono text-slate-900 dark:text-slate-100">{r.fromPath}</td>
                    <td className="px-3 py-3 font-mono text-brand-700 dark:text-brand-400">{r.toPath}</td>
                    <td className="px-3 py-3 font-mono tabular-nums text-slate-600 dark:text-slate-300">{r.statusCode}</td>
                    <td className="px-3 py-3 font-mono tabular-nums text-slate-500 whitespace-nowrap">{formatDate(r.createdAt)}</td>
                    {canMutate && (
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button type="button" onClick={() => openEdit(r)} title="Edit redirect" className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer">
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" onClick={() => setDeleteTarget(r)} title="Delete redirect" className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-rose-200 text-rose-700 hover:bg-rose-50 dark:border-rose-900/70 dark:text-rose-400 dark:hover:bg-rose-950/50 cursor-pointer">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </DataPanel>
      )}

      <ModalDialog open={modalOpen} title={editing ? 'Edit Redirect' : 'Add Redirect'} onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className={LABEL_CLASS}>Source Path (relative, starts with /)</label>
            <input required value={fromPath} onChange={(e) => setFromPath(e.target.value)} placeholder="/old-phone-slug" className={`${INPUT_CLASS} font-mono text-xs`} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Destination Path (relative, starts with /)</label>
            <input required value={toPath} onChange={(e) => setToPath(e.target.value)} placeholder="/mobiles/new-phone-slug" className={`${INPUT_CLASS} font-mono text-xs`} />
          </div>
          <div>
            <label className={LABEL_CLASS}>HTTP Status Code</label>
            <select value={statusCode} onChange={(e) => setStatusCode(e.target.value as '301' | '302')} className={SELECT_CLASS}>
              <option value="301">301 — Permanent Redirect</option>
              <option value="302">302 — Temporary Redirect</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={BTN_SECONDARY}>Cancel</button>
            <button type="submit" disabled={saving} className={BTN_PRIMARY}>
              {saving ? 'Saving...' : editing ? 'Save Redirect' : 'Create Redirect'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Redirect"
        message={`Delete redirect from "${deleteTarget?.fromPath}" to "${deleteTarget?.toPath}"?`}
        busy={saving}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
