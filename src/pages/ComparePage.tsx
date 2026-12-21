import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Bookmark, Plus, Search, Share2, X } from 'lucide-react';
import { Breadcrumb, EmptyState } from '../components/Common';
import { PhoneImage } from '../components/PhoneImage';
import { SeoHead } from '../components/SeoHead';
import { useApp } from '../context/AuthContext';
import { authFetch } from '../lib/firebase';
import { formatPkr, SPEC_FIELD_LABELS, SPEC_GROUP_LABELS } from '../lib/format';
import type { SmartphoneDTO } from '../types/api';

const GROUPS = ['general', 'display', 'processor', 'memory', 'camera', 'battery', 'connectivity', 'features'] as const;

export function ComparePage() {
  const { slug: routeSlug } = useParams();
  const navigate = useNavigate();
  const { compareSlugs, setCompareSlugsList, firebaseUser, signIn } = useApp();

  const [phones, setPhones] = useState<SmartphoneDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [highlightDiff, setHighlightDiff] = useState(true);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');
  const [pickerResults, setPickerResults] = useState<SmartphoneDTO[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const activeSlugs = routeSlug
    ? routeSlug.split('-vs-').filter(Boolean).slice(0, 3)
    : compareSlugs.length > 0
    ? compareSlugs
    : ['samsung-galaxy-s26-ultra', 'apple-iphone-17-pro-max'];

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/compare?slugs=${encodeURIComponent(activeSlugs.join(','))}`)
      .then((r) => r.json())
      .then((d) => {
        if (active) setPhones(d.phones ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeSlugs.join(',')]);

  useEffect(() => {
    if (!pickerOpen) return;
    let active = true;
    const t = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(pickerQuery)}&limit=8`)
        .then((r) => r.json())
        .then((d) => {
          if (active) setPickerResults(d.phones ?? []);
        });
    }, 150);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [pickerQuery, pickerOpen]);

  const navigateSlugs = (nextSlugs: string[]) => {
    if (nextSlugs.length === 0) navigate('/compare');
    else navigate(`/compare/${nextSlugs.join('-vs-')}`);
  };

  const addPhone = (slug: string) => {
    const next = activeSlugs.includes(slug) ? activeSlugs : [...activeSlugs, slug].slice(-3);
    setCompareSlugsList(next);
    setPickerOpen(false);
    setPickerQuery('');
    navigateSlugs(next);
  };

  const removePhone = (slug: string) => {
    const next = activeSlugs.filter((s) => s !== slug);
    setCompareSlugsList(next);
    navigateSlugs(next);
  };

  const copyShare = async () => {
    const url = `${window.location.origin}/compare/${activeSlugs.join('-vs-')}`;
    await navigator.clipboard.writeText(url);
    setStatusMsg('Shareable comparison URL copied.');
    setTimeout(() => setStatusMsg(null), 2500);
  };

  const saveComparison = async () => {
    if (!firebaseUser) {
      await signIn();
      return;
    }
    const title = phones.map((p) => p.name).join(' vs ');
    const res = await authFetch('/api/comparisons/save', {
      method: 'POST',
      body: JSON.stringify({ title, phoneSlugs: activeSlugs }),
    });
    if (res.ok) {
      setStatusMsg('Saved to your account comparisons.');
    } else {
      setStatusMsg('Unable to save right now.');
    }
    setTimeout(() => setStatusMsg(null), 2500);
  };

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <SeoHead
        title={
          phones.length >= 2
            ? `${phones.map((p) => p.name).join(' vs ')} – Comparison | PhoneScope`
            : 'Compare Smartphones Side by Side | PhoneScope'
        }
        description="Compare smartphone specifications, cameras, displays, battery capacities, and Pakistan PKR prices side by side."
      />
      <Breadcrumb items={[{ label: 'Compare' }]} />

      <div className="mb-6 flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">
            Smartphone Comparison
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Objective side-by-side specification comparison without fabricated benchmark scores.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={highlightDiff}
              onChange={(e) => setHighlightDiff(e.target.checked)}
              className="rounded border-slate-300 text-brand-600"
            />
            <span>Highlight differences</span>
          </label>
          {phones.length >= 2 && (
            <>
              <button
                type="button"
                onClick={saveComparison}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Bookmark className="h-3.5 w-3.5" />
                <span>Save</span>
              </button>
              <button
                type="button"
                onClick={copyShare}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 text-xs font-medium text-white hover:bg-brand-700 cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>Share URL</span>
              </button>
            </>
          )}
        </div>
      </div>

      {statusMsg && (
        <div className="mb-4 rounded-lg bg-brand-50 px-4 py-2.5 text-xs font-medium text-brand-800">
          {statusMsg}
        </div>
      )}

      {loading ? (
        <div className="h-96 animate-pulse rounded-xl bg-slate-100" />
      ) : phones.length === 0 ? (
        <EmptyState
          title="No smartphones selected"
          description="Pick two or three smartphones from the catalog to compare their specifications side by side."
          actionLabel="Add Smartphone"
          onAction={() => setPickerOpen(true)}
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 align-top">
                <th className="w-44 p-5 text-xs font-medium text-slate-500">
                  Models ({phones.length}/3)
                </th>
                {phones.map((p) => (
                  <th key={p.id} className="w-64 p-5 font-normal">
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => removePhone(p.slug)}
                        aria-label={`Remove ${p.name}`}
                        className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-slate-600 shadow hover:text-rose-600 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                      <Link to={`/mobiles/${p.slug}`} className="block aspect-[4/3] overflow-hidden rounded-lg bg-slate-100">
                        <PhoneImage src={p.mainImage} alt={p.name} />
                      </Link>
                      <p className="mt-3 text-xs text-slate-500">{p.brandName}</p>
                      <Link to={`/mobiles/${p.slug}`} className="font-display text-base font-semibold text-slate-900 hover:text-brand-700">
                        {p.name}
                      </Link>
                      <p className="mt-1 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                        {formatPkr(p.officialPricePkr ?? p.estimatedPricePkr)}
                      </p>
                    </div>
                  </th>
                ))}
                {phones.length < 3 && (
                  <th className="w-56 p-5 align-middle">
                    <button
                      type="button"
                      onClick={() => setPickerOpen(true)}
                      className="flex h-40 w-full flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-200 text-sm font-medium text-slate-500 transition-colors hover:border-brand-500 hover:text-brand-700 cursor-pointer"
                    >
                      <Plus className="mb-1 h-5 w-5" />
                      <span>Add Phone</span>
                    </button>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {GROUPS.map((group) => {
                const fieldSet = new Set<string>();
                phones.forEach((p) => {
                  const g = p.specs[group];
                  if (g) Object.keys(g).forEach((k) => fieldSet.add(k));
                });
                const fields = Array.from(fieldSet);
                if (fields.length === 0) return null;

                return (
                  <FragmentGroup
                    key={group}
                    title={SPEC_GROUP_LABELS[group]}
                    fields={fields}
                    group={group}
                    phones={phones}
                    highlightDiff={highlightDiff}
                    extraCol={phones.length < 3}
                  />
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Search Picker Modal */}
      {pickerOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/40 px-4 pt-20 backdrop-blur-sm" onClick={() => setPickerOpen(false)}>
          <div className="w-full max-w-lg overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                autoFocus
                type="text"
                value={pickerQuery}
                onChange={(e) => setPickerQuery(e.target.value)}
                placeholder="Search smartphone to compare..."
                className="w-full text-sm focus:outline-none"
              />
              <button type="button" onClick={() => setPickerOpen(false)} className="cursor-pointer">
                <X className="h-4 w-4 text-slate-500" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 p-2">
              {pickerResults.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => addPhone(p.slug)}
                  className="flex w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-slate-50 cursor-pointer"
                >
                  <PhoneImage src={p.mainImage} alt={p.name} className="h-11 w-14 rounded-md bg-slate-100 object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-sm font-semibold text-slate-900">{p.name}</p>
                    <p className="text-xs text-slate-500">{p.brandName}</p>
                  </div>
                  <span className="font-mono text-xs text-slate-700 tabular-nums">
                    {formatPkr(p.officialPricePkr ?? p.estimatedPricePkr)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function FragmentGroup({
  title,
  fields,
  group,
  phones,
  highlightDiff,
  extraCol,
}: {
  title: string;
  fields: string[];
  group: typeof GROUPS[number];
  phones: SmartphoneDTO[];
  highlightDiff: boolean;
  extraCol: boolean;
}) {
  return (
    <>
      <tr className="border-y border-slate-200 bg-slate-50/80">
        <td colSpan={phones.length + 1 + (extraCol ? 1 : 0)} className="px-5 py-2.5 font-display text-xs font-semibold text-slate-900">
          {title}
        </td>
      </tr>
      {fields.map((field) => {
        const vals = phones.map((p) => {
          const obj = p.specs[group] as Record<string, string | undefined> | undefined;
          return obj?.[field]?.trim() || '—';
        });
        const allSame = vals.every((v) => v === vals[0]);
        return (
          <tr
            key={`${group}-${field}`}
            className={`border-b border-slate-100 ${highlightDiff && !allSame ? 'bg-sky-50/50' : ''}`}
          >
            <td className="px-5 py-3 text-xs font-medium text-slate-500">
              {SPEC_FIELD_LABELS[field] || field}
            </td>
            {vals.map((val, idx) => (
              <td key={idx} className="px-5 py-3 text-sm text-slate-900">
                {val}
              </td>
            ))}
            {extraCol && <td />}
          </tr>
        );
      })}
    </>
  );
}
