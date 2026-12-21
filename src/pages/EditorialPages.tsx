import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MessageSquare, Trash2 } from 'lucide-react';
import { AdSlot } from '../components/AdSlot';
import { ArticleCard, Breadcrumb, EmptyState } from '../components/Common';
import { PhoneCard } from '../components/PhoneCard';
import { PhoneImage } from '../components/PhoneImage';
import { SeoHead } from '../components/SeoHead';
import { useApp } from '../context/AuthContext';
import { authFetch } from '../lib/firebase';
import { formatDate, safeImageUrl } from '../lib/format';
import type { AdPlacementDTO, ArticleCommentDTO, ArticleDTO, SmartphoneDTO } from '../types/api';

const NEWS_CATEGORIES = ['All', 'Smartphone News', 'Technology News', 'Buying Guides', 'Reviews', 'Android', 'iPhone'];

export function ArticlesListPage({ defaultCategory }: { defaultCategory?: string }) {
  const [category, setCategory] = useState(defaultCategory || 'All');
  const [items, setItems] = useState<ArticleDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setCategory(defaultCategory || 'All');
  }, [defaultCategory]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const qs = category && category !== 'All' ? `?category=${encodeURIComponent(category)}` : '';
    fetch(`/api/articles${qs}`)
      .then((r) => r.json())
      .then((d) => {
        if (active) setItems(d.items ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [category]);

  const isReviews = defaultCategory === 'Reviews';

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <SeoHead
        title={isReviews ? 'Smartphone Reviews | PhoneScope' : 'Technology News & Buying Guides | PhoneScope'}
        description="Read in-depth hands-on smartphone reviews, camera tests, buying guides for Pakistan, and mobile hardware news."
      />
      <Breadcrumb items={[{ label: isReviews ? 'Reviews' : 'News & Guides' }]} />

      <div className="mb-6 border-b border-slate-200 pb-5">
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">
          {isReviews ? 'Hands-On Smartphone Reviews' : 'Technology News & Buying Guides'}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Original reporting, real-world camera evaluations, and Pakistan buyer recommendations.
        </p>
      </div>

      {!isReviews && (
        <div className="mb-7 flex flex-wrap gap-2">
          {NEWS_CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                category === c ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-80 animate-pulse rounded-xl bg-slate-100" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState title="No articles in this category yet" description="Switch categories to explore our latest editorial coverage." actionLabel="View All" onAction={() => setCategory('All')} />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {items.map((a) => (
            <ArticleCard key={a.id} article={a} />
          ))}
        </div>
      )}
    </div>
  );
}

