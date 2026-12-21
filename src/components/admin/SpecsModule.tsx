import { useEffect, useState, type FormEvent } from 'react';
import { Save } from 'lucide-react';
import type { GroupedSpecifications } from '../../db/schema';
import { adminApi } from '../../lib/adminApi';
import { SPEC_FIELD_LABELS, SPEC_GROUP_LABELS } from '../../lib/format';
import type { SmartphoneDTO } from '../../types/api';
import { BTN_PRIMARY, DataPanel, EmptyPanel, INPUT_CLASS, LABEL_CLASS, SELECT_CLASS, SectionHeader } from './AdminUI';

const GROUP_KEYS: (keyof GroupedSpecifications)[] = [
  'general',
  'display',
  'processor',
  'memory',
  'camera',
  'battery',
  'connectivity',
  'features',
];

const DEFAULT_FIELDS: Record<keyof GroupedSpecifications, string[]> = {
  general: ['os', 'dimensions', 'weight', 'sim', 'network', 'build'],
  display: ['size', 'type', 'resolution', 'refreshRate', 'protection', 'brightness'],
  processor: ['chipset', 'cpu', 'gpu', 'process'],
  memory: ['ram', 'storage', 'expandable', 'storageType'],
  camera: ['main', 'secondary', 'front', 'video', 'features'],
  battery: ['capacity', 'charging', 'wirelessCharging', 'type'],
  connectivity: ['bands', 'wifi', 'bluetooth', 'gps', 'nfc', 'usb', 'audioJack'],
  features: ['fingerprint', 'faceUnlock', 'sensors', 'waterResistance', 'colors'],
};

