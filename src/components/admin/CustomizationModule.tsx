import { useEffect, useState, type FormEvent } from 'react';
import { Save } from 'lucide-react';
import { adminApi } from '../../lib/adminApi';
import type { SiteCustomizationSettings } from '../../types/admin';
import type { HomepageSectionsConfig } from '../../types/api';
import {
  BTN_PRIMARY,
  DataPanel,
  ErrorPanel,
  INPUT_CLASS,
  LABEL_CLASS,
  SELECT_CLASS,
  SectionHeader,
  TableSkeleton,
} from './AdminUI';

const SECTION_LABELS: Record<keyof HomepageSectionsConfig, { title: string; desc: string }> = {
  showHero: { title: 'Hero Showcase', desc: 'Top featured flagship banner and highlights.' },
  showLatest: { title: 'Latest Releases', desc: 'Recently launched smartphones grid.' },
  showUpcoming: { title: 'Upcoming Phones', desc: 'Pre-launch and rumored devices strip.' },
  showPopularBrands: { title: 'Popular Brands', desc: 'Manufacturer directory shortcut cards.' },
  showComparisons: { title: 'Featured Comparisons', desc: 'Editorial head-to-head phone matchups.' },
  showEditorial: { title: 'News & Reviews', desc: 'Latest buying guides and hands-on reviews.' },
  showNewsletter: { title: 'Newsletter Signup', desc: 'Price alert subscription strip.' },
};

export function CustomizationModule({
  homepageSections,
  onReloadOverview,
  onToast,
}: {
  homepageSections: HomepageSectionsConfig;
  onReloadOverview: () => Promise<void>;
  onToast: (kind: 'success' | 'error' | 'info', text: string) => void;
}) {
  const [sections, setSections] = useState<HomepageSectionsConfig>(homepageSections);
  const [custom, setCustom] = useState<SiteCustomizationSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingSections, setSavingSections] = useState(false);
  const [savingCustom, setSavingCustom] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getAllSettings();
      setSections(res.homepageSections);
      setCustom(res.customization);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load customization settings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const saveSections = async () => {
    setSavingSections(true);
    try {
      await adminApi.updateHomepageSections(sections);
      onToast('success', 'Homepage section visibility updated.');
      await onReloadOverview();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to save homepage sections.');
    } finally {
      setSavingSections(false);
    }
  };

  const saveCustomization = async (e: FormEvent) => {
    e.preventDefault();
    if (!custom) return;
    setSavingCustom(true);
    try {
      const res = await adminApi.updateCustomizationSettings(custom);
      setCustom(res.customization);
      onToast('success', 'Appearance and hero customization saved.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to save customization.');
    } finally {
      setSavingCustom(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Website Customization"
        description="Toggle live homepage modules and customize storefront copy, accent color, and announcement bar."
      />

      {loading ? (
        <TableSkeleton rows={6} />
      ) : error || !custom ? (
        <ErrorPanel message={error || 'Unable to load customization settings.'} onRetry={load} />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <DataPanel className="space-y-4 p-5 sm:p-6">
            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Homepage Sections
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Changes reflect immediately on the public PhoneScope homepage.
              </p>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {(Object.keys(SECTION_LABELS) as (keyof HomepageSectionsConfig)[]).map((key) => (
                <label key={key} className="flex items-start justify-between gap-4 py-3 cursor-pointer">
                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">{SECTION_LABELS[key].title}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{SECTION_LABELS[key].desc}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(sections[key])}
                    onChange={(e) => setSections({ ...sections, [key]: e.target.checked })}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600"
                  />
                </label>
              ))}
            </div>
            <div className="flex justify-end pt-2">
              <button type="button" disabled={savingSections} onClick={saveSections} className={BTN_PRIMARY}>
                <Save className="h-3.5 w-3.5" />
                <span>{savingSections ? 'Saving...' : 'Save Homepage Layout'}</span>
              </button>
            </div>
          </DataPanel>

          <form onSubmit={saveCustomization} className="space-y-4">
            <DataPanel className="space-y-4 p-5 sm:p-6">
              <div>
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Branding & Storefront Copy
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Persisted in PostgreSQL <span className="font-mono">site_settings</span>.
                </p>
              </div>
              <div>
                <label className={LABEL_CLASS}>Primary Accent Color</label>
                <div className="flex items-center gap-2">
                  <input type="color" value={custom.brandColor} onChange={(e) => setCustom({ ...custom, brandColor: e.target.value })} className="h-10 w-12 rounded border border-slate-200 bg-white p-1 dark:border-slate-700" />
                  <input value={custom.brandColor} onChange={(e) => setCustom({ ...custom, brandColor: e.target.value })} className={`${INPUT_CLASS} font-mono`} />
                </div>
              </div>
              <div>
                <label className={LABEL_CLASS}>Hero Headline</label>
                <input required value={custom.heroHeadline} onChange={(e) => setCustom({ ...custom, heroHeadline: e.target.value })} className={INPUT_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Hero Subheadline</label>
                <input required value={custom.heroSubheadline} onChange={(e) => setCustom({ ...custom, heroSubheadline: e.target.value })} className={INPUT_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Default Listing Sort</label>
                <select value={custom.defaultListingSort} onChange={(e) => setCustom({ ...custom, defaultListingSort: e.target.value as SiteCustomizationSettings['defaultListingSort'] })} className={SELECT_CLASS}>
                  <option value="newest">Newest First</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="popular">Most Popular</option>
                </select>
              </div>
              <div className="border-t border-slate-100 pt-3 dark:border-slate-800 space-y-3">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input type="checkbox" checked={custom.showAnnouncementBanner} onChange={(e) => setCustom({ ...custom, showAnnouncementBanner: e.target.checked })} className="h-4 w-4 rounded border-slate-300 text-brand-600" />
                  <span>Enable announcement banner</span>
                </label>
                <input value={custom.announcementText} onChange={(e) => setCustom({ ...custom, announcementText: e.target.value })} placeholder="Banner message..." className={INPUT_CLASS} />
                <input value={custom.announcementLink} onChange={(e) => setCustom({ ...custom, announcementLink: e.target.value })} placeholder="/upcoming-mobiles" className={`${INPUT_CLASS} font-mono text-xs`} />
              </div>
              <div className="flex justify-end pt-2">
                <button type="submit" disabled={savingCustom} className={BTN_PRIMARY}>
                  <Save className="h-3.5 w-3.5" />
                  <span>{savingCustom ? 'Saving...' : 'Save Customization'}</span>
                </button>
              </div>
            </DataPanel>
          </form>
        </div>
      )}
    </div>
  );
}
