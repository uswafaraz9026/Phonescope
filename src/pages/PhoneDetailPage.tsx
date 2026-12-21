import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeftRight, Check, Flag, Heart, Share2, Star } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AdSlot } from '../components/AdSlot';
import { ArticleCard, Breadcrumb } from '../components/Common';
import { PhoneCard } from '../components/PhoneCard';
import { PhoneImage } from '../components/PhoneImage';
import { SeoHead } from '../components/SeoHead';
import { useApp } from '../context/AuthContext';
import { authFetch } from '../lib/firebase';
import {
  availabilityLabel,
  formatDate,
  formatPkr,
  formatUsd,
  priceVerificationLabel,
  SPEC_FIELD_LABELS,
  SPEC_GROUP_LABELS,
} from '../lib/format';
import type { AdPlacementDTO, ArticleDTO, PriceHistoryDTO, ReviewDTO, SmartphoneDTO } from '../types/api';

interface DetailPayload {
  phone: SmartphoneDTO;
  priceHistory: PriceHistoryDTO[];
  reviews: ReviewDTO[];
  averageRating: number | null;
  similarPhones: SmartphoneDTO[];
  relatedArticles: ArticleDTO[];
  isFavorite: boolean;
  adPlacement: AdPlacementDTO | null;
}

export function PhoneDetailPage() {
  const { slug } = useParams();
  const { firebaseUser, signIn, compareSlugs, toggleCompareSlug } = useApp();
  const [data, setData] = useState<DetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [copied, setCopied] = useState(false);
  const [isFav, setIsFav] = useState(false);
  const [showReport, setShowReport] = useState(false);

  // Review form
  const [rating, setRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revBody, setRevBody] = useState('');
  const [revMsg, setRevMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Price correction form
  const [corrPrice, setCorrPrice] = useState('');
  const [corrMsg, setCorrMsg] = useState('');
  const [corrStatus, setCorrStatus] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setActiveImage(0);
    const load = async () => {
      try {
        const res = firebaseUser
          ? await authFetch(`/api/phones/${slug}`)
          : await fetch(`/api/phones/${slug}`);
        if (!res.ok) throw new Error('Not found');
        const json: DetailPayload = await res.json();
        if (active) {
          setData(json);
          setIsFav(json.isFavorite);
        }
      } catch {
        if (active) setData(null);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [slug, firebaseUser]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1240px] px-4 py-10 sm:px-6 space-y-6">
        <div className="h-96 animate-pulse rounded-2xl bg-slate-100" />
        <div className="h-64 animate-pulse rounded-2xl bg-slate-100" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-[1240px] px-4 py-16 sm:px-6 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900">Smartphone not found</h1>
        <p className="mt-2 text-sm text-slate-600">This device may have moved or is not in the catalog.</p>
        <Link to="/mobiles" className="mt-5 inline-flex rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-medium text-white">
          Browse All Smartphones
        </Link>
      </div>
    );
  }

  const { phone, priceHistory, reviews, averageRating, similarPhones, relatedArticles, adPlacement } = data;
  const gallery = phone.galleryImages.length > 0 ? phone.galleryImages : [phone.mainImage];
  const displayPrice = phone.officialPricePkr ?? phone.estimatedPricePkr;
  const inCompare = compareSlugs.includes(phone.slug);

  const handleFavorite = async () => {
    if (!firebaseUser) {
      await signIn();
      return;
    }
    const res = await authFetch('/api/favorites/toggle', {
      method: 'POST',
      body: JSON.stringify({ smartphoneId: phone.id }),
    });
    if (res.ok) {
      const json = await res.json();
      setIsFav(Boolean(json.isFavorite));
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setRevMsg(null);
    if (!firebaseUser) {
      await signIn();
      return;
    }
    const res = await authFetch('/api/reviews', {
      method: 'POST',
      body: JSON.stringify({
        smartphoneId: phone.id,
        rating,
        title: revTitle,
        body: revBody,
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setRevMsg({ ok: true, text: json.message || 'Review submitted for moderation.' });
      setRevTitle('');
      setRevBody('');
    } else {
      setRevMsg({ ok: false, text: json.error || 'Could not submit review.' });
    }
  };

  const handleCorrection = async (e: FormEvent) => {
    e.preventDefault();
    setCorrStatus(null);
    const res = await fetch('/api/submissions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'price_correction',
        smartphoneId: phone.id,
        proposedPricePkr: corrPrice ? Number(corrPrice) : undefined,
        message: corrMsg,
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setCorrStatus(json.message);
      setCorrPrice('');
      setCorrMsg('');
    } else {
      setCorrStatus(json.error || 'Unable to send correction.');
    }
  };

  const chartData = priceHistory.map((h) => ({
    date: formatDate(h.recordedAt),
    price: h.newPricePkr,
    source: h.source,
  }));

  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: phone.name,
    description: phone.shortDescription,
    brand: { '@type': 'Brand', name: phone.brandName },
    model: phone.modelNumber,
    ...(displayPrice
      ? {
          offers: {
            '@type': 'Offer',
            price: displayPrice,
            priceCurrency: 'PKR',
            availability:
              phone.availability === 'in_stock'
                ? 'https://schema.org/InStock'
                : 'https://schema.org/PreOrder',
          },
        }
      : {}),
  };

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <SeoHead
        title={phone.seoTitle || `${phone.name} Price in Pakistan & Full Specs | PhoneScope`}
        description={phone.seoDescription || phone.shortDescription}
        jsonLd={jsonLd}
      />
      <Breadcrumb
        items={[
          { label: 'Mobiles', to: '/mobiles' },
          { label: phone.brandName, to: `/brands/${phone.brandSlug}` },
          { label: phone.name },
        ]}
      />

      {/* Sticky mobile quick-jump bar (compact <= 44px) */}
      <nav
        aria-label="Phone section navigation"
        className="sticky top-16 z-30 -mx-4 mb-6 flex items-center justify-around border-b border-slate-200 bg-white/95 px-4 text-xs font-medium text-slate-600 backdrop-blur-md md:hidden"
      >
        <a href="#overview" className="py-3 hover:text-brand-700">Overview</a>
        <a href="#specs" className="py-3 hover:text-brand-700">Specs</a>
        <a href="#price" className="py-3 hover:text-brand-700">Price</a>
        <a href="#reviews" className="py-3 hover:text-brand-700">Reviews</a>
      </nav>

      {/* Top Product Overview Module */}
      <section id="overview" className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <div className="aspect-[4/3] overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
            <PhoneImage src={gallery[activeImage]} alt={phone.name} className="h-full w-full object-cover" />
          </div>
          {gallery.length > 1 && (
            <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
              {gallery.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActiveImage(i)}
                  className={`h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 cursor-pointer ${
                    i === activeImage ? 'border-brand-600' : 'border-slate-200 opacity-75 hover:opacity-100'
                  }`}
                >
                  <PhoneImage src={img} alt={`${phone.name} view ${i + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col justify-between lg:col-span-6">
          <div>
            <p className="text-xs text-slate-500">
              <Link to={`/brands/${phone.brandSlug}`} className="font-medium text-brand-700 hover:underline">
                {phone.brandName}
              </Link>{' '}
              · Model {phone.modelNumber} · {availabilityLabel(phone.availability)}
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              {phone.name}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-slate-600">{phone.fullDescription}</p>

            {/* Price Card */}
            <div id="price" className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    {priceVerificationLabel(phone.priceVerified)} · {phone.ptaApproved ? 'PTA Approved' : 'Non-PTA Import'}
                  </p>
                  <p className="mt-1 font-mono text-3xl font-bold text-slate-900 tabular-nums">
                    {formatPkr(displayPrice)}
                  </p>
                  {phone.officialPriceUsd && (
                    <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
                      Global Reference: {formatUsd(phone.officialPriceUsd)}
                    </p>
                  )}
                </div>
                <div className="text-right text-xs text-slate-500">
                  <p>Source: {phone.priceSource}</p>
                  <p className="mt-0.5">Updated {formatDate(phone.priceUpdatedAt)}</p>
                </div>
              </div>
              {phone.releaseDate && (
                <p className="mt-3 border-t border-slate-200 pt-3 text-xs text-slate-600">
                  {phone.launchStatus === 'upcoming' ? 'Expected Release' : 'Released'}: {formatDate(phone.releaseDate)}
                </p>
              )}
            </div>

            {/* Key Specs Grid */}
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: 'Display', value: phone.keyDisplayInches ? `${phone.keyDisplayInches}"` : 'TBD' },
                { label: 'Chipset', value: phone.keyChipset ? phone.keyChipset.split(' ').slice(0, 3).join(' ') : 'TBD' },
                { label: 'Memory', value: phone.keyRamGb ? `${phone.keyRamGb} / ${phone.keyStorageGb ?? '—'} GB` : 'TBD' },
                { label: 'Battery', value: phone.keyBatteryMah ? `${phone.keyBatteryMah} mAh` : 'TBD' },
              ].map((s) => (
                <div key={s.label} className="rounded-lg border border-slate-200 bg-white p-3">
                  <p className="text-[11px] text-slate-500">{s.label}</p>
                  <p className="mt-0.5 font-mono text-xs font-semibold text-slate-900 tabular-nums">{s.value}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => toggleCompareSlug(phone.slug)}
              className={`inline-flex h-11 items-center gap-2 rounded-lg px-5 text-sm font-medium transition-colors cursor-pointer ${
                inCompare ? 'bg-brand-600 text-white' : 'bg-brand-600 text-white hover:bg-brand-700'
              }`}
            >
              {inCompare ? <Check className="h-4 w-4" /> : <ArrowLeftRight className="h-4 w-4" />}
              <span>{inCompare ? 'In Comparison' : 'Add to Compare'}</span>
            </button>

            <button
              type="button"
              onClick={handleFavorite}
              className={`inline-flex h-11 items-center gap-2 rounded-lg border px-4 text-sm font-medium transition-colors cursor-pointer ${
                isFav
                  ? 'border-rose-300 bg-rose-50 text-rose-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Heart className={`h-4 w-4 ${isFav ? 'fill-rose-600 text-rose-600' : ''}`} />
              <span>{isFav ? 'Saved' : 'Save'}</span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Share2 className="h-4 w-4" />
              <span>{copied ? 'Link Copied' : 'Share'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowReport((v) => !v)}
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Flag className="h-4 w-4" />
              <span>Report Price</span>
            </button>
          </div>

          {showReport && (
            <form onSubmit={handleCorrection} className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="font-display text-sm font-semibold text-slate-900">Submit Price or Spec Correction</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="number"
                  placeholder="Observed PKR price (optional)"
                  value={corrPrice}
                  onChange={(e) => setCorrPrice(e.target.value)}
                  className="h-10 rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm tabular-nums"
                />
                <input
                  type="text"
                  required
                  minLength={8}
                  placeholder="Store source or detail note..."
                  value={corrMsg}
                  onChange={(e) => setCorrMsg(e.target.value)}
                  className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"
                />
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-slate-600">{corrStatus}</span>
                <button type="submit" className="h-9 rounded-lg bg-slate-900 px-4 text-xs font-medium text-white cursor-pointer">
                  Submit for Review
                </button>
              </div>
            </form>
          )}
        </div>
      </section>

      {/* Price History Chart (strictly rendered only when >= 2 verified records exist!) */}
      {chartData.length >= 2 && (
        <section className="mt-12 rounded-xl border border-slate-200 bg-white p-6">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">Pakistan Price History</h2>
              <p className="text-xs text-slate-500">
                Recorded market updates in PKR from {chartData.length} verified entries.
              </p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 16, left: 10, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                />
                <Tooltip formatter={(value) => [formatPkr(Number(value ?? 0)), 'Price']} />
                <Line type="monotone" dataKey="price" stroke="#0369a1" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Pros & Cons */}
      {(phone.pros.length > 0 || phone.cons.length > 0) && (
        <section className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-lg font-semibold text-slate-900">Strengths</h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-700">
              {phone.pros.map((pro, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-1 text-brand-600">+</span>
                  <span>{pro}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-lg font-semibold text-slate-900">Trade-offs</h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-700">
              {phone.cons.map((con, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-1 text-slate-400">−</span>
                  <span>{con}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Full Specification Table */}
      <section id="specs" className="mt-12">
        <h2 className="mb-5 font-display text-2xl font-bold tracking-tight text-slate-900">
          Full Technical Specifications
        </h2>
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white divide-y divide-slate-200">
          {Object.entries(phone.specs).map(([groupKey, groupObj]) => {
            if (!groupObj || typeof groupObj !== 'object') return null;
            const entries = Object.entries(groupObj).filter(([, val]) => val && String(val).trim().length > 0);
            if (entries.length === 0) return null;

            return (
              <div key={groupKey} className="grid grid-cols-1 md:grid-cols-12">
                <div className="bg-slate-50 px-5 py-4 font-display text-sm font-semibold text-slate-900 md:col-span-3">
                  {SPEC_GROUP_LABELS[groupKey] || groupKey}
                </div>
                <div className="divide-y divide-slate-100 md:col-span-9">
                  {entries.map(([fieldKey, value]) => (
                    <div key={fieldKey} className="grid grid-cols-1 gap-1 px-5 py-3 text-sm sm:grid-cols-3">
                      <span className="text-slate-500">{SPEC_FIELD_LABELS[fieldKey] || fieldKey}</span>
                      <span className="font-medium text-slate-900 sm:col-span-2">{String(value)}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="my-10">
        <AdSlot placement={adPlacement} slotLabel="Advertisement" />
      </div>

      {/* User Reviews */}
      <section id="reviews" className="mt-12">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">Owner Reviews</h2>
            <p className="text-xs text-slate-500">
              {reviews.length === 0
                ? 'No published reviews yet — be the first to share your experience.'
                : `${reviews.length} published review${reviews.length === 1 ? '' : 's'}${
                    averageRating ? ` · Average ${averageRating.toFixed(1)} / 5` : ''
                  }`}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            {reviews.map((r) => (
              <article key={r.id} className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-medium text-slate-900">{r.authorName}</span>
                  <span className="inline-flex items-center gap-1 font-mono font-semibold text-amber-600 tabular-nums">
                    <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                    {r.rating}/5
                  </span>
                </div>
                <h3 className="mt-2 font-display text-base font-semibold text-slate-900">{r.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{r.body}</p>
                <p className="mt-3 text-xs text-slate-400">{formatDate(r.createdAt)}</p>
              </article>
            ))}
          </div>

          <form onSubmit={handleReviewSubmit} className="rounded-xl border border-slate-200 bg-slate-50 p-5 lg:col-span-5 h-fit space-y-4">
            <h3 className="font-display text-base font-semibold text-slate-900">Write a Review</h3>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Rating</label>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    className={`h-9 w-9 rounded-lg border font-mono text-sm cursor-pointer ${
                      rating >= n ? 'border-amber-400 bg-amber-50 text-amber-700' : 'border-slate-200 bg-white text-slate-400'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Headline</label>
              <input
                required
                minLength={3}
                value={revTitle}
                onChange={(e) => setRevTitle(e.target.value)}
                placeholder="Summary of your experience"
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Your Review</label>
              <textarea
                required
                minLength={15}
                rows={4}
                value={revBody}
                onChange={(e) => setRevBody(e.target.value)}
                placeholder="Battery life, camera results, thermal stability..."
                className="w-full rounded-lg border border-slate-200 bg-white p-3 text-sm"
              />
            </div>
            <button type="submit" className="h-10 w-full rounded-lg bg-brand-600 text-sm font-medium text-white hover:bg-brand-700 cursor-pointer">
              {firebaseUser ? 'Submit Review' : 'Sign In with Google to Review'}
            </button>
            {revMsg && (
              <p className={`text-xs ${revMsg.ok ? 'text-brand-700' : 'text-rose-700'}`}>{revMsg.text}</p>
            )}
          </form>
        </div>
      </section>

      {/* Similar Phones */}
      {similarPhones.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-5 font-display text-2xl font-bold tracking-tight text-slate-900">
            Similar Alternatives
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {similarPhones.map((p) => (
              <PhoneCard key={p.id} phone={p} />
            ))}
          </div>
        </section>
      )}

      {/* Related Articles */}
      {relatedArticles.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-5 font-display text-2xl font-bold tracking-tight text-slate-900">
            Related Editorial Coverage
          </h2>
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
