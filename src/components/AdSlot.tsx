import type { AdPlacementDTO } from '../types/api';

interface AdSlotProps {
  placement?: AdPlacementDTO | null;
  slotLabel?: string;
  className?: string;
}

export function AdSlot({ placement, slotLabel = 'Advertisement', className = '' }: AdSlotProps) {
  if (placement && !placement.isEnabled) return null;

  const minHeight = placement?.minHeightPx ?? 90;

  return (
    <aside
      aria-label="Advertisement container"
      className={`w-full overflow-hidden rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-3 text-center ${className}`}
      style={{ minHeight }}
    >
      <p className="text-[11px] font-medium text-slate-400">
        {slotLabel}
        {placement?.placementId ? ` · Slot ${placement.placementId}` : ''}
      </p>
      <p className="mt-2 text-xs text-slate-400">
        Reserved responsive placement — zero layout shift when display advertising is connected.
      </p>
    </aside>
  );
}
