import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, CreditCard, QrCode, ShieldCheck, X } from 'lucide-react';
import { DemoNoticeBanner } from '../components/StatusBadges';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
    };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const existing = document.querySelector(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export const PricingPage: React.FC = () => {
  const { user, refreshProfile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');
  const [errMsg, setErrMsg] = useState('');
  const [gatewayConfigured, setGatewayConfigured] = useState<boolean | null>(null);
  const [isTestMode, setIsTestMode] = useState(false);
  const [statusNotice, setStatusNotice] = useState(
    'CNGGo Premium is priced at ₹10/month via Razorpay.'
  );

  // UPI QR Modal State
  const [showQrModal, setShowQrModal] = useState(false);
  const [utrRef, setUtrRef] = useState('');
  const [confirmingQr, setConfirmingQr] = useState(false);

  useEffect(() => {
    if (!user) return;
    api
      .getSubscriptionStatus()
      .then((res) => {
        setGatewayConfigured(res.payment_gateway_configured);
        setIsTestMode(Boolean(res.is_test_mode));
        setStatusNotice(res.pricing_notice);
      })
      .catch(() => {});
  }, [user]);

  const handleRazorpaySubscribe = async () => {
    setLoading(true);
    setMsg('');
    setErrMsg('');
    try {
      const order = await api.createSubscriptionOrder();

      if (order.mode !== 'razorpay' || !order.key_id) {
        throw new Error(
          'Razorpay keys are not active on the backend yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to backend/.env and restart the backend.'
        );
      }

      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        throw new Error('Unable to load Razorpay Checkout script. Check your internet connection.');
      }

      const rzp = new window.Razorpay({
        key: order.key_id,
        amount: order.amount, // 1000 paise = ₹10
        currency: order.currency,
        name: 'CNGGo',
        description: 'CNGGo Premium Analytics — ₹10/month',
        image: '/cnggo-logo.jpg',
        order_id: order.order_id,
        prefill: order.prefill,
        theme: { color: '#059669' },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verified = await api.verifySubscriptionPayment(response);
            setMsg(verified.message);
            await refreshProfile();
          } catch (err) {
            setErrMsg(
              err instanceof Error ? err.message : 'Payment verification failed on server'
            );
          } finally {
            setLoading(false);
          }
        },
        modal: {
          ondismiss: () => {
            setLoading(false);
            setErrMsg('Payment window closed before completion.');
          },
        },
      });
      rzp.open();
      return;
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Subscription checkout failed');
      setLoading(false);
    }
  };

  const handleConfirmQrPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setConfirmingQr(true);
    setErrMsg('');
    setMsg('');
    try {
      const res = await api.confirmUpiQrPayment(utrRef.trim());
      setMsg(res.message);
      setShowQrModal(false);
      setUtrRef('');
      await refreshProfile();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Failed to confirm UPI payment');
    } finally {
      setConfirmingQr(false);
    }
  };

  const handleDowngrade = async () => {
    setLoading(true);
    setMsg('');
    setErrMsg('');
    try {
      await api.downgradeSubscription();
      setMsg('Switched back to Free Plan.');
      await refreshProfile();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Downgrade failed');
    } finally {
      setLoading(false);
    }
  };

  const isPremium = user?.subscription_tier === 'premium';

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
          Membership Plans
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-slate-900 sm:text-4xl">
          Simple pricing for drivers and commercial fleets
        </h1>
        <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600">
          Essential CNG station search, GPS discovery, and navigation remain free. Upgrade to
          Premium for just <strong>₹10/month</strong> via Razorpay UPI QR or Checkout.
        </p>
      </div>

      <div className="mt-6 space-y-3">
        <DemoNoticeBanner
          title={
            gatewayConfigured
              ? isTestMode
                ? 'Razorpay Test Mode Active + Direct UPI QR Available (₹10/month)'
                : 'Razorpay Live Payment Gateway Connected (₹10/month)'
              : 'Razorpay UPI QR Ready (₹10/month)'
          }
          message={statusNotice}
        />
        {isTestMode && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-900">
            <strong>Payment Options:</strong> Use <strong>Scan &amp; Pay via UPI QR (₹10)</strong>{' '}
            to scan the BHIM/UPI QR code directly with GPay, PhonePe, or Paytm—or use{' '}
            <strong>Pay via Razorpay Popup</strong> with test UPI ID{' '}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono font-bold text-blue-800">
              success@razorpay
            </code>
            .
          </div>
        )}
      </div>

      {msg && (
        <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-center text-xs font-medium text-emerald-800">
          {msg}
        </div>
      )}
      {errMsg && (
        <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-center text-xs font-medium text-rose-700">
          {errMsg}
        </div>
      )}

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="surface-card flex flex-col justify-between rounded-2xl p-8">
          <div>
            <span className="rounded-md border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
              FREE PLAN
            </span>
            <h2 className="mt-4 font-display text-3xl font-extrabold text-slate-900 tabular-nums">
              ₹0 <span className="text-sm font-medium text-slate-500">/ forever</span>
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Built for private CNG motorists and commercial drivers.
            </p>

            <ul className="mt-6 space-y-3 text-sm text-slate-700">
              {[
                'Basic CNG station search & worldwide map',
                'OpenStreetMap & GPS discovery',
                'Verified station locations & status badges',
                'Turn-by-turn navigation',
                'Submit and view driver reports',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-8">
            {user ? (
              isPremium ? (
                <button
                  onClick={handleDowngrade}
                  disabled={loading}
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Switch to Free Plan
                </button>
              ) : (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 py-2.5 text-center text-xs font-semibold text-emerald-800">
                  Current Active Plan
                </div>
              )
            ) : (
              <Link
                to="/register"
                className="block w-full rounded-lg border border-slate-300 bg-white py-2.5 text-center text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                Register for free
              </Link>
            )}
          </div>
        </div>

        <div className="surface-card flex flex-col justify-between rounded-2xl border-emerald-600/40 p-8">
          <div>
            <div className="flex items-center justify-between">
              <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                PREMIUM PLAN
              </span>
              <span className="rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                Powered by Razorpay
              </span>
            </div>
            <h2 className="mt-4 font-display text-3xl font-extrabold text-slate-900 tabular-nums">
              ₹10 <span className="text-sm font-medium text-slate-500">/ month</span>
            </h2>
            <p className="mt-1 text-xs text-emerald-700">
              Affordable micro-subscription · Cancel anytime
            </p>

            <ul className="mt-6 space-y-3 text-sm text-slate-700">
              {[
                'All Free Plan features included',
                'Advanced queue & congestion analytics',
                'Estimated waiting time predictions & confidence',
                'Historical station trends & peak-hour charts',
                'Side-by-side station comparisons',
                'Operational insights for fleet planning',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2.5">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-8 space-y-2.5">
            {user ? (
              isPremium ? (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 py-2.5 text-center text-xs font-semibold text-emerald-800">
                  Premium Active (₹10/month)
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setErrMsg('');
                      setShowQrModal(true);
                    }}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
                  >
                    <QrCode className="h-4 w-4" />
                    Scan &amp; Pay ₹10/month (UPI QR)
                  </button>

                  <button
                    type="button"
                    onClick={handleRazorpaySubscribe}
                    disabled={loading}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white py-2.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-50 disabled:opacity-60"
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    {loading ? 'Opening Razorpay...' : 'Or pay via Razorpay Checkout Popup'}
                  </button>
                </>
              )
            ) : (
              <Link
                to="/login"
                className="block w-full rounded-lg bg-slate-900 py-2.5 text-center text-sm font-semibold text-white hover:bg-slate-800"
              >
                Sign in to subscribe (₹10/month)
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Razorpay UPI QR Payment Modal */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <button
              type="button"
              onClick={() => setShowQrModal(false)}
              className="absolute right-4 top-4 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Close modal"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                CNGGo Premium · ₹10 / month
              </span>
              <h3 className="mt-2 font-display text-lg font-bold text-slate-900">
                Scan &amp; Pay with Any UPI App
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Pay ₹10.00 to <strong>DEBJIT HAZRA</strong> using GPay, PhonePe, Paytm, or BHIM
              </p>

              <div className="mx-auto mt-4 flex max-w-[230px] justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-2 shadow-2xs">
                <img
                  src="/razorpay-upi-qr.jpg"
                  alt="Razorpay UPI QR Code — DEBJIT HAZRA"
                  className="h-auto w-full rounded-lg object-contain"
                />
              </div>
            </div>

            <form onSubmit={handleConfirmQrPayment} className="mt-5 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Enter 12-Digit UPI Transaction / UTR Reference
                </label>
                <input
                  type="text"
                  required
                  minLength={8}
                  maxLength={40}
                  value={utrRef}
                  onChange={(e) => setUtrRef(e.target.value)}
                  placeholder="e.g. 434712894510"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-emerald-600"
                />
              </div>

              <button
                type="submit"
                disabled={confirmingQr}
                className="w-full rounded-lg bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {confirmingQr ? 'Activating...' : 'Confirm ₹10 Payment & Activate'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
