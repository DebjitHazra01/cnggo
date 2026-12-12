import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Lock, MapPin, Shield, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export const PrivacyPolicyPage: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleDeleteAccount = async () => {
    setDeleting(true);
    setErrorMsg(null);
    try {
      const res = await api.deleteAccount();
      setStatusMsg(res.message);
      logout();
      setConfirming(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to delete account right now.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-10 text-slate-900">
      <div className="mx-auto max-w-4xl space-y-6 px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            <Shield className="h-3.5 w-3.5" />
            CNGGo Privacy Policy &amp; Google Play Data Safety
          </div>
          <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Privacy Policy
          </h1>
          <p className="mt-2 text-xs text-slate-500">
            Effective Date: December 2026 · Package ID: <code className="font-mono">com.cnggo.app</code>
          </p>

          <div className="mt-6 space-y-6 text-sm leading-relaxed text-slate-700">
            <section>
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <MapPin className="h-4 w-4 text-emerald-600" />
                1. Location Information
              </h2>
              <p className="mt-1.5">
                CNGGo requests foreground device location (<code className="font-mono text-xs">ACCESS_FINE_LOCATION</code>{' '}
                and <code className="font-mono text-xs">ACCESS_COARSE_LOCATION</code>) only when you tap{' '}
                <strong>Find Near Me</strong> or <strong>Use My GPS</strong> to calculate distances to nearby CNG stations
                and launch navigation directions. Your live GPS coordinates are not sold to advertisers and are not tracked
                in the background when the app is closed.
              </p>
            </section>

            <section>
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <Lock className="h-4 w-4 text-emerald-600" />
                2. Account &amp; Community Information
              </h2>
              <p className="mt-1.5">
                When you create a CNGGo account, we store your name, email address, hashed password, role (Driver or
                Station Operator), optional vehicle type/number, favourite stations, queue reports, station reviews, and
                station chat messages so your saved data syncs across devices.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-slate-900">3. Payments (Razorpay)</h2>
              <p className="mt-1.5">
                Optional Premium plan upgrades (₹10/month) are processed via <strong>Razorpay</strong> UPI/Checkout. CNGGo
                does not collect or store your card numbers, bank credentials, or UPI PIN; we store only the payment
                order reference and subscription status returned after verification.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-slate-900">4. Third-Party Map Services</h2>
              <p className="mt-1.5">
                City geocoding and worldwide CNG station discovery use OpenStreetMap Nominatim/Photon APIs and map tiles,
                while turn-by-turn navigation opens Google Maps when requested by the user.
              </p>
            </section>
          </div>
        </div>

        {/* Account & Data Deletion Section (Required by Google Play Data Safety) */}
        <div
          id="account-deletion"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <Trash2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Account &amp; Personal Data Deletion</h2>
              <p className="mt-1 text-sm text-slate-600">
                You may permanently delete your CNGGo account and all associated profile details, favourites, queue
                reports, reviews, chat messages, and notification history at any time.
              </p>
            </div>
          </div>

          {statusMsg && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>{statusMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
              {errorMsg}
            </div>
          )}

          {user ? (
            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs text-slate-600">
                Signed in as <strong>{user.name}</strong> ({user.email})
              </p>
              {!confirming ? (
                <button
                  type="button"
                  onClick={() => setConfirming(true)}
                  className="mt-3 inline-flex items-center gap-2 rounded-lg border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete My Account Permanently
                </button>
              ) : (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={handleDeleteAccount}
                    className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
                  >
                    {deleting ? 'Deleting...' : 'Confirm Permanent Deletion'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirming(false)}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/dashboard')}
                    className="ml-auto text-xs font-medium text-slate-500 underline"
                  >
                    Back to Dashboard
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
              <p>
                <strong>Self-service deletion:</strong>{' '}
                <Link to="/login" className="font-semibold text-emerald-700 underline">
                  Sign in to your account
                </Link>{' '}
                and return to this page to delete your account immediately.
              </p>
              <p className="mt-2">
                <strong>Email request:</strong> You can also request account removal by emailing{' '}
                <a href="mailto:support@cnggo.demo" className="font-semibold text-emerald-700 underline">
                  support@cnggo.demo
                </a>{' '}
                from your registered email address. Deletion requests are completed within 7 days.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
