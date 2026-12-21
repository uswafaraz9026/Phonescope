import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react';
import type { ArticleContentBlock } from '../../db/schema';
import { adminApi } from '../../lib/adminApi';
import { formatDate, slugify } from '../../lib/format';
import type { AdminArticle } from '../../types/admin';
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  ConfirmDialog,
  DataPanel,
  EmptyPanel,
  ErrorPanel,
  INPUT_CLASS,
  LABEL_CLASS,
  ModalDialog,
  SELECT_CLASS,
  SectionHeader,
  StatusText,
  TEXTAREA_CLASS,
  TableSkeleton,
} from './AdminUI';
import { ImageUploader } from './ImageUploader';

const CATEGORIES = ['News', 'Reviews', 'Buying Guides', 'Comparisons', 'Tips & Tricks'];

export function ArticlesModule({
  cloudinaryConfigured,
  globalSearch,
  onReloadOverview,
  onToast,
}: {
  cloudinaryConfigured: boolean | null;
  globalSearch: string;
  onReloadOverview: () => Promise<void>;
  onToast: (kind: 'success' | 'error' | 'info', text: string) => void;
}) {
  const [articles, setArticles] = useState<AdminArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminArticle | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminArticle | null>(null);
  const [saving, setSaving] = useState(false);

  // Form fields
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [featuredImage, setFeaturedImage] = useState('');
  const [authorName, setAuthorName] = useState('PhoneScope Editorial');
  const [authorRole, setAuthorRole] = useState('Senior Editor');
  const [category, setCategory] = useState('News');
  const [tagsText, setTagsText] = useState('');
  const [relatedSlugsText, setRelatedSlugsText] = useState('');
  const [readTimeMinutes, setReadTimeMinutes] = useState('5');
  const [editorialRating, setEditorialRating] = useState('');
  const [verdict, setVerdict] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPublished, setIsPublished] = useState(true);
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [blocks, setBlocks] = useState<ArticleContentBlock[]>([{ type: 'paragraph', text: '' }]);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getArticles();
      setArticles(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load articles.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return articles.filter((a) => {
      if (categoryFilter !== 'All' && a.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.authorName.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
      );
    });
  }, [articles, categoryFilter, globalSearch]);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setSlug('');
    setExcerpt('');
    setFeaturedImage('');
    setAuthorName('PhoneScope Editorial');
    setAuthorRole('Senior Editor');
    setCategory('News');
    setTagsText('');
    setRelatedSlugsText('');
    setReadTimeMinutes('5');
    setEditorialRating('');
    setVerdict('');
    setIsFeatured(false);
    setIsPublished(false);
    setSeoTitle('');
    setSeoDescription('');
    setBlocks([{ type: 'paragraph', text: '' }]);
    setModalOpen(true);
  };

  const openEdit = (a: AdminArticle) => {
    setEditing(a);
    setTitle(a.title);
    setSlug(a.slug);
    setExcerpt(a.excerpt);
    setFeaturedImage(a.featuredImage);
    setAuthorName(a.authorName);
    setAuthorRole(a.authorRole);
    setCategory(a.category);
    setTagsText((a.tags ?? []).join(', '));
    setRelatedSlugsText((a.relatedPhoneSlugs ?? []).join(', '));
    setReadTimeMinutes(String(a.readTimeMinutes || 5));
    setEditorialRating(a.editorialRating != null ? String(a.editorialRating) : '');
    setVerdict(a.verdict ?? '');
    setIsFeatured(a.isFeatured);
    setIsPublished(a.isPublished);
    setSeoTitle(a.seoTitle ?? '');
    setSeoDescription(a.seoDescription ?? '');
    setBlocks(a.content && a.content.length > 0 ? a.content : [{ type: 'paragraph', text: '' }]);
    setModalOpen(true);
  };

  const addBlock = (type: 'paragraph' | 'heading' | 'list' | 'callout') => {
    if (type === 'heading') {
      setBlocks((prev) => [...prev, { type: 'heading', level: 2, text: '', id: `section-${prev.length + 1}` }]);
    } else if (type === 'list') {
      setBlocks((prev) => [...prev, { type: 'list', items: [''] }]);
    } else if (type === 'callout') {
      setBlocks((prev) => [...prev, { type: 'callout', title: 'Key Takeaway', text: '' }]);
    } else {
      setBlocks((prev) => [...prev, { type: 'paragraph', text: '' }]);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanedBlocks = blocks.filter((b) => {
      if (b.type === 'paragraph' || b.type === 'heading') return b.text.trim().length > 0;
      if (b.type === 'callout') return b.title.trim().length > 0 && b.text.trim().length > 0;
      if (b.type === 'list') return b.items.some((i) => i.trim().length > 0);
      return true;
    }).map((b) => {
      if (b.type === 'heading') return { ...b, text: b.text.trim(), id: slugify(b.text) || b.id };
      if (b.type === 'list') return { ...b, items: b.items.map((i) => i.trim()).filter(Boolean) };
      if (b.type === 'paragraph') return { ...b, text: b.text.trim() };
      if (b.type === 'callout') return { ...b, title: b.title.trim(), text: b.text.trim() };
      return b;
    });

    if (cleanedBlocks.length === 0) {
      onToast('error', 'Add at least one content block before saving.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        slug: slug.trim() || slugify(title),
        excerpt: excerpt.trim(),
        content: cleanedBlocks,
        featuredImage: featuredImage.trim() || '/src/assets/images/editorial_camera_test_1797759757148.jpg',
        authorName: authorName.trim(),
        authorRole: authorRole.trim(),
        category,
        tags: tagsText.split(',').map((s) => s.trim()).filter(Boolean),
        relatedPhoneSlugs: relatedSlugsText.split(',').map((s) => s.trim()).filter(Boolean),
        readTimeMinutes: Math.max(1, Number(readTimeMinutes) || 5),
        editorialRating: editorialRating.trim() ? Number(editorialRating) : null,
        verdict: verdict.trim() || null,
        isFeatured,
        isPublished,
        seoTitle: seoTitle.trim() || null,
        seoDescription: seoDescription.trim() || null,
      };
      if (editing) {
        await adminApi.updateArticle(editing.id, payload);
        onToast('success', `Updated "${payload.title}".`);
      } else {
        await adminApi.createArticle(payload);
        onToast('success', `Created "${payload.title}".`);
      }
      setModalOpen(false);
      await Promise.all([load(), onReloadOverview()]);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to save article.');
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (a: AdminArticle) => {
    try {
      await adminApi.updateArticle(a.id, { isPublished: !a.isPublished });
      onToast('success', a.isPublished ? 'Moved article to drafts.' : 'Article published live.');
      await Promise.all([load(), onReloadOverview()]);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to update status.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await adminApi.deleteArticle(deleteTarget.id);
      onToast('success', `Deleted "${deleteTarget.title}".`);
      setDeleteTarget(null);
      await Promise.all([load(), onReloadOverview()]);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to delete article.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="News & Articles"
        description="Write, edit, publish, and manage editorial news, hands-on reviews, and buying guides."
        actions={
          <button type="button" onClick={openCreate} className={BTN_PRIMARY}>
            <Plus className="h-3.5 w-3.5" />
            <span>New Article</span>
          </button>
        }
      />

      <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 w-fit dark:bg-slate-800">
        {['All', ...CATEGORIES].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
              categoryFilter === cat
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <ErrorPanel message={error} onRetry={load} />
      ) : filtered.length === 0 ? (
        <EmptyPanel
          title="No articles found"
          description="Create your first news story, review, or buying guide."
          action={<button type="button" onClick={openCreate} className={BTN_PRIMARY}>Create Article</button>}
        />
      ) : (
        <DataPanel className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/70 text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Article</th>
                  <th className="px-3 py-3 font-medium">Category</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-3 py-3 font-medium">Updated</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900 dark:text-slate-100">{a.title}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {a.authorName} · {a.readTimeMinutes} min read
                        {a.editorialRating != null ? ` · ${a.editorialRating}/10` : ''}
                      </p>
                    </td>
                    <td className="px-3 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">{a.category}</td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <StatusText label={a.isPublished ? 'Published' : 'Draft'} tone={a.isPublished ? 'positive' : 'warning'} />
                    </td>
                    <td className="px-3 py-3 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                      {formatDate(a.updatedAt)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {a.isPublished && (
                          <Link
                            to={`${a.category === 'Reviews' ? '/reviews' : '/news'}/${a.slug}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                            title="View live article"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                        )}
                        <button type="button" onClick={() => openEdit(a)} title="Edit article" className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer">
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button type="button" onClick={() => togglePublish(a)} title={a.isPublished ? 'Unpublish' : 'Publish'} className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer">
                          {a.isPublished ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        </button>
                        <button type="button" onClick={() => setDeleteTarget(a)} title="Delete article" className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-rose-200 text-rose-700 hover:bg-rose-50 dark:border-rose-900/70 dark:text-rose-400 dark:hover:bg-rose-950/50 cursor-pointer">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </DataPanel>
      )}

      <ModalDialog open={modalOpen} title={editing ? 'Edit Article' : 'New Article'} onClose={() => setModalOpen(false)} wide>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className={LABEL_CLASS}>Headline *</label>
              <input
                required
                minLength={5}
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (!editing) setSlug(slugify(e.target.value));
                }}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>Slug</label>
              <input value={slug} onChange={(e) => setSlug(e.target.value)} className={`${INPUT_CLASS} font-mono text-xs`} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className={SELECT_CLASS}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Author Name *</label>
              <input required value={authorName} onChange={(e) => setAuthorName(e.target.value)} className={INPUT_CLASS} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Author Role *</label>
              <input required value={authorRole} onChange={(e) => setAuthorRole(e.target.value)} className={INPUT_CLASS} />
            </div>
            <div className="md:col-span-2">
              <label className={LABEL_CLASS}>Excerpt *</label>
              <textarea required minLength={10} rows={2} value={excerpt} onChange={(e) => setExcerpt(e.target.value)} className={TEXTAREA_CLASS} />
            </div>
          </div>

          <ImageUploader
            label="Featured Image"
            value={featuredImage}
            onChange={setFeaturedImage}
            folder="articles"
            cloudinaryConfigured={cloudinaryConfigured}
            onToast={onToast}
            libraryLabel={title || 'Article'}
          />

          {/* Structured Content Block Builder */}
          <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-slate-900 dark:text-slate-100">Article Content Blocks</label>
              <div className="flex flex-wrap gap-1.5">
                {(['paragraph', 'heading', 'list', 'callout'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => addBlock(t)}
                    className="h-7 rounded-md border border-slate-200 px-2.5 text-[11px] font-medium capitalize text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    + {t}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-3">
              {blocks.map((block, idx) => (
                <div key={idx} className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-950/60">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[11px] font-semibold capitalize text-slate-500">{block.type}</span>
                    {blocks.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setBlocks((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-[11px] text-rose-600 hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  {block.type === 'paragraph' && (
                    <textarea
                      rows={3}
                      value={block.text}
                      onChange={(e) =>
                        setBlocks((prev) => prev.map((b, i) => (i === idx ? { ...block, text: e.target.value } : b)))
                      }
                      placeholder="Write paragraph text..."
                      className={TEXTAREA_CLASS}
                    />
                  )}
                  {block.type === 'heading' && (
                    <input
                      value={block.text}
                      onChange={(e) =>
                        setBlocks((prev) => prev.map((b, i) => (i === idx ? { ...block, text: e.target.value } : b)))
                      }
                      placeholder="Section heading..."
                      className={INPUT_CLASS}
                    />
                  )}
                  {block.type === 'list' && (
                    <textarea
                      rows={3}
                      value={block.items.join('\n')}
                      onChange={(e) =>
                        setBlocks((prev) =>
                          prev.map((b, i) => (i === idx ? { ...block, items: e.target.value.split('\n') } : b))
                        )
                      }
                      placeholder="One bullet item per line..."
                      className={TEXTAREA_CLASS}
                    />
                  )}
                  {block.type === 'callout' && (
                    <div className="space-y-2">
                      <input
                        value={block.title}
                        onChange={(e) =>
                          setBlocks((prev) => prev.map((b, i) => (i === idx ? { ...block, title: e.target.value } : b)))
                        }
                        placeholder="Callout title"
                        className={INPUT_CLASS}
                      />
                      <textarea
                        rows={2}
                        value={block.text}
                        onChange={(e) =>
                          setBlocks((prev) => prev.map((b, i) => (i === idx ? { ...block, text: e.target.value } : b)))
                        }
                        placeholder="Callout message..."
                        className={TEXTAREA_CLASS}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 sm:grid-cols-3 dark:border-slate-800">
            <div>
              <label className={LABEL_CLASS}>Read Time (min)</label>
              <input type="number" min={1} max={60} value={readTimeMinutes} onChange={(e) => setReadTimeMinutes(e.target.value)} className={`${INPUT_CLASS} font-mono`} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Review Rating (0-10)</label>
              <input type="number" step="0.1" min={0} max={10} value={editorialRating} onChange={(e) => setEditorialRating(e.target.value)} placeholder="Optional" className={`${INPUT_CLASS} font-mono`} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Tags (comma-separated)</label>
              <input value={tagsText} onChange={(e) => setTagsText(e.target.value)} placeholder="5G, Flagship" className={INPUT_CLASS} />
            </div>
            <div className="sm:col-span-3">
              <label className={LABEL_CLASS}>Related Phone Slugs (comma-separated)</label>
              <input value={relatedSlugsText} onChange={(e) => setRelatedSlugsText(e.target.value)} placeholder="samsung-galaxy-s26-ultra, xiaomi-16-ultra" className={`${INPUT_CLASS} font-mono text-xs`} />
            </div>
            <div className="sm:col-span-3">
              <label className={LABEL_CLASS}>Verdict (for Reviews)</label>
              <textarea rows={2} value={verdict} onChange={(e) => setVerdict(e.target.value)} className={TEXTAREA_CLASS} />
            </div>
            <div className="sm:col-span-3 flex flex-wrap gap-5">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-brand-600" />
                <span>Published</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-brand-600" />
                <span>Featured article</span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={LABEL_CLASS}>SEO Title</label>
              <input value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} className={INPUT_CLASS} />
            </div>
            <div>
              <label className={LABEL_CLASS}>SEO Description</label>
              <input value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} className={INPUT_CLASS} />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
            <button type="button" onClick={() => setModalOpen(false)} className={BTN_SECONDARY}>Cancel</button>
            <button type="submit" disabled={saving} className={BTN_PRIMARY}>
              {saving ? 'Saving...' : editing ? 'Save Article' : 'Create Article'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Article"
        message={`Permanently delete "${deleteTarget?.title}" and its reader comments?`}
        busy={saving}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
