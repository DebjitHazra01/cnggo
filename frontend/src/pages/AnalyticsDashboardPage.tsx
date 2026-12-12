import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Cpu, Lock } from 'lucide-react';
import { DemoNoticeBanner, FutureIotBadge } from '../components/StatusBadges';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { AnalyticsOverview } from '../types';

const PIE_COLORS = ['#059669', '#d97706', '#0284c7', '#e11d48'];

export const AnalyticsDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [data, setData] = useState<AnalyticsOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getAnalyticsOverview()
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const hasPremium =
    user?.subscription_tier === 'premium' || user?.role === 'admin' || user?.role === 'operator';

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-slate-600">
        Unable to load analytics data. Ensure the backend API is running.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-5 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-700">
              <BarChart3 className="h-4 w-4" /> Fuel Station Analytics
            </span>
            <span className="rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
              DEMO ANALYTICS
            </span>
            <FutureIotBadge />
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            Queue, Wait-Time & Availability Trends
          </h1>
        </div>

        {!hasPremium && (
          <Link
            to="/pricing"
            className="self-start rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Activate Premium Demo
          </Link>
        )}
      </div>

      <div className="mb-6">
        <DemoNoticeBanner title="Demo Analytics & Sensor Status" message={data.data_disclaimer} />
      </div>

      {/* KPI Strip */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="surface-card rounded-xl p-4">
          <span className="text-xs text-slate-500">Total Stations</span>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {data.summary.total_stations}
          </p>
        </div>
        <div className="surface-card rounded-xl p-4">
          <span className="text-xs text-slate-500">Verified Pumps</span>
          <p className="mt-1 font-display text-2xl font-bold text-emerald-700 tabular-nums">
            {data.summary.verified_stations}
          </p>
        </div>
        <div className="surface-card rounded-xl p-4">
          <span className="text-xs text-slate-500">Currently Open</span>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {data.summary.open_stations}
          </p>
        </div>
        <div className="surface-card rounded-xl p-4">
          <span className="text-xs text-slate-500">Avg Est. Wait</span>
          <p className="mt-1 font-display text-2xl font-bold text-amber-700 tabular-nums">
            ~{data.summary.avg_estimated_wait}m
          </p>
        </div>
        <div className="surface-card rounded-xl p-4">
          <span className="text-xs text-slate-500">Logged Reports</span>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {data.summary.total_reports}
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="surface-card rounded-2xl p-6">
          <div className="mb-4">
            <h2 className="font-display text-base font-bold text-slate-900">
              Hourly Queue Length Trends
            </h2>
            <p className="text-xs text-slate-500">Sample average vehicles waiting by hour (DEMO)</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.hourly_trends}>
                <defs>
                  <linearGradient id="queueFillLight" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="hour" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#e2e8f0',
                    borderRadius: 10,
                    fontSize: 12,
                    color: '#0f172a',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="avg_queue"
                  name="Avg Queue (vehicles)"
                  stroke="#059669"
                  strokeWidth={2}
                  fill="url(#queueFillLight)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-card rounded-2xl p-6">
          <div className="mb-4">
            <h2 className="font-display text-base font-bold text-slate-900">
              Waiting Time & Report Activity
            </h2>
            <p className="text-xs text-slate-500">
              Predicted wait minutes vs report volume (DEMO)
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.hourly_trends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="hour" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#e2e8f0',
                    borderRadius: 10,
                    fontSize: 12,
                    color: '#0f172a',
                  }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="avg_wait_minutes"
                  name="Avg Wait (min)"
                  stroke="#0284c7"
                  strokeWidth={2}
                  dot={{ r: 3.5 }}
                />
                <Line
                  type="monotone"
                  dataKey="activity_reports"
                  name="Report Activity"
                  stroke="#d97706"
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-card rounded-2xl p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Station Comparison (Wait vs Queue)
              </h2>
              <p className="text-xs text-slate-500">Cross-station benchmark (DEMO)</p>
            </div>
            {!hasPremium && (
              <span className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                <Lock className="h-3 w-3" /> Premium Preview
              </span>
            )}
          </div>
          <div className={`h-72 w-full ${!hasPremium ? 'opacity-65' : ''}`}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.station_comparison.slice(0, 6)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="name"
                  stroke="#64748b"
                  fontSize={10}
                  interval={0}
                  angle={-12}
                  textAnchor="end"
                  height={55}
                />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#e2e8f0',
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                />
                <Legend />
                <Bar dataKey="avg_wait_minutes" name="Avg Wait (min)" fill="#0284c7" radius={[4, 4, 0, 0]} />
                <Bar dataKey="avg_queue" name="Avg Queue" fill="#059669" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-card rounded-2xl p-6">
          <div className="mb-4">
            <h2 className="font-display text-base font-bold text-slate-900">
              Station Status Breakdown
            </h2>
            <p className="text-xs text-slate-500">
              Current operational distribution across registered stations
            </p>
          </div>
          <div className="grid items-center gap-4 sm:grid-cols-2">
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.status_breakdown}
                    dataKey="count"
                    nameKey="status"
                    innerRadius={45}
                    outerRadius={80}
                    paddingAngle={4}
                  >
                    {data.status_breakdown.map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#e2e8f0',
                      borderRadius: 10,
                      fontSize: 12,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2">
              {data.status_breakdown.map((s, idx) => (
                <div
                  key={s.status}
                  className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                >
                  <span className="flex items-center gap-2 text-slate-700">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                    />
                    {s.status}
                  </span>
                  <span className="font-bold text-slate-900 tabular-nums">{s.count}</span>
                </div>
              ))}
              <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-600">
                <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                  <Cpu className="h-3.5 w-3.5 text-slate-500" /> Sensor Telemetry
                </div>
                <p className="mt-1">
                  Live gas dispensing pressure & flow metrics are disabled until station IoT
                  hardware is installed.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
