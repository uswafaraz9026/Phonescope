import { useEffect, useState, type FormEvent } from 'react';
import { Save } from 'lucide-react';
import { adminApi, isSuperAdmin } from '../../lib/adminApi';
import type { AdminUploadStatus, SiteGeneralSettings } from '../../types/admin';
import {
  BTN_PRIMARY,
  DataPanel,
  ErrorPanel,
  INPUT_CLASS,
  LABEL_CLASS,
  SELECT_CLASS,
  SectionHeader,
  StatusText,
  TableSkeleton,
} from './AdminUI';

export function SettingsModule({
  userRole,
  uploadStatus,
  onToast,
}: {
  userRole: string | undefined;
  uploadStatus: AdminUploadStatus | null;
  onToast: (kind: 'success' | 'error' | 'info', text: string) => void;
}) {
  const canEdit = isSuperAdmin(userRole);
  const [site, setSite] = useState<SiteGeneralSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getAllSettings();
      setSite(res.site);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load settings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!site || !canEdit) return;
    setSaving(true);
    try {
      const res = await adminApi.updateSiteSettings(site);
      setSite(res.site);
      onToast('success', 'System settings saved to PostgreSQL.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Settings"
        description="Configure platform defaults, moderation switches, and verify server-side integrations."
      />

      {loading ? (
        <TableSkeleton rows={6} />
      ) : error || !site ? (
        <ErrorPanel message={error || 'Unable to load settings.'} onRetry={load} />
      ) : (
        <div className="space-y-6">
          <form onSubmit={handleSave} className="space-y-6">
            <DataPanel className="space-y-4 p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  General Configuration
                </h2>
                {!canEdit && <StatusText label="Read-only (Admin required to save)" tone="warning" />}
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className={LABEL_CLASS}>Site Name</label>
                  <input disabled={!canEdit} required value={site.siteName} onChange={(e) => setSite({ ...site, siteName: e.target.value })} className={INPUT_CLASS} />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Contact Email</label>
                  <input disabled={!canEdit} required type="email" value={site.contactEmail} onChange={(e) => setSite({ ...site, contactEmail: e.target.value })} className={INPUT_CLASS} />
                </div>
                <div className="md:col-span-2">
                  <label className={LABEL_CLASS}>Site Tagline</label>
                  <input disabled={!canEdit} value={site.siteTagline} onChange={(e) => setSite({ ...site, siteTagline: e.target.value })} className={INPUT_CLASS} />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Default Currency</label>
                  <select disabled={!canEdit} value={site.defaultCurrency} onChange={(e) => setSite({ ...site, defaultCurrency: e.target.value as 'PKR' | 'USD' })} className={SELECT_CLASS}>
                    <option value="PKR">PKR — Pakistani Rupee</option>
                    <option value="USD">USD — US Dollar</option>
                  </select>
                </div>
                <div>
                  <label className={LABEL_CLASS}>Phones per Catalog Page</label>
                  <input disabled={!canEdit} type="number" min={6} max={48} value={site.phonesPerPage} onChange={(e) => setSite({ ...site, phonesPerPage: Number(e.target.value) || 12 })} className={`${INPUT_CLASS} font-mono`} />
                </div>
                <div className="md:col-span-2">
                  <label className={LABEL_CLASS}>Footer Disclaimer</label>
                  <input disabled={!canEdit} value={site.footerNotice} onChange={(e) => setSite({ ...site, footerNotice: e.target.value })} className={INPUT_CLASS} />
                </div>
              </div>
              <div className="space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input disabled={!canEdit} type="checkbox" checked={site.allowUserReviews} onChange={(e) => setSite({ ...site, allowUserReviews: e.target.checked })} className="h-4 w-4 rounded border-slate-300 text-brand-600" />
                  <span>Allow signed-in users to submit owner reviews</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input disabled={!canEdit} type="checkbox" checked={site.allowArticleComments} onChange={(e) => setSite({ ...site, allowArticleComments: e.target.checked })} className="h-4 w-4 rounded border-slate-300 text-brand-600" />
                  <span>Allow signed-in users to post article comments</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input disabled={!canEdit} type="checkbox" checked={site.maintenanceMode} onChange={(e) => setSite({ ...site, maintenanceMode: e.target.checked })} className="h-4 w-4 rounded border-slate-300 text-brand-600" />
                  <span>Maintenance mode flag</span>
                </label>
              </div>
              {canEdit && (
                <div className="flex justify-end pt-2">
                  <button type="submit" disabled={saving} className={BTN_PRIMARY}>
                    <Save className="h-3.5 w-3.5" />
                    <span>{saving ? 'Saving...' : 'Save System Settings'}</span>
                  </button>
                </div>
              )}
            </DataPanel>
          </form>

          {/* Cloudinary Status */}
          <DataPanel className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Cloudinary Signed Uploads
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  API secrets remain strictly on the Express server. Clients only receive short-lived upload signatures.
                </p>
              </div>
              <StatusText
                label={uploadStatus?.configured ? 'Configured' : 'Not Configured'}
                tone={uploadStatus?.configured ? 'positive' : 'warning'}
              />
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 text-xs sm:grid-cols-3 dark:border-slate-800">
              <div>
                <p className="text-slate-500 dark:text-slate-400">Max Upload Size</p>
                <p className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-slate-100">
                  {uploadStatus ? `${Math.round(uploadStatus.maxBytes / (1024 * 1024))} MB` : '5 MB'}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Allowed Formats</p>
                <p className="mt-0.5 font-mono text-slate-900 dark:text-slate-100">
                  JPEG, PNG, WebP, AVIF
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Allowed Folders</p>
                <p className="mt-0.5 font-mono text-slate-900 dark:text-slate-100">
                  {uploadStatus?.allowedFolders.join(', ') || 'smartphones, brands, articles'}
                </p>
              </div>
            </div>
          </DataPanel>
        </div>
      )}
    </div>
  );
}
