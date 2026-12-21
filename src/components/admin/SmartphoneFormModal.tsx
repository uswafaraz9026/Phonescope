import { useEffect, useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { GroupedSpecifications } from '../../db/schema';
import { adminApi } from '../../lib/adminApi';
import { slugify } from '../../lib/format';
import type { AdminBrand, PhoneFormPayload } from '../../types/admin';
import type { SmartphoneDTO } from '../../types/api';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  DataPanel,
  INPUT_CLASS,
  LABEL_CLASS,
  SELECT_CLASS,
  SectionHeader,
  TEXTAREA_CLASS,
} from './AdminUI';
import { ImageUploader } from './ImageUploader';

type FormTab = 'basic' | 'pricing' | 'media' | 'specs' | 'seo';

const SPEC_GROUPS: { key: keyof GroupedSpecifications; label: string; fields: { key: string; label: string; placeholder: string }[] }[] = [
  {
    key: 'general',
    label: 'General',
    fields: [
      { key: 'os', label: 'OS', placeholder: 'Android 15' },
      { key: 'dimensions', label: 'Dimensions', placeholder: '162.8 x 77.6 x 8.2 mm' },
      { key: 'weight', label: 'Weight', placeholder: '218 g' },
      { key: 'sim', label: 'SIM', placeholder: 'Dual SIM (Nano-SIM + eSIM)' },
      { key: 'network', label: 'Network', placeholder: '5G / 4G LTE' },
      { key: 'build', label: 'Build', placeholder: 'Titanium frame, Ceramic Shield' },
    ],
  },
  {
    key: 'display',
    label: 'Display',
    fields: [
      { key: 'size', label: 'Size', placeholder: '6.8 inches' },
      { key: 'type', label: 'Technology', placeholder: 'LTPO AMOLED 2X' },
      { key: 'resolution', label: 'Resolution', placeholder: '1440 x 3120 pixels' },
      { key: 'refreshRate', label: 'Refresh Rate', placeholder: '120Hz' },
      { key: 'protection', label: 'Protection', placeholder: 'Gorilla Armor' },
      { key: 'brightness', label: 'Brightness', placeholder: '2600 nits peak' },
    ],
  },
  {
    key: 'processor',
    label: 'Processor',
    fields: [
      { key: 'chipset', label: 'Chipset', placeholder: 'Snapdragon 8 Elite' },
      { key: 'cpu', label: 'CPU', placeholder: 'Octa-core' },
      { key: 'gpu', label: 'GPU', placeholder: 'Adreno 830' },
      { key: 'process', label: 'Process', placeholder: '3nm' },
    ],
  },
  {
    key: 'memory',
    label: 'Memory',
    fields: [
      { key: 'ram', label: 'RAM', placeholder: '12 GB' },
      { key: 'storage', label: 'Storage', placeholder: '256 GB / 512 GB' },
      { key: 'expandable', label: 'Expandable', placeholder: 'No' },
      { key: 'storageType', label: 'Storage Type', placeholder: 'UFS 4.0' },
    ],
  },
  {
    key: 'camera',
    label: 'Camera',
    fields: [
      { key: 'main', label: 'Main Camera', placeholder: '200 MP, f/1.7, OIS' },
      { key: 'secondary', label: 'Secondary', placeholder: '50 MP ultrawide + 50 MP periscope' },
      { key: 'front', label: 'Front Camera', placeholder: '12 MP' },
      { key: 'video', label: 'Video', placeholder: '8K@30fps, 4K@60fps' },
      { key: 'features', label: 'Features', placeholder: 'Laser AF, HDR10+' },
    ],
  },
  {
    key: 'battery',
    label: 'Battery',
    fields: [
      { key: 'capacity', label: 'Capacity', placeholder: '5000 mAh' },
      { key: 'charging', label: 'Wired Charging', placeholder: '45W fast charging' },
      { key: 'wirelessCharging', label: 'Wireless', placeholder: '15W Qi2' },
      { key: 'type', label: 'Type', placeholder: 'Li-Ion / Silicon-Carbon' },
    ],
  },
  {
    key: 'connectivity',
    label: 'Connectivity',
    fields: [
      { key: 'bands', label: 'Bands', placeholder: '2G / 3G / 4G / 5G' },
      { key: 'wifi', label: 'Wi-Fi', placeholder: 'Wi-Fi 7' },
      { key: 'bluetooth', label: 'Bluetooth', placeholder: '5.4' },
      { key: 'gps', label: 'GPS', placeholder: 'Dual-band GPS' },
      { key: 'nfc', label: 'NFC', placeholder: 'Yes' },
      { key: 'usb', label: 'USB', placeholder: 'USB-C 3.2' },
      { key: 'audioJack', label: '3.5mm Jack', placeholder: 'No' },
    ],
  },
  {
    key: 'features',
    label: 'Features',
    fields: [
      { key: 'fingerprint', label: 'Fingerprint', placeholder: 'Ultrasonic in-display' },
      { key: 'faceUnlock', label: 'Face Unlock', placeholder: 'Yes' },
      { key: 'sensors', label: 'Sensors', placeholder: 'Accelerometer, Gyro, Compass' },
      { key: 'waterResistance', label: 'IP Rating', placeholder: 'IP68' },
      { key: 'colors', label: 'Colors', placeholder: 'Titanium Gray, Black' },
    ],
  },
];

