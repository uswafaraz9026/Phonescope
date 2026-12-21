import { useRef, useState } from 'react';
import { ImageIcon, Loader2, Upload, X } from 'lucide-react';
import { adminApi } from '../../lib/adminApi';
import { INPUT_CLASS, LABEL_CLASS } from './AdminUI';

export function ImageUploader({
  label,
  value,
  onChange,
  folder,
  cloudinaryConfigured,
  onToast,
  registerInLibrary = true,
  libraryLabel,
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  folder: 'smartphones' | 'brands' | 'articles';
  cloudinaryConfigured: boolean | null;
  onToast: (kind: 'success' | 'error' | 'info', text: string) => void;
  registerInLibrary?: boolean;
  libraryLabel?: string;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [imgError, setImgError] = useState(false);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const url = await adminApi.uploadToCloudinary(file, folder);
      setImgError(false);
      onChange(url);
      if (registerInLibrary) {
        await adminApi
          .registerMedia({ url, label: libraryLabel || file.name, folder })
          .catch(() => {});
      }
      onToast('success', 'Image uploaded securely via Cloudinary.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to upload image.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div>
      <label className={LABEL_CLASS}>{label}</label>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
          {value && !imgError ? (
            <img
              src={value}
              alt={label}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <ImageIcon className="h-5 w-5 text-slate-400" />
          )}
        </div>

        <div className="flex flex-1 flex-col gap-2">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={value}
              onChange={(e) => {
                setImgError(false);
                onChange(e.target.value);
              }}
              placeholder="https://res.cloudinary.com/... or /src/assets/..."
              className={INPUT_CLASS}
            />
            {value && (
              <button
                type="button"
                onClick={() => {
                  setImgError(false);
                  onChange('');
                }}
                aria-label="Clear image URL"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
            <button
              type="button"
              disabled={uploading || cloudinaryConfigured === false}
              onClick={() => inputRef.current?.click()}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              {uploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              <span>{uploading ? 'Uploading...' : 'Upload via Cloudinary'}</span>
            </button>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {cloudinaryConfigured === false
                ? 'Set CLOUDINARY_* server env vars to enable signed uploads'
                : 'JPEG, PNG, WebP, or AVIF · Max 5 MB'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
