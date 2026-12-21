import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { ArticleCard, Breadcrumb, CardSkeleton, EmptyState } from '../components/Common';
import { PhoneCard } from '../components/PhoneCard';
import { SeoHead } from '../components/SeoHead';
import type { ArticleDTO, SmartphoneDTO } from '../types/api';

export function SearchPage() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const [draft, setDraft] = useState(q);
  const [phones, setPhones] = useState<SmartphoneDTO[]>([]);
  const [articles, setArticles] = useState<ArticleDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setDraft(q);
    let active = true;
    setLoading(true);
    fetch(`/api/search?q=${encodeURIComponent(q)}&limit=24`)
      .then((r) => r.json())
      .then((d) => {
        if (active) {
          setPhones(d.phones ?? []);
          setArticles(d.articles ?? []);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [q]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setParams(draft.trim() ? { q: draft.trim() } : {});
  };

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <SeoHead
        title={q ? `Search "${q}" | PhoneScope` : 'Search Smartphones | PhoneScope'}
        description="Search smartphones by model, brand, chipset, RAM, storage, battery capacity, or Pakistan PKR price."
      />
      <Breadcrumb items={[{ label: 'Search' }]} />

      <form onSubmit={handleSubmit} className="mb-8 flex max-w-2xl gap-2.5">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Search by phone name, brand, chipset, RAM, or price..."
            className="h-12 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-4 text-sm focus:border-brand-500 focus:outline-none"
          />
        </div>
        <button type="submit" className="h-12 rounded-lg bg-brand-600 px-6 text-sm font-medium text-white hover:bg-brand-700 cursor-pointer">
          Search
        </button>
      </form>

      {loading ? (
        <CardSkeleton count={4} />
      ) : (
        <div className="space-y-10">
          <section>
            <h2 className="mb-4 font-display text-xl font-bold text-slate-900">
              {q ? `Smartphones matching "${q}" (${phones.length})` : 'Popular Smartphones'}
            </h2>
            {phones.length === 0 ? (
              <EmptyState
                title="No matching smartphones"
                description="Try broader keywords such as Samsung, Snapdragon, 12, 200MP, or 150000."
                actionLabel="Clear Search"
                onAction={() => setParams({})}
              />
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {phones.map((p) => (
                  <PhoneCard key={p.id} phone={p} />
                ))}
              </div>
            )}
          </section>

          {articles.length > 0 && (
            <section>
              <h2 className="mb-4 font-display text-xl font-bold text-slate-900">
                Matching Articles & Reviews ({articles.length})
              </h2>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                {articles.map((a) => (
                  <ArticleCard key={a.id} article={a} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
