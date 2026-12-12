import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Cpu,
  Gauge,
  IndianRupee,
  MapPin,
  MessageCircle,
  MessageSquarePlus,
  Navigation,
  Phone,
  Radio,
  Send,
  Share2,
  Star,
  Store,
  ThumbsUp,
  Users,
  X,
} from 'lucide-react';
import { StationMap } from '../components/StationMap';
import {
  DataSourceBadge,
  FreshnessBadge,
  FutureIotBadge,
  StatusBadge,
  VerificationBadge,
} from '../components/StatusBadges';
import { useAuth } from '../context/AuthContext';
import { addRecentlyViewedStation, api } from '../services/api';
import {
  DriverReport,
  NearbyAlternative,
  Station,
  StationChatMessage,
  StationReview,
} from '../types';

type StationDetailData = Station & {
  reports: DriverReport[];
  operator_confirmed_reports: DriverReport[];
  driver_reported_updates: DriverReport[];
  reviews: StationReview[];
  review_count: number;
  average_rating: number | null;
  chat_messages: StationChatMessage[];
  nearby_alternatives: NearbyAlternative[];
  queue_prediction: {
    estimated_wait_minutes: number | null;
    queue_length: number | null;
    is_prediction: boolean;
    confidence: string;
    basis: string;
  };
};

