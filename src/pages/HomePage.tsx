import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Search, SlidersHorizontal, X } from 'lucide-react';
import { AdSlot } from '../components/AdSlot';
import { DirectorySidebar } from '../components/DirectorySidebar';
import { PhoneCard } from '../components/PhoneCard';
import { PhoneImage } from '../components/PhoneImage';
import { SeoHead } from '../components/SeoHead';
import { useApp } from '../context/AuthContext';
import { formatDate } from '../lib/format';
import type { ArticleDTO, BrandDTO, HomepagePayload, SmartphoneDTO } from '../types/api';

function PriceBandSection({
  title,
  moreTo,
  phones,
  accentRed = false,
}: {
  title: string;
  moreTo: string;
  phones: SmartphoneDTO[];
  accentRed?: boolean;
}) {
  if (phones.length === 0) return null;
  return (
    <section className={`mt-5 ${accentRed ? '' : 'border-t-2 border-slate-500 pt-2'}`}>
      <div className="mb-2 flex items-center justify-between gap-2 px-1">
        <h2
          className={`font-display text-[13px] font-bold tracking-tight ${
            accentRed ? 'text-[#c8102e]' : 'text-slate-800'
          }`}
        >
          {title}
        </h2>
        <Link
          to={moreTo}
          className="text-[12px] font-bold text-[#c8102e] hover:underline whitespace-nowrap shrink-0"
        >
          More&gt;&gt;
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {phones.slice(0, 6).map((phone) => (
          <PhoneCard key={phone.id} phone={phone} variant="directory" />
        ))}
      </div>
    </section>
  );
}

function NewsTile({ article }: { article: ArticleDTO }) {
  const path = `${article.category === 'Reviews' ? '/reviews' : '/news'}/${article.slug}`;
  return (
    <article className="group flex flex-col overflow-hidden rounded-sm border border-slate-200 bg-white transition-colors hover:border-[#1655b8]">
      <Link to={path} className="block aspect-[16/9] w-full overflow-hidden bg-slate-100">
        <PhoneImage
          src={article.featuredImage}
          alt={article.title}
          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
        />
      </Link>
      <div className="flex flex-1 flex-col p-2.5">
        <Link
          to={path}
          className="line-clamp-2 text-[12px] font-semibold leading-snug text-[#144394] group-hover:text-[#c8102e]"
        >
          {article.title}
        </Link>
        <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-slate-600">
          {article.excerpt}
        </p>
        <p className="mt-auto pt-2 text-[10px] text-slate-400">
          {article.category} · {formatDate(article.publishedAt)}
        </p>
      </div>
    </article>
  );
}

