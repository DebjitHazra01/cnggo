import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { KeyRound, LogIn, Mail, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

const DEMO_ACCOUNTS = [
  { label: 'Debjit Hazra — Driver (Free)', email: 'driver@smartcng.demo', pass: 'Driver@123' },
  { label: 'Debjit Hazra — Driver (Premium Demo)', email: 'premium@smartcng.demo', pass: 'Premium@123' },
  { label: 'Debjit Hazra — Station Operator', email: 'operator@smartcng.demo', pass: 'Operator@123' },
  { label: 'Debjit Hazra — Administrator', email: 'admin@smartcng.demo', pass: 'Admin@123' },
];

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      if (from) {
        navigate(from, { replace: true });
      } else if (user.role === 'admin') {
        navigate('/admin', { replace: true });
      } else if (user.role === 'operator') {
        navigate('/operator', { replace: true });
      } else {
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[82vh] max-w-4xl items-center px-4 py-12 sm:px-6">
      <div className="grid w-full gap-6 md:grid-cols-12">
        <div className="surface-card rounded-2xl p-8 md:col-span-7">
          <div className="flex items-center gap-2 text-emerald-700">
            <LogIn className="h-4 w-4" />
            <span className="text-xs font-semibold uppercase tracking-wider">Sign In</span>
          </div>
          <h1 className="mt-2 font-display text-2xl font-bold text-slate-900">
            Sign in to CNGGo
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Access your Driver, Station Operator, or Administrator dashboard.
          </p>

          {error && (
            <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Email address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="driver@smartcng.demo"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-medium text-slate-700">Password</label>
                <Link to="/forgot-password" className="text-xs font-medium text-emerald-700 hover:underline">
                  Forgot password?
                </Link>
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-slate-900 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-600">
            Don’t have an account?{' '}
            <Link to="/register" className="font-semibold text-emerald-700 hover:underline">
              Create one
            </Link>
          </p>
        </div>

        <div className="surface-card flex flex-col justify-between rounded-2xl bg-slate-50/70 p-6 md:col-span-5">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">Demo Accounts</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Select a pre-seeded role to fill credentials and evaluate role permissions.
            </p>

            <div className="mt-4 space-y-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword(acc.pass);
                  }}
                  className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-left transition hover:border-emerald-500"
                >
                  <div>
                    <p className="text-xs font-semibold text-slate-900">{acc.label}</p>
                    <p className="text-[11px] text-slate-500">{acc.email}</p>
                  </div>
                  <span className="text-[11px] font-semibold text-emerald-700">Fill</span>
                </button>
              ))}
            </div>
          </div>

          <p className="mt-6 text-[11px] text-slate-500">
            JWT bearer authentication with hashed passwords and role-based access control.
          </p>
        </div>
      </div>
    </div>
  );
};

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'driver' as 'driver' | 'operator',
    phone: '',
    vehicle_number: '',
    vehicle_type: 'Ola / Uber Commercial Cab',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await register(form);
      navigate(user.role === 'operator' ? '/operator' : '/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:px-6">
      <div className="surface-card rounded-2xl p-8">
        <div className="flex items-center gap-2 text-emerald-700">
          <UserPlus className="h-4 w-4" />
          <span className="text-xs font-semibold uppercase tracking-wider">Create Account</span>
        </div>
        <h1 className="mt-2 font-display text-2xl font-bold text-slate-900">
          Join CNGGo
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Register as a CNG driver or station operator.
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-slate-100 p-1">
            {(['driver', 'operator'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setForm({ ...form, role: r })}
                className={`rounded-md py-2 text-xs font-semibold transition ${
                  form.role === r
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {r === 'driver' ? 'CNG Driver' : 'Station Operator'}
              </button>
            ))}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Full Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Debjit Hazra"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Email</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="name@example.com"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Phone</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+91 98XXXXXXXX"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600"
              />
            </div>
          </div>

          {form.role === 'driver' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Vehicle Number (Optional)
                </label>
                <input
                  type="text"
                  value={form.vehicle_number}
                  onChange={(e) => setForm({ ...form, vehicle_number: e.target.value })}
                  placeholder="WB-02-XX-0000"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Vehicle Type</label>
                <select
                  value={form.vehicle_type}
                  onChange={(e) => setForm({ ...form, vehicle_type: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600"
                >
                  <option>Ola / Uber Commercial Cab</option>
                  <option>Private CNG Car</option>
                  <option>CNG Auto Rickshaw</option>
                  <option>Commercial Fleet Van</option>
                </select>
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Password (min 6 characters)
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-slate-900 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
          >
            {loading ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-600">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-emerald-700 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [result, setResult] = useState<{ message: string; ref?: string } | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.forgotPassword(email);
      setResult({ message: res.message, ref: res.demo_reset_reference });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="surface-card rounded-2xl p-8">
        <div className="flex items-center gap-2 text-emerald-700">
          <KeyRound className="h-4 w-4" />
          <span className="text-xs font-semibold uppercase tracking-wider">Password Reset</span>
        </div>
        <h1 className="mt-2 font-display text-2xl font-bold text-slate-900">Reset password</h1>
        <p className="mt-1 text-xs text-slate-600">
          Enter your registered email to generate a demonstration reset reference.
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            {error}
          </div>
        )}
        {result && (
          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
            <p>{result.message}</p>
            {result.ref && <p className="mt-1 font-mono font-bold">Ref: {result.ref}</p>}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="relative">
            <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="driver@smartcng.demo"
              className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-emerald-600"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            {loading ? 'Sending...' : 'Send reset request'}
          </button>
        </form>

        <Link to="/login" className="mt-5 block text-center text-xs text-slate-600 hover:text-slate-900">
          ← Back to sign in
        </Link>
      </div>
    </div>
  );
};
