import React, { useCallback, useEffect, useState } from 'react';
import { Check, ShieldCheck, Users, X } from 'lucide-react';
import { StatusBadge, VerificationBadge } from '../components/StatusBadges';
import { api } from '../services/api';
import { DriverReport, Station, StationVerification, User } from '../types';

export const AdminDashboardPage: React.FC = () => {
  const [stats, setStats] = useState({
    total_users: 0,
    total_stations: 0,
    active_stations: 0,
    verified_stations: 0,
    pending_verifications: 0,
    total_reports: 0,
  });
  const [verifications, setVerifications] = useState<StationVerification[]>([]);
  const [stations, setStations] = useState<Station[]>([]);
  const [users, setUsers] = useState<
    Array<User & { assigned_stations: Array<{ station_id: number; station_name: string }> }>
  >([]);
  const [reports, setReports] = useState<DriverReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionMsg, setActionMsg] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [dash, stRes, usrRes] = await Promise.all([
        api.getAdminDashboard(),
        api.getAdminStations(),
        api.getAdminUsers(),
      ]);
      setStats(dash.stats);
      setVerifications(dash.verifications);
      setReports(dash.recent_reports);
      setStations(stRes.stations);
      setUsers(usrRes.users);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleVerify = async (stationId: number, decision: 'approved' | 'rejected') => {
    try {
      const res = await api.verifyStation(
        stationId,
        decision,
        `Reviewed by Administrator (${decision})`
      );
      setActionMsg(res.message);
      await loadAll();
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : 'Verification update failed');
    }
  };

  const handleToggleUserActive = async (u: User) => {
    try {
      await api.updateAdminUser(u.id, { is_active: !u.is_active });
      await loadAll();
    } catch {
      // ignore
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <div className="flex items-center gap-1.5 text-emerald-700">
          <ShieldCheck className="h-4 w-4" />
          <span className="text-xs font-semibold uppercase tracking-wider">Administration</span>
        </div>
        <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 sm:text-3xl">
          Administrator Dashboard
        </h1>
      </div>

      {actionMsg && (
        <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          {actionMsg}
        </div>
      )}

      {/* KPI Row */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
        {[
          { label: 'Total Users', val: stats.total_users, color: 'text-slate-900' },
          { label: 'Total Stations', val: stats.total_stations, color: 'text-slate-900' },
          { label: 'Open Stations', val: stats.active_stations, color: 'text-emerald-700' },
          { label: 'Verified Pumps', val: stats.verified_stations, color: 'text-emerald-700' },
          { label: 'Pending Verify', val: stats.pending_verifications, color: 'text-amber-700' },
          { label: 'Driver Reports', val: stats.total_reports, color: 'text-slate-900' },
        ].map((k) => (
          <div key={k.label} className="surface-card rounded-xl p-4">
            <span className="text-xs text-slate-500">{k.label}</span>
            <p className={`mt-1 font-display text-2xl font-bold tabular-nums ${k.color}`}>{k.val}</p>
          </div>
        ))}
      </div>

      {/* Verification Requests & Station Directory */}
      <div className="mb-6 grid gap-6 lg:grid-cols-12">
        <div className="surface-card rounded-2xl p-6 lg:col-span-6">
          <h2 className="mb-4 font-display text-base font-bold text-slate-900">
            Station Verification Requests
          </h2>
          <div className="space-y-3">
            {verifications.map((v) => (
              <div
                key={v.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-slate-900">{v.station_name}</p>
                    <p className="text-slate-500">
                      {v.station_city} · Submitted by {v.submitted_by_name} · Ref: {v.document_ref}
                    </p>
                  </div>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase ${
                      v.status === 'approved'
                        ? 'bg-emerald-100 text-emerald-800'
                        : v.status === 'rejected'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {v.status}
                  </span>
                </div>
                {v.notes && <p className="mt-2 text-slate-600">{v.notes}</p>}

                {v.status === 'pending' && (
                  <div className="mt-3 flex gap-2">
                    <button
                      onClick={() => handleVerify(v.station_id, 'approved')}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <Check className="h-3.5 w-3.5" /> Approve
                    </button>
                    <button
                      onClick={() => handleVerify(v.station_id, 'rejected')}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <X className="h-3.5 w-3.5" /> Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="surface-card rounded-2xl p-6 lg:col-span-6">
          <h2 className="mb-4 font-display text-base font-bold text-slate-900">
            All Station Listings ({stations.length})
          </h2>
          <div className="max-h-96 space-y-3 overflow-y-auto pr-1">
            {stations.map((st) => (
              <div
                key={st.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{st.name}</p>
                  <p className="text-xs text-slate-500">{st.address}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <StatusBadge status={st.operational_status} />
                    <VerificationBadge isVerified={st.is_verified} isDemo={st.is_demo} />
                  </div>
                </div>
                {!st.is_verified && (
                  <button
                    onClick={() => handleVerify(st.id, 'approved')}
                    className="shrink-0 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Mark verified
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* User Management & Report Stream */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="surface-card rounded-2xl p-6 lg:col-span-7">
          <div className="mb-4 flex items-center gap-2">
            <Users className="h-4 w-4 text-emerald-600" />
            <h2 className="font-display text-base font-bold text-slate-900">
              Registered Users & Operators
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="pb-2.5 font-medium">User</th>
                  <th className="pb-2.5 font-medium">Role</th>
                  <th className="pb-2.5 font-medium">Plan</th>
                  <th className="pb-2.5 font-medium">Status</th>
                  <th className="pb-2.5 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3">
                      <p className="font-semibold text-slate-900">{u.name}</p>
                      <p className="text-[11px] text-slate-500">{u.email}</p>
                    </td>
                    <td className="py-3 font-medium uppercase text-slate-700">{u.role}</td>
                    <td className="py-3 font-medium uppercase text-emerald-700">
                      {u.subscription_tier}
                    </td>
                    <td className="py-3">
                      <span
                        className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                          u.is_active
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {u.is_active ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      {u.role !== 'admin' && (
                        <button
                          onClick={() => handleToggleUserActive(u)}
                          className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                        >
                          {u.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="surface-card rounded-2xl p-6 lg:col-span-5">
          <h2 className="mb-4 font-display text-base font-bold text-slate-900">
            Recent Report Stream
          </h2>
          <div className="max-h-80 space-y-2.5 overflow-y-auto pr-1">
            {reports.map((r) => (
              <div
                key={r.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">{r.station_name}</span>
                  <StatusBadge status={r.reported_status} />
                </div>
                <p className="mt-1 text-slate-500 tabular-nums">
                  {r.reporter_name} ({r.report_source}) · Queue {r.queue_length} ·{' '}
                  {r.estimated_wait_minutes}m
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
