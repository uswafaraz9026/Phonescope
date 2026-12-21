import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { BrandCard } from '../components/BrandCard';
import { Breadcrumb, CardSkeleton, EmptyState } from '../components/Common';
import { PhoneCard } from '../components/PhoneCard';
import { SeoHead } from '../components/SeoHead';
import type { BrandDTO, SmartphoneDTO } from '../types/api';

export function BrandsListPage() {
  const [brands, setBrands] = useState<BrandDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/brands')
      .then((r) => r.json())
      .then((d) => setBrands(d.items ?? []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <SeoHead
        title="Smartphone Brands Directory | PhoneScope"
        description="Browse all global and Pakistan-popular smartphone brands including Samsung, Apple, Xiaomi, OnePlus, Google, Vivo, Oppo, Infinix, Realme, and Tecno."
      />
      <Breadcrumb items={[{ label: 'Brands' }]} />
      <div className="mb-8 border-b border-slate-200 pb-5">
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">
          Smartphone Brands
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Explore full lineups, verified Pakistan PKR prices, and upcoming models by manufacturer.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-32 animate-pulse rounded-xl bg-slate-100" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {brands.map((brand) => (
            <BrandCard key={brand.id} brand={brand} />
          ))}
        </div>
      )}
    </div>
  );
}

export function BrandDetailPage() {
  const { slug } = useParams();
  const [brand, setBrand] = useState<BrandDTO | null>(null);
  const [phones, setPhones] = useState<SmartphoneDTO[]>([]);
  const [tab, setTab] = useState<'all' | 'popular' | 'upcoming'>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/brands/${slug}`)
      .then((r) => {
        if (!r.ok) throw new Error('Brand not found');
        return r.json();
      })
      .then((d) => {
        if (active) {
          setBrand(d.brand);
          setPhones(d.phones ?? []);
        }
      })
      .catch(() => {
        if (active) setBrand(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1240px] px-4 py-10 sm:px-6 space-y-6">
        <div className="h-32 animate-pulse rounded-xl bg-slate-100" />
        <CardSkeleton count={4} />
      </div>
    );
  }

  if (!brand) {
    return (
      <div className="mx-auto max-w-[1240px] px-4 py-16 sm:px-6">
        <EmptyState title="Brand not found" description="Check the brands directory to browse available manufacturers." />
      </div>
    );
  }

  const filtered = phones.filter((p) => {
    if (tab === 'popular') return p.isPopular;
    if (tab === 'upcoming') return p.launchStatus === 'upcoming';
    return true;
  });

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <SeoHead
        title={`${brand.name} Mobile Prices in Pakistan & Specs | PhoneScope`}
        description={brand.description}
      />
      <Breadcrumb items={[{ label: 'Brands', to: '/brands' }, { label: brand.name }]} />

      <div className="mb-8 flex flex-col gap-5 rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <span
            className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-xl font-display text-lg font-bold text-white"
            style={{ backgroundColor: brand.accentColor }}
          >
            {brand.monogram}
          </span>
          <div>
            <p className="text-xs text-slate-500">
              {brand.country} · {phones.length} tracked {phones.length === 1 ? 'model' : 'models'}
            </p>
            <h1 className="mt-0.5 font-display text-3xl font-bold tracking-tight text-slate-900">
              {brand.name}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
              {brand.description}
            </p>
          </div>
        </div>
      </div>

      <div className="mb-6 flex items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit">
        {(
          [
            { key: 'all', label: `All (${phones.length})` },
            { key: 'popular', label: 'Popular' },
            { key: 'upcoming', label: 'Upcoming' },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              tab === t.key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={`No ${tab} ${brand.name} phones yet`}
          description="Switch tabs to see all tracked models from this manufacturer."
          actionLabel="Show All"
          onAction={() => setTab('all')}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => (
            <PhoneCard key={p.id} phone={p} />
          ))}
        </div>
      )}
    </div>
  );
}
