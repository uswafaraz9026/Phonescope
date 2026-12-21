import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import { AdSlot } from '../components/AdSlot';
import { Breadcrumb, CardSkeleton, EmptyState, Pagination } from '../components/Common';
import { PhoneCard } from '../components/PhoneCard';
import { SeoHead } from '../components/SeoHead';
import { daysUntil, formatMonthYear, formatPkr } from '../lib/format';
import type { AdPlacementDTO, BrandDTO, SmartphoneDTO } from '../types/api';

interface MobilesPageProps {
  mode?: 'all' | 'upcoming' | 'prices';
}

const PRICE_PRESETS = [
  { slug: 'under-100000', label: 'Under PKR 100,000', min: '', max: '100000' },
  { slug: 'under-150000', label: 'Under PKR 150,000', min: '', max: '150000' },
  { slug: 'under-250000', label: 'Under PKR 250,000', min: '', max: '250000' },
  { slug: 'flagship', label: 'Flagship (PKR 300k+)', min: '300000', max: '' },
];

export function MobilesPage({ mode = 'all' }: MobilesPageProps) {
  const { slug: priceSlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState<SmartphoneDTO[]>([]);
  const [brands, setBrands] = useState<BrandDTO[]>([]);
  const [ad, setAd] = useState<AdPlacementDTO | null>(null);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const preset = priceSlug ? PRICE_PRESETS.find((p) => p.slug === priceSlug) : undefined;

  const brand = searchParams.get('brand') ?? 'all';
  const minPrice = searchParams.get('minPrice') ?? preset?.min ?? '';
  const maxPrice = searchParams.get('maxPrice') ?? preset?.max ?? '';
  const ram = searchParams.get('ram') ?? '';
  const storage = searchParams.get('storage') ?? '';
  const battery = searchParams.get('battery') ?? '';
  const camera = searchParams.get('camera') ?? '';
  const displaySize = searchParams.get('displaySize') ?? '';
  const maxDisplaySize = searchParams.get('maxDisplaySize') ?? '';
  const refreshRate = searchParams.get('refreshRate') ?? '';
  const has5g = searchParams.get('has5g') ?? '';
  const pta = searchParams.get('pta') ?? '';
  const os = searchParams.get('os') ?? 'all';
  const year = searchParams.get('year') ?? '';
  const sort = searchParams.get('sort') ?? (mode === 'prices' ? 'price_asc' : 'newest');
  const page = Number(searchParams.get('page')) || 1;

  useEffect(() => {
    fetch('/api/brands')
      .then((r) => r.json())
      .then((d) => setBrands(d.items ?? []))
      .catch(() => {});
    fetch('/api/ad-placements')
      .then((r) => r.json())
      .then((d) => setAd(d.placements?.['listing_inline'] ?? null))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const qs = new URLSearchParams();
    if (brand !== 'all') qs.set('brand', brand);
    if (minPrice) qs.set('minPrice', minPrice);
    if (maxPrice) qs.set('maxPrice', maxPrice);
    if (ram) qs.set('ram', ram);
    if (storage) qs.set('storage', storage);
    if (battery) qs.set('battery', battery);
    if (camera) qs.set('camera', camera);
    if (displaySize) qs.set('displaySize', displaySize);
    if (maxDisplaySize) qs.set('maxDisplaySize', maxDisplaySize);
    if (refreshRate) qs.set('refreshRate', refreshRate);
    if (has5g) qs.set('has5g', has5g);
    if (pta) qs.set('pta', pta);
    if (os !== 'all') qs.set('os', os);
    if (year) qs.set('year', year);
    if (mode === 'upcoming') qs.set('status', 'upcoming');
    qs.set('sort', sort);
    qs.set('page', String(page));
    qs.set('limit', '12');

    fetch(`/api/phones?${qs.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        setItems(d.items ?? []);
        setTotal(d.total ?? 0);
        setTotalPages(d.totalPages ?? 1);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [brand, minPrice, maxPrice, ram, storage, battery, camera, displaySize, maxDisplaySize, refreshRate, has5g, pta, os, year, sort, page, mode]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all') next.delete(key);
    else next.set(key, value);
    next.delete('page');
    setSearchParams(next);
  };

  const resetFilters = () => setSearchParams(new URLSearchParams());

  const pageTitle =
    mode === 'upcoming'
      ? 'Upcoming Mobiles 2027 – Expected Specs & Launch Dates | PhoneScope'
      : mode === 'prices'
      ? `${preset ? preset.label : 'Latest Mobile Prices'} in Pakistan | PhoneScope`
      : 'All Smartphones – Specs, Filters & Prices | PhoneScope';

  const heading =
    mode === 'upcoming'
      ? 'Upcoming Smartphones (2027)'
      : mode === 'prices'
      ? preset
        ? `Smartphones ${preset.label}`
        : 'Mobile Prices in Pakistan'
      : 'Smartphone Catalog';

  const filterPanel = (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-sm font-semibold text-slate-900">Filter Specifications</h2>
        <button
          type="button"
          onClick={resetFilters}
          className="text-xs font-medium text-brand-700 hover:underline cursor-pointer"
        >
          Reset all
        </button>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-slate-600">Brand</label>
        <select
          value={brand}
          onChange={(e) => updateParam('brand', e.target.value)}
          className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900"
        >
          <option value="all">All Brands</option>
          {brands.map((b) => (
            <option key={b.id} value={b.slug}>
              {b.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-600">Min PKR</label>
          <input
            type="number"
            placeholder="0"
            value={minPrice}
            onChange={(e) => updateParam('minPrice', e.target.value)}
            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm tabular-nums"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-600">Max PKR</label>
          <input
            type="number"
            placeholder="600000"
            value={maxPrice}
            onChange={(e) => updateParam('maxPrice', e.target.value)}
            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm tabular-nums"
          />
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-slate-600">Minimum RAM</label>
        <select value={ram} onChange={(e) => updateParam('ram', e.target.value)} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm">
          <option value="">Any RAM</option>
          <option value="8">8 GB+</option>
          <option value="12">12 GB+</option>
          <option value="16">16 GB+</option>
        </select>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-slate-600">Minimum Storage</label>
        <select value={storage} onChange={(e) => updateParam('storage', e.target.value)} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm">
          <option value="">Any Storage</option>
          <option value="128">128 GB+</option>
          <option value="256">256 GB+</option>
          <option value="512">512 GB+</option>
        </select>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-slate-600">Minimum Battery</label>
        <select value={battery} onChange={(e) => updateParam('battery', e.target.value)} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm">
          <option value="">Any Capacity</option>
          <option value="5000">5000 mAh+</option>
          <option value="5500">5500 mAh+</option>
          <option value="6000">6000 mAh+</option>
        </select>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-slate-600">Main Camera</label>
        <select value={camera} onChange={(e) => updateParam('camera', e.target.value)} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm">
          <option value="">Any Sensor</option>
          <option value="48">48 MP+</option>
          <option value="50">50 MP+</option>
          <option value="200">200 MP</option>
        </select>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-slate-600">Screen Size</label>
        <select
          value={displaySize && maxDisplaySize ? `${displaySize}-${maxDisplaySize}` : displaySize ? `${displaySize}+` : ''}
          onChange={(e) => {
            const next = new URLSearchParams(searchParams);
            const val = e.target.value;
            if (!val) {
              next.delete('displaySize');
              next.delete('maxDisplaySize');
            } else if (val.endsWith('+')) {
              next.set('displaySize', val.slice(0, -1));
              next.delete('maxDisplaySize');
            } else {
              const [minS, maxS] = val.split('-');
              next.set('displaySize', minS);
              next.set('maxDisplaySize', maxS);
            }
            next.delete('page');
            setSearchParams(next);
          }}
          className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
        >
          <option value="">Any Size</option>
          <option value="6-6.7">6.0" – 6.7"</option>
          <option value="6.7-7.0">6.7" – 7.0"</option>
          <option value="7.5+">7.5"+ Foldables</option>
        </select>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-slate-600">Refresh Rate</label>
        <select value={refreshRate} onChange={(e) => updateParam('refreshRate', e.target.value)} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm">
          <option value="">Any</option>
          <option value="120">120 Hz+</option>
          <option value="144">144 Hz</option>
        </select>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-slate-600">Operating System</label>
        <select value={os} onChange={(e) => updateParam('os', e.target.value)} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm">
          <option value="all">All OS</option>
          <option value="Android">Android</option>
          <option value="iOS">iOS</option>
        </select>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-slate-600">Network & Status</label>
        <div className="space-y-2 pt-1 text-sm text-slate-700">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={has5g === 'true'}
              onChange={(e) => updateParam('has5g', e.target.checked ? 'true' : '')}
              className="rounded border-slate-300 text-brand-600"
            />
            <span>5G Supported Only</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={pta === 'true'}
              onChange={(e) => updateParam('pta', e.target.checked ? 'true' : '')}
              className="rounded border-slate-300 text-brand-600"
            />
            <span>PTA Approved Only</span>
          </label>
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-slate-600">Release Year</label>
        <select value={year} onChange={(e) => updateParam('year', e.target.value)} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm">
          <option value="">Any Year</option>
          <option value="2027">2027 (Expected)</option>
          <option value="2026">2026</option>
          <option value="2025">2025</option>
        </select>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <SeoHead
        title={pageTitle}
        description="Filter smartphones by brand, Pakistan PKR price, RAM, storage, chipset, battery capacity, 5G support, and release year."
      />
      <Breadcrumb
        items={[
          ...(mode === 'upcoming'
            ? [{ label: 'Upcoming Mobiles' }]
            : mode === 'prices'
            ? [{ label: 'Prices', to: '/prices' }, ...(preset ? [{ label: preset.label }] : [])]
            : [{ label: 'Mobiles' }]),
        ]}
      />

      <div className="mb-6 flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">{heading}</h1>
          <p className="mt-1 text-sm text-slate-600">
            {mode === 'upcoming'
              ? 'Rumored and announced smartphones labeled with estimated pricing and specifications.'
              : 'Verified database results with Pakistan PKR pricing and shareable URL filters.'}
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 px-3.5 text-sm font-medium text-slate-800 lg:hidden cursor-pointer"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Filters</span>
          </button>
          <select
            value={sort}
            onChange={(e) => updateParam('sort', e.target.value)}
            aria-label="Sort smartphones"
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="price_asc">Lowest Price</option>
            <option value="price_desc">Highest Price</option>
            <option value="popular">Most Popular</option>
            <option value="updated">Recently Updated</option>
          </select>
        </div>
      </div>

      {/* Price discovery bracket tabs */}
      {mode === 'prices' && (
        <div className="mb-6 flex flex-wrap gap-2">
          <Link
            to="/prices"
            className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              !priceSlug ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All Brackets
          </Link>
          {PRICE_PRESETS.map((p) => (
            <Link
              key={p.slug}
              to={`/prices/${p.slug}`}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                priceSlug === p.slug ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {p.label}
            </Link>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-24 rounded-xl border border-slate-200 bg-slate-50/60 p-5">
            {filterPanel}
          </div>
        </aside>

        <div className="lg:col-span-9">
          <p className="mb-4 text-xs text-slate-500 tabular-nums">
            Showing {items.length} of {total} smartphones
          </p>

          {loading ? (
            <CardSkeleton count={6} />
          ) : items.length === 0 ? (
            <EmptyState
              title="No matching smartphones found"
              description="Try loosening your price bracket, RAM, or brand filter to view available models."
              actionLabel="Reset filters"
              onAction={resetFilters}
            />
          ) : mode === 'prices' ? (
            <div className="space-y-6">
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-medium">Model</th>
                      <th className="px-4 py-3 font-medium">RAM / Storage</th>
                      <th className="px-4 py-3 font-medium">PTA Status</th>
                      <th className="px-4 py-3 font-medium">Verification</th>
                      <th className="px-4 py-3 text-right font-medium">Price (PKR)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((phone) => (
                      <tr key={phone.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3.5">
                          <Link to={`/mobiles/${phone.slug}`} className="font-semibold text-slate-900 hover:text-brand-700">
                            {phone.name}
                          </Link>
                          <p className="text-xs text-slate-500">{phone.brandName} · {phone.keyChipset ?? phone.modelNumber}</p>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-slate-700 tabular-nums">
                          {phone.keyRamGb ?? '—'} / {phone.keyStorageGb ?? '—'} GB
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-600">
                          {phone.ptaApproved ? 'Official PTA' : 'Non-PTA / Import'}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-600 capitalize">
                          {phone.priceVerified}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                          {formatPkr(phone.officialPricePkr ?? phone.estimatedPricePkr)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <AdSlot placement={ad} slotLabel="Advertisement" />
            </div>
          ) : (
            <div className="space-y-8">
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((phone) => (
                  <div key={phone.id} className="flex flex-col">
                    {mode === 'upcoming' && (
                      <p className="mb-1.5 text-xs font-medium text-brand-700">
                        Expected {formatMonthYear(phone.releaseDate)}
                        {daysUntil(phone.releaseDate) ? ` · ${daysUntil(phone.releaseDate)} days away` : ''}
                      </p>
                    )}
                    <PhoneCard phone={phone} />
                  </div>
                ))}
              </div>
              <AdSlot placement={ad} slotLabel="Advertisement" />
              <Pagination
                page={page}
                totalPages={totalPages}
                onPageChange={(next) => {
                  const p = new URLSearchParams(searchParams);
                  p.set('page', String(next));
                  setSearchParams(p);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 lg:hidden" onClick={() => setMobileFilterOpen(false)}>
          <div className="h-full w-80 max-w-[90vw] overflow-y-auto bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
              <span className="font-display font-semibold text-slate-900">Filters</span>
              <button type="button" onClick={() => setMobileFilterOpen(false)} aria-label="Close filters" className="p-1 cursor-pointer">
                <X className="h-5 w-5 text-slate-600" />
              </button>
            </div>
            {filterPanel}
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              className="mt-6 h-11 w-full rounded-lg bg-brand-600 text-sm font-medium text-white cursor-pointer"
            >
              Show {total} Results
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
