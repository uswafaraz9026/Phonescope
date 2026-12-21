import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRightLeft,
  BarChart3,
  Bell,
  CalendarClock,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  DollarSign,
  ExternalLink,
  FileText,
  Globe,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  LogOut,
  Mail,
  Megaphone,
  Menu,
  MessageSquare,
  Moon,
  Palette,
  PlusCircle,
  Search,
  Settings,
  Shield,
  Sliders,
  Smartphone,
  Sun,
  Tag,
  Users,
  X,
} from 'lucide-react';
import type { AdminSection, AdminStats } from '../../types/admin';
import type { UserProfileDTO } from '../../types/api';

interface NavItem {
  id: AdminSection;
  label: string;
  icon: typeof LayoutDashboard;
  superAdminOnly?: boolean;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

export const ADMIN_NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'analytics', label: 'Analytics', icon: BarChart3 },
      { id: 'activity-logs', label: 'Activity Logs', icon: Activity },
    ],
  },
  {
    label: 'Catalog',
    items: [
      { id: 'smartphones', label: 'Smartphones', icon: Smartphone },
      { id: 'add-smartphone', label: 'Add New Smartphone', icon: PlusCircle },
      { id: 'brands', label: 'Brands', icon: Tag },
      { id: 'specifications', label: 'Specifications', icon: Sliders },
      { id: 'prices', label: 'Phone Prices', icon: DollarSign },
      { id: 'upcoming', label: 'Upcoming Phones', icon: CalendarClock },
    ],
  },
  {
    label: 'Editorial & Audience',
    items: [
      { id: 'articles', label: 'News & Articles', icon: FileText },
      { id: 'comments', label: 'Comments', icon: MessageSquare },
      { id: 'subscribers', label: 'Newsletter Subscribers', icon: Mail, superAdminOnly: true },
      { id: 'media', label: 'Media Library', icon: ImageIcon },
    ],
  },
  {
    label: 'Growth & Access',
    items: [
      { id: 'seo', label: 'SEO Manager', icon: Globe },
      { id: 'redirects', label: 'Redirect Manager', icon: ArrowRightLeft },
      { id: 'ads', label: 'Advertisement Manager', icon: Megaphone },
      { id: 'users', label: 'User Management', icon: Users, superAdminOnly: true },
      { id: 'roles', label: 'Roles & Permissions', icon: Shield },
    ],
  },
  {
    label: 'System',
    items: [
      { id: 'customization', label: 'Website Customization', icon: Palette },
      { id: 'settings', label: 'Settings', icon: Settings },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItem[] = ADMIN_NAV_GROUPS.flatMap((g) => g.items);

export function AdminLayout({
  activeSection,
  onSelectSection,
  profile,
  onSignOut,
  stats,
  searchQuery,
  onSearchChange,
  darkMode,
  onToggleDarkMode,
  children,
}: {
  activeSection: AdminSection;
  onSelectSection: (section: AdminSection) => void;
  profile: UserProfileDTO | null;
  onSignOut: () => void;
  stats: AdminStats | null;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  children: ReactNode;
}) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const currentNavItem = useMemo(
    () => ALL_NAV_ITEMS.find((n) => n.id === activeSection) ?? ALL_NAV_ITEMS[0],
    [activeSection]
  );

  const isSuper = profile?.role === 'admin';
  const pendingTotal =
    (stats?.pendingComments ?? 0) + (stats?.pendingSubmissions ?? 0);

  const badgeForItem = (id: AdminSection): number | null => {
    if (!stats) return null;
    if (id === 'comments') {
      const count = stats.totalComments + stats.pendingReviews + stats.pendingSubmissions;
      return count > 0 ? count : null;
    }
    return null;
  };

  const handleNavClick = (id: AdminSection) => {
    onSelectSection(id);
    setMobileOpen(false);
  };

  const renderSidebarContent = (isMobile: boolean) => {
    const collapsed = !isMobile && sidebarCollapsed;
    return (
      <div className="flex h-full flex-col">
        <div
          className={`flex h-16 items-center border-b border-slate-200 dark:border-slate-800 ${
            collapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <button
            type="button"
            onClick={() => handleNavClick('dashboard')}
            className="flex items-center gap-2.5 min-w-0 cursor-pointer"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-white">
              <Layers className="h-4 w-4" />
            </div>
            {!collapsed && (
              <span className="font-display text-base font-bold tracking-tight text-slate-900 truncate dark:text-white">
                PhoneScope
              </span>
            )}
          </button>

          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            !collapsed && (
              <button
                type="button"
                onClick={() => setSidebarCollapsed(true)}
                aria-label="Collapse sidebar"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            )
          )}
        </div>

        <nav
          aria-label="Admin navigation"
          className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4"
        >
          {ADMIN_NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter((item) => !item.superAdminOnly || isSuper);
            if (visibleItems.length === 0) return null;
            return (
              <div key={group.label}>
                {!collapsed && (
                  <p className="mb-1.5 px-2.5 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                    {group.label}
                  </p>
                )}
                <ul className="space-y-0.5">
                  {visibleItems.map((item) => {
                    const Icon = item.icon;
                    const active = activeSection === item.id;
                    const count = badgeForItem(item.id);
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => handleNavClick(item.id)}
                          title={collapsed ? item.label : undefined}
                          className={`flex w-full items-center gap-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                            collapsed ? 'h-10 justify-center px-0' : 'h-9 px-2.5'
                          } ${
                            active
                              ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300'
                              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                          }`}
                        >
                          <Icon className="h-4 w-4 shrink-0" />
                          {!collapsed && (
                            <>
                              <span className="flex-1 truncate text-left">{item.label}</span>
                              {count != null && (
                                <span className="font-mono text-[11px] font-semibold text-amber-700 tabular-nums dark:text-amber-400">
                                  {count}
                                </span>
                              )}
                            </>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-2.5 dark:border-slate-800">
          {collapsed ? (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              aria-label="Expand sidebar"
              className="flex h-9 w-full items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <Link
              to="/"
              className="flex h-9 items-center gap-2 rounded-lg px-2.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">View Public Website</span>
            </Link>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className={darkMode ? 'dark' : ''}>
      <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        {/* Desktop Sidebar */}
        <aside
          className={`sticky top-0 hidden h-screen shrink-0 border-r border-slate-200 bg-white transition-[width] duration-200 lg:block dark:border-slate-800 dark:bg-slate-900 ${
            sidebarCollapsed ? 'w-16' : 'w-64'
          }`}
        >
          {renderSidebarContent(false)}
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div
            className="fixed inset-0 z-50 flex lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Admin navigation drawer"
          >
            <div
              className="fixed inset-0 bg-slate-950/60"
              onClick={() => setMobileOpen(false)}
            />
            <aside className="relative z-10 h-full w-72 max-w-[85vw] border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              {renderSidebarContent(true)}
            </aside>
          </div>
        )}

        {/* Main Workspace */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Navigation Bar */}
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6 dark:border-slate-800 dark:bg-slate-900/95">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Menu className="h-4 w-4" />
              </button>

              <div className="flex min-w-0 items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="hidden sm:inline whitespace-nowrap">Admin</span>
                <span className="hidden sm:inline" aria-hidden="true">/</span>
                <span className="truncate font-semibold text-slate-900 dark:text-slate-100">
                  {currentNavItem.label}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* Quick Global Search */}
              <div className="relative hidden md:block">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Filter current view..."
                  aria-label="Search current admin module"
                  className="h-9 w-56 rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 lg:w-64 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900"
                />
              </div>

              {/* Theme Toggle */}
              <button
                type="button"
                onClick={onToggleDarkMode}
                aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              {/* Notifications Popover */}
              <div ref={notifRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((v) => !v);
                    setProfileOpen(false);
                  }}
                  aria-label="Moderation notifications"
                  className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Bell className="h-4 w-4" />
                  {pendingTotal > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-600 px-1 font-mono text-[10px] font-semibold text-white tabular-nums">
                      {pendingTotal > 9 ? '9+' : pendingTotal}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-3 shadow-lg dark:border-slate-700 dark:bg-slate-900">
                    <p className="border-b border-slate-100 pb-2 text-xs font-semibold text-slate-900 dark:border-slate-800 dark:text-slate-100">
                      Action Queue
                    </p>
                    <div className="mt-2 space-y-1.5 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectSection('comments');
                          setNotifOpen(false);
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <span>Article comments</span>
                        <span className="font-mono font-semibold tabular-nums">{stats?.totalComments ?? 0}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectSection('comments');
                          setNotifOpen(false);
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <span>Pending owner reviews</span>
                        <span className="font-mono font-semibold tabular-nums">{stats?.pendingReviews ?? 0}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectSection('comments');
                          setNotifOpen(false);
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <span>Open price & spec reports</span>
                        <span className="font-mono font-semibold tabular-nums">{stats?.pendingSubmissions ?? 0}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectSection('smartphones');
                          setNotifOpen(false);
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <span>Draft smartphones</span>
                        <span className="font-mono font-semibold tabular-nums">{stats?.draftPhones ?? 0}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Profile Menu */}
              <div ref={profileRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen((v) => !v);
                    setNotifOpen(false);
                  }}
                  className="flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {profile?.avatarUrl ? (
                    <img
                      src={profile.avatarUrl}
                      alt={profile.displayName}
                      referrerPolicy="no-referrer"
                      className="h-6 w-6 rounded-full object-cover"
                    />
                  ) : (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-600 text-[11px] font-semibold text-white">
                      {(profile?.displayName || 'A').slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <span className="hidden max-w-[110px] truncate sm:inline">
                    {profile?.displayName || 'Admin'}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                </button>
                {profileOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-lg dark:border-slate-700 dark:bg-slate-900">
                    <div className="border-b border-slate-100 px-2.5 pb-2 pt-1 dark:border-slate-800">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {profile?.displayName}
                      </p>
                      <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {profile?.email}
                      </p>
                      <p className="mt-1 text-[11px] font-medium capitalize text-brand-700 dark:text-brand-400">
                        Role: {profile?.role}
                      </p>
                    </div>
                    <div className="mt-1 space-y-0.5">
                      <Link
                        to="/account"
                        className="flex h-9 items-center gap-2 rounded-lg px-2.5 text-xs text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        <Users className="h-3.5 w-3.5" />
                        <span>Account Profile</span>
                      </Link>
                      <Link
                        to="/"
                        className="flex h-9 items-center gap-2 rounded-lg px-2.5 text-xs text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>View Live Site</span>
                      </Link>
                      <button
                        type="button"
                        onClick={onSignOut}
                        className="flex h-9 w-full items-center gap-2 rounded-lg px-2.5 text-left text-xs text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50 cursor-pointer"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* Main Content Viewport */}
          <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
