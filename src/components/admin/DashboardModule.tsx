import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpRight, Plus, RefreshCw } from 'lucide-react';
import { formatDate, formatPkr } from '../../lib/format';
import type { AdminOverviewPayload, AdminSection } from '../../types/admin';
import { BTN_PRIMARY, BTN_SECONDARY, DataPanel, SectionHeader, StatCard } from './AdminUI';

const CHART_COLORS = ['#0284c7', '#0f766e', '#d97706', '#6366f1', '#64748b'];

export function DashboardModule({
  overview,
  darkMode,
  onNavigate,
  onRefresh,
  refreshing,
  cloudinaryConfigured,
}: {
  overview: AdminOverviewPayload;
  darkMode: boolean;
  onNavigate: (section: AdminSection) => void;
  onRefresh: () => void;
  refreshing: boolean;
  cloudinaryConfigured: boolean | null;
}) {
  const { stats, brandDistribution, popularPhones, recentActivity, phones } = overview;

  const statusData = [
    { name: 'Released', value: phones.filter((p) => p.launchStatus === 'released').length },
    { name: 'Upcoming', value: phones.filter((p) => p.launchStatus === 'upcoming').length },
    { name: 'Announced', value: phones.filter((p) => p.launchStatus === 'announced').length },
  ].filter((d) => d.value > 0);

  const axisColor = darkMode ? '#94a3b8' : '#64748b';
  const gridColor = darkMode ? '#1e293b' : '#f1f5f9';
  const tooltipStyle = {
    backgroundColor: darkMode ? '#0f172a' : '#ffffff',
    borderColor: darkMode ? '#334155' : '#e2e8f0',
    borderRadius: 8,
    fontSize: 12,
    color: darkMode ? '#f1f5f9' : '#0f172a',
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Dashboard"
        description="Live catalog, editorial, and audience metrics directly from PostgreSQL."
        actions={
          <>
            <button type="button" onClick={onRefresh} disabled={refreshing} className={BTN_SECONDARY}>
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button type="button" onClick={() => onNavigate('add-smartphone')} className={BTN_PRIMARY}>
              <Plus className="h-3.5 w-3.5" />
              <span>Add Smartphone</span>
            </button>
          </>
        }
      />

      {cloudinaryConfigured === false && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
          Cloudinary signed uploads are not yet configured. Add{' '}
          <span className="font-mono">CLOUDINARY_CLOUD_NAME</span>,{' '}
          <span className="font-mono">CLOUDINARY_API_KEY</span>, and{' '}
          <span className="font-mono">CLOUDINARY_API_SECRET</span> to your server environment to enable direct image uploads.
        </div>
      )}

      {/* 8 Real Database KPI Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard
          label="Total Smartphones"
          value={stats.phones}
          meta={`${stats.totalViews.toLocaleString('en-US')} total views`}
          onClick={() => onNavigate('smartphones')}
        />
        <StatCard
          label="Published Smartphones"
          value={stats.publishedPhones}
          meta={stats.draftPhones > 0 ? `${stats.draftPhones} in draft` : 'All entries live'}
          tone="accent"
          onClick={() => onNavigate('smartphones')}
        />
        <StatCard
          label="Total Brands"
          value={stats.brands}
          meta="Active manufacturers"
          onClick={() => onNavigate('brands')}
        />
        <StatCard
          label="Upcoming Smartphones"
          value={stats.upcomingPhones}
          meta="Pre-launch pipeline"
          onClick={() => onNavigate('upcoming')}
        />
        <StatCard
          label="Total Articles"
          value={stats.totalArticles}
          meta={`${stats.publishedArticles} published`}
          onClick={() => onNavigate('articles')}
        />
        <StatCard
          label="Article Comments"
          value={stats.totalComments}
          meta={`${stats.pendingComments > 0 ? `${stats.pendingComments} to review · ` : ''}${stats.pendingReviews} reviews · ${stats.pendingSubmissions} reports`}
          tone={stats.pendingComments > 0 ? 'warning' : stats.totalComments > 0 ? 'accent' : 'default'}
          onClick={() => onNavigate('comments')}
        />
        <StatCard
          label="Newsletter Subscribers"
          value={stats.newsletterSubscribers}
          meta="Verified email signups"
          onClick={() => onNavigate('subscribers')}
        />
        <StatCard
          label="Registered Users"
          value={stats.registeredUsers}
          meta={`${stats.totalRedirects} active redirects`}
          onClick={() => onNavigate('users')}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <DataPanel className="p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Smartphones by Brand
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Real catalog distribution across active manufacturers
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline dark:text-brand-400 cursor-pointer"
            >
              <span>Full Analytics</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {brandDistribution.length === 0 ? (
            <p className="py-12 text-center text-xs text-slate-500">No brand data available yet.</p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={brandDistribution.slice(0, 10)}
                  margin={{ top: 8, right: 8, left: -16, bottom: 8 }}
                >
                  <CartesianGrid stroke={gridColor} strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: axisColor, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: axisColor, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: gridColor }} />
                  <Bar dataKey="count" name="Smartphones" fill="#0284c7" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </DataPanel>

        <DataPanel className="p-5">
          <div className="mb-4">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Launch Status Mix
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Released, upcoming, and announced entries
            </p>
          </div>
          {statusData.length === 0 ? (
            <p className="py-12 text-center text-xs text-slate-500">No smartphones in catalog yet.</p>
          ) : (
            <>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={72}
                      paddingAngle={2}
                    >
                      {statusData.map((_, idx) => (
                        <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 dark:border-slate-800">
                {statusData.map((d, idx) => (
                  <div key={d.name} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                      <span
                        className="h-2.5 w-2.5 rounded-sm"
                        style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                      />
                      <span>{d.name}</span>
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {d.value}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </DataPanel>
      </div>

      {/* Popular Smartphones & Recent Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <DataPanel className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Popular Smartphones
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('smartphones')}
              className="text-xs font-medium text-brand-700 hover:underline dark:text-brand-400 cursor-pointer"
            >
              Manage all
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Smartphone</th>
                  <th className="px-3 py-2.5 text-right font-medium">Price</th>
                  <th className="px-5 py-2.5 text-right font-medium">Views</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {popularPhones.map((p) => (
                  <tr
                    key={p.id}
                    className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-900 dark:text-slate-100">{p.name}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {p.brandName} · <span className="capitalize">{p.launchStatus}</span>
                      </p>
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap dark:text-slate-300">
                      {formatPkr(p.officialPricePkr ?? p.estimatedPricePkr)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {(p.viewCount || 0).toLocaleString('en-US')}
                    </td>
                  </tr>
                ))}
                {popularPhones.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-5 py-8 text-center text-slate-500">
                      No smartphones available yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </DataPanel>

        <DataPanel className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Recent Activity
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('activity-logs')}
              className="text-xs font-medium text-brand-700 hover:underline dark:text-brand-400 cursor-pointer"
            >
              View logs
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {recentActivity.slice(0, 8).map((item) => (
              <div key={item.id} className="flex items-start justify-between gap-4 px-5 py-3">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {item.title}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {item.detail}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-slate-400 tabular-nums whitespace-nowrap">
                  {formatDate(item.timestamp)}
                </span>
              </div>
            ))}
            {recentActivity.length === 0 && (
              <p className="px-5 py-8 text-center text-xs text-slate-500">
                No recent database activity recorded yet.
              </p>
            )}
          </div>
        </DataPanel>
      </div>
    </div>
  );
}
