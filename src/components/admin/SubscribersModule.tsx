import { useEffect, useMemo, useState } from 'react';
import { Download, RefreshCw, Trash2 } from 'lucide-react';
import { AdminApiError, adminApi, isSuperAdmin } from '../../lib/adminApi';
import { formatDate } from '../../lib/format';
import type { AdminSubscriber } from '../../types/admin';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  ConfirmDialog,
  DataPanel,
  EmptyPanel,
  ErrorPanel,
  PermissionNotice,
  SectionHeader,
  TableSkeleton,
} from './AdminUI';

export function SubscribersModule({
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
  const [items, setItems] = useState<AdminSubscriber[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [forbidden, setForbidden] = useState(!isSuperAdmin(userRole));
  const [exporting, setExporting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminSubscriber | null>(null);

  const load = async () => {
    if (!isSuperAdmin(userRole)) {
      setForbidden(true);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    setForbidden(false);
    try {
      const res = await adminApi.getSubscribers();
      setItems(res.items);
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 403) {
        setForbidden(true);
      } else {
        setError(err instanceof Error ? err.message : 'Unable to load subscribers.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [userRole]);

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return items;
    return items.filter((s) => s.email.toLowerCase().includes(q));
  }, [items, globalSearch]);

  const handleExport = async () => {
    setExporting(true);
    try {
      await adminApi.exportSubscribersCsv();
      onToast('success', 'Subscribers exported to CSV.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'CSV export failed.');
    } finally {
      setExporting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminApi.deleteSubscriber(deleteTarget.id);
      onToast('success', `Removed ${deleteTarget.email}.`);
      setDeleteTarget(null);
      await Promise.all([load(), onReloadOverview()]);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to remove subscriber.');
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Newsletter Subscribers"
        description="Manage verified email signups for price alerts and export clean CSV lists."
        actions={
          !forbidden && (
            <>
              <button type="button" onClick={load} className={BTN_SECONDARY}>
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
              <button type="button" onClick={handleExport} disabled={exporting || items.length === 0} className={BTN_PRIMARY}>
                <Download className="h-3.5 w-3.5" />
                <span>{exporting ? 'Exporting...' : 'Download CSV'}</span>
              </button>
            </>
          )
        }
      />

      {forbidden ? (
        <PermissionNotice description="Viewing and exporting newsletter subscriber email addresses requires the full Administrator role." />
      ) : loading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <ErrorPanel message={error} onRetry={load} />
      ) : filtered.length === 0 ? (
        <EmptyPanel title="No subscribers found" description="Email signups from the PhoneScope website will appear here." />
      ) : (
        <DataPanel className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/70 text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-medium">ID</th>
                  <th className="px-3 py-3 font-medium">Email Address</th>
                  <th className="px-3 py-3 font-medium">Subscribed</th>
                  <th className="px-4 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono tabular-nums text-slate-500">{s.id}</td>
                    <td className="px-3 py-3 font-medium text-slate-900 dark:text-slate-100">{s.email}</td>
                    <td className="px-3 py-3 font-mono tabular-nums text-slate-500">{formatDate(s.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(s)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-rose-200 text-rose-700 hover:bg-rose-50 dark:border-rose-900/70 dark:text-rose-400 dark:hover:bg-rose-950/50 cursor-pointer"
                        title="Remove subscriber"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </DataPanel>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove Subscriber"
        message={`Remove "${deleteTarget?.email}" from the newsletter mailing list?`}
        confirmLabel="Remove"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