export function ArticleDetailPage() {
  const { slug } = useParams();
  const { firebaseUser, profile, signIn } = useApp();
  const [data, setData] = useState<{
    article: ArticleDTO;
    relatedPhones: SmartphoneDTO[];
    relatedArticles: ArticleDTO[];
    adPlacement: AdPlacementDTO | null;
    comments: ArticleCommentDTO[];
  } | null>(null);
  const [comments, setComments] = useState<ArticleCommentDTO[]>([]);
  const [commentBody, setCommentBody] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [commentMsg, setCommentMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setCommentMsg(null);
    fetch(`/api/articles/${slug}`)
      .then((r) => {
        if (!r.ok) throw new Error('Not found');
        return r.json();
      })
      .then((d) => {
        if (active) {
          setData(d);
          setComments(d.comments ?? []);
        }
      })
      .catch(() => {
        if (active) {
          setData(null);
          setComments([]);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const handleCommentSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setCommentMsg(null);
    if (!firebaseUser) {
      await signIn();
      return;
    }
    const clean = commentBody.trim();
    if (clean.length < 2) {
      setCommentMsg({ ok: false, text: 'Please write at least 2 characters.' });
      return;
    }
    setPostingComment(true);
    try {
      const res = await authFetch(`/api/articles/${slug}/comments`, {
        method: 'POST',
        body: JSON.stringify({ body: clean }),
      });
      const json = await res.json();
      if (!res.ok) {
        setCommentMsg({ ok: false, text: json.error || 'Could not post comment.' });
      } else {
        setComments((prev) => [json.comment, ...prev]);
        setCommentBody('');
        setCommentMsg({ ok: true, text: 'Comment posted!' });
      }
    } catch {
      setCommentMsg({ ok: false, text: 'Network error. Please try again.' });
    } finally {
      setPostingComment(false);
    }
  };

  const handleDeleteComment = async (id: number) => {
    try {
      const res = await authFetch(`/api/comments/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setComments((prev) => prev.filter((c) => c.id !== id));
      }
    } catch {
      setCommentMsg({ ok: false, text: 'Unable to delete comment right now.' });
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[900px] px-4 py-12 space-y-6">
        <div className="h-10 w-3/4 animate-pulse rounded bg-slate-200" />
        <div className="h-80 animate-pulse rounded-2xl bg-slate-100" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-[900px] px-4 py-16">
        <EmptyState title="Article not found" description="Return to news and reviews to keep reading." />
      </div>
    );
  }

  const { article, relatedPhones, relatedArticles, adPlacement } = data;
  const headings = article.content.filter((b) => b.type === 'heading') as {
    type: 'heading';
    level: 2 | 3;
    text: string;
    id: string;
  }[];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': article.category === 'Reviews' ? 'Review' : 'Article',
    headline: article.title,
    description: article.excerpt,
    author: { '@type': 'Person', name: article.authorName },
    datePublished: article.publishedAt,
    dateModified: article.updatedAt,
  };

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <SeoHead
        title={`${article.title} | PhoneScope`}
        description={article.excerpt}
        jsonLd={jsonLd}
      />
      <Breadcrumb
        items={[
          { label: article.category === 'Reviews' ? 'Reviews' : 'News', to: article.category === 'Reviews' ? '/reviews' : '/news' },
          { label: article.title },
        ]}
      />

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <article className="lg:col-span-8">
          <p className="text-xs font-medium text-brand-700">
            {article.category} · {formatDate(article.publishedAt)} · {article.readTimeMinutes} min read
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-4xl">
            {article.title}
          </h1>
          <p className="mt-3 text-lg leading-relaxed text-slate-600">{article.excerpt}</p>

          <div className="mt-5 flex items-center justify-between border-y border-slate-200 py-3.5 text-sm">
            <div>
              <span className="font-semibold text-slate-900">{article.authorName}</span>
              <span className="ml-2 text-xs text-slate-500">{article.authorRole}</span>
            </div>
            {article.editorialRating != null && (
              <span className="font-mono text-base font-bold text-brand-700 tabular-nums">
                Score {article.editorialRating.toFixed(1)} / 10
              </span>
            )}
          </div>

          <div className="mt-6 aspect-[16/9] overflow-hidden rounded-2xl bg-slate-100">
            <PhoneImage src={article.featuredImage} alt={article.title} className="h-full w-full object-cover" />
          </div>

          <div className="mt-8 space-y-6 text-[16px] leading-[1.75] text-slate-700">
            {article.content.map((block, idx) => (
              <div key={idx}>
                {block.type === 'heading' && (
                  <h2 id={block.id} className="mt-8 font-display text-2xl font-bold tracking-tight text-slate-900">
                    {block.text}
                  </h2>
                )}
                {block.type === 'paragraph' && <p>{block.text}</p>}
                {block.type === 'list' && (
                  <ul className="list-disc space-y-2 pl-5">
                    {block.items.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                )}
                {block.type === 'table' && (
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                        <tr>
                          {block.headers.map((h, i) => (
                            <th key={i} className="px-4 py-3 font-medium">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {block.rows.map((row, ri) => (
                          <tr key={ri}>
                            {row.map((cell, ci) => (
                              <td key={ci} className="px-4 py-3 font-mono text-xs text-slate-900 tabular-nums">{cell}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {block.type === 'callout' && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                    <p className="font-display text-sm font-semibold text-slate-900">{block.title}</p>
                    <p className="mt-1 text-sm text-slate-600">{block.text}</p>
                  </div>
                )}
                {idx === 2 && <AdSlot placement={adPlacement} className="my-6" />}
              </div>
            ))}
          </div>

          {article.verdict && (
            <div className="mt-10 rounded-xl border border-brand-200 bg-brand-50 p-6">
              <p className="font-display text-sm font-semibold text-brand-900">Editorial Verdict</p>
              <p className="mt-1.5 text-sm leading-relaxed text-brand-800">{article.verdict}</p>
            </div>
          )}

          {article.tags.length > 0 && (
            <p className="mt-8 border-t border-slate-200 pt-5 text-xs text-slate-500">
              Topics: {article.tags.join(' · ')}
            </p>
          )}

          {/* Post Comments Section (Google Sign-In required to post) */}
          <section id="comments" className="mt-10 border-t-2 border-[#0c3b87] pt-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <h2 className="inline-flex items-center gap-2 font-display text-xl font-bold text-slate-900">
                <MessageSquare className="h-5 w-5 text-[#0c3b87]" />
                <span>Comments ({comments.length})</span>
              </h2>
              {firebaseUser && (
                <p className="text-xs text-slate-500">
                  Signed in as <span className="font-semibold text-slate-800">{profile?.displayName || firebaseUser.displayName || firebaseUser.email}</span>
                </p>
              )}
            </div>

            {firebaseUser ? (
              <form onSubmit={handleCommentSubmit} className="mb-6 rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
                <textarea
                  rows={3}
                  maxLength={1500}
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder="Share your thoughts about this post..."
                  className="w-full rounded-md border border-slate-300 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0c3b87] focus:outline-none"
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-slate-500 tabular-nums">
                    {commentBody.length} / 1500 characters
                  </span>
                  <button
                    type="submit"
                    disabled={postingComment}
                    className="h-9 rounded-md bg-[#0c3b87] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#082454] disabled:opacity-60 cursor-pointer"
                  >
                    {postingComment ? 'Posting...' : 'Post Comment'}
                  </button>
                </div>
                {commentMsg && (
                  <p className={`text-xs font-medium ${commentMsg.ok ? 'text-[#0c3b87]' : 'text-rose-700'}`}>
                    {commentMsg.text}
                  </p>
                )}
              </form>
            ) : (
              <div className="mb-6 flex flex-col items-start justify-between gap-3 rounded-lg border border-[#0c3b87]/25 bg-[#eef4fc] p-5 sm:flex-row sm:items-center">
                <div>
                  <p className="font-display text-sm font-bold text-[#082454]">
                    Join the discussion
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Sign in with your Google account to post a comment on this article.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={signIn}
                  className="inline-flex h-10 items-center rounded-md bg-[#0c3b87] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#082454] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Continue with Google
                </button>
              </div>
            )}

            {comments.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 bg-white px-5 py-8 text-center text-sm text-slate-500">
                No comments yet. Be the first to share your opinion!
              </div>
            ) : (
              <div className="space-y-3">
                {comments.map((c) => {
                  const avatar = safeImageUrl(c.authorAvatar);
                  const canDelete =
                    Boolean(profile) &&
                    (profile?.id === c.userId || profile?.role === 'admin' || profile?.role === 'editor');
                  const initials = (c.authorName || 'R').slice(0, 2).toUpperCase();

                  return (
                    <article key={c.id} className="rounded-lg border border-slate-200 bg-white p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          {avatar ? (
                            <img
                              src={avatar}
                              alt={c.authorName}
                              referrerPolicy="no-referrer"
                              className="h-8 w-8 rounded-full border border-slate-200 object-cover"
                            />
                          ) : (
                            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#0c3b87] text-[11px] font-bold text-white">
                              {initials}
                            </span>
                          )}
                          <div>
                            <p className="text-sm font-semibold text-slate-900">{c.authorName}</p>
                            <p className="text-[11px] text-slate-500">{formatDate(c.createdAt)}</p>
                          </div>
                        </div>

                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDeleteComment(c.id)}
                            aria-label="Delete comment"
                            className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-slate-400 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                      <p className="mt-2.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                        {c.body}
                      </p>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </article>

        <aside className="space-y-6 lg:col-span-4">
          {headings.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
              <p className="font-display text-sm font-semibold text-slate-900">Table of Contents</p>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                {headings.map((h) => (
                  <li key={h.id}>
                    <a href={`#${h.id}`} className="hover:text-brand-700">
                      {h.text}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {relatedPhones.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="mb-3 font-display text-sm font-semibold text-slate-900">Phones Mentioned</p>
              <div className="space-y-3">
                {relatedPhones.map((p) => (
                  <Link key={p.id} to={`/mobiles/${p.slug}`} className="flex items-center gap-3 rounded-lg p-1.5 hover:bg-slate-50">
                    <PhoneImage src={p.mainImage} alt={p.name} className="h-12 w-16 rounded-md bg-slate-100 object-cover" />
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-semibold text-slate-900">{p.name}</p>
                      <p className="text-xs text-slate-500">{p.brandName}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>

      {relatedPhones.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-5 font-display text-xl font-bold text-slate-900">Compare Featured Devices</h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {relatedPhones.map((p) => (
              <PhoneCard key={p.id} phone={p} />
            ))}
          </div>
        </section>
      )}

      {relatedArticles.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-5 font-display text-xl font-bold text-slate-900">More From PhoneScope</h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {relatedArticles.map((a) => (
              <ArticleCard key={a.id} article={a} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
