import { useEffect, useState } from 'react';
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
import { RefreshCw } from 'lucide-react';
import { adminApi } from '../../lib/adminApi';
import { formatPkr } from '../../lib/format';
import type { AdminAnalyticsPayload } from '../../types/admin';
import { BTN_SECONDARY, DataPanel, ErrorPanel, SectionHeader, StatCard, TableSkeleton } from './AdminUI';

const PALETTE = ['#0284c7', '#0f766e', '#d97706', '#6366f1', '#64748b'];

export function AnalyticsModule({ darkMode }: { darkMode: boolean }) {
  const [data, setData] = useState<AdminAnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getAnalytics();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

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
        title="Analytics"
        description="Real-time catalog insights computed from PostgreSQL records and smartphone page views."
        actions={
          <button type="button" onClick={load} className={BTN_SECONDARY}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        }
      />

      {loading ? (
        <TableSkeleton rows={6} />
      ) : error || !data ? (
        <ErrorPanel message={error || 'No analytics data returned.'} onRetry={load} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <StatCard label="Total Page Views" value={data.summary.totalViews.toLocaleString('en-US')} tone="accent" />
            <StatCard label="Average Official Price" value={formatPkr(data.summary.avgOfficialPricePkr)} />
            <StatCard
              label="Average Review Rating"
              value={data.summary.avgReviewRating != null ? `${data.summary.avgReviewRating} / 5` : 'No reviews'}
              meta={`${data.summary.totalReviews} submitted`}
            />
            <StatCard
              label="Newsletter Audience"
              value={data.summary.totalSubscribers.toLocaleString('en-US')}
              meta={`${data.summary.totalArticles} articles`}
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <DataPanel className="p-5">
              <h2 className="mb-4 font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Price Bracket Distribution (PKR)
              </h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.priceBrackets} margin={{ top: 8, right: 8, left: -16, bottom: 8 }}>
                    <CartesianGrid stroke={gridColor} strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} cursor={{ fill: gridColor }} />
                    <Bar dataKey="count" name="Phones" fill="#0f766e" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </DataPanel>

            <DataPanel className="p-5">
              <h2 className="mb-4 font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Views by Brand
              </h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.phonesByBrand.slice(0, 10)} margin={{ top: 8, right: 8, left: -10, bottom: 8 }}>
                    <CartesianGrid stroke={gridColor} strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} cursor={{ fill: gridColor }} />
                    <Bar dataKey="views" name="Views" fill="#0284c7" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </DataPanel>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              { title: '5G vs 4G LTE', items: data.networkBreakdown },
              { title: 'PTA Approval Status', items: data.ptaBreakdown },
              { title: 'Review Ratings', items: data.reviewRatings.map((r) => ({ name: r.rating, value: r.count })) },
            ].map((panel) => (
              <DataPanel key={panel.title} className="p-5">
                <h2 className="mb-3 font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {panel.title}
                </h2>
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={panel.items.filter((i) => i.value > 0)}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={38}
                        outerRadius={64}
                      >
                        {panel.items.map((_, idx) => (
                          <Cell key={idx} fill={PALETTE[idx % PALETTE.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-2 space-y-1 border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
                  {panel.items.map((item, idx) => (
                    <div key={item.name} className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                        <span
                          className="h-2.5 w-2.5 rounded-sm"
                          style={{ backgroundColor: PALETTE[idx % PALETTE.length] }}
                        />
                        <span>{item.name}</span>
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {item.value}
                      </span>
                    </div>
                  ))}
                </div>
              </DataPanel>
            ))}
          </div>

          <DataPanel className="overflow-hidden">
            <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Top Viewed Smartphones
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-2.5 font-medium">Rank</th>
                    <th className="px-3 py-2.5 font-medium">Smartphone</th>
                    <th className="px-3 py-2.5 font-medium">Brand</th>
                    <th className="px-3 py-2.5 text-right font-medium">Price PKR</th>
                    <th className="px-5 py-2.5 text-right font-medium">Total Views</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {data.topViewedPhones.map((p, idx) => (
                    <tr key={p.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-5 py-3 font-mono tabular-nums text-slate-500">{idx + 1}</td>
                      <td className="px-3 py-3 font-semibold text-slate-900 dark:text-slate-100">{p.name}</td>
                      <td className="px-3 py-3 text-slate-600 dark:text-slate-300">{p.brandName}</td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {formatPkr(p.pricePkr)}
                      </td>
                      <td className="px-5 py-3 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {p.views.toLocaleString('en-US')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </DataPanel>
        </>
      )}
    </div>
  );
}
