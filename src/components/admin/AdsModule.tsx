import { useState } from 'react';
import { Save } from 'lucide-react';
import { adminApi } from '../../lib/adminApi';
import type { AdPlacementDTO } from '../../types/api';
import { BTN_PRIMARY, DataPanel, EmptyPanel, INPUT_CLASS, LABEL_CLASS, SectionHeader, StatusText } from './AdminUI';

export function AdsModule({
  adPlacements,
  onReload,
  onToast,
}: {
  adPlacements: AdPlacementDTO[];
  onReload: () => Promise<void>;
  onToast: (kind: 'success' | 'error' | 'info', text: string) => void;
}) {
  const [drafts, setDrafts] = useState<Record<number, { label: string; placementId: string; format: string; minHeightPx: string; isEnabled: boolean }>>({});
  const [savingId, setSavingId] = useState<number | null>(null);

  const getDraft = (ad: AdPlacementDTO) =>
    drafts[ad.id] ?? {
      label: ad.label,
      placementId: ad.placementId,
      format: ad.format,
      minHeightPx: String(ad.minHeightPx),
      isEnabled: ad.isEnabled,
    };

  const updateDraft = (ad: AdPlacementDTO, patch: Partial<ReturnType<typeof getDraft>>) => {
    setDrafts((prev) => ({ ...prev, [ad.id]: { ...getDraft(ad), ...patch } }));
  };

  const handleSave = async (ad: AdPlacementDTO) => {
    const d = getDraft(ad);
    setSavingId(ad.id);
    try {
      await adminApi.updateAd(ad.id, {
        label: d.label.trim(),
        placementId: d.placementId.trim(),
        format: d.format.trim(),
        minHeightPx: Math.max(32, Math.min(600, Number(d.minHeightPx) || 90)),
        isEnabled: d.isEnabled,
      });
      onToast('success', `Saved "${d.label}" placement.`);
      await onReload();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to save ad slot.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Advertisement Manager"
        description="Manage ad slots, placement IDs, responsive formats, container heights, and live visibility."
      />

      {adPlacements.length === 0 ? (
        <EmptyPanel title="No ad placements found" description="Seeded advertisement slots will appear here." />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {adPlacements.map((ad) => {
            const d = getDraft(ad);
            return (
              <DataPanel key={ad.id} className="space-y-4 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">{ad.label}</p>
                    <p className="font-mono text-[11px] text-slate-500">{ad.slotKey}</p>
                  </div>
                  <StatusText label={d.isEnabled ? 'Enabled' : 'Disabled'} tone={d.isEnabled ? 'positive' : 'neutral'} />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className={LABEL_CLASS}>Label</label>
                    <input value={d.label} onChange={(e) => updateDraft(ad, { label: e.target.value })} className={INPUT_CLASS} />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Placement ID</label>
                    <input value={d.placementId} onChange={(e) => updateDraft(ad, { placementId: e.target.value })} className={`${INPUT_CLASS} font-mono text-xs`} />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Format</label>
                    <input value={d.format} onChange={(e) => updateDraft(ad, { format: e.target.value })} className={INPUT_CLASS} />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Min Height (px)</label>
                    <input type="number" min={32} max={600} value={d.minHeightPx} onChange={(e) => updateDraft(ad, { minHeightPx: e.target.value })} className={`${INPUT_CLASS} font-mono`} />
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={d.isEnabled}
                      onChange={(e) => updateDraft(ad, { isEnabled: e.target.checked })}
                      className="h-4 w-4 rounded border-slate-300 text-brand-600"
                    />
                    <span>Show slot on website</span>
                  </label>
                  <button
                    type="button"
                    disabled={savingId === ad.id}
                    onClick={() => handleSave(ad)}
                    className={BTN_PRIMARY}
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>{savingId === ad.id ? 'Saving...' : 'Save Slot'}</span>
                  </button>
                </div>
              </DataPanel>
            );
          })}
        </div>
      )}
    </div>
  );
}
