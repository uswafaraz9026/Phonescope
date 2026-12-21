import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { LogOut, ShieldCheck, Trash2 } from 'lucide-react';
import { Breadcrumb, EmptyState } from '../components/Common';
import { PhoneCard } from '../components/PhoneCard';
import { SeoHead } from '../components/SeoHead';
import { useApp } from '../context/AuthContext';
import { authFetch } from '../lib/firebase';
import { formatDate } from '../lib/format';
import type { ReviewDTO, SavedComparisonDTO, SmartphoneDTO } from '../types/api';

export function AccountPage() {
  const { firebaseUser, profile, loading: authLoading, signIn, signOut, refreshProfile } = useApp();
  const [favorites, setFavorites] = useState<SmartphoneDTO[]>([]);
  const [savedComps, setSavedComps] = useState<SavedComparisonDTO[]>([]);
  const [reviews, setReviews] = useState<ReviewDTO[]>([]);
  const [displayName, setDisplayName] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const loadAccount = async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      const res = await authFetch('/api/me');
      if (res.ok) {
        const d = await res.json();
        setFavorites(d.favorites ?? []);
        setSavedComps(d.savedComparisons ?? []);
        setReviews(d.reviews ?? []);
        setDisplayName(d.user?.displayName ?? '');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAccount();
  }, [firebaseUser]);

  const handleProfileSave = async (e: FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const res = await authFetch('/api/me', {
      method: 'PATCH',
      body: JSON.stringify({ displayName }),
    });
    if (res.ok) {
      await refreshProfile();
      setMsg('Profile updated.');
    } else {
      setMsg('Could not update profile.');
    }
  };

  const deleteComp = async (id: number) => {
    const res = await authFetch(`/api/comparisons/${id}`, { method: 'DELETE' });
    if (res.ok) setSavedComps((prev) => prev.filter((c) => c.id !== id));
  };

  if (authLoading) {
    return (
      <div className="mx-auto max-w-[1040px] px-4 py-12">
        <div className="h-48 animate-pulse rounded-xl bg-slate-100" />
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <SeoHead title="Sign In | PhoneScope" description="Sign in with Google to save favorite phones, comparisons, and submit reviews." />
        <h1 className="font-display text-3xl font-bold text-slate-900">Your PhoneScope Account</h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Sign in with Google to save favorite smartphones, keep side-by-side comparisons synced across devices, and submit owner reviews.
        </p>
        <button
          type="button"
          onClick={signIn}
          className="mt-8 inline-flex h-12 items-center gap-2 rounded-lg bg-brand-600 px-6 text-sm font-medium text-white hover:bg-brand-700 cursor-pointer"
        >
          Continue with Google
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <SeoHead title="My Account | PhoneScope" description="Manage your saved smartphones, comparisons, and reviews." />
      <Breadcrumb items={[{ label: 'Account' }]} />

      <div className="mb-8 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs text-slate-500">{profile?.email || firebaseUser.email}</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900">
            {profile?.displayName || 'Reader'}
          </h1>
          <p className="mt-1 text-xs text-slate-500 capitalize">Role: {profile?.role ?? 'user'}</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {(profile?.role === 'admin' || profile?.role === 'editor') && (
            <Link
              to="/admin"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-slate-900 px-4 text-xs font-medium text-white hover:bg-slate-800"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Open Editorial CMS</span>
            </Link>
          )}
          <button
            type="button"
            onClick={signOut}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Profile Editor */}
      <form onSubmit={handleProfileSave} className="mb-10 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-end">
        <div className="flex-1 max-w-sm">
          <label className="mb-1 block text-xs font-medium text-slate-600">Display Name</label>
          <input
            type="text"
            minLength={2}
            maxLength={60}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm"
          />
        </div>
        <button type="submit" className="h-10 rounded-lg bg-brand-600 px-5 text-sm font-medium text-white hover:bg-brand-700 cursor-pointer">
          Save Profile
        </button>
        {msg && <span className="text-xs text-brand-700">{msg}</span>}
      </form>

      {loading ? (
        <div className="h-48 animate-pulse rounded-xl bg-slate-100" />
      ) : (
        <div className="space-y-12">
          <section>
            <h2 className="mb-4 font-display text-xl font-bold text-slate-900">
              Favorite Smartphones ({favorites.length})
            </h2>
            {favorites.length === 0 ? (
              <EmptyState title="No saved phones yet" description="Open any smartphone page and tap Save to bookmark it here." />
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {favorites.map((p) => (
                  <PhoneCard key={p.id} phone={p} />
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className="mb-4 font-display text-xl font-bold text-slate-900">
              Saved Comparisons ({savedComps.length})
            </h2>
            {savedComps.length === 0 ? (
              <EmptyState title="No saved comparisons" description="Use the Compare tool to save side-by-side lineups to your profile." />
            ) : (
              <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                {savedComps.map((c) => (
                  <div key={c.id} className="flex items-center justify-between gap-4 px-5 py-4">
                    <div>
                      <Link to={`/compare/${c.slug}`} className="font-display text-sm font-semibold text-slate-900 hover:text-brand-700">
                        {c.title}
                      </Link>
                      <p className="text-xs text-slate-500">Saved {formatDate(c.createdAt)}</p>
                    </div>
                    <button type="button" onClick={() => deleteComp(c.id)} aria-label="Remove comparison" className="p-2 text-slate-400 hover:text-rose-600 cursor-pointer">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className="mb-4 font-display text-xl font-bold text-slate-900">
              Your Reviews ({reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <EmptyState title="No reviews submitted" description="Share hands-on ownership feedback on any smartphone page." />
            ) : (
              <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                {reviews.map((r) => (
                  <div key={r.id} className="px-5 py-4">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>{r.smartphoneName} · {r.rating}/5</span>
                      <span className="capitalize font-medium text-slate-700">{r.status}</span>
                    </div>
                    <p className="mt-1 font-semibold text-slate-900">{r.title}</p>
                    <p className="mt-1 text-sm text-slate-600">{r.body}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
