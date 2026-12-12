import React from 'react';
import { Link } from 'react-router-dom';
import { Globe, Mail, MapPin, ShieldCheck } from 'lucide-react';

export const Footer: React.FC = () => (
  <footer className="border-t border-slate-200 bg-white text-slate-600">
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid gap-10 lg:grid-cols-12">
        {/* Brand Column */}
        <div className="lg:col-span-4">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <img
              src="/cnggo-logo.jpg"
              alt="CNGGo logo"
              className="h-9 w-9 rounded-lg object-cover"
            />
            <div>
              <span className="font-display text-lg font-extrabold tracking-tight text-slate-900">
                CNG<span className="text-emerald-600">Go</span>
              </span>
              <p className="text-[11px] font-medium text-slate-500">
                Smarter Refuelling. Less Waiting.
              </p>
            </div>
          </Link>

          <p className="mt-4 max-w-sm text-xs leading-relaxed text-slate-600">
            Real-time CNG station discovery, community queue reporting, highway corridor planning,
            and fuel cost analytics for private motorists, commercial fleets, and pump operators.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
              Global Discovery Active
            </span>
            <a
              href="mailto:support@cnggo.demo"
              className="inline-flex items-center gap-1.5 text-slate-600 transition hover:text-slate-900"
            >
              <Mail className="h-3.5 w-3.5 text-slate-400" />
              support@cnggo.demo
            </a>
          </div>
        </div>

        {/* Navigation Columns */}
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-8">
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Discovery
            </h4>
            <ul className="mt-3.5 space-y-2.5 text-xs">
              <li>
                <Link to="/finder" className="transition hover:text-emerald-700">
                  CNG Near Me
                </Link>
              </li>
              <li>
                <Link to="/cities" className="transition hover:text-emerald-700">
                  City Hubs
                </Link>
              </li>
              <li>
                <Link to="/highways" className="transition hover:text-emerald-700">
                  Highway Corridors
                </Link>
              </li>
              <li>
                <Link to="/finder?radius=20000" className="transition hover:text-emerald-700">
                  Global Station Map
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Tools & Insights
            </h4>
            <ul className="mt-3.5 space-y-2.5 text-xs">
              <li>
                <Link to="/calculator" className="transition hover:text-emerald-700">
                  Savings Calculator
                </Link>
              </li>
              <li>
                <Link to="/analytics" className="transition hover:text-emerald-700">
                  Queue Analytics
                </Link>
              </li>
              <li>
                <Link to="/pricing" className="transition hover:text-emerald-700">
                  Freemium Plans
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Portals
            </h4>
            <ul className="mt-3.5 space-y-2.5 text-xs">
              <li>
                <Link to="/dashboard" className="transition hover:text-emerald-700">
                  Driver Dashboard
                </Link>
              </li>
              <li>
                <Link to="/operator" className="transition hover:text-emerald-700">
                  Operator Console
                </Link>
              </li>
              <li>
                <Link to="/admin" className="transition hover:text-emerald-700">
                  Admin Panel
                </Link>
              </li>
              <li>
                <Link to="/login" className="transition hover:text-emerald-700">
                  Sign In
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Platform Info
            </h4>
            <ul className="mt-3.5 space-y-2.5 text-xs text-slate-500">
              <li className="flex items-start gap-1.5">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span>OpenStreetMap & Community Data</span>
              </li>
              <li className="flex items-start gap-1.5">
                <Globe className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span>Worldwide Coverage</span>
              </li>
              <li className="flex items-start gap-1.5">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span>Verified & Crowd-Sourced</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Legal / Attribution Bar */}
      <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-slate-100 pt-6 text-[11px] text-slate-500 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-4">
          <p>© 2026–27 CNGGo. All rights reserved.</p>
          <Link to="/privacy" className="font-medium text-slate-600 underline hover:text-emerald-700">
            Privacy Policy &amp; Account Deletion
          </Link>
        </div>
        <p>
          Station locations combine verified listings &amp; OpenStreetMap data; queue estimates reflect
          community reports and baseline modeling.
        </p>
      </div>
    </div>
  </footer>
);