function formatRelativeTime(iso: string): string {
  const diffMins = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const hrs = Math.floor(diffMins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export const StationDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [station, setStation] = useState<StationDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionBanner, setActionBanner] = useState('');

  // Report modal/form
  const [showReportForm, setShowReportForm] = useState(false);
  const [reportForm, setReportForm] = useState({
    reported_status: 'open',
    queue_length: 4,
    estimated_wait_minutes: 10,
    service_disruption: false,
    disruption_note: '',
    comment: '',
  });
  const [submitting, setSubmitting] = useState(false);

  // Reviews form
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [postingReview, setPostingReview] = useState(false);

  // Station Chat
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [sendingChat, setSendingChat] = useState(false);

  // Accordions ("More about this station")
  const [openSection, setOpenSection] = useState<string>('alternatives');

  const loadStation = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await api.getStationById(Number(id), 22.6599, 88.3475);
      setStation(res.station);
      addRecentlyViewedStation(res.station);
      setReportForm((prev) => ({
        ...prev,
        reported_status:
          res.station.operational_status === 'unknown' ? 'open' : res.station.operational_status,
        queue_length: res.station.queue_length ?? 4,
        estimated_wait_minutes: res.station.estimated_wait_minutes ?? 10,
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load station details');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadStation();
  }, [loadStation]);

  const handleQuickAvailability = async (choice: 'available' | 'out_of_stock') => {
    if (!station) return;
    if (!user) {
      setActionBanner('Please sign in first to submit a quick availability report.');
      return;
    }
    try {
      await api.quickAvailability(station.id, choice);
      setActionBanner(
        choice === 'available'
          ? 'Thanks! Reported that CNG is currently available.'
          : 'Thanks! Reported that CNG is currently out of stock.'
      );
      await loadStation();
    } catch (err) {
      setActionBanner(err instanceof Error ? err.message : 'Could not submit update');
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!station) return;
    setSubmitting(true);
    try {
      await api.createReport({ station_id: station.id, ...reportForm });
      setActionBanner('Detailed station report recorded and wait estimates updated.');
      setShowReportForm(false);
      await loadStation();
    } catch (err) {
      setActionBanner(err instanceof Error ? err.message : 'Failed to submit report');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpvote = async (reportId: number) => {
    if (!user) {
      setActionBanner('Sign in to mark reports as helpful.');
      return;
    }
    try {
      await api.upvoteReport(reportId);
      await loadStation();
    } catch {
      // ignore
    }
  };

  const handleToggleFav = async () => {
    if (!user || !station) {
      setActionBanner('Sign in to enable station alerts & favourites.');
      return;
    }
    try {
      await api.toggleFavourite(station.id, !station.is_favourite);
      await loadStation();
    } catch {
      // ignore
    }
  };

  const handleShare = async () => {
    if (!station) return;
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: station.name, text: station.address, url });
      } else {
        await navigator.clipboard.writeText(url);
        setActionBanner('Station link copied to clipboard.');
      }
    } catch {
      // ignore cancelled share
    }
  };

  const handleNavigate = async () => {
    if (!station) return;
    try {
      await api.trackNavigation(station.id);
      setStation((prev) =>
        prev ? { ...prev, navigation_count: (prev.navigation_count || 0) + 1 } : prev
      );
    } catch {
      // continue to maps even if tracking fails
    }
    window.open(
      `https://www.google.com/maps/dir/?api=1&destination=${station.latitude},${station.longitude}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!station || !user) return;
    setPostingReview(true);
    try {
      await api.createReview(station.id, reviewRating, reviewComment);
      setReviewComment('');
      setActionBanner('Your review has been added.');
      await loadStation();
    } catch (err) {
      setActionBanner(err instanceof Error ? err.message : 'Failed to post review');
    } finally {
      setPostingReview(false);
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!station || !user || !chatInput.trim()) return;
    setSendingChat(true);
    try {
      await api.postChatMessage(station.id, chatInput.trim());
      setChatInput('');
      await loadStation();
    } catch (err) {
      setActionBanner(err instanceof Error ? err.message : 'Failed to send chat message');
    } finally {
      setSendingChat(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
      </div>
    );
  }

  if (error || !station) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-rose-700">{error || 'Station not found'}</p>
        <Link to="/finder" className="mt-4 inline-block text-sm font-medium text-emerald-700 hover:underline">
          ← Back to station finder
        </Link>
      </div>
    );
  }

  const isAvailable = station.operational_status === 'open';
  const isLowPressure = station.operational_status === 'low_pressure';
  const statusBannerStyle = isAvailable
    ? 'bg-emerald-600 text-white'
    : isLowPressure
    ? 'bg-amber-600 text-white'
    : 'bg-rose-600 text-white';
  const statusBannerText = isAvailable
    ? 'CNG Available'
    : isLowPressure
    ? 'CNG Available (Low Pressure)'
    : station.operational_status === 'maintenance'
    ? 'Under Maintenance'
    : 'Out of Stock / Closed';

  return (
    <div className="mx-auto max-w-7xl px-4 py-7 pb-24 sm:px-6 lg:px-8">
      <Link
        to="/finder"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Station Finder
      </Link>

      {actionBanner && (
        <div className="mb-4 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          <span>{actionBanner}</span>
          <button onClick={() => setActionBanner('')} className="text-emerald-700 hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Top Meta & Action Header */}
      <div className="surface-card mb-5 rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {station.distance_km !== null && station.distance_km !== undefined && (
              <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-700 tabular-nums">
                <Navigation className="h-3 w-3 text-emerald-600" /> {station.distance_km} km
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-medium text-emerald-800">
              <Clock className="h-3 w-3" /> {station.opening_hours}
            </span>
            <VerificationBadge isVerified={station.is_verified} isDemo={station.is_demo} />
            <DataSourceBadge source={station.data_source} />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Share2 className="h-3.5 w-3.5" /> Share
            </button>
            <button
              type="button"
              onClick={handleToggleFav}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                station.is_favourite
                  ? 'border-amber-300 bg-amber-50 text-amber-800'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Bell className="h-3.5 w-3.5" />
              {station.is_favourite ? 'Alerts On' : 'Alerts'}
            </button>
          </div>
        </div>

        <h1 className="mt-3 font-display text-2xl font-bold text-slate-900 sm:text-3xl">
          {station.name}
        </h1>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
          <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
          {station.address}, {station.city}, {station.state}
        </p>

        {/* Rating & Drivers Navigated Pills */}
        <div className="mt-3 flex flex-wrap items-center gap-2.5 text-xs">
          <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 font-semibold text-amber-900 tabular-nums">
            <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
            {station.average_rating ?? 'New'}
            <span className="font-normal text-amber-700">
              ({station.review_count} {station.review_count === 1 ? 'review' : 'reviews'})
            </span>
          </span>
          <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-medium text-emerald-800 tabular-nums">
            <Navigation className="h-3 w-3" /> {station.navigation_count ?? 0} drivers navigated
          </span>
          <FreshnessBadge freshness={station.freshness} />
        </div>

        {/* Central Availability Pill + 3-Tile Spec Strip (Station Type / Reported Pressure / Price/kg) */}
        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex flex-col items-center text-center">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-5 py-1.5 text-sm font-bold shadow-2xs ${statusBannerStyle}`}
            >
              {isAvailable ? <Check className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
              {statusBannerText}
            </span>
            <p className="mt-1.5 text-[11px] text-slate-500">
              Based on {station.data_source.replace('_', ' ')} · {station.freshness.label}
            </p>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-center">
              <div className="flex items-center justify-center gap-1 text-[11px] font-medium text-slate-500">
                <Store className="h-3.5 w-3.5 text-slate-400" /> Station Type
              </div>
              <p className="mt-1 font-display text-base font-bold text-slate-900">
                {station.station_type || 'Online'}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-center">
              <div className="flex items-center justify-center gap-1 text-[11px] font-medium text-slate-500">
                <Gauge className="h-3.5 w-3.5 text-slate-400" /> Reported Pressure
              </div>
              <p className="mt-1 font-display text-base font-bold text-slate-900">
                {station.reported_pressure || 'Normal'}
              </p>
              <p className="text-[10px] text-slate-400">Community reported (no live sensor)</p>
            </div>

            <div className="relative rounded-xl border border-slate-200 bg-white p-3.5 text-center">
              <div className="flex items-center justify-center gap-1 text-[11px] font-medium text-slate-500">
                <IndianRupee className="h-3.5 w-3.5 text-slate-400" /> Price / kg
              </div>
              <p className="mt-1 font-display text-base font-bold text-emerald-700 tabular-nums">
                {station.cng_price_per_kg !== null && station.cng_price_per_kg !== undefined
                  ? `₹${station.cng_price_per_kg.toFixed(2)}`
                  : 'N/A'}
              </p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span>
              Queue: <strong className="text-slate-900">{station.queue_prediction.queue_length ?? 0} vehicles</strong> ·
              Est. Wait:{' '}
              <strong className="text-emerald-700">
                {station.queue_prediction.estimated_wait_minutes !== null
                  ? `~${station.queue_prediction.estimated_wait_minutes} min`
                  : 'Unavailable'}
              </strong>{' '}
              ({station.active_dispensers}/{station.dispenser_count} bays)
            </span>
            <button
              type="button"
              onClick={() => setShowReportForm((p) => !p)}
              className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" /> Submit detailed queue update
            </button>
          </div>
        </div>

        {/* Recent Reports Visual Timeline (Check/Cross Dots) */}
        <div className="mt-5 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
              <Clock className="h-3.5 w-3.5 text-slate-500" /> Recent Reports Timeline
            </h2>
            <span className="text-[11px] text-slate-400">Latest community & operator checks</span>
          </div>

          {station.reports.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500">No recent reports logged yet.</p>
          ) : (
            <div className="mt-3 flex flex-wrap items-center gap-4">
              {station.reports.slice(0, 8).map((rep) => {
                const ok = rep.reported_status === 'open';
                return (
                  <button
                    key={rep.id}
                    type="button"
                    onClick={() => handleUpvote(rep.id)}
                    title={`${rep.reporter_name}: ${rep.reported_status} (${rep.queue_length} veh)`}
                    className="flex flex-col items-center gap-1 text-center group"
                  >
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-full text-white transition group-hover:scale-105 ${
                        ok
                          ? 'bg-emerald-600'
                          : rep.reported_status === 'low_pressure'
                          ? 'bg-amber-500'
                          : 'bg-rose-600'
                      }`}
                    >
                      {ok ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                    </span>
                    <span className="text-[10px] font-medium text-slate-500">
                      {formatRelativeTime(rep.created_at)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* One-Tap Community Availability Poll + Call Pump */}
        <div className="mt-5 rounded-xl border border-sky-200 bg-sky-50/50 p-4">
          <div className="text-center">
            <p className="font-display text-sm font-bold text-slate-900">
              Quick Status Check
            </p>
            <p className="text-xs text-slate-600">Report current CNG availability in one tap</p>
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => handleQuickAvailability('available')}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700"
            >
              <Check className="h-4 w-4" /> CNG Is Available
            </button>
            <button
              type="button"
              onClick={() => handleQuickAvailability('out_of_stock')}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-rose-700"
            >
              <X className="h-4 w-4" /> Out of Stock / Closed
            </button>
          </div>

          {station.phone && (
            <div className="mt-3 flex justify-center">
              <a
                href={`tel:${station.phone.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-2 rounded-lg border border-emerald-700/20 bg-emerald-700 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                <Phone className="h-3.5 w-3.5" /> Call Helpline ({station.phone})
              </a>
            </div>
          )}
        </div>
      </div>

      {/* Inline Detailed Queue Report Form */}
      {showReportForm && (
        <div className="surface-card mb-6 rounded-2xl p-6">
          <h2 className="font-display text-base font-bold text-slate-900">
            Submit Detailed Queue & Status Report
          </h2>
          {!user ? (
            <p className="mt-2 text-sm text-slate-600">
              Please{' '}
              <Link to="/login" className="font-semibold text-emerald-700 underline">
                sign in
              </Link>{' '}
              to submit driver reports.
            </p>
          ) : (
            <form onSubmit={handleSubmitReport} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Station Status
                </label>
                <select
                  value={reportForm.reported_status}
                  onChange={(e) => setReportForm({ ...reportForm, reported_status: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="open">Open & Operational</option>
                  <option value="low_pressure">Low Gas Pressure</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Queue Length (Vehicles)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={reportForm.queue_length}
                  onChange={(e) =>
                    setReportForm({ ...reportForm, queue_length: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Est. Waiting Time (Mins)
                </label>
                <input
                  type="number"
                  min={0}
                  max={240}
                  value={reportForm.estimated_wait_minutes}
                  onChange={(e) =>
                    setReportForm({
                      ...reportForm,
                      estimated_wait_minutes: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div className="flex items-end">
                <label className="flex w-full cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={reportForm.service_disruption}
                    onChange={(e) =>
                      setReportForm({ ...reportForm, service_disruption: e.target.checked })
                    }
                    className="accent-amber-600"
                  />
                  Service disruption
                </label>
              </div>
              {reportForm.service_disruption && (
                <div className="sm:col-span-2 lg:col-span-4">
                  <input
                    type="text"
                    value={reportForm.disruption_note}
                    onChange={(e) =>
                      setReportForm({ ...reportForm, disruption_note: e.target.value })
                    }
                    placeholder="Describe disruption (e.g., bay 2 maintenance, compressor check)..."
                    className="w-full rounded-lg border border-amber-300 bg-amber-50/40 px-3.5 py-2 text-sm text-slate-900"
                  />
                </div>
              )}
              <div className="sm:col-span-2 lg:col-span-3">
                <input
                  type="text"
                  value={reportForm.comment}
                  onChange={(e) => setReportForm({ ...reportForm, comment: e.target.value })}
                  placeholder="Optional note for other drivers..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-slate-900 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                {submitting ? 'Submitting...' : 'Submit report'}
              </button>
            </form>
          )}
        </div>
      )}

      {/* Station Live Chat Panel (when toggled) */}
      {chatOpen && (
        <div className="surface-card mb-6 rounded-2xl p-6">
          <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
                <MessageCircle className="h-4 w-4 text-emerald-600" />
                Live Station Chat — {station.name}
              </h2>
              <p className="text-xs text-slate-500">
                Quick driver-to-driver updates on lane speed and compressor availability
              </p>
            </div>
            <button
              onClick={() => setChatOpen(false)}
              className="text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              Close
            </button>
          </div>

          <div className="max-h-60 space-y-2.5 overflow-y-auto pr-1">
            {station.chat_messages.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-500">
                No messages yet. Say hello to drivers nearby!
              </p>
            ) : (
              station.chat_messages.map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900">
                      {m.sender_name}{' '}
                      <span className="font-normal uppercase text-emerald-700">({m.sender_role})</span>
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {formatRelativeTime(m.created_at)}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-700">{m.message}</p>
                </div>
              ))
            )}
          </div>

          {user ? (
            <form onSubmit={handleSendChat} className="mt-4 flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Share a quick update (e.g., 4 cabs in line, fast moving)..."
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
              />
              <button
                type="submit"
                disabled={sendingChat}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Send className="h-3.5 w-3.5" /> Send
              </button>
            </form>
          ) : (
            <p className="mt-3 text-xs text-slate-500">
              <Link to="/login" className="font-semibold text-emerald-700 underline">
                Sign in
              </Link>{' '}
              to join the station chat.
            </p>
          )}
        </div>
      )}

      {/* Map + Driver Reports Feed */}
      <div className="mb-6 grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <StationMap
            stations={[station]}
            userLocation={{ lat: station.latitude, lng: station.longitude }}
            selectedStationId={station.id}
            heightClass="h-[340px]"
          />

          <div className="surface-card rounded-xl p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-900">Hardware Telemetry</span>
              <FutureIotBadge />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Cascade pressure and dispenser flow telemetry are not yet connected to live hardware.
              Only operator-confirmed and driver-reported updates are shown.
            </p>
          </div>
        </div>

        <div className="surface-card rounded-2xl p-6 lg:col-span-7">
          <div className="mb-4">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Driver Reports & Operator Updates
            </h2>
            <p className="text-xs text-slate-500">
              Operator confirmations are highlighted separately. Driver reports expire after 90 minutes.
            </p>
          </div>

          <div className="max-h-[380px] space-y-3 overflow-y-auto pr-1">
            {station.reports.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No reports logged yet for this station.
              </p>
            ) : (
              station.reports.map((rep) => (
                <div
                  key={rep.id}
                  className={`rounded-xl border p-4 ${
                    rep.is_expired
                      ? 'border-slate-200 bg-slate-50 opacity-65'
                      : rep.report_source === 'operator'
                      ? 'border-emerald-200 bg-emerald-50/40'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-slate-900">
                        {rep.reporter_name}
                      </span>
                      {rep.report_source === 'operator' ? (
                        <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-800">
                          <Radio className="h-3 w-3" /> Operator
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded bg-sky-100 px-2 py-0.5 text-[11px] font-medium text-sky-800">
                          <Users className="h-3 w-3" /> Driver
                        </span>
                      )}
                      <StatusBadge status={rep.reported_status} />
                      {rep.is_expired && (
                        <span className="inline-flex items-center gap-1 rounded bg-slate-200 px-2 py-0.5 text-[11px] text-slate-600">
                          <Clock className="h-3 w-3" /> Expired
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleUpvote(rep.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-600 hover:border-slate-300"
                    >
                      <ThumbsUp className="h-3 w-3" /> Helpful ({rep.upvotes})
                    </button>
                  </div>

                  <p className="mt-2 text-xs text-slate-600 tabular-nums">
                    Queue: <strong className="text-slate-900">{rep.queue_length} vehicles</strong> ·
                    Est. Wait:{' '}
                    <strong className="text-emerald-700">{rep.estimated_wait_minutes} min</strong>
                  </p>
                  {rep.service_disruption && rep.disruption_note && (
                    <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-amber-700">
                      <AlertTriangle className="h-3.5 w-3.5" /> {rep.disruption_note}
                    </p>
                  )}
                  {rep.comment && <p className="mt-1.5 text-xs text-slate-600">"{rep.comment}"</p>}
                  <p className="mt-2 text-[11px] text-slate-400">
                    {new Date(rep.created_at).toLocaleString()}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Community Reviews & Feedback */}
      <div className="surface-card mb-6 rounded-2xl p-6">
        <div className="mb-4 flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Driver Reviews & Feedback
            </h2>
            <p className="text-xs text-slate-500">
              {station.average_rating
                ? `${station.average_rating} ★ average based on ${station.review_count} community review(s)`
                : 'Be the first driver to review this pump'}
            </p>
          </div>
          <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600">
            CNGGo Community Reviews
          </span>
        </div>

        <div className="space-y-4">
          {station.reviews.map((rv) => (
            <div key={rv.id} className="border-b border-slate-100 pb-4 last:border-b-0 last:pb-0">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-slate-900">{rv.reviewer_name}</span>
                  <span className="ml-2 text-[11px] text-slate-400">
                    {formatRelativeTime(rv.created_at)}
                  </span>
                </div>
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={`h-3.5 w-3.5 ${
                        n <= rv.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'
                      }`}
                    />
                  ))}
                </div>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">"{rv.comment}"</p>
            </div>
          ))}
        </div>

        {/* Add Review Form */}
        {user ? (
          <form
            onSubmit={handleReviewSubmit}
            className="mt-5 flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center"
          >
            <div className="flex items-center gap-1">
              <span className="mr-1 text-xs font-medium text-slate-600">Rating:</span>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setReviewRating(n)}
                  className="p-0.5"
                  aria-label={`Rate ${n} stars`}
                >
                  <Star
                    className={`h-4 w-4 ${
                      n <= reviewRating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
            </div>
            <input
              type="text"
              required
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Write a review about staff, queue discipline, or facilities..."
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-emerald-600"
            />
            <button
              type="submit"
              disabled={postingReview}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              {postingReview ? 'Posting...' : 'Post review'}
            </button>
          </form>
        ) : (
          <p className="mt-4 text-xs text-slate-500">
            <Link to="/login" className="font-semibold text-emerald-700 underline">
              Sign in
            </Link>{' '}
            to leave a star rating and review.
          </p>
        )}
      </div>

      {/* More About This Station (Accordions + Nearby Alternative Stations) */}
      <div className="surface-card rounded-2xl p-6">
        <h2 className="mb-4 font-display text-lg font-bold text-slate-900">
          More about this station
        </h2>

        <div className="divide-y divide-slate-200 border-t border-slate-200">
          {/* 1. About Station */}
          <div>
            <button
              type="button"
              onClick={() => setOpenSection(openSection === 'about' ? '' : 'about')}
              className="flex w-full items-center justify-between py-3.5 text-left text-sm font-semibold text-slate-900"
            >
              <span>About {station.name}</span>
              {openSection === 'about' ? (
                <ChevronUp className="h-4 w-4 text-slate-400" />
              ) : (
                <ChevronDown className="h-4 w-4 text-slate-400" />
              )}
            </button>
            {openSection === 'about' && (
              <div className="pb-4 text-xs leading-relaxed text-slate-600">
                <p>
                  {station.name} is a {station.station_type || 'Online'} CNG retail outlet located in{' '}
                  {station.city}, {station.state} with {station.dispenser_count} total dispensing
                  bays ({station.active_dispensers} currently active). Operating hours:{' '}
                  {station.opening_hours}.
                </p>
              </div>
            )}
          </div>

          {/* 2. Location & Directions */}
          <div>
            <button
              type="button"
              onClick={() => setOpenSection(openSection === 'location' ? '' : 'location')}
              className="flex w-full items-center justify-between py-3.5 text-left text-sm font-semibold text-slate-900"
            >
              <span>Location & Directions</span>
              {openSection === 'location' ? (
                <ChevronUp className="h-4 w-4 text-slate-400" />
              ) : (
                <ChevronDown className="h-4 w-4 text-slate-400" />
              )}
            </button>
            {openSection === 'location' && (
              <div className="pb-4 text-xs text-slate-600">
                <p>{station.address}</p>
                <p className="mt-1 tabular-nums text-slate-500">
                  Coordinates: {station.latitude.toFixed(5)}, {station.longitude.toFixed(5)}
                </p>
              </div>
            )}
          </div>

          {/* 3. Facilities & Services */}
          <div>
            <button
              type="button"
              onClick={() => setOpenSection(openSection === 'facilities' ? '' : 'facilities')}
              className="flex w-full items-center justify-between py-3.5 text-left text-sm font-semibold text-slate-900"
            >
              <span>Facilities & Services</span>
              {openSection === 'facilities' ? (
                <ChevronUp className="h-4 w-4 text-slate-400" />
              ) : (
                <ChevronDown className="h-4 w-4 text-slate-400" />
              )}
            </button>
            {openSection === 'facilities' && (
              <div className="flex flex-wrap gap-2 pb-4">
                {(station.facilities && station.facilities.length > 0
                  ? station.facilities
                  : ['UPI Payment', '24/7 Security']
                ).map((fac) => (
                  <span
                    key={fac}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                  >
                    {fac}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* 4. Nearby Alternative Stations */}
          <div>
            <button
              type="button"
              onClick={() => setOpenSection(openSection === 'alternatives' ? '' : 'alternatives')}
              className="flex w-full items-center justify-between py-3.5 text-left text-sm font-semibold text-slate-900"
            >
              <span>Nearby Alternative Stations</span>
              {openSection === 'alternatives' ? (
                <ChevronUp className="h-4 w-4 text-slate-400" />
              ) : (
                <ChevronDown className="h-4 w-4 text-slate-400" />
              )}
            </button>
            {openSection === 'alternatives' && (
              <div className="space-y-2.5 pb-4">
                <p className="text-xs text-slate-500">
                  If dispenser lines are heavy, consider these closest verified pumps nearby:
                </p>
                {station.nearby_alternatives.map((alt) => (
                  <Link
                    key={alt.id}
                    to={`/stations/${alt.id}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 transition hover:border-emerald-400"
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        {alt.name} (~{alt.distance_km} km)
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {alt.address}
                        {alt.cng_price_per_kg ? ` · ₹${alt.cng_price_per_kg.toFixed(2)}/kg` : ''}
                      </p>
                    </div>
                    <StatusBadge status={alt.operational_status} />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Sticky Action Bar: Station Chat + Navigate */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto grid max-w-4xl grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setChatOpen((p) => !p)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-50"
          >
            <MessageCircle className="h-4 w-4 text-emerald-600" />
            {chatOpen ? 'Hide Station Chat' : `Station Chat (${station.chat_messages.length})`}
          </button>
          <button
            type="button"
            onClick={handleNavigate}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Navigation className="h-4 w-4" />
            Navigate
          </button>
        </div>
      </div>
    </div>
  );
};
