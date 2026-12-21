import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Layers, ShieldAlert } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { ActivityLogsModule } from '../components/admin/ActivityLogsModule';
import { AdminLayout, ALL_NAV_ITEMS } from '../components/admin/AdminLayout';
import { BTN_PRIMARY, ErrorPanel, TableSkeleton, ToastStack } from '../components/admin/AdminUI';
import { AdsModule } from '../components/admin/AdsModule';
import { AnalyticsModule } from '../components/admin/AnalyticsModule';
import { ArticlesModule } from '../components/admin/ArticlesModule';
import { BrandsModule } from '../components/admin/BrandsModule';
import { CommentsModule } from '../components/admin/CommentsModule';
import { CustomizationModule } from '../components/admin/CustomizationModule';
import { DashboardModule } from '../components/admin/DashboardModule';
import { MediaLibraryModule } from '../components/admin/MediaLibraryModule';
import { PricesModule } from '../components/admin/PricesModule';
import { RedirectsModule } from '../components/admin/RedirectsModule';
import { RolesModule } from '../components/admin/RolesModule';
import { SeoModule } from '../components/admin/SeoModule';
import { SettingsModule } from '../components/admin/SettingsModule';
import { SmartphoneEditor } from '../components/admin/SmartphoneFormModal';
import { SmartphonesModule } from '../components/admin/SmartphonesModule';
import { SpecsModule } from '../components/admin/SpecsModule';
import { SubscribersModule } from '../components/admin/SubscribersModule';
import { UsersModule } from '../components/admin/UsersModule';
import { useApp } from '../context/AuthContext';
import { AdminApiError, adminApi, isAdminOrEditor } from '../lib/adminApi';
import type {
  AdminOverviewPayload,
  AdminSection,
  AdminUploadStatus,
  ToastKind,
  ToastMessage,
} from '../types/admin';

const VALID_SECTIONS = new Set<AdminSection>(ALL_NAV_ITEMS.map((item) => item.id));
const THEME_STORAGE_KEY = 'phonescope_admin_theme';

