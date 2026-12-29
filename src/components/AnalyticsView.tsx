import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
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
import { ArrowUpDown, Star, TrendingUp } from 'lucide-react';
import type { AnalyticsPayload, User } from '../types';
import { formatCompactCurrency, formatCurrency } from '../lib/format';
import { AuthPanel, type LoginPortal } from './AuthModal';

interface AnalyticsViewProps {
  user: User | null;
  analytics: AnalyticsPayload | null;
  loading: boolean;
  onAuthenticated: (user: User, portal: LoginPortal) => Promise<void> | void;
}

const DONUT_COLORS = ['#1B4332', '#B89352', '#3B6E5C', '#6B5A45', '#8DA399', '#4A4E4C', '#C4AE84', '#2C3D36'];

function Sparkline({ data }: { data: number[] }) {
  const max = Math.max(...data, 1);
  const points = data
    .map((val, idx) => {
      const x = (idx / Math.max(1, data.length - 1)) * 72;
      const y = 20 - (val / max) * 16;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg width="76" height="24" viewBox="0 0 76 24" aria-hidden="true">
      <polyline
        fill="none"
        stroke="#1B4332"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
        className="dark:stroke-[#D1B379]"
      />
    </svg>
  );
}

export function AnalyticsView({ user, analytics, loading, onAuthenticated }: AnalyticsViewProps) {
  const [range, setRange] = useState<'daily' | 'weekly' | 'monthly'>('monthly');
  const [sortCol, setSortCol] = useState<'totalRevenue' | 'totalOrders' | 'rating'>('totalRevenue');
  const [sortAsc, setSortAsc] = useState(false);

  const sortedRestaurants = useMemo(() => {
    if (!analytics) return [];
    const list = [...analytics.restaurantAnalytics];
    list.sort((a, b) => (sortAsc ? a[sortCol] - b[sortCol] : b[sortCol] - a[sortCol]));
    return list;
  }, [analytics, sortCol, sortAsc]);

  if (!user) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <AuthPanel
          key="staff-analytics"
          initialPortal="staff"
          standalone
          onAuthenticated={onAuthenticated}
        />
      </div>
    );
  }

  if (user.role === 'CUSTOMER') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <h1 className="font-display text-4xl font-semibold text-[#141615] dark:text-[#F2F1EC]">
          Admin Access Required
        </h1>
        <p className="mt-3 text-sm text-[#141615]/65 dark:text-[#F2F1EC]/65">
          You are currently signed in as {user.email} (Customer). Analytics dashboards are restricted to Staff and Admin roles.
        </p>
      </div>
    );
  }

  if (loading || !analytics) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse bg-[#141615]/8 dark:bg-white/8" />
          ))}
        </div>
        <div className="h-80 animate-pulse bg-[#141615]/8 dark:bg-white/8" />
      </div>
    );
  }

  const seriesData = analytics.timeSeries[range];

  function toggleSort(col: 'totalRevenue' | 'totalOrders' | 'rating') {
    if (sortCol === col) {
      setSortAsc((v) => !v);
    } else {
      setSortCol(col);
      setSortAsc(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-12">
      <div className="flex flex-col gap-3 border-b border-[#141615]/10 dark:border-white/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#141615] dark:text-[#F2F1EC]">
            Performance Overview
          </h1>
          <p className="mt-1.5 text-sm text-[#141615]/60 dark:text-[#F2F1EC]/60">
            Live aggregates computed directly from Cloud SQL PostgreSQL orders, line-item snapshots, and diner reviews.
          </p>
        </div>
      </div>

      {/* KPI Stat Strip */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: 'Total Revenue',
            value: formatCurrency(analytics.kpis.totalRevenue),
            trend: `+${analytics.kpis.revenueTrendPct}% vs prior period`,
          },
          {
            label: 'Active Orders',
            value: String(analytics.kpis.activeOrders),
            trend: `+${analytics.kpis.activeTrendPct}% live pace`,
          },
          {
            label: 'Average Order Value',
            value: formatCurrency(analytics.kpis.avgOrderValue),
            trend: `+${analytics.kpis.aovTrendPct}% ticket size`,
          },
          {
            label: 'Guest Satisfaction',
            value: `${analytics.kpis.avgSatisfaction.toFixed(2)} / 5`,
            trend: `+${analytics.kpis.satisfactionTrendPct}% rating lift`,
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-sm border border-[#141615]/10 dark:border-white/10 bg-white dark:bg-[#151816] p-6"
          >
            <p className="text-xs font-medium text-[#141615]/58 dark:text-[#F2F1EC]/58">
              {kpi.label}
            </p>
            <p className="mt-2 font-display text-3xl font-semibold tabular-nums text-[#141615] dark:text-[#F2F1EC]">
              {kpi.value}
            </p>
            <p className="mt-2 inline-flex items-center gap-1 text-xs text-[#1B4332] dark:text-[#D1B379] tabular-nums">
              <TrendingUp className="h-3 w-3" aria-hidden="true" />
              {kpi.trend}
            </p>
          </div>
        ))}
      </div>

      {/* Revenue Area Chart */}
      <section className="rounded-sm border border-[#141615]/10 dark:border-white/10 bg-white dark:bg-[#151816] p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#141615] dark:text-[#F2F1EC]">
              Revenue &amp; Order Volume
            </h2>
            <p className="mt-0.5 text-xs text-[#141615]/55 dark:text-[#F2F1EC]/55">
              Completed and active non-cancelled orders
            </p>
          </div>

          <div className="inline-flex rounded-sm border border-[#141615]/12 dark:border-white/12 p-1">
            {(['daily', 'weekly', 'monthly'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setRange(mode)}
                className={`rounded-sm px-3 py-1.5 text-xs font-medium capitalize cursor-pointer ${
                  range === mode
                    ? 'bg-[#141615] text-white dark:bg-[#F2F1EC] dark:text-[#0D0F0E]'
                    : 'text-[#141615]/65 dark:text-[#F2F1EC]/65'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={seriesData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="auraRevenueGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#1B4332" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#1B4332" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.16)" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#7A7D7B' }} axisLine={false} tickLine={false} />
              <YAxis
                tickFormatter={(v) => formatCompactCurrency(Number(v))}
                tick={{ fontSize: 12, fill: '#7A7D7B' }}
                axisLine={false}
                tickLine={false}
                width={58}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#141615',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: '2px',
                  color: '#F6F6F3',
                  fontSize: '12px',
                }}
                formatter={(val: unknown, name: unknown) =>
                  name === 'revenue' ? [formatCurrency(Number(val)), 'Revenue'] : [String(val), 'Orders']
                }
              />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#1B4332"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#auraRevenueGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Cuisine Donut + Peak Hours Bar Chart */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <section className="rounded-sm border border-[#141615]/10 dark:border-white/10 bg-white dark:bg-[#151816] p-6 sm:p-8">
          <h2 className="font-display text-2xl font-semibold text-[#141615] dark:text-[#F2F1EC]">
            Cuisine Share
          </h2>
          <p className="mt-0.5 text-xs text-[#141615]/55 dark:text-[#F2F1EC]/55">
            Gross sales breakdown from normalized dish categories
          </p>

          <div className="mt-6 grid grid-cols-1 items-center gap-6 sm:grid-cols-2">
            <div className="h-[230px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics.cuisinePopularity}
                    dataKey="grossSales"
                    nameKey="cuisineName"
                    innerRadius={58}
                    outerRadius={88}
                    paddingAngle={2}
                  >
                    {analytics.cuisinePopularity.map((entry, idx) => (
                      <Cell key={entry.cuisineId} fill={DONUT_COLORS[idx % DONUT_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: unknown) => formatCurrency(Number(val))}
                    contentStyle={{
                      backgroundColor: '#141615',
                      border: 'none',
                      borderRadius: '2px',
                      color: '#F6F6F3',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-2.5 text-xs">
              {analytics.cuisinePopularity.map((row, idx) => (
                <div key={row.cuisineId} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-[1px]"
                      style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                    />
                    <span className="truncate text-[#141615] dark:text-[#F2F1EC]">
                      {row.cuisineName}
                    </span>
                  </div>
                  <span className="font-mono tabular-nums text-[#141615]/65 dark:text-[#F2F1EC]/65 shrink-0">
                    {row.sharePercent}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="rounded-sm border border-[#141615]/10 dark:border-white/10 bg-white dark:bg-[#151816] p-6 sm:p-8">
          <h2 className="font-display text-2xl font-semibold text-[#141615] dark:text-[#F2F1EC]">
            Peak Ordering Hours
          </h2>
          <p className="mt-0.5 text-xs text-[#141615]/55 dark:text-[#F2F1EC]/55">
            Distribution of order volume across service hours
          </p>

          <div className="mt-6 h-[230px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.hourlyVolume} margin={{ top: 10, right: 6, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.14)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#7A7D7B' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#7A7D7B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(27, 67, 50, 0.08)' }}
                  contentStyle={{
                    backgroundColor: '#141615',
                    border: 'none',
                    borderRadius: '2px',
                    color: '#F6F6F3',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="totalOrders" fill="#B89352" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Top-Performing Restaurants Table */}
      <section className="space-y-4">
        <h2 className="font-display text-3xl font-semibold text-[#141615] dark:text-[#F2F1EC]">
          Restaurant Performance
        </h2>

        <div className="overflow-x-auto border-t border-b border-[#141615]/10 dark:border-white/10">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#141615]/10 dark:border-white/10 text-xs font-medium text-[#141615]/55 dark:text-[#F2F1EC]/55">
                <th className="py-3 pr-4">Kitchen</th>
                <th className="py-3 pr-4">Cuisines</th>
                <th className="py-3 pr-4 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('totalOrders')}
                    className="inline-flex items-center gap-1 cursor-pointer"
                  >
                    Orders
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="py-3 pr-4 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('totalRevenue')}
                    className="inline-flex items-center gap-1 cursor-pointer"
                  >
                    Revenue
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="py-3 pr-4 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('rating')}
                    className="inline-flex items-center gap-1 cursor-pointer"
                  >
                    Rating
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="py-3 text-right">Trend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#141615]/8 dark:divide-white/8">
              {sortedRestaurants.map((r) => (
                <tr key={r.restaurantId} className="hover:bg-[#141615]/[0.02] dark:hover:bg-white/[0.02]">
                  <td className="py-4 pr-4">
                    <p className="font-semibold text-[#141615] dark:text-[#F2F1EC]">
                      {r.restaurantName}
                    </p>
                    <p className="text-xs text-[#141615]/55 dark:text-[#F2F1EC]/55">{r.location}</p>
                  </td>
                  <td className="py-4 pr-4 text-xs text-[#141615]/68 dark:text-[#F2F1EC]/68">
                    {r.popularCuisines.slice(0, 3).join(' · ')}
                  </td>
                  <td className="py-4 pr-4 text-right font-mono text-xs tabular-nums text-[#141615] dark:text-[#F2F1EC]">
                    {r.totalOrders}
                  </td>
                  <td className="py-4 pr-4 text-right font-mono text-xs font-semibold tabular-nums text-[#141615] dark:text-[#F2F1EC]">
                    {formatCurrency(r.totalRevenue)}
                  </td>
                  <td className="py-4 pr-4 text-right text-xs tabular-nums text-[#141615] dark:text-[#F2F1EC]">
                    <span className="inline-flex items-center gap-1">
                      <Star className="h-3 w-3 fill-[#B89352] text-[#B89352]" aria-hidden="true" />
                      {r.rating.toFixed(2)}
                    </span>
                  </td>
                  <td className="py-4 text-right">
                    <div className="inline-flex justify-end">
                      <Sparkline data={r.sparkline} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Top Dishes */}
      <section className="space-y-4">
        <h2 className="font-display text-3xl font-semibold text-[#141615] dark:text-[#F2F1EC]">
          Top-Performing Dishes
        </h2>
        <div className="grid grid-cols-1 gap-x-10 md:grid-cols-2 border-t border-[#141615]/10 dark:border-white/10">
          {analytics.topDishes.slice(0, 8).map((dish, idx) => (
            <div
              key={dish.menuItemId}
              className="flex items-center justify-between gap-4 border-b border-[#141615]/8 dark:border-white/8 py-4"
            >
              <div className="flex items-baseline gap-4 min-w-0">
                <span className="font-mono text-xs text-[#141615]/45 dark:text-[#F2F1EC]/45 tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#141615] dark:text-[#F2F1EC]">
                    {dish.name}
                  </p>
                  <p className="text-xs text-[#141615]/55 dark:text-[#F2F1EC]/55">
                    {dish.restaurantName} · {dish.cuisineName}
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0 tabular-nums">
                <p className="font-mono text-xs font-semibold text-[#141615] dark:text-[#F2F1EC]">
                  {formatCurrency(dish.revenue)}
                </p>
                <p className="text-[11px] text-[#141615]/55 dark:text-[#F2F1EC]/55">
                  {dish.unitsSold} sold
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