export function HomePage() {
  const { setSearchOpen } = useApp();
  const [data, setData] = useState<HomepagePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [email, setEmail] = useState('');
  const [newsletterMsg, setNewsletterMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/homepage')
      .then((res) => {
        if (!res.ok) throw new Error('Unable to load mobile catalog.');
        return res.json();
      })
      .then((payload: HomepagePayload) => {
        if (active) setData(payload);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Something went wrong.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubscribe = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    setNewsletterMsg(null);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        setNewsletterMsg({ type: 'err', text: json.error || 'Could not subscribe.' });
      } else {
        setNewsletterMsg({ type: 'ok', text: json.message || 'Subscribed.' });
        setEmail('');
      }
    } catch {
      setNewsletterMsg({ type: 'err', text: 'Network error. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[1160px] px-3 py-4 sm:px-5">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_215px]">
          <div className="space-y-4">
            <div className="h-44 animate-pulse rounded bg-blue-100" />
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-40 animate-pulse rounded bg-slate-100" />
              ))}
            </div>
          </div>
          <div className="hidden h-[680px] animate-pulse rounded bg-blue-100 lg:block" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-[1160px] px-4 py-16">
        <div className="rounded border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-800">
          {error || 'Failed to load catalog.'}
        </div>
      </div>
    );
  }

  const allCatalog = data.catalogPhones ?? data.latestPhones;
  const sidebarBrands: BrandDTO[] = data.allBrands ?? data.popularBrands;
  const released = allCatalog.filter((p) => p.launchStatus === 'released');

  const latestSix = [...released]
    .sort((a, b) => (b.releaseDate ?? '').localeCompare(a.releaseDate ?? ''))
    .slice(0, 6);

  const above250k = released
    .filter((p) => (p.officialPricePkr ?? 0) > 250000)
    .sort((a, b) => (b.officialPricePkr ?? 0) - (a.officialPricePkr ?? 0));

  const mid120to250 = released
    .filter((p) => {
      const pr = p.officialPricePkr ?? 0;
      return pr >= 120000 && pr <= 250000;
    })
    .sort((a, b) => (b.officialPricePkr ?? 0) - (a.officialPricePkr ?? 0));

  const under120k = released
    .filter((p) => (p.officialPricePkr ?? 0) > 0 && (p.officialPricePkr ?? 0) < 120000)
    .sort((a, b) => (b.officialPricePkr ?? 0) - (a.officialPricePkr ?? 0));

  const upcomingRow = allCatalog.filter((p) => p.launchStatus === 'upcoming');

  const newsItems = [...data.latestArticles, ...data.latestReviews, ...data.buyingGuides].filter(
    (item, idx, arr) => arr.findIndex((x) => x.id === item.id) === idx
  );

  return (
    <div className="mx-auto max-w-[1160px] bg-white px-2.5 py-3 sm:px-5">
      <SeoHead
        title="PhoneScope.pk – Latest Mobile Prices in Pakistan & Full Specs"
        description="Check latest mobile phone prices in Pakistan, browse by brand, RAM, camera, and price bracket, compare smartphones side by side, and read mobile reviews."
      />

      {/* Mobile Brands & Filter Drawer Trigger */}
      <div className="mb-2.5 flex items-center justify-between gap-2 lg:hidden">
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="flex h-9 flex-1 items-center gap-2 rounded border border-slate-300 bg-slate-50 px-3 text-xs text-slate-600 cursor-pointer"
        >
          <Search className="h-3.5 w-3.5 text-slate-400" />
          <span className="truncate">Search mobile name, brand or price...</span>
        </button>
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="inline-flex h-9 items-center gap-1.5 rounded bg-[#0c3b87] px-3 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Brands</span>
        </button>
      </div>

      {/* Classic 2-Column Directory Layout: Main Left Catalog + Royal-Blue Right Filter Sidebar */}
      <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-[1fr_210px]">
        {/* LEFT COLUMN */}
        <div className="min-w-0">
          {/* Classic Blue Wave Brand Banner */}
          {data.sections.showHero && (
            <section className="portal-banner-bg relative overflow-hidden rounded-sm border border-[#0a2f73] px-4 py-8 text-center sm:py-12">
              <div className="mx-auto flex flex-col items-center justify-center">
                <div className="inline-flex flex-wrap items-center justify-center gap-2">
                  <span className="portal-logo-pill rounded-lg border border-white/80 px-5 py-1.5 font-display text-2xl font-extrabold tracking-[0.14em] text-[#0c3b87] sm:text-3xl">
                    PHONESCOPE
                  </span>
                  <span className="font-display text-lg font-semibold italic text-white drop-shadow sm:text-2xl">
                    .pk
                  </span>
                </div>
                <p className="mt-2.5 text-xs font-medium text-sky-100 sm:text-sm">
                  Latest Mobile Prices in Pakistan · Full Specifications · Compare Phones
                </p>

                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  className="mt-5 flex h-10 w-full max-w-md items-center gap-2 rounded-md border border-white/70 bg-white px-3.5 text-left text-xs text-slate-600 shadow-md transition hover:bg-slate-50 sm:text-sm cursor-pointer"
                >
                  <Search className="h-4 w-4 text-[#0c3b87]" />
                  <span className="truncate">Search by phone name, brand, RAM, camera or Rs. price...</span>
                </button>
              </div>
            </section>
          )}

          {/* Price Band Phone Rows matching screenshot structure */}
          <PriceBandSection
            title="Latest Mobile Phones & Prices in Pakistan"
            moreTo="/mobiles?sort=newest"
            phones={latestSix}
            accentRed
          />

          <PriceBandSection
            title="Mobile phones Price in Pakistan > 250,000 Rs."
            moreTo="/mobiles?minPrice=250000&sort=price_desc"
            phones={above250k}
          />

          <PriceBandSection
            title="Mobile Prices Between 120,000 and 250,000 Rs."
            moreTo="/mobiles?minPrice=120000&maxPrice=250000&sort=price_desc"
            phones={mid120to250}
          />

          <div className="my-4">
            <AdSlot placement={data.adPlacements['homepage_mid']} slotLabel="Advertisement" />
          </div>

          <PriceBandSection
            title="Mobile Prices Under 120,000 Rs."
            moreTo="/mobiles?maxPrice=120000&sort=price_desc"
            phones={under120k}
          />

          <PriceBandSection
            title="Upcoming Mobiles 2027 (Expected Prices)"
            moreTo="/upcoming-mobiles"
            phones={upcomingRow}
          />

          {/* Quick Comparison Strip */}
          {data.sections.showComparisons && data.comparisons.length > 0 && (
            <section className="mt-6 border-t-2 border-slate-500 pt-2">
              <div className="mb-2 flex items-center justify-between px-1">
                <h2 className="font-display text-[13px] font-bold text-slate-800">
                  Popular Mobile Comparisons
                </h2>
                <Link to="/compare" className="text-[12px] font-bold text-[#c8102e] hover:underline">
                  Compare All&gt;&gt;
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {data.comparisons.map((pair) => (
                  <Link
                    key={pair.slugs.join('-vs-')}
                    to={`/compare/${pair.slugs.join('-vs-')}`}
                    className="rounded-sm border border-slate-200 bg-slate-50 p-2.5 text-center transition-colors hover:border-[#1655b8] hover:bg-blue-50/40"
                  >
                    <p className="text-[11px] font-bold text-[#c8102e]">{pair.title}</p>
                    <p className="mt-1 text-[11.5px] font-medium text-[#144394]">
                      {pair.phones[0].name} <span className="text-slate-400">vs</span> {pair.phones[1].name}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Latest News 3-column grid (mirrors bottom of screenshot) */}
          {data.sections.showEditorial && newsItems.length > 0 && (
            <section className="mt-6 border-t-2 border-slate-500 pt-2">
              <div className="mb-2 flex items-center justify-between px-1">
                <h2 className="font-display text-[13px] font-bold text-slate-800">
                  Latest News & Reviews
                </h2>
                <Link to="/news" className="text-[12px] font-bold text-[#c8102e] hover:underline">
                  More&gt;&gt;
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {newsItems.slice(0, 6).map((article) => (
                  <NewsTile key={article.id} article={article} />
                ))}
              </div>
            </section>
          )}

          {/* Compact Newsletter Bar */}
          {data.sections.showNewsletter && (
            <section className="mt-6 rounded-sm border border-[#0c3b87]/30 bg-[#eef4fc] p-4 sm:flex sm:items-center sm:justify-between sm:gap-6">
              <div>
                <h2 className="font-display text-sm font-bold text-[#082454]">
                  Daily Pakistan Mobile Price Alerts
                </h2>
                <p className="text-xs text-slate-600">
                  Subscribe for verified price drops and new phone launches.
                </p>
              </div>
              <form onSubmit={handleSubscribe} className="mt-3 w-full max-w-sm sm:mt-0">
                <div className="flex gap-2">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter email address"
                    className="h-9 flex-1 rounded border border-slate-300 bg-white px-3 text-xs focus:border-[#0c3b87] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="h-9 rounded bg-[#0c3b87] px-4 text-xs font-semibold text-white hover:bg-[#082454] cursor-pointer disabled:opacity-60 whitespace-nowrap"
                  >
                    {submitting ? 'Saving...' : 'Subscribe'}
                  </button>
                </div>
                {newsletterMsg && (
                  <p
                    className={`mt-1.5 inline-flex items-center gap-1 text-[11px] ${
                      newsletterMsg.type === 'ok' ? 'text-[#0c3b87]' : 'text-rose-700'
                    }`}
                  >
                    {newsletterMsg.type === 'ok' && <CheckCircle2 className="h-3 w-3" />}
                    <span>{newsletterMsg.text}</span>
                  </p>
                )}
              </form>
            </section>
          )}
        </div>

        {/* RIGHT COLUMN: Royal Blue Filter Sidebar */}
        <div className="hidden lg:block lg:sticky lg:top-14">
          <DirectorySidebar brands={sidebarBrands} />
        </div>
      </div>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        >
          <div
            className="h-full w-64 max-w-[85vw] overflow-y-auto bg-[#0c3b87] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/20 bg-[#071f4a] px-3 py-2.5 text-white">
              <span className="font-display text-xs font-bold">Browse by Brand & Price</span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close sidebar"
                className="p-1 text-white hover:text-amber-300 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <DirectorySidebar brands={sidebarBrands} onNavigate={() => setSidebarOpen(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
