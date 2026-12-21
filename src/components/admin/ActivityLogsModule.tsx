import { useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { adminApi } from '../../lib/adminApi';
import { formatDate } from '../../lib/format';
import type { AdminActivityLogItem } from '../../types/admin';
import { BTN_SECONDARY, DataPanel, EmptyPanel, ErrorPanel, SectionHeader, TableSkeleton } from './AdminUI';

const ENTITY_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'smartphone', label: 'Smartphones' },
  { id: 'price', label: 'Prices' },
  { id: 'article', label: 'Articles' },
  { id: 'brand', label: 'Brands' },
  { id: 'review', label: 'Reviews' },
  { id: 'comment', label: 'Comments' },
  { id: 'submission', label: 'Reports' },
  { id: 'user', label: 'Users' },
  { id: 'redirect', label: 'Redirects' },
];

export function ActivityLogsModule({ globalSearch }: { globalSearch: string }) {
  const [items, setItems] = useState<AdminActivityLogItem[]>([]);
  const [entityFilter, setEntityFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async (type = entityFilter) => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getActivityLogs(type);
      setItems(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load activity logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(entityFilter);
  }, [entityFilter]);

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.subject.toLowerCase().includes(q) ||
        i.action.toLowerCase().includes(q) ||
        i.detail.toLowerCase().includes(q)
    );
  }, [items, globalSearch]);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Activity Logs"
        description="Chronological trail of real updates across catalog items, pricing, editorial, moderation, and accounts."
        actions={
          <button type="button" onClick={() => load(entityFilter)} className={BTN_SECONDARY}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        }
      />

      <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 w-fit max-w-full overflow-x-auto dark:bg-slate-900">
        {ENTITY_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setEntityFilter(f.id)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              entityFilter === f.id
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <TableSkeleton rows={8} />
      ) : error ? (
        <ErrorPanel message={error} onRetry={() => load(entityFilter)} />
      ) : filtered.length === 0 ? (
        <EmptyPanel
          title="No matching activity"
          description="Try switching the entity filter or clearing your search query."
        />
      ) : (
        <DataPanel className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/70 text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3 font-medium">Event</th>
                  <th className="px-3 py-3 font-medium">Entity</th>
                  <th className="px-3 py-3 font-medium">Details</th>
                  <th className="px-5 py-3 text-right font-medium">Recorded</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-900 dark:text-slate-100">{item.action}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{item.subject}</p>
                    </td>
                    <td className="px-3 py-3 capitalize text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {item.entity}
                    </td>
                    <td className="px-3 py-3 text-slate-600 dark:text-slate-300 max-w-md truncate">
                      {item.detail}
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums text-slate-500 whitespace-nowrap dark:text-slate-400">
                      {formatDate(item.timestamp)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </DataPanel>
      )}
    </div>
  );
}