function numOrNull(val: string): number | null {
  const trimmed = val.trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function SmartphoneEditor({
  brands,
  editingPhone,
  cloudinaryConfigured,
  onSaved,
  onCancel,
  onToast,
  standalone = false,
}: {
  brands: AdminBrand[];
  editingPhone: SmartphoneDTO | null;
  cloudinaryConfigured: boolean | null;
  onSaved: () => Promise<void>;
  onCancel?: () => void;
  onToast: (kind: 'success' | 'error' | 'info', text: string) => void;
  standalone?: boolean;
}) {
  const [tab, setTab] = useState<FormTab>('basic');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [brandId, setBrandId] = useState(String(editingPhone?.brandId ?? brands[0]?.id ?? ''));
  const [name, setName] = useState(editingPhone?.name ?? '');
  const [slug, setSlug] = useState(editingPhone?.slug ?? '');
  const [modelNumber, setModelNumber] = useState(editingPhone?.modelNumber ?? '');
  const [shortDescription, setShortDescription] = useState(editingPhone?.shortDescription ?? '');
  const [fullDescription, setFullDescription] = useState(editingPhone?.fullDescription ?? '');
  const [launchStatus, setLaunchStatus] = useState<'released' | 'announced' | 'upcoming'>(
    (editingPhone?.launchStatus as 'released' | 'announced' | 'upcoming') || 'released'
  );
  const [availability, setAvailability] = useState<'in_stock' | 'upcoming' | 'rumored' | 'discontinued'>(
    (editingPhone?.availability as 'in_stock' | 'upcoming' | 'rumored' | 'discontinued') || 'in_stock'
  );
  const [releaseDate, setReleaseDate] = useState(editingPhone?.releaseDate ?? '');
  const [announcementDate, setAnnouncementDate] = useState(editingPhone?.announcementDate ?? '');
  const [releaseYear, setReleaseYear] = useState(editingPhone?.releaseYear ? String(editingPhone.releaseYear) : String(new Date().getFullYear()));
  const [isFeatured, setIsFeatured] = useState(Boolean(editingPhone?.isFeatured));
  const [isPopular, setIsPopular] = useState(Boolean(editingPhone?.isPopular));
  const [displayOrder, setDisplayOrder] = useState(String(editingPhone?.displayOrder ?? 0));
  const [prosText, setProsText] = useState((editingPhone?.pros ?? []).join('\n'));
  const [consText, setConsText] = useState((editingPhone?.cons ?? []).join('\n'));

  const [officialPricePkr, setOfficialPricePkr] = useState(editingPhone?.officialPricePkr ? String(editingPhone.officialPricePkr) : '');
  const [estimatedPricePkr, setEstimatedPricePkr] = useState(editingPhone?.estimatedPricePkr ? String(editingPhone.estimatedPricePkr) : '');
  const [officialPriceUsd, setOfficialPriceUsd] = useState(editingPhone?.officialPriceUsd ? String(editingPhone.officialPriceUsd) : '');
  const [ptaApproved, setPtaApproved] = useState(editingPhone?.ptaApproved ?? true);
  const [priceSource, setPriceSource] = useState(editingPhone?.priceSource ?? 'Official Retail Listing');
  const [priceVerified, setPriceVerified] = useState<'verified' | 'estimated' | 'pending'>(
    (editingPhone?.priceVerified as 'verified' | 'estimated' | 'pending') || 'verified'
  );

  const [mainImage, setMainImage] = useState(editingPhone?.mainImage ?? '');
  const [galleryImages, setGalleryImages] = useState<string[]>(editingPhone?.galleryImages ?? []);
  const [newGalleryUrl, setNewGalleryUrl] = useState('');

  const [keyRamGb, setKeyRamGb] = useState(editingPhone?.keyRamGb ? String(editingPhone.keyRamGb) : '');
  const [keyStorageGb, setKeyStorageGb] = useState(editingPhone?.keyStorageGb ? String(editingPhone.keyStorageGb) : '');
  const [keyBatteryMah, setKeyBatteryMah] = useState(editingPhone?.keyBatteryMah ? String(editingPhone.keyBatteryMah) : '');
  const [keyCameraMp, setKeyCameraMp] = useState(editingPhone?.keyCameraMp ? String(editingPhone.keyCameraMp) : '');
  const [keyDisplayInches, setKeyDisplayInches] = useState(editingPhone?.keyDisplayInches ? String(editingPhone.keyDisplayInches) : '');
  const [keyRefreshHz, setKeyRefreshHz] = useState(editingPhone?.keyRefreshHz ? String(editingPhone.keyRefreshHz) : '');
  const [keyChipset, setKeyChipset] = useState(editingPhone?.keyChipset ?? '');
  const [keyOs, setKeyOs] = useState(editingPhone?.keyOs ?? '');
  const [keyHas5g, setKeyHas5g] = useState(editingPhone?.keyHas5g ?? true);
  const [specs, setSpecs] = useState<GroupedSpecifications>(editingPhone?.specs ?? {});

  const [seoTitle, setSeoTitle] = useState(editingPhone?.seoTitle ?? '');
  const [seoDescription, setSeoDescription] = useState(editingPhone?.seoDescription ?? '');

  useEffect(() => {
    if (!brandId && brands[0]) setBrandId(String(brands[0].id));
  }, [brands, brandId]);

  const setSpecField = (group: keyof GroupedSpecifications, field: string, value: string) => {
    setSpecs((prev) => ({
      ...prev,
      [group]: {
        ...(prev[group] as Record<string, string> | undefined),
        [field]: value,
      },
    }));
  };

  const isValidImageUrl = (raw: string): boolean => {
    const trimmed = raw.trim();
    if (!trimmed) return true;
    if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  };

  const failValidation = (targetTab: FormTab, message: string) => {
    setFormError(message);
    setTab(targetTab);
    onToast('error', message);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!brandId) {
      failValidation('basic', 'Select a brand before saving.');
      return;
    }
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      failValidation('basic', 'Smartphone name must be at least 2 characters.');
      return;
    }
    const computedSlug = slugify(slug.trim() || trimmedName);
    if (!computedSlug || computedSlug.length < 2) {
      failValidation('basic', 'Enter a valid English URL slug (at least 2 letters or digits).');
      return;
    }
    if (!modelNumber.trim()) {
      failValidation('basic', 'Model number is required.');
      return;
    }
    if (shortDescription.trim().length < 3) {
      failValidation('basic', 'Short editorial summary must be at least 3 characters.');
      return;
    }
    const trimmedYear = releaseYear.trim();
    let parsedReleaseYear: number | null = null;
    if (trimmedYear) {
      const y = Math.round(Number(trimmedYear));
      if (!Number.isFinite(y) || y < 2000 || y > 2035) {
        failValidation('basic', 'Release year must be between 2000 and 2035 (or left blank).');
        return;
      }
      parsedReleaseYear = y;
    }
    if (mainImage.trim() && !isValidImageUrl(mainImage)) {
      failValidation('media', 'Main image must be a valid https://, http://, or relative /path URL.');
      return;
    }
    const filteredGallery = galleryImages.map((u) => u.trim()).filter(Boolean);
    if (filteredGallery.some((u) => !isValidImageUrl(u))) {
      failValidation('media', 'All gallery image URLs must be valid https://, http://, or relative /path URLs.');
      return;
    }

    setSaving(true);
    try {
      const cleanedSpecs: GroupedSpecifications = {};
      for (const group of SPEC_GROUPS) {
        const rawGroup = specs[group.key] as Record<string, string | undefined> | undefined;
        if (!rawGroup) continue;
        const nextGroup: Record<string, string> = {};
        for (const [k, v] of Object.entries(rawGroup)) {
          if (typeof v === 'string' && v.trim()) nextGroup[k] = v.trim();
        }
        if (Object.keys(nextGroup).length > 0) {
          (cleanedSpecs as Record<string, Record<string, string>>)[group.key] = nextGroup;
        }
      }

      const payload: PhoneFormPayload = {
        brandId: Number(brandId),
        name: trimmedName,
        slug: computedSlug,
        modelNumber: modelNumber.trim(),
        shortDescription: shortDescription.trim(),
        fullDescription: fullDescription.trim() || shortDescription.trim(),
        launchStatus,
        availability,
        releaseDate: releaseDate.trim() || null,
        announcementDate: announcementDate.trim() || null,
        releaseYear: parsedReleaseYear,
        isFeatured,
        isPopular,
        displayOrder: Math.max(0, Math.min(9999, Math.round(Number(displayOrder) || 0))),
        pros: prosText.split('\n').map((s) => s.trim()).filter(Boolean),
        cons: consText.split('\n').map((s) => s.trim()).filter(Boolean),
        officialPricePkr: numOrNull(officialPricePkr) ? Math.round(Number(officialPricePkr)) : null,
        estimatedPricePkr: numOrNull(estimatedPricePkr) ? Math.round(Number(estimatedPricePkr)) : null,
        officialPriceUsd: numOrNull(officialPriceUsd) ? Math.round(Number(officialPriceUsd)) : null,
        ptaApproved,
        priceSource: priceSource.trim() || 'Editorial Entry',
        priceVerified,
        keyRamGb: numOrNull(keyRamGb) ? Math.round(Number(keyRamGb)) : null,
        keyStorageGb: numOrNull(keyStorageGb) ? Math.round(Number(keyStorageGb)) : null,
        keyBatteryMah: numOrNull(keyBatteryMah) ? Math.round(Number(keyBatteryMah)) : null,
        keyCameraMp: numOrNull(keyCameraMp) ? Math.round(Number(keyCameraMp)) : null,
        keyDisplayInches: numOrNull(keyDisplayInches),
        keyRefreshHz: numOrNull(keyRefreshHz) ? Math.round(Number(keyRefreshHz)) : null,
        keyChipset: keyChipset.trim() || null,
        keyOs: keyOs.trim() || null,
        keyHas5g,
        specs: cleanedSpecs,
        seoTitle: seoTitle.trim() || null,
        seoDescription: seoDescription.trim() || null,
      };
      if (mainImage.trim()) payload.mainImage = mainImage.trim();
      if (filteredGallery.length > 0) payload.galleryImages = filteredGallery;

      if (editingPhone) {
        await adminApi.updatePhone(editingPhone.id, payload);
        onToast('success', `Updated "${payload.name}" in PostgreSQL.`);
      } else {
        await adminApi.createPhone(payload);
        onToast('success', `Published "${payload.name}" to PostgreSQL.`);
      }
      await onSaved();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save smartphone.';
      setFormError(msg);
      onToast('error', msg);
    } finally {
      setSaving(false);
    }
  };

  const tabs: { id: FormTab; label: string }[] = [
    { id: 'basic', label: 'Basic Info' },
    { id: 'pricing', label: 'Pricing' },
    { id: 'media', label: 'Media' },
    { id: 'specs', label: 'Specifications' },
    { id: 'seo', label: 'SEO' },
  ];

  const formContent = (
    <form noValidate onSubmit={handleSubmit} className="space-y-6">
      {formError && (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-200">
          {formError}
        </div>
      )}
      <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 w-fit max-w-full overflow-x-auto dark:bg-slate-800">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              tab === t.id
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'basic' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className={LABEL_CLASS}>Brand *</label>
            <select required value={brandId} onChange={(e) => setBrandId(e.target.value)} className={SELECT_CLASS}>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={LABEL_CLASS}>Smartphone Name *</label>
            <input
              required
              minLength={2}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!editingPhone) setSlug(slugify(e.target.value));
              }}
              placeholder="Samsung Galaxy S26 Ultra"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>URL Slug</label>
            <input
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="samsung-galaxy-s26-ultra"
              className={`${INPUT_CLASS} font-mono text-xs`}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Model Number *</label>
            <input
              required
              value={modelNumber}
              onChange={(e) => setModelNumber(e.target.value)}
              placeholder="SM-S948B"
              className={`${INPUT_CLASS} font-mono`}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Launch Status</label>
            <select value={launchStatus} onChange={(e) => setLaunchStatus(e.target.value as 'released' | 'announced' | 'upcoming')} className={SELECT_CLASS}>
              <option value="released">Released</option>
              <option value="announced">Announced</option>
              <option value="upcoming">Upcoming</option>
            </select>
          </div>
          <div>
            <label className={LABEL_CLASS}>Availability</label>
            <select value={availability} onChange={(e) => setAvailability(e.target.value as 'in_stock' | 'upcoming' | 'rumored' | 'discontinued')} className={SELECT_CLASS}>
              <option value="in_stock">In Stock / Available</option>
              <option value="upcoming">Upcoming</option>
              <option value="rumored">Rumored</option>
              <option value="discontinued">Discontinued</option>
            </select>
          </div>
          <div>
            <label className={LABEL_CLASS}>Release Date</label>
            <input type="text" value={releaseDate} onChange={(e) => setReleaseDate(e.target.value)} placeholder="2026-02-15 or Q3 2026" className={INPUT_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Announcement Date</label>
            <input type="text" value={announcementDate} onChange={(e) => setAnnouncementDate(e.target.value)} placeholder="2026-01-22" className={INPUT_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Release Year</label>
            <input type="number" min={2000} max={2035} value={releaseYear} onChange={(e) => setReleaseYear(e.target.value)} className={`${INPUT_CLASS} font-mono tabular-nums`} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Display Order</label>
            <input type="number" min={0} max={9999} value={displayOrder} onChange={(e) => setDisplayOrder(e.target.value)} className={`${INPUT_CLASS} font-mono tabular-nums`} />
          </div>
          <div className="md:col-span-2">
            <label className={LABEL_CLASS}>Short Editorial Summary *</label>
            <textarea required minLength={10} rows={2} value={shortDescription} onChange={(e) => setShortDescription(e.target.value)} placeholder="Concise overview displayed on cards and search results..." className={TEXTAREA_CLASS} />
          </div>
          <div className="md:col-span-2">
            <label className={LABEL_CLASS}>Full Description</label>
            <textarea rows={4} value={fullDescription} onChange={(e) => setFullDescription(e.target.value)} placeholder="Detailed editorial introduction for the smartphone detail page..." className={TEXTAREA_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Pros (one per line)</label>
            <textarea rows={3} value={prosText} onChange={(e) => setProsText(e.target.value)} placeholder={'Bright LTPO display\nLong battery endurance'} className={TEXTAREA_CLASS} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Cons (one per line)</label>
            <textarea rows={3} value={consText} onChange={(e) => setConsText(e.target.value)} placeholder={'Charger sold separately\nHeavy frame'} className={TEXTAREA_CLASS} />
          </div>
          <div className="flex flex-wrap gap-6 md:col-span-2">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
              <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-brand-600" />
              <span>Featured on homepage hero</span>
            </label>
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
              <input type="checkbox" checked={isPopular} onChange={(e) => setIsPopular(e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-brand-600" />
              <span>Show in popular phones</span>
            </label>
          </div>
        </div>
      )}

      {tab === 'pricing' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className={LABEL_CLASS}>Official Price (PKR)</label>
            <input type="number" min={0} value={officialPricePkr} onChange={(e) => setOfficialPricePkr(e.target.value)} placeholder="389999" className={`${INPUT_CLASS} font-mono tabular-nums`} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Estimated Price (PKR)</label>
            <input type="number" min={0} value={estimatedPricePkr} onChange={(e) => setEstimatedPricePkr(e.target.value)} placeholder="375000" className={`${INPUT_CLASS} font-mono tabular-nums`} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Official Price (USD)</label>
            <input type="number" min={0} value={officialPriceUsd} onChange={(e) => setOfficialPriceUsd(e.target.value)} placeholder="1299" className={`${INPUT_CLASS} font-mono tabular-nums`} />
          </div>
          <div>
            <label className={LABEL_CLASS}>Verification Status</label>
            <select value={priceVerified} onChange={(e) => setPriceVerified(e.target.value as 'verified' | 'estimated' | 'pending')} className={SELECT_CLASS}>
              <option value="verified">Verified</option>
              <option value="estimated">Estimated</option>
              <option value="pending">Pending</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className={LABEL_CLASS}>Price Source</label>
            <input value={priceSource} onChange={(e) => setPriceSource(e.target.value)} placeholder="Official Retail Listing" className={INPUT_CLASS} />
          </div>
          <div className="md:col-span-2">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
              <input type="checkbox" checked={ptaApproved} onChange={(e) => setPtaApproved(e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-brand-600" />
              <span>PTA Approved pricing</span>
            </label>
          </div>
        </div>
      )}

      {tab === 'media' && (
        <div className="space-y-6">
          <ImageUploader
            label="Main Product Image"
            value={mainImage}
            onChange={setMainImage}
            folder="smartphones"
            cloudinaryConfigured={cloudinaryConfigured}
            onToast={onToast}
            libraryLabel={name || 'Smartphone'}
          />

          <div className="space-y-3 border-t border-slate-200 pt-5 dark:border-slate-800">
            <label className={LABEL_CLASS}>Gallery Images</label>
            <div className="flex gap-2">
              <input
                value={newGalleryUrl}
                onChange={(e) => setNewGalleryUrl(e.target.value)}
                placeholder="Paste image URL to add to gallery..."
                className={INPUT_CLASS}
              />
              <button
                type="button"
                onClick={() => {
                  const val = newGalleryUrl.trim();
                  if (!val) return;
                  setGalleryImages((prev) => Array.from(new Set([...prev, val])));
                  setNewGalleryUrl('');
                }}
                className={BTN_SECONDARY}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </button>
            </div>
            {galleryImages.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {galleryImages.map((url, idx) => (
                  <div key={`${url}-${idx}`} className="group relative overflow-hidden rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
                    <img src={url} alt={`Gallery ${idx + 1}`} referrerPolicy="no-referrer" className="h-24 w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setGalleryImages((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove gallery image"
                      className="absolute right-1.5 top-1.5 inline-flex h-7 w-7 items-center justify-center rounded-md bg-slate-900/80 text-white hover:bg-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'specs' && (
        <div className="space-y-6">
          <div>
            <h3 className="mb-3 text-xs font-semibold text-slate-900 dark:text-slate-100">
              Key Filterable Specs (Indexed for Search & Filters)
            </h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <label className={LABEL_CLASS}>RAM (GB)</label>
                <input type="number" value={keyRamGb} onChange={(e) => setKeyRamGb(e.target.value)} placeholder="12" className={`${INPUT_CLASS} font-mono`} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Storage (GB)</label>
                <input type="number" value={keyStorageGb} onChange={(e) => setKeyStorageGb(e.target.value)} placeholder="256" className={`${INPUT_CLASS} font-mono`} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Battery (mAh)</label>
                <input type="number" value={keyBatteryMah} onChange={(e) => setKeyBatteryMah(e.target.value)} placeholder="5000" className={`${INPUT_CLASS} font-mono`} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Main Camera (MP)</label>
                <input type="number" value={keyCameraMp} onChange={(e) => setKeyCameraMp(e.target.value)} placeholder="50" className={`${INPUT_CLASS} font-mono`} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Screen (inches)</label>
                <input type="number" step="0.01" value={keyDisplayInches} onChange={(e) => setKeyDisplayInches(e.target.value)} placeholder="6.7" className={`${INPUT_CLASS} font-mono`} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Refresh Rate (Hz)</label>
                <input type="number" value={keyRefreshHz} onChange={(e) => setKeyRefreshHz(e.target.value)} placeholder="120" className={`${INPUT_CLASS} font-mono`} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Chipset</label>
                <input value={keyChipset} onChange={(e) => setKeyChipset(e.target.value)} placeholder="Snapdragon 8 Elite" className={INPUT_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>OS</label>
                <input value={keyOs} onChange={(e) => setKeyOs(e.target.value)} placeholder="Android 15" className={INPUT_CLASS} />
              </div>
            </div>
            <label className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
              <input type="checkbox" checked={keyHas5g} onChange={(e) => setKeyHas5g(e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-brand-600" />
              <span>Supports 5G connectivity</span>
            </label>
          </div>

          <div className="space-y-5 border-t border-slate-200 pt-5 dark:border-slate-800">
            {SPEC_GROUPS.map((group) => (
              <div key={group.key}>
                <h4 className="mb-2.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {group.label}
                </h4>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {group.fields.map((field) => {
                    const currentVal = (specs[group.key] as Record<string, string | undefined> | undefined)?.[field.key] ?? '';
                    return (
                      <div key={field.key}>
                        <label className={LABEL_CLASS}>{field.label}</label>
                        <input
                          value={currentVal}
                          onChange={(e) => setSpecField(group.key, field.key, e.target.value)}
                          placeholder={field.placeholder}
                          className={INPUT_CLASS}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'seo' && (
        <div className="space-y-4">
          <div>
            <label className={LABEL_CLASS}>SEO Meta Title</label>
            <input value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} maxLength={160} placeholder={`${name || 'Smartphone'} Price in Pakistan & Full Specs | PhoneScope`} className={INPUT_CLASS} />
            <p className="mt-1 text-[11px] text-slate-500 font-mono tabular-nums">{seoTitle.length} / 160 characters</p>
          </div>
          <div>
            <label className={LABEL_CLASS}>SEO Meta Description</label>
            <textarea rows={3} value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} maxLength={320} placeholder="Concise description shown in search engine results..." className={TEXTAREA_CLASS} />
            <p className="mt-1 text-[11px] text-slate-500 font-mono tabular-nums">{seoDescription.length} / 320 characters</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-950">
            <p className="text-[11px] text-slate-500">Search result preview</p>
            <p className="mt-1 text-sm font-semibold text-sky-700 dark:text-sky-400">
              {seoTitle || `${name || 'Smartphone Name'} Price in Pakistan & Full Specs | PhoneScope`}
            </p>
            <p className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400">
              phonescope.pk/mobiles/{slug || slugify(name || 'phone-slug')}
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              {seoDescription || shortDescription || 'Full specifications, official Pakistan price, and side-by-side comparison.'}
            </p>
          </div>
        </div>
      )}

      {formError && (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-200">
          {formError}
        </div>
      )}

      <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 pt-4 dark:border-slate-800">
        {onCancel && (
          <button type="button" onClick={onCancel} className={BTN_SECONDARY}>
            Cancel
          </button>
        )}
        <button type="submit" disabled={saving} className={BTN_PRIMARY}>
          {saving ? 'Saving...' : editingPhone ? 'Save Changes' : 'Create Smartphone'}
        </button>
      </div>
    </form>
  );

  if (!standalone) return formContent;

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Add New Smartphone"
        description="Create a complete smartphone record with pricing, Cloudinary images, full specifications, and SEO metadata."
      />
      <DataPanel className="p-5 sm:p-6">{formContent}</DataPanel>
    </div>
  );
}
