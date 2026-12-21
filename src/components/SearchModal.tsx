import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Clock, Search, X } from 'lucide-react';
import { useApp } from '../context/AuthContext';
import { formatPkr } from '../lib/format';
import type { ArticleDTO, SmartphoneDTO } from '../types/api';
import { PhoneImage } from './PhoneImage';

const POPULAR_SEARCHES = ['Galaxy S26 Ultra', 'iPhone 17 Pro', 'Xiaomi 16', '5G under 150000', '6000mAh', 'Samsung'];
const RECENT_KEY = 'phonescope_recent_searches';

export function SearchModal() {
  const { searchOpen, setSearchOpen } = useApp();
  const [query, setQuery] = useState('');
  const [phones, setPhones] = useState<SmartphoneDTO[]>([]);
  const [articles, setArticles] = useState<ArticleDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [recent, setRecent] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.slice(0, 5) : [];
    } catch {
      return [];
    }
  });
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => inputRef.current?.focus(), 40);
      setActiveIndex(-1);
    }
  }, [searchOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query.trim())}&limit=6`);
        if (res.ok && !cancelled) {
          const data = await res.json();
          setPhones(data.phones ?? []);
          setArticles(data.articles ?? []);
        }
      } catch {
        // Ignore transient network errors
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, searchOpen]);

  if (!searchOpen) return null;

  const persistRecent = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    const next = [clean, ...recent.filter((r) => r.toLowerCase() !== clean.toLowerCase())].slice(0, 5);
    setRecent(next);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const goFullSearch = (term?: string) => {
    const target = (term ?? query).trim();
    if (!target) return;
    persistRecent(target);
    setSearchOpen(false);
    navigate(`/search?q=${encodeURIComponent(target)}`);
  };

  const goPhone = (phone: SmartphoneDTO) => {
    persistRecent(phone.name);
    setSearchOpen(false);
    navigate(`/mobiles/${phone.slug}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setSearchOpen(false);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => Math.min(phones.length - 1, prev + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => Math.max(-1, prev - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIndex >= 0 && phones[activeIndex]) {
        goPhone(phones[activeIndex]);
      } else {
        goFullSearch();
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/40 px-4 pt-16 sm:pt-24 backdrop-blur-sm"
      onClick={() => setSearchOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Global smartphone search"
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3.5">
          <Search className="h-5 w-5 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(-1);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search by phone name, brand, chipset, RAM, or price..."
            className="w-full bg-transparent text-base text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="rounded-md p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            className="rounded-md border border-slate-200 px-2 py-1 font-mono text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            Esc
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-4 space-y-5">
          {!query && recent.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-medium text-slate-500">Recent searches</p>
              <div className="flex flex-wrap gap-2">
                {recent.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-200 cursor-pointer"
                  >
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    <span>{term}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {!query && (
            <div>
              <p className="mb-2 text-xs font-medium text-slate-500">Popular searches</p>
              <div className="flex flex-wrap gap-2">
                {POPULAR_SEARCHES.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-700 hover:border-brand-500 hover:text-brand-700 cursor-pointer"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">
                {query ? (loading ? 'Searching catalog...' : 'Matching smartphones') : 'Popular smartphones'}
              </p>
              {query && (
                <button
                  type="button"
                  onClick={() => goFullSearch()}
                  className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700 cursor-pointer"
                >
                  <span>View all results</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {phones.length === 0 && !loading ? (
              <div className="rounded-lg bg-slate-50 px-4 py-6 text-center text-sm text-slate-600">
                No smartphones matched "{query}". Try searching Samsung, 16, 200MP, or 6000mAh.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {phones.map((phone, idx) => (
                  <button
                    key={phone.id}
                    type="button"
                    onClick={() => goPhone(phone)}
                    className={`flex w-full items-center gap-4 rounded-lg px-2 py-2.5 text-left transition-colors cursor-pointer ${
                      idx === activeIndex ? 'bg-brand-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <PhoneImage
                      src={phone.mainImage}
                      alt={phone.name}
                      className="h-12 w-16 shrink-0 rounded-md bg-slate-100 object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-sm font-semibold text-slate-900">
                        {phone.name}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {phone.brandName} · {phone.keyChipset ?? phone.modelNumber} · {phone.keyRamGb ?? '—'}GB RAM
                      </p>
                    </div>
                    <p className="font-mono text-sm font-medium text-slate-900 tabular-nums shrink-0">
                      {formatPkr(phone.officialPricePkr ?? phone.estimatedPricePkr)}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>

          {query && articles.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-medium text-slate-500">Related articles & reviews</p>
              <div className="divide-y divide-slate-100">
                {articles.map((art) => (
                  <button
                    key={art.id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      navigate(`${art.category === 'Reviews' ? '/reviews' : '/news'}/${art.slug}`);
                    }}
                    className="flex w-full items-center justify-between gap-4 rounded-lg px-2 py-2.5 text-left hover:bg-slate-50 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{art.title}</p>
                      <p className="text-xs text-slate-500">
                        {art.category} · {art.readTimeMinutes} min read
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
