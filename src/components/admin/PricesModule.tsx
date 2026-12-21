import { useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { adminApi } from '../../lib/adminApi';
import { formatDate, formatPkr, formatUsd } from '../../lib/format';
import type { AdminPriceHistoryItem } from '../../types/admin';
import type { SmartphoneDTO } from '../../types/api';
import { BTN_SECONDARY, DataPanel, ErrorPanel, SectionHeader, StatusText, TableSkeleton } from './AdminUI';

export function PricesModule({
  phones,
  globalSearch,
  onReload,
  onToast,
}: {
  phones: SmartphoneDTO[];
  globalSearch: string;
  onReload: () => Promise<void>;
  onToast: (kind: 'success' | 'error' | 'info', text: string) => void;
}) {
  const [tab, setTab] = useState<'prices' | 'history'>('prices');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [priceVal, setPriceVal] = useState('');
  const [usdVal, setUsdVal] = useState('');
  const [sourceVal, setSourceVal] = useState('');
  const [ptaVal, setPtaVal] = useState(true);
  const [saving, setSaving] = useState(false);

  const [history, setHistory] = useState<AdminPriceHistoryItem[]>([]);
  const [histLoading, setHistLoading] = useState(false);
  const [histError, setHistError] = useState<string | null>(null);

  const loadHistory = async () => {
    setHistLoading(true);
    setHistError(null);
    try {
      const res = await adminApi.getPriceHistory();
      setHistory(res.items);
    } catch (err) {
      setHistError(err instanceof Error ? err.message : 'Unable to load price history.');
    } finally {
      setHistLoading(false);
    }
  };

  useEffect(() => {
    if (tab === 'history') loadHistory();
  }, [tab]);

  const filteredPhones = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return phones;
    return phones.filter(
      (p) => p.name.toLowerCase().includes(q) || p.brandName.toLowerCase().includes(q)
    );
  }, [phones, globalSearch]);

  const startEdit = (p: SmartphoneDTO) => {
    setEditingId(p.id);
    setPriceVal(String(p.officialPricePkr ?? p.estimatedPricePkr ?? ''));
    setUsdVal(p.officialPriceUsd ? String(p.officialPriceUsd) : '');
    setSourceVal(p.priceSource || 'Editorial Price Update');
    setPtaVal(p.ptaApproved);
  };

  const savePrice = async (p: SmartphoneDTO) => {
    const parsedPkr = Number(priceVal);
    if (!Number.isInteger(parsedPkr) || parsedPkr <= 0) {
      onToast('error', 'Enter a valid positive PKR amount.');
      return;
    }
    const isUpcoming = p.launchStatus === 'upcoming';
    setSaving(true);
    try {
      await adminApi.updatePhone(p.id, {
        ...(isUpcoming
          ? { estimatedPricePkr: parsedPkr, priceVerified: 'estimated' }
          : { officialPricePkr: parsedPkr, priceVerified: 'verified' }),
        officialPriceUsd: usdVal.trim() ? Math.round(Number(usdVal)) : null,
        priceSource: sourceVal.trim() || 'Editorial Price Update',
        ptaApproved: ptaVal,
      });
      onToast(
        'success',
        isUpcoming
          ? `Updated estimated price for ${p.name}.`
          : `Updated official price for ${p.name} and logged history.`
      );
      setEditingId(null);
      await onReload();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to update price.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Phone Prices"
        description="Update official and estimated Pakistan prices, USD references, PTA approval, and inspect recorded price history."
        actions={
          <button type="button" onClick={tab === 'history' ? loadHistory : onReload} className={BTN_SECONDARY}>
            <RefreshCw className={`h-3.5 w-3.5 ${histLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        }
      />

      <div className="flex gap-1 rounded-lg bg-slate-100 p-1 w-fit dark:bg-slate-800">
        <button
          type="button"
          onClick={() => setTab('prices')}
          className={`rounded-md px-4 py-1.5 text-xs font-medium cursor-pointer ${
            tab === 'prices'
              ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          Current Prices ({filteredPhones.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('history')}
          className={`rounded-md px-4 py-1.5 text-xs font-medium cursor-pointer ${
            tab === 'history'
              ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          Price History Log
        </button>
      </div>

      {tab === 'prices' ? (
        <DataPanel className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/70 text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Smartphone</th>
                  <th className="px-3 py-3 font-medium">Verification</th>
                  <th className="px-3 py-3 text-right font-medium">Price PKR</th>
                  <th className="px-3 py-3 text-right font-medium">USD</th>
                  <th className="px-3 py-3 font-medium">PTA</th>
                  <th className="px-3 py-3 font-medium">Updated</th>
                  <th className="px-4 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredPhones.map((p) => {
                  const isEditing = editingId === p.id;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900 dark:text-slate-100">{p.name}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {p.brandName} · <span className="capitalize">{p.launchStatus}</span>
                        </p>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <StatusText
                          label={p.priceVerified === 'verified' ? 'Verified' : p.priceVerified === 'estimated' ? 'Estimated' : 'Pending'}
                          tone={p.priceVerified === 'verified' ? 'positive' : p.priceVerified === 'estimated' ? 'warning' : 'neutral'}
                        />
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums whitespace-nowrap">
                        {isEditing ? (
                          <input
                            type="number"
                            value={priceVal}
                            onChange={(e) => setPriceVal(e.target.value)}
                            className="h-8 w-28 rounded border border-slate-300 bg-white px-2 text-right font-mono text-xs dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100"
                          />
                        ) : (
                          <span className="text-slate-900 dark:text-slate-100">
                            {formatPkr(p.officialPricePkr ?? p.estimatedPricePkr)}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums whitespace-nowrap">
                        {isEditing ? (
                          <input
                            type="number"
                            value={usdVal}
                            onChange={(e) => setUsdVal(e.target.value)}
                            placeholder="USD"
                            className="h-8 w-20 rounded border border-slate-300 bg-white px-2 text-right font-mono text-xs dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100"
                          />
                        ) : (
                          <span className="text-slate-600 dark:text-slate-400">
                            {p.officialPriceUsd ? formatUsd(p.officialPriceUsd) : '—'}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        {isEditing ? (
                          <label className="inline-flex items-center gap-1.5 cursor-pointer">
                            <input type="checkbox" checked={ptaVal} onChange={(e) => setPtaVal(e.target.checked)} />
                            <span>PTA</span>
                          </label>
                        ) : (
                          <span className="text-slate-600 dark:text-slate-300">
                            {p.ptaApproved ? 'Approved' : 'Non-PTA'}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 font-mono tabular-nums text-slate-500 whitespace-nowrap dark:text-slate-400">
                        {isEditing ? (
                          <input
                            value={sourceVal}
                            onChange={(e) => setSourceVal(e.target.value)}
                            placeholder="Price source"
                            className="h-8 w-36 rounded border border-slate-300 bg-white px-2 text-xs font-sans dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100"
                          />
                        ) : (
                          formatDate(p.priceUpdatedAt)
                        )}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {isEditing ? (
                          <div className="inline-flex gap-1.5">
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => savePrice(p)}
                              className="h-8 rounded-md bg-brand-600 px-3 text-xs font-medium text-white hover:bg-brand-700 cursor-pointer"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="h-8 rounded-md border border-slate-200 px-2.5 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => startEdit(p)}
                            className="h-8 rounded-md border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            Edit Price
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </DataPanel>
      ) : histLoading ? (
        <TableSkeleton rows={6} />
      ) : histError ? (
        <ErrorPanel message={histError} onRetry={loadHistory} />
      ) : (
        <DataPanel className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/70 text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Smartphone</th>
                  <th className="px-3 py-3 text-right font-medium">Previous</th>
                  <th className="px-3 py-3 text-right font-medium">New Price</th>
                  <th className="px-3 py-3 font-medium">Source</th>
                  <th className="px-4 py-3 text-right font-medium">Recorded</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {history.map((h) => (
                  <tr key={h.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900 dark:text-slate-100">{h.smartphoneName}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{h.brandName}</p>
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-500">
                      {h.previousPricePkr ? formatPkr(h.previousPricePkr) : 'Initial'}
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {formatPkr(h.newPricePkr)}
                    </td>
                    <td className="px-3 py-3 text-slate-600 dark:text-slate-300">{h.source}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-500 whitespace-nowrap">
                      {formatDate(h.recordedAt)}
                    </td>
                  </tr>
                ))}
                {history.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                      No price history records logged yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </DataPanel>
      )}
    </div>
  );
}
