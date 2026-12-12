import React, { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, Radio, Save, ShieldCheck, Wrench } from 'lucide-react';
import { DemoNoticeBanner, StatusBadge, VerificationBadge } from '../components/StatusBadges';
import { api } from '../services/api';
import { DriverReport, Station } from '../types';

export const OperatorDashboardPage: React.FC = () => {
  const [stations, setStations] = useState<Station[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [reports, setReports] = useState<DriverReport[]>([]);
  const [analytics, setAnalytics] = useState<
    Array<{ hour_bucket: string; avg_queue_length: number; avg_wait_minutes: number; station_id: number }>
  >([]);
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [errMsg, setErrMsg] = useState('');

  const [form, setForm] = useState({
    operational_status: 'open',
    opening_hours: '',
    queue_length: 0,
    estimated_wait_minutes: 0,
    active_dispensers: 4,
    cng_price_per_kg: 103.0,
  });

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getOperatorDashboard();
      setStations(res.stations);
      setReports(res.recent_reports);
      setAnalytics(res.analytics_summary);
      setNotice(res.analytics_notice);
      if (res.stations.length > 0) {
        const first = res.stations[0];
        setSelectedId((prev) => prev ?? first.id);
        setForm({
          operational_status: first.operational_status,
          opening_hours: first.opening_hours,
          queue_length: first.queue_length ?? 0,
          estimated_wait_minutes: first.estimated_wait_minutes ?? 0,
          active_dispensers: first.active_dispensers,
          cng_price_per_kg: first.cng_price_per_kg ?? 103.0,
        });
      }
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Unable to load operator console');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const selectedStation = stations.find((s) => s.id === selectedId) || null;

  const handleSelectStation = (st: Station) => {
    setSelectedId(st.id);
    setForm({
      operational_status: st.operational_status,
      opening_hours: st.opening_hours,
      queue_length: st.queue_length ?? 0,
      estimated_wait_minutes: st.estimated_wait_minutes ?? 0,
      active_dispensers: st.active_dispensers,
      cng_price_per_kg: st.cng_price_per_kg ?? 103.0,
    });
    setMsg('');
    setErrMsg('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStation) return;
    setSaving(true);
    setMsg('');
    setErrMsg('');
    try {
      await api.updateOperatorStation(selectedStation.id, {
        ...form,
        estimated_wait_minutes:
          form.operational_status === 'closed' || form.operational_status === 'maintenance'
            ? null
            : form.estimated_wait_minutes,
      });
      setMsg('Operator-confirmed station status updated.');
      await loadDashboard();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  const handleValidateReport = async (reportId: number, status: 'validated' | 'flagged') => {
    try {
      await api.validateReport(reportId, status);
      await loadDashboard();
    } catch {
      // ignore
    }
  };

  const stationAnalytics = analytics.filter((a) => a.station_id === selectedStation?.id);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-5">
        <div className="flex items-center gap-1.5 text-emerald-700">
          <Wrench className="h-4 w-4" />
          <span className="text-xs font-semibold uppercase tracking-wider">Operator Console</span>
        </div>
        <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 sm:text-3xl">
          Station Operations & Queue Management
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          Operators can manage only stations assigned to their account. Updates made here are tagged
          Operator Update.
        </p>
      </div>

      {notice && (
        <div className="mb-6">
          <DemoNoticeBanner title="Operator Analytics Notice" message={notice} />
        </div>
      )}

      {stations.length === 0 ? (
        <div className="surface-card rounded-2xl p-8 text-center text-sm text-slate-600">
          No stations are currently assigned to your operator account. Contact an administrator to
          link a CNG station.
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="surface-card rounded-2xl p-5">
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Assigned Stations ({stations.length})
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {stations.map((st) => (
                  <button
                    key={st.id}
                    onClick={() => handleSelectStation(st)}
                    className={`rounded-xl border p-4 text-left transition ${
                      st.id === selectedStation?.id
                        ? 'border-emerald-600 bg-emerald-50/40 ring-1 ring-emerald-600/20'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <p className="text-sm font-bold text-slate-900">{st.name}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{st.city}</p>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      <StatusBadge status={st.operational_status} />
                      <VerificationBadge isVerified={st.is_verified} isDemo={st.is_demo} />
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {selectedStation && (
              <div className="surface-card rounded-2xl p-6">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      {selectedStation.name}
                    </h2>
                    <p className="text-xs text-slate-500">{selectedStation.address}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                    <Radio className="h-3.5 w-3.5" /> Operator Control
                  </span>
                </div>

                {msg && (
                  <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                    {msg}
                  </div>
                )}
                {errMsg && (
                  <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                    {errMsg}
                  </div>
                )}

                <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Operational Status
                    </label>
                    <select
                      value={form.operational_status}
                      onChange={(e) => setForm({ ...form, operational_status: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    >
                      <option value="open">Open & Operational</option>
                      <option value="low_pressure">Low Pressure</option>
                      <option value="maintenance">Maintenance</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Opening Hours
                    </label>
                    <input
                      type="text"
                      value={form.opening_hours}
                      onChange={(e) => setForm({ ...form, opening_hours: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Current Queue (Vehicles)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={form.queue_length}
                      onChange={(e) => setForm({ ...form, queue_length: Number(e.target.value) })}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Confirmed Est. Wait (Minutes)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={240}
                      value={form.estimated_wait_minutes}
                      onChange={(e) =>
                        setForm({ ...form, estimated_wait_minutes: Number(e.target.value) })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Active Dispensers (Max {selectedStation.dispenser_count})
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={selectedStation.dispenser_count}
                      value={form.active_dispensers}
                      onChange={(e) =>
                        setForm({ ...form, active_dispensers: Number(e.target.value) })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      CNG Rate (₹/kg)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min={1}
                      value={form.cng_price_per_kg}
                      onChange={(e) =>
                        setForm({ ...form, cng_price_per_kg: Number(e.target.value) })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    />
                  </div>

                  <div className="sm:col-span-2 flex items-end">
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
                    >
                      <Save className="h-4 w-4" />
                      {saving ? 'Updating...' : 'Publish update'}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>

          <div className="space-y-6 lg:col-span-5">
            <div className="surface-card rounded-2xl p-5">
              <h2 className="mb-1 font-display text-base font-bold text-slate-900">
                Hourly Station Activity (DEMO)
              </h2>
              <p className="mb-4 text-xs text-slate-500">
                Historical baseline for {selectedStation?.name}
              </p>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stationAnalytics}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="hour_bucket" stroke="#64748b" fontSize={11} />
                    <YAxis stroke="#64748b" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        borderColor: '#e2e8f0',
                        borderRadius: 10,
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="avg_wait_minutes" name="Avg Wait (min)" fill="#0284c7" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="avg_queue_length" name="Avg Queue" fill="#059669" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="surface-card rounded-2xl p-5">
              <h2 className="mb-3 font-display text-base font-bold text-slate-900">
                Driver Reports
              </h2>
              <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
                {reports.length === 0 ? (
                  <p className="text-xs text-slate-500">No driver reports for your stations yet.</p>
                ) : (
                  reports.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900">{r.station_name}</span>
                        <StatusBadge status={r.reported_status} />
                      </div>
                      <p className="mt-1 text-slate-600 tabular-nums">
                        {r.reporter_name} · Queue {r.queue_length} · {r.estimated_wait_minutes}m
                      </p>
                      {r.comment && <p className="mt-1 text-slate-500">"{r.comment}"</p>}
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-[11px] font-medium uppercase text-slate-500">
                          {r.validation_status}
                        </span>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleValidateReport(r.id, 'validated')}
                            className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700"
                          >
                            <CheckCircle2 className="h-3 w-3" /> Confirm
                          </button>
                          <button
                            onClick={() => handleValidateReport(r.id, 'flagged')}
                            className="inline-flex items-center gap-1 rounded border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-semibold text-rose-700"
                          >
                            <ShieldCheck className="h-3 w-3" /> Flag
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
