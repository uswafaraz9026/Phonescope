import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { auth, authFetch, logOut, signInWithGoogle } from '../lib/firebase';
import type { UserProfileDTO } from '../types/api';

interface AuthContextValue {
  firebaseUser: FirebaseUser | null;
  profile: UserProfileDTO | null;
  loading: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  compareSlugs: string[];
  toggleCompareSlug: (slug: string) => void;
  setCompareSlugsList: (slugs: string[]) => void;
  clearCompare: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const COMPARE_STORAGE_KEY = 'phonescope_compare_slugs';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfileDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [compareSlugs, setCompareSlugs] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(COMPARE_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.slice(0, 3) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(compareSlugs));
    } catch {
      // Ignore storage quota issues
    }
  }, [compareSlugs]);

  const refreshProfile = useCallback(async () => {
    if (!auth.currentUser) {
      setProfile(null);
      return;
    }
    try {
      const res = await authFetch('/api/me');
      if (res.ok) {
        const data = await res.json();
        setProfile(data.user ?? null);
      }
    } catch {
      // Keep current session silently
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        await refreshProfile();
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return () => unsub();
  }, [refreshProfile]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const signIn = useCallback(async () => {
    await signInWithGoogle();
    await refreshProfile();
  }, [refreshProfile]);

  const signOut = useCallback(async () => {
    await logOut();
    setProfile(null);
  }, []);

  const toggleCompareSlug = useCallback((slug: string) => {
    setCompareSlugs((prev) => {
      if (prev.includes(slug)) return prev.filter((s) => s !== slug);
      if (prev.length >= 3) return [...prev.slice(1), slug];
      return [...prev, slug];
    });
  }, []);

  const setCompareSlugsList = useCallback((slugs: string[]) => {
    const unique = Array.from(new Set(slugs.filter(Boolean))).slice(0, 3);
    setCompareSlugs(unique);
  }, []);

  const clearCompare = useCallback(() => setCompareSlugs([]), []);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        loading,
        signIn,
        signOut,
        refreshProfile,
        searchOpen,
        setSearchOpen,
        compareSlugs,
        toggleCompareSlug,
        setCompareSlugsList,
        clearCompare,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useApp must be used within AuthProvider');
  return ctx;
}