export function SpecsModule({
  phones,
  onReload,
  onToast,
}: {
  phones: SmartphoneDTO[];
  onReload: () => Promise<void>;
  onToast: (kind: 'success' | 'error' | 'info', text: string) => void;
}) {
  const [selectedId, setSelectedId] = useState<string>(phones[0] ? String(phones[0].id) : '');
  const selected = phones.find((p) => String(p.id) === selectedId) ?? phones[0] ?? null;

  const [specs, setSpecs] = useState<GroupedSpecifications>(selected?.specs ?? {});
  const [keyRamGb, setKeyRamGb] = useState('');
  const [keyStorageGb, setKeyStorageGb] = useState('');
  const [keyBatteryMah, setKeyBatteryMah] = useState('');
  const [keyCameraMp, setKeyCameraMp] = useState('');
  const [keyDisplayInches, setKeyDisplayInches] = useState('');
  const [keyRefreshHz, setKeyRefreshHz] = useState('');
  const [keyChipset, setKeyChipset] = useState('');
  const [keyOs, setKeyOs] = useState('');
  const [keyHas5g, setKeyHas5g] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!selected) return;
    setSpecs(selected.specs ?? {});
    setKeyRamGb(selected.keyRamGb ? String(selected.keyRamGb) : '');
    setKeyStorageGb(selected.keyStorageGb ? String(selected.keyStorageGb) : '');
    setKeyBatteryMah(selected.keyBatteryMah ? String(selected.keyBatteryMah) : '');
    setKeyCameraMp(selected.keyCameraMp ? String(selected.keyCameraMp) : '');
    setKeyDisplayInches(selected.keyDisplayInches ? String(selected.keyDisplayInches) : '');
    setKeyRefreshHz(selected.keyRefreshHz ? String(selected.keyRefreshHz) : '');
    setKeyChipset(selected.keyChipset ?? '');
    setKeyOs(selected.keyOs ?? '');
    setKeyHas5g(selected.keyHas5g);
  }, [selected?.id]);

  const setField = (group: keyof GroupedSpecifications, field: string, value: string) => {
    setSpecs((prev) => ({
      ...prev,
      [group]: {
        ...(prev[group] as Record<string, string> | undefined),
        [field]: value,
      },
    }));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      const cleaned: GroupedSpecifications = {};
      for (const gk of GROUP_KEYS) {
        const g = specs[gk] as Record<string, string | undefined> | undefined;
        if (!g) continue;
        const out: Record<string, string> = {};
        for (const [k, v] of Object.entries(g)) {
          if (typeof v === 'string' && v.trim()) out[k] = v.trim();
        }
        if (Object.keys(out).length > 0) (cleaned as Record<string, Record<string, string>>)[gk] = out;
      }

      await adminApi.updatePhone(selected.id, {
        specs: cleaned,
        keyRamGb: keyRamGb ? Number(keyRamGb) : null,
        keyStorageGb: keyStorageGb ? Number(keyStorageGb) : null,
        keyBatteryMah: keyBatteryMah ? Number(keyBatteryMah) : null,
        keyCameraMp: keyCameraMp ? Number(keyCameraMp) : null,
        keyDisplayInches: keyDisplayInches ? Number(keyDisplayInches) : null,
        keyRefreshHz: keyRefreshHz ? Number(keyRefreshHz) : null,
        keyChipset: keyChipset.trim() || null,
        keyOs: keyOs.trim() || null,
        keyHas5g,
      });
      onToast('success', `Saved technical specifications for "${selected.name}".`);
      await onReload();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to save specifications.');
    } finally {
      setSaving(false);
    }
  };

  if (phones.length === 0) {
    return (
      <div className="space-y-6">
        <SectionHeader title="Specifications" description="Manage technical specification matrices for every device." />
        <EmptyPanel title="No smartphones yet" description="Add a smartphone first to configure its technical specifications." />
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <SectionHeader
        title="Specifications"
        description="Edit indexed filter specs and complete technical specification sheets stored in PostgreSQL."
        actions={
          <button type="submit" disabled={saving || !selected} className={BTN_PRIMARY}>
            <Save className="h-3.5 w-3.5" />
            <span>{saving ? 'Saving...' : 'Save Specifications'}</span>
          </button>
        }
      />

      <DataPanel className="p-5">
        <label className={LABEL_CLASS}>Select Smartphone</label>
        <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)} className={SELECT_CLASS}>
          {phones.map((p) => (
            <option key={p.id} value={String(p.id)}>
              {p.name} ({p.brandName}) — {p.modelNumber}
            </option>
          ))}
        </select>
      </DataPanel>

      <DataPanel className="p-5">
        <h2 className="mb-4 font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
          Indexed Filter Columns
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label className={LABEL_CLASS}>RAM (GB)</label>
            <input type="number" value={keyRamGb} onChange={(e) => setKeyRamGb(e.target.value)} className={`${INPUT_CLASS} font-mono`} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Storage (GB)</label>
            <input type="number" value={keyStorageGb} onChange={(e) => setKeyStorageGb(e.target.value)} className={`${INPUT_CLASS} font-mono`} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Battery (mAh)</label>
            <input type="number" value={keyBatteryMah} onChange={(e) => setKeyBatteryMah(e.target.value)} className={`${INPUT_CLASS} font-mono`} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Main Camera (MP)</label>
            <input type="number" value={keyCameraMp} onChange={(e) => setKeyCameraMp(e.target.value)} className={`${INPUT_CLASS} font-mono`} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Display (in)</label>
            <input type="number" step="0.01" value={keyDisplayInches} onChange={(e) => setKeyDisplayInches(e.target.value)} className={`${INPUT_CLASS} font-mono`} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Refresh (Hz)</label>
            <input type="number" value={keyRefreshHz} onChange={(e) => setKeyRefreshHz(e.target.value)} className={`${INPUT_CLASS} font-mono`} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Chipset</label>
            <input value={keyChipset} onChange={(e) => setKeyChipset(e.target.value)} className={INPUT_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>OS</label>
            <input value={keyOs} onChange={(e) => setKeyOs(e.target.value)} className={INPUT_CLASS} />
          </div>
        </div>
        <label className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
          <input type="checkbox" checked={keyHas5g} onChange={(e) => setKeyHas5g(e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-brand-600" />
          <span>5G Network Capable</span>
        </label>
      </DataPanel>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {GROUP_KEYS.map((gk) => (
          <DataPanel key={gk} className="p-5">
            <h2 className="mb-3 font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              {SPEC_GROUP_LABELS[gk] || gk}
            </h2>
            <div className="space-y-3">
              {DEFAULT_FIELDS[gk].map((fieldKey) => {
                const val = (specs[gk] as Record<string, string | undefined> | undefined)?.[fieldKey] ?? '';
                return (
                  <div key={fieldKey}>
                    <label className={LABEL_CLASS}>{SPEC_FIELD_LABELS[fieldKey] || fieldKey}</label>
                    <input
                      value={val}
                      onChange={(e) => setField(gk, fieldKey, e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                );
              })}
            </div>
          </DataPanel>
        ))}
      </div>
    </form>
  );
}
