import { useEffect, useState, type FormEvent } from 'react';
import { ExternalLink, Save } from 'lucide-react';
import { adminApi } from '../../lib/adminApi';
import type { SiteSeoSettings } from '../../types/admin';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  DataPanel,
  ErrorPanel,
  INPUT_CLASS,
  LABEL_CLASS,
  SectionHeader,
  TEXTAREA_CLASS,
  TableSkeleton,
} from './AdminUI';

export function SeoModule({
  onToast,
}: {
  onToast: (kind: 'success' | 'error' | 'info', text: string) => void;
}) {
  const [seo, setSeo] = useState<SiteSeoSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getAllSettings();
      setSeo(res.seo);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load SEO settings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!seo) return;
    setSaving(true);
    try {
      const res = await adminApi.updateSeoSettings(seo);
      setSeo(res.seo);
      onToast('success', 'SEO settings saved to PostgreSQL.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to save SEO settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="SEO Manager"
        description="Configure global metadata defaults, OpenGraph fields, structured data, and inspect live sitemaps."
        actions={
          <div className="flex flex-wrap gap-2">
            <a href="/sitemap.xml" target="_blank" rel="noreferrer" className={BTN_SECONDARY}>
              <ExternalLink className="h-3.5 w-3.5" />
              <span>sitemap.xml</span>
            </a>
            <a href="/robots.txt" target="_blank" rel="noreferrer" className={BTN_SECONDARY}>
              <ExternalLink className="h-3.5 w-3.5" />
              <span>robots.txt</span>
            </a>
          </div>
        }
      />

      {loading ? (
        <TableSkeleton rows={6} />
      ) : error || !seo ? (
        <ErrorPanel message={error || 'Unable to load SEO settings.'} onRetry={load} />
      ) : (
        <form onSubmit={handleSave} className="space-y-6">
          <DataPanel className="space-y-4 p-5 sm:p-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className={LABEL_CLASS}>Default Meta Title *</label>
                <input required value={seo.defaultTitle} onChange={(e) => setSeo({ ...seo, defaultTitle: e.target.value })} maxLength={160} className={INPUT_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Title Template</label>
                <input required value={seo.titleTemplate} onChange={(e) => setSeo({ ...seo, titleTemplate: e.target.value })} placeholder="%s | PhoneScope" className={INPUT_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Twitter / X Handle</label>
                <input value={seo.twitterHandle} onChange={(e) => setSeo({ ...seo, twitterHandle: e.target.value })} placeholder="@phonescope" className={INPUT_CLASS} />
              </div>
              <div className="md:col-span-2">
                <label className={LABEL_CLASS}>Default Meta Description *</label>
                <textarea required rows={3} value={seo.defaultDescription} onChange={(e) => setSeo({ ...seo, defaultDescription: e.target.value })} maxLength={320} className={TEXTAREA_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Canonical Base URL</label>
                <input value={seo.canonicalBase} onChange={(e) => setSeo({ ...seo, canonicalBase: e.target.value })} placeholder="https://phonescope.pk" className={INPUT_CLASS} />
              </div>
              <div>
                <label className={LABEL_CLASS}>Default OpenGraph Image URL</label>
                <input value={seo.ogImage} onChange={(e) => setSeo({ ...seo, ogImage: e.target.value })} placeholder="https://res.cloudinary.com/..." className={INPUT_CLASS} />
              </div>
              <div className="md:col-span-2">
                <label className={LABEL_CLASS}>Google Search Console Verification Meta Token</label>
                <input value={seo.googleVerification} onChange={(e) => setSeo({ ...seo, googleVerification: e.target.value })} className={`${INPUT_CLASS} font-mono text-xs`} />
              </div>
              <div className="md:col-span-2">
                <label className={LABEL_CLASS}>Custom robots.txt Rules (Optional)</label>
                <textarea rows={3} value={seo.robotsTxtCustom} onChange={(e) => setSeo({ ...seo, robotsTxtCustom: e.target.value })} placeholder="Disallow: /search?" className={`${TEXTAREA_CLASS} font-mono text-xs`} />
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
              <input type="checkbox" checked={seo.enableJsonLd} onChange={(e) => setSeo({ ...seo, enableJsonLd: e.target.checked })} className="h-4 w-4 rounded border-slate-300 text-brand-600" />
              <span>Enable Schema.org JSON-LD structured data</span>
            </label>
          </DataPanel>

          <DataPanel className="p-5">
            <p className="text-[11px] text-slate-500">Search Engine Result Preview</p>
            <p className="mt-1.5 text-base font-semibold text-sky-700 dark:text-sky-400">{seo.defaultTitle}</p>
            <p className="font-mono text-xs text-emerald-700 dark:text-emerald-400">
              {seo.canonicalBase || 'https://phonescope.pk'}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{seo.defaultDescription}</p>
          </DataPanel>

          <div className="flex justify-end">
            <button type="submit" disabled={saving} className={BTN_PRIMARY}>
              <Save className="h-3.5 w-3.5" />
              <span>{saving ? 'Saving...' : 'Save SEO Settings'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
