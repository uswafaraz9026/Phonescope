import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Trash2 } from 'lucide-react';
import { adminApi } from '../../lib/adminApi';
import { formatDate, formatPkr, safeImageUrl } from '../../lib/format';
import type { AdminComment, AdminReview, AdminSubmission } from '../../types/admin';
import {
  BTN_DANGER,
  BTN_SECONDARY,
  DataPanel,
  EmptyPanel,
  ErrorPanel,
  SectionHeader,
  StatusText,
  TableSkeleton,
} from './AdminUI';

export function CommentsModule({
  reviews,
  submissions,
  globalSearch,
  onReloadOverview,
  onToast,
}: {
  reviews: AdminReview[];
  submissions: AdminSubmission[];
  globalSearch: string;
  onReloadOverview: () => Promise<void>;
  onToast: (kind: 'success' | 'error' | 'info', text: string) => void;
}) {
  const [tab, setTab] = useState<'article-comments' | 'reviews' | 'reports'>('article-comments');
  const [comments, setComments] = useState<AdminComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadComments = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getComments();
      setComments(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load article comments.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadComments();
  }, []);

  const q = globalSearch.trim().toLowerCase();
  const filteredComments = useMemo(
    () =>
      q
        ? comments.filter(
            (c) =>
              c.body.toLowerCase().includes(q) ||
              c.authorName.toLowerCase().includes(q) ||
              (c.authorEmail ?? '').toLowerCase().includes(q) ||
              c.articleTitle.toLowerCase().includes(q)
          )
        : comments,
    [comments, q]
  );

  const filteredReviews = useMemo(
    () =>
      q
        ? reviews.filter(
            (r) =>
              r.title.toLowerCase().includes(q) ||
              r.smartphoneName.toLowerCase().includes(q) ||
              r.authorName.toLowerCase().includes(q)
          )
        : reviews,
    [reviews, q]
  );

  const filteredSubmissions = useMemo(
    () =>
      q
        ? submissions.filter(
            (s) =>
              s.message.toLowerCase().includes(q) ||
              (s.smartphoneName ?? '').toLowerCase().includes(q) ||
              (s.contactEmail ?? '').toLowerCase().includes(q)
          )
        : submissions,
    [submissions, q]
  );

  const handleModerateComment = async (id: number, status: 'approved' | 'hidden') => {
    try {
      await adminApi.moderateComment(id, status);
      onToast('success', `Comment marked as ${status}.`);
      await Promise.all([loadComments(), onReloadOverview()]);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to moderate comment.');
    }
  };

  const handleDeleteComment = async (id: number) => {
    try {
      await adminApi.deleteComment(id);
      onToast('success', 'Comment deleted.');
      await Promise.all([loadComments(), onReloadOverview()]);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to delete comment.');
    }
  };

  const handleModerateReview = async (id: number, status: 'approved' | 'rejected' | 'pending') => {
    try {
      await adminApi.moderateReview(id, status);
      onToast('success', `Review marked as ${status}.`);
      await onReloadOverview();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to moderate review.');
    }
  };

  const handleDeleteReview = async (id: number) => {
    try {
      await adminApi.deleteReview(id);
      onToast('success', 'Review deleted.');
      await onReloadOverview();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to delete review.');
    }
  };

  const handleUpdateSubmission = async (id: number, status: 'reviewed' | 'resolved') => {
    try {
      await adminApi.updateSubmission(id, status);
      onToast('success', `Report marked as ${status}.`);
      await onReloadOverview();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to update report.');
    }
  };

  const handleDeleteSubmission = async (id: number) => {
    try {
      await adminApi.deleteSubmission(id);
      onToast('success', 'Report removed.');
      await onReloadOverview();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to remove report.');
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Comments"
        description="Moderate article comments, owner smartphone reviews, and reader price or specification reports."
        actions={
          <button type="button" onClick={() => { loadComments(); onReloadOverview(); }} className={BTN_SECONDARY}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        }
      />

      <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 w-fit dark:bg-slate-800">
        {[
          { id: 'article-comments' as const, label: `Article Comments (${comments.length})` },
          { id: 'reviews' as const, label: `Owner Reviews (${reviews.length})` },
          { id: 'reports' as const, label: `Reader Reports (${submissions.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
              tab === t.id
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'article-comments' && (
        loading ? (
          <TableSkeleton rows={5} />
        ) : error ? (
          <ErrorPanel message={error} onRetry={loadComments} />
        ) : filteredComments.length === 0 ? (
          <EmptyPanel title="No article comments" description="Reader comments posted on news and reviews will appear here." />
        ) : (
          <DataPanel className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredComments.map((c) => {
              const avatar = safeImageUrl(c.authorAvatar);
              const postPath = c.articleCategory === 'Reviews' ? `/reviews/${c.articleSlug}#comments` : `/news/${c.articleSlug}#comments`;
              return (
              <div key={c.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  {avatar ? (
                    <img
                      src={avatar}
                      alt={c.authorName}
                      referrerPolicy="no-referrer"
                      className="mt-0.5 h-8 w-8 shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                      {c.authorName.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">{c.authorName}</span>
                      {c.authorEmail && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{c.authorEmail}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <Link to={postPath} className="truncate text-brand-700 hover:underline dark:text-brand-400">
                        {c.articleTitle}
                      </Link>
                      <span aria-hidden="true">·</span>
                      <span>{formatDate(c.createdAt)}</span>
                      <span aria-hidden="true">·</span>
                      <StatusText label={c.status} tone={c.status === 'approved' ? 'positive' : 'warning'} />
                    </div>
                    <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-300">{c.body}</p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  {c.status !== 'approved' && (
                    <button type="button" onClick={() => handleModerateComment(c.id, 'approved')} className="h-9 rounded-lg bg-brand-600 px-3 text-xs font-medium text-white hover:bg-brand-700 cursor-pointer">
                      Approve
                    </button>
                  )}
                  {c.status !== 'hidden' && (
                    <button type="button" onClick={() => handleModerateComment(c.id, 'hidden')} className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer">
                      Hide
                    </button>
                  )}
                  <button type="button" onClick={() => handleDeleteComment(c.id)} className={BTN_DANGER} aria-label="Delete comment">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              );
            })}
          </DataPanel>
        )
      )}

      {tab === 'reviews' && (
        filteredReviews.length === 0 ? (
          <EmptyPanel title="No owner reviews" description="Smartphone reviews submitted by signed-in readers will appear here." />
        ) : (
          <DataPanel className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredReviews.map((r) => (
              <div key={r.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">{r.smartphoneName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{r.authorName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{r.rating}/5</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatDate(r.createdAt)}</span>
                    <span aria-hidden="true">·</span>
                    <StatusText
                      label={r.status}
                      tone={r.status === 'approved' ? 'positive' : r.status === 'rejected' ? 'danger' : 'warning'}
                    />
                  </div>
                  <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">{r.title}</p>
                  <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">{r.body}</p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  {r.status !== 'approved' && (
                    <button type="button" onClick={() => handleModerateReview(r.id, 'approved')} className="h-9 rounded-lg bg-brand-600 px-3 text-xs font-medium text-white hover:bg-brand-700 cursor-pointer">
                      Approve
                    </button>
                  )}
                  {r.status !== 'rejected' && (
                    <button type="button" onClick={() => handleModerateReview(r.id, 'rejected')} className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer">
                      Reject
                    </button>
                  )}
                  <button type="button" onClick={() => handleDeleteReview(r.id)} className={BTN_DANGER} aria-label="Delete review">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </DataPanel>
        )
      )}

      {tab === 'reports' && (
        filteredSubmissions.length === 0 ? (
          <EmptyPanel title="No reader reports" description="Price corrections, spec error reports, and contact messages will appear here." />
        ) : (
          <DataPanel className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredSubmissions.map((s) => (
              <div key={s.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="capitalize font-semibold text-slate-900 dark:text-slate-100">
                      {s.type.replace('_', ' ')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{s.smartphoneName || 'General'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatDate(s.createdAt)}</span>
                    <span aria-hidden="true">·</span>
                    <StatusText label={s.status} tone={s.status === 'resolved' ? 'positive' : 'warning'} />
                  </div>
                  <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">{s.message}</p>
                  {s.proposedPricePkr && (
                    <p className="mt-1 font-mono text-xs text-brand-700 tabular-nums dark:text-brand-400">
                      Proposed Price: {formatPkr(s.proposedPricePkr)}
                    </p>
                  )}
                  {s.contactEmail && (
                    <p className="mt-0.5 text-[11px] text-slate-500">{s.contactEmail}</p>
                  )}
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  {s.status !== 'resolved' && (
                    <button type="button" onClick={() => handleUpdateSubmission(s.id, 'resolved')} className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer">
                      Mark Resolved
                    </button>
                  )}
                  <button type="button" onClick={() => handleDeleteSubmission(s.id)} className={BTN_DANGER} aria-label="Delete report">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </DataPanel>
        )
      )}
    </div>
  );
}
