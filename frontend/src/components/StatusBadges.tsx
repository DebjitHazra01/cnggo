import React from 'react';
import { AlertCircle, BadgeCheck, Clock, Cpu, Database, Radio, ShieldAlert, Users } from 'lucide-react';
import { FreshnessInfo, OperationalStatus } from '../types';

export const StatusBadge: React.FC<{ status: OperationalStatus }> = ({ status }) => {
  const styles: Record<OperationalStatus, { bg: string; text: string; label: string; dot: string }> = {
    open: {
      bg: 'bg-emerald-50 border-emerald-200',
      text: 'text-emerald-700',
      label: 'Open',
      dot: 'bg-emerald-600',
    },
    low_pressure: {
      bg: 'bg-amber-50 border-amber-200',
      text: 'text-amber-700',
      label: 'Low Pressure',
      dot: 'bg-amber-500',
    },
    maintenance: {
      bg: 'bg-sky-50 border-sky-200',
      text: 'text-sky-700',
      label: 'Maintenance',
      dot: 'bg-sky-600',
    },
    closed: {
      bg: 'bg-rose-50 border-rose-200',
      text: 'text-rose-700',
      label: 'Closed',
      dot: 'bg-rose-600',
    },
    unknown: {
      bg: 'bg-slate-100 border-slate-200',
      text: 'text-slate-700',
      label: 'Unknown',
      dot: 'bg-slate-500',
    },
  };

  const s = styles[status] || styles.unknown;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium ${s.bg} ${s.text}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
};

export const VerificationBadge: React.FC<{ isVerified: boolean; isDemo?: boolean }> = ({
  isVerified,
  isDemo,
}) => {
  return (
    <div className="inline-flex flex-wrap items-center gap-1.5">
      {isVerified ? (
        <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700">
          <BadgeCheck className="h-3.5 w-3.5 text-emerald-600" />
          Verified
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
          <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
          Pending Verification
        </span>
      )}
      {isDemo && (
        <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
          Sample
        </span>
      )}
    </div>
  );
};

export const DataSourceBadge: React.FC<{
  source: 'operator_confirmed' | 'crowd_sourced' | 'osm_directory' | 'demo_seed';
}> = ({ source }) => {
  if (source === 'operator_confirmed') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
        <Radio className="h-3 w-3" />
        Operator Update
      </span>
    );
  }
  if (source === 'crowd_sourced') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-700">
        <Users className="h-3 w-3" />
        Driver Report
      </span>
    );
  }
  if (source === 'osm_directory') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
        <Database className="h-3 w-3" />
        OpenStreetMap
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
      <Database className="h-3 w-3" />
      Baseline Est.
    </span>
  );
};

export const FreshnessBadge: React.FC<{ freshness: FreshnessInfo }> = ({ freshness }) => {
  const color =
    freshness.status === 'fresh'
      ? 'text-emerald-700 border-emerald-200 bg-emerald-50'
      : freshness.status === 'aging'
      ? 'text-amber-700 border-amber-200 bg-amber-50'
      : 'text-rose-700 border-rose-200 bg-rose-50';

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${color}`}
    >
      <Clock className="h-3 w-3" />
      {freshness.label}
    </span>
  );
};

export const DemoNoticeBanner: React.FC<{ title?: string; message: string }> = ({
  title = 'Data Source Notice',
  message,
}) => (
  <div className="flex items-start gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 shadow-2xs">
    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
    <div>
      <p className="text-xs font-semibold text-slate-900">{title}</p>
      <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{message}</p>
    </div>
  </div>
);

export const FutureIotBadge: React.FC = () => (
  <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
    <Cpu className="h-3 w-3 text-slate-500" />
    IoT Telemetry Interface Ready (Not Deployed)
  </span>
);
