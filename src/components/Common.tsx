import { Link } from 'react-router-dom';
import { ChevronRight, Inbox } from 'lucide-react';
import { formatDate } from '../lib/format';
import type { ArticleDTO } from '../types/api';
import { PhoneImage } from './PhoneImage';

export function Breadcrumb({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
      <Link to="/" className="hover:text-slate-900">Home</Link>
      {items.map((item, idx) => (
        <span key={idx} className="inline-flex items-center gap-1.5">
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          {item.to ? (
            <Link to={item.to} className="hover:text-slate-900">{item.label}</Link>
          ) : (
            <span className="text-slate-900 font-medium">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-6 py-14 text-center">
      <Inbox className="h-9 w-9 text-slate-400 stroke-[1.5]" />
      <h3 className="mt-3 font-display text-lg font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-slate-600">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function CardSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="aspect-[4/3] w-full animate-pulse bg-slate-100" />
          <div className="p-4 space-y-2.5">
            <div className="h-3 w-24 animate-pulse rounded bg-slate-100" />
            <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100" />
            <div className="pt-3 flex justify-between items-center">
              <div className="h-4 w-24 animate-pulse rounded bg-slate-200" />
              <div className="h-8 w-20 animate-pulse rounded bg-slate-100" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  onPageChange: (next: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-2">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className="h-10 rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-700 disabled:opacity-40 hover:bg-slate-50 cursor-pointer disabled:cursor-not-allowed"
      >
        Previous
      </button>
      <span className="px-3 font-mono text-sm text-slate-600 tabular-nums">
        Page {page} of {totalPages}
      </span>
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className="h-10 rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-700 disabled:opacity-40 hover:bg-slate-50 cursor-pointer disabled:cursor-not-allowed"
      >
        Next
      </button>
    </nav>
  );
}

export function ArticleCard({ article }: { article: ArticleDTO }) {
  const path = `${article.category === 'Reviews' ? '/reviews' : '/news'}/${article.slug}`;
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
      <Link to={path} className="block aspect-[16/10] w-full overflow-hidden bg-slate-100">
        <PhoneImage
          src={article.featuredImage}
          alt={article.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs text-slate-500">
          {article.category} · {formatDate(article.publishedAt)} · {article.readTimeMinutes} min read
        </p>
        <Link to={path} className="mt-1.5">
          <h3 className="font-display text-lg font-semibold leading-snug text-slate-900 group-hover:text-brand-700 transition-colors">
            {article.title}
          </h3>
        </Link>
        <p className="mt-2 line-clamp-2 text-sm text-slate-600 leading-relaxed">{article.excerpt}</p>
        <div className="mt-auto flex items-center justify-between pt-4 text-xs text-slate-500">
          <span>{article.authorName}</span>
          {article.editorialRating != null && (
            <span className="font-mono font-semibold text-brand-700 tabular-nums">
              {article.editorialRating.toFixed(1)} / 10
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