export function AdminPage() {
  const { profile, firebaseUser, loading: authLoading, signIn, signOut } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const paramSection = searchParams.get('section') as AdminSection | null;
  const [section, setSection] = useState<AdminSection>(
    paramSection && VALID_SECTIONS.has(paramSection) ? paramSection : 'dashboard'
  );
  const [globalSearch, setGlobalSearch] = useState('');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [overview, setOverview] = useState<AdminOverviewPayload | null>(null);
  const [uploadStatus, setUploadStatus] = useState<AdminUploadStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [authErrorCode, setAuthErrorCode] = useState<401 | 403 | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((kind: ToastKind, text: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, kind, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, kind === 'error' ? 8000 : 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleToggleDarkMode = useCallback(() => {
    setDarkMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next ? 'dark' : 'light');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const handleSelectSection = useCallback(
    (next: AdminSection) => {
      setSection(next);
      setGlobalSearch('');
      setSearchParams({ section: next }, { replace: true });
    },
    [setSearchParams]
  );

  const loadOverview = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setLoadError(null);
    setAuthErrorCode(null);
    try {
      const [ov, up] = await Promise.all([
        adminApi.getOverview(),
        adminApi.getUploadStatus().catch(() => null),
      ]);
      setOverview(ov);
      if (up) setUploadStatus(up);
    } catch (err) {
      if (err instanceof AdminApiError && (err.status === 401 || err.status === 403)) {
        setAuthErrorCode(err.status);
        setLoadError(err.message);
      } else {
        setLoadError(err instanceof Error ? err.message : 'Unable to load Admin Panel data.');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!firebaseUser) {
      setLoading(false);
      setOverview(null);
      return;
    }
    loadOverview(false);
  }, [firebaseUser, authLoading, loadOverview]);

  // Sync section if URL changes externally
  useEffect(() => {
    const s = searchParams.get('section') as AdminSection | null;
    if (s && VALID_SECTIONS.has(s) && s !== section) {
      setSection(s);
    }
  }, [searchParams, section]);

  // Auth loading state
  if (authLoading) {
    return (
      <div className={darkMode ? 'dark' : ''}>
        <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-slate-950">
          <div className="w-full max-w-md">
            <TableSkeleton rows={4} />
          </div>
        </div>
      </div>
    );
  }

  // Unauthenticated 401 screen
  if (!firebaseUser || authErrorCode === 401) {
    return (
      <div className={darkMode ? 'dark' : ''}>
        <SeoHead title="Admin Sign In | PhoneScope" description="Sign in to access the PhoneScope Admin Panel." />
        <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 dark:bg-slate-950">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-brand-600 text-white">
              <Layers className="h-6 w-6" />
            </div>
            <h1 className="mt-5 font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
              PhoneScope Admin Panel
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Sign in with your authorized administrator or editor Google account to manage smartphones, pricing, articles, and platform settings.
            </p>
            {authErrorCode === 401 && loadError && (
              <p className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200">
                {loadError}
              </p>
            )}
            <button type="button" onClick={signIn} className={`${BTN_PRIMARY} mt-6 w-full h-11`}>
              Sign In with Google
            </button>
            <Link
              to="/"
              className="mt-4 inline-block text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            >
              Return to PhoneScope Website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Unauthorized 403 screen
  if ((profile && !isAdminOrEditor(profile.role)) || authErrorCode === 403) {
    return (
      <div className={darkMode ? 'dark' : ''}>
        <SeoHead title="Access Restricted | PhoneScope" description="Administrator permission required." />
        <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 dark:bg-slate-950">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-400">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <h1 className="mt-5 font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              Access Restricted
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Your account ({profile?.email || firebaseUser.email}) does not have administrator or editor permissions for the PhoneScope Admin Panel.
            </p>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
              <Link to="/" className="inline-flex h-10 items-center justify-center rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white hover:bg-brand-700">
                Go to Website
              </Link>
              <button
                type="button"
                onClick={signOut}
                className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-200 px-4 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const renderSection = () => {
    if (loading) return <TableSkeleton rows={8} />;
    if (loadError || !overview) {
      return <ErrorPanel message={loadError || 'Unable to load dashboard.'} onRetry={() => loadOverview(false)} />;
    }

    const cloudinaryConfigured = uploadStatus?.configured ?? null;

    switch (section) {
      case 'dashboard':
        return (
          <DashboardModule
            overview={overview}
            darkMode={darkMode}
            onNavigate={handleSelectSection}
            onRefresh={() => loadOverview(true)}
            refreshing={refreshing}
            cloudinaryConfigured={cloudinaryConfigured}
          />
        );
      case 'smartphones':
        return (
          <SmartphonesModule
            phones={overview.phones}
            brands={overview.brands}
            draftPhoneIds={overview.draftPhoneIds ?? []}
            cloudinaryConfigured={cloudinaryConfigured}
            globalSearch={globalSearch}
            mode="all"
            onReload={() => loadOverview(true)}
            onAddNew={() => handleSelectSection('add-smartphone')}
            onToast={pushToast}
          />
        );
      case 'upcoming':
        return (
          <SmartphonesModule
            phones={overview.phones}
            brands={overview.brands}
            draftPhoneIds={overview.draftPhoneIds ?? []}
            cloudinaryConfigured={cloudinaryConfigured}
            globalSearch={globalSearch}
            mode="upcoming"
            onReload={() => loadOverview(true)}
            onAddNew={() => handleSelectSection('add-smartphone')}
            onToast={pushToast}
          />
        );
      case 'add-smartphone':
        return (
          <SmartphoneEditor
            standalone
            brands={overview.brands}
            editingPhone={null}
            cloudinaryConfigured={cloudinaryConfigured}
            onSaved={async () => {
              await loadOverview(true);
              handleSelectSection('smartphones');
            }}
            onCancel={() => handleSelectSection('smartphones')}
            onToast={pushToast}
          />
        );
      case 'brands':
        return (
          <BrandsModule
            brands={overview.brands}
            userRole={profile?.role}
            globalSearch={globalSearch}
            onReload={() => loadOverview(true)}
            onToast={pushToast}
          />
        );
      case 'specifications':
        return (
          <SpecsModule
            phones={overview.phones}
            onReload={() => loadOverview(true)}
            onToast={pushToast}
          />
        );
      case 'prices':
        return (
          <PricesModule
            phones={overview.phones}
            globalSearch={globalSearch}
            onReload={() => loadOverview(true)}
            onToast={pushToast}
          />
        );
      case 'articles':
        return (
          <ArticlesModule
            cloudinaryConfigured={cloudinaryConfigured}
            globalSearch={globalSearch}
            onReloadOverview={() => loadOverview(true)}
            onToast={pushToast}
          />
        );
      case 'comments':
        return (
          <CommentsModule
            reviews={overview.reviews}
            submissions={overview.submissions}
            globalSearch={globalSearch}
            onReloadOverview={() => loadOverview(true)}
            onToast={pushToast}
          />
        );
      case 'subscribers':
        return (
          <SubscribersModule
            userRole={profile?.role}
            globalSearch={globalSearch}
            onReloadOverview={() => loadOverview(true)}
            onToast={pushToast}
          />
        );
      case 'redirects':
        return (
          <RedirectsModule
            userRole={profile?.role}
            globalSearch={globalSearch}
            onReloadOverview={() => loadOverview(true)}
            onToast={pushToast}
          />
        );
      case 'users':
        return (
          <UsersModule
            currentUserId={profile?.id}
            userRole={profile?.role}
            globalSearch={globalSearch}
            onReloadOverview={() => loadOverview(true)}
            onToast={pushToast}
          />
        );
      case 'roles':
        return (
          <RolesModule
            currentRole={profile?.role}
            registeredUsers={overview.stats.registeredUsers}
          />
        );
      case 'media':
        return <MediaLibraryModule globalSearch={globalSearch} onToast={pushToast} />;
      case 'seo':
        return <SeoModule onToast={pushToast} />;
      case 'ads':
        return (
          <AdsModule
            adPlacements={overview.adPlacements}
            onReload={() => loadOverview(true)}
            onToast={pushToast}
          />
        );
      case 'customization':
        return (
          <CustomizationModule
            homepageSections={overview.homepageSections}
            onReloadOverview={() => loadOverview(true)}
            onToast={pushToast}
          />
        );
      case 'analytics':
        return <AnalyticsModule darkMode={darkMode} />;
      case 'activity-logs':
        return <ActivityLogsModule globalSearch={globalSearch} />;
      case 'settings':
        return (
          <SettingsModule
            userRole={profile?.role}
            uploadStatus={uploadStatus}
            onToast={pushToast}
          />
        );
      default:
        return null;
    }
  };

  return (
    <>
      <SeoHead
        title="Admin Panel | PhoneScope"
        description="Manage PhoneScope smartphones, specifications, pricing, editorial articles, moderation, SEO, and settings."
      />
      <AdminLayout
        activeSection={section}
        onSelectSection={handleSelectSection}
        profile={profile}
        onSignOut={signOut}
        stats={overview?.stats ?? null}
        searchQuery={globalSearch}
        onSearchChange={setGlobalSearch}
        darkMode={darkMode}
        onToggleDarkMode={handleToggleDarkMode}
      >
        {renderSection()}
      </AdminLayout>
      <div className={darkMode ? 'dark' : ''}>
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </div>
    </>
  );
}
