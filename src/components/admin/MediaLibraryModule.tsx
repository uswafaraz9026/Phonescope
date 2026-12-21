import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Copy, ImageIcon, RefreshCw, Trash2 } from 'lucide-react';
import { adminApi } from '../../lib/adminApi';
import type { AdminMediaItem } from '../../types/admin';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  DataPanel,
  EmptyPanel,
  ErrorPanel,
  INPUT_CLASS,
  LABEL_CLASS,
  SELECT_CLASS,
  SectionHeader,
  TableSkeleton,
} from './AdminUI';
import { ImageUploader } from './ImageUploader';

export function MediaLibraryModule({
  globalSearch,
  onToast,
}: {
  globalSearch: string;
  onToast: (kind: 'success' | 'error' | 'info', text: string) => void;
}) {
  const [items, setItems] = useState<AdminMediaItem[]>([]);
  const [cloudinaryConfigured, setCloudinaryConfigured] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [folderFilter, setFolderFilter] = useState<'all' | 'smartphones' | 'brands' | 'articles'>('all');

  const [newUrl, setNewUrl] = useState('');
  const [newLabel, setNewLabel] = useState('');
  const [newFolder, setNewFolder] = useState<'smartphones' | 'brands' | 'articles'>('smartphones');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getMedia();
      setItems(res.items);
      setCloudinaryConfigured(res.cloudinaryConfigured);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load media library.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return items.filter((m) => {
      if (folderFilter !== 'all' && m.folder !== folderFilter) return false;
      if (!q) return true;
      return m.label.toLowerCase().includes(q) || m.url.toLowerCase().includes(q);
    });
  }, [items, folderFilter, globalSearch]);

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    if (!newUrl.trim()) {
      onToast('error', 'Upload an image or paste a valid URL first.');
      return;
    }
    setSaving(true);
    try {
      await adminApi.registerMedia({
        url: newUrl.trim(),
        label: newLabel.trim() || 'Uploaded Asset',
        folder: newFolder,
      });
      onToast('success', 'Asset added to media library.');
      setNewUrl('');
      setNewLabel('');
      await load();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to save media item.');
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      onToast('success', 'Image URL copied to clipboard.');
    } catch {
      onToast('info', url);
    }
  };

  const handleRemove = async (id: string) => {
    try {
      await adminApi.deleteMedia(id);
      onToast('success', 'Removed entry from custom media library.');
      await load();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to remove entry.');
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Media Library"
        description="Signed Cloudinary uploads and centralized gallery of all images used across smartphones and articles."
        actions={
          <button type="button" onClick={load} className={BTN_SECONDARY}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        }
      />

      {/* Upload / Register Form */}
      <DataPanel className="p-5">
        <h2 className="mb-4 font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
          Add Media Asset
        </h2>
        <form onSubmit={handleRegister} className="space-y-4">
          <ImageUploader
            label="Image Source (Signed Cloudinary Upload or URL)"
            value={newUrl}
            onChange={setNewUrl}
            folder={newFolder}
            cloudinaryConfigured={cloudinaryConfigured}
            onToast={onToast}
            registerInLibrary={false}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className={LABEL_CLASS}>Label</label>
              <input value={newLabel} onChange={(e) => setNewLabel(e.target.value)} placeholder="Galaxy S26 Ultra Front" className={INPUT_CLASS} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Folder</label>
              <select value={newFolder} onChange={(e) => setNewFolder(e.target.value as 'smartphones' | 'brands' | 'articles')} className={SELECT_CLASS}>
                <option value="smartphones">Smartphones</option>
                <option value="brands">Brands</option>
                <option value="articles">Articles</option>
              </select>
            </div>
            <div className="flex items-end">
              <button type="submit" disabled={saving || !newUrl.trim()} className={`${BTN_PRIMARY} w-full sm:w-auto`}>
                {saving ? 'Saving...' : 'Save to Library'}
              </button>
            </div>
          </div>
        </form>
      </DataPanel>

      <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 w-fit dark:bg-slate-800">
        {(['all', 'smartphones', 'brands', 'articles'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFolderFilter(f)}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium capitalize cursor-pointer ${
              folderFilter === f
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {loading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <ErrorPanel message={error} onRetry={load} />
      ) : filtered.length === 0 ? (
        <EmptyPanel title="No media assets" description="Upload an image via Cloudinary or add a smartphone/article image." />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {filtered.map((item) => (
            <DataPanel key={item.id} className="overflow-hidden flex flex-col">
              <div className="flex aspect-[4/3] items-center justify-center bg-slate-100 dark:bg-slate-800">
                {item.url ? (
                  <img
                    src={item.url}
                    alt={item.label}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ImageIcon className="h-6 w-6 text-slate-400" />
                )}
              </div>
              <div className="flex flex-1 flex-col justify-between gap-2 p-3">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">{item.label}</p>
                  <p className="text-[11px] capitalize text-slate-500 dark:text-slate-400">
                    {item.folder} · {item.source}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCopy(item.url)}
                    className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-md border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Copy className="h-3 w-3" />
                    <span>Copy URL</span>
                  </button>
                  {item.id.startsWith('upload-') && (
                    <button
                      type="button"
                      onClick={() => handleRemove(item.id)}
                      aria-label="Remove uploaded entry"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-rose-200 text-rose-700 hover:bg-rose-50 dark:border-rose-900/70 dark:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </DataPanel>
          ))}
        </div>
      )}
    </div>
  );
}
