import { Capacitor } from '@capacitor/core';
import {
  AnalyticsOverview,
  DriverReport,
  NearbyAlternative,
  NotificationItem,
  Station,
  StationChatMessage,
  StationReview,
  StationVerification,
  User,
} from '../types';

const NATIVE_API_BASE =
  import.meta.env.VITE_NATIVE_API_BASE_URL || 'https://cnggo-app.onrender.com/api';
const API_BASE = Capacitor.isNativePlatform()
  ? NATIVE_API_BASE
  : import.meta.env.VITE_API_BASE_URL || '/api';
const TOKEN_KEY = 'smart_cng_token';
const CACHE_STATIONS_KEY = 'smart_cng_cached_stations';
const CACHE_SYNC_KEY = 'smart_cng_last_sync';
const RECENT_STATIONS_KEY = 'smart_cng_recent_stations';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function cacheStationsOffline(stations: Station[]) {
  try {
    localStorage.setItem(CACHE_STATIONS_KEY, JSON.stringify(stations));
    localStorage.setItem(CACHE_SYNC_KEY, new Date().toISOString());
  } catch {
    // ignore storage quota issues
  }
}

export function getOfflineCachedStations(): { stations: Station[]; lastSync: string | null } {
  try {
    const raw = localStorage.getItem(CACHE_STATIONS_KEY);
    const lastSync = localStorage.getItem(CACHE_SYNC_KEY);
    return {
      stations: raw ? (JSON.parse(raw) as Station[]) : [],
      lastSync,
    };
  } catch {
    return { stations: [], lastSync: null };
  }
}

export function addRecentlyViewedStation(station: Station) {
  try {
    const raw = localStorage.getItem(RECENT_STATIONS_KEY);
    const list: Station[] = raw ? JSON.parse(raw) : [];
    const filtered = [station, ...list.filter((s) => s.id !== station.id)].slice(0, 5);
    localStorage.setItem(RECENT_STATIONS_KEY, JSON.stringify(filtered));
  } catch {
    // ignore
  }
}

export function getRecentlyViewedStations(): Station[] {
  try {
    const raw = localStorage.getItem(RECENT_STATIONS_KEY);
    return raw ? (JSON.parse(raw) as Station[]) : [];
  } catch {
    return [];
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  // Auth
  login: (payload: { email: string; password: string }) =>
    request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  register: (payload: {
    name: string;
    email: string;
    password: string;
    role: 'driver' | 'operator';
    phone?: string;
    vehicle_number?: string;
    vehicle_type?: string;
  }) =>
    request<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  forgotPassword: (email: string) =>
    request<{ message: string; demo_mode: boolean; demo_reset_reference?: string }>(
      '/auth/forgot-password',
      {
        method: 'POST',
        body: JSON.stringify({ email }),
      }
    ),

  getProfile: () =>
    request<{ user: User; unread_notifications: number }>('/auth/profile'),

  updateProfile: (payload: Partial<User>) =>
    request<{ user: User }>('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteAccount: () =>
    request<{ message: string }>('/auth/account', {
      method: 'DELETE',
    }),

  // Stations
  getStations: async (params?: {
    search?: string;
    status?: string;
    verified_only?: boolean;
    sort?: string;
    mode?: string;
    keywords?: string;
    lat?: number;
    lng?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.status && params.status !== 'all') qs.set('status', params.status);
    if (params?.verified_only) qs.set('verified_only', 'true');
    if (params?.sort) qs.set('sort', params.sort);
    if (params?.mode) qs.set('mode', params.mode);
    if (params?.keywords) qs.set('keywords', params.keywords);
    if (params?.lat !== undefined) qs.set('lat', String(params.lat));
    if (params?.lng !== undefined) qs.set('lng', String(params.lng));
    const query = qs.toString() ? `?${qs.toString()}` : '';
    const data = await request<{ stations: Station[]; total: number; demo_notice: string }>(
      `/stations${query}`
    );
    cacheStationsOffline(data.stations);
    return data;
  },

  geocodeLocation: (q: string) =>
    request<{
      results: Array<{
        display_name: string;
        city: string;
        state: string;
        country: string;
        lat: number;
        lng: number;
      }>;
    }>(`/stations/geocode?q=${encodeURIComponent(q)}`),

  getNearbyStations: async (params: {
    lat: number;
    lng: number;
    radius_km?: number;
    status?: string;
    search?: string;
    mode?: string;
    discover?: 'auto' | 'true' | 'false';
    brand_terms?: string;
  }) => {
    const qs = new URLSearchParams({
      lat: String(params.lat),
      lng: String(params.lng),
      radius_km: String(params.radius_km ?? 35),
    });
    if (params.status && params.status !== 'all') qs.set('status', params.status);
    if (params.search) qs.set('search', params.search);
    if (params.mode) qs.set('mode', params.mode);
    if (params.discover) qs.set('discover', params.discover);
    if (params.brand_terms) qs.set('brand_terms', params.brand_terms);
    const data = await request<{
      recommended_station: Station | null;
      stations: Station[];
      total: number;
      discovered_count?: number;
    }>(`/stations/nearby?${qs.toString()}`);
    if (data.stations.length > 0) {
      cacheStationsOffline(data.stations);
    }
    return data;
  },

  getStationById: (id: number, lat?: number, lng?: number) => {
    const qs = new URLSearchParams();
    if (lat !== undefined && lng !== undefined) {
      qs.set('lat', String(lat));
      qs.set('lng', String(lng));
    }
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return request<{
      station: Station & {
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
    }>(`/stations/${id}${query}`);
  },

  quickAvailability: (stationId: number, availability: 'available' | 'out_of_stock') =>
    request<{ station: Station; report: DriverReport; message: string }>(
      `/stations/${stationId}/quick-availability`,
      {
        method: 'POST',
        body: JSON.stringify({ availability }),
      }
    ),

  trackNavigation: (stationId: number) =>
    request<{ navigation_count: number }>(`/stations/${stationId}/navigate`, {
      method: 'POST',
    }),

  createReview: (stationId: number, rating: number, comment: string) =>
    request<{ review: StationReview }>(`/stations/${stationId}/reviews`, {
      method: 'POST',
      body: JSON.stringify({ rating, comment }),
    }),

  postChatMessage: (stationId: number, message: string) =>
    request<{ message: StationChatMessage }>(`/stations/${stationId}/chat`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),

  getFavourites: () => request<{ stations: Station[] }>('/stations/favourites'),

  toggleFavourite: (stationId: number, makeFav: boolean) =>
    request<{ message: string }>(`/stations/${stationId}/favourite`, {
      method: makeFav ? 'POST' : 'DELETE',
    }),

  // Reports
  getReports: (stationId?: number) =>
    request<{ reports: DriverReport[]; total: number }>(
      stationId ? `/reports/station/${stationId}` : '/reports'
    ),

  createReport: (payload: {
    station_id: number;
    reported_status: string;
    queue_length: number;
    estimated_wait_minutes: number;
    service_disruption: boolean;
    disruption_note?: string;
    comment?: string;
  }) =>
    request<{ report: DriverReport; station: Station; message: string }>('/reports', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  upvoteReport: (reportId: number) =>
    request<{ report: DriverReport }>(`/reports/${reportId}/upvote`, { method: 'POST' }),

  validateReport: (reportId: number, validation_status: string) =>
    request<{ report: DriverReport }>(`/reports/${reportId}/validate`, {
      method: 'PUT',
      body: JSON.stringify({ validation_status }),
    }),

  // Operator
  getOperatorDashboard: () =>
    request<{
      stations: Station[];
      recent_reports: DriverReport[];
      analytics_summary: Array<{
        hour_bucket: string;
        avg_queue_length: number;
        avg_wait_minutes: number;
        availability_pct: number;
        station_id: number;
      }>;
      analytics_notice: string;
    }>('/operator/dashboard'),

  updateOperatorStation: (
    stationId: number,
    payload: {
      operational_status: string;
      opening_hours: string;
      queue_length: number;
      estimated_wait_minutes: number | null;
      active_dispensers: number;
      cng_price_per_kg?: number | null;
    }
  ) =>
    request<{ station: Station; message: string }>(`/operator/station/${stationId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  requestVerification: (stationId: number, document_ref: string, notes: string) =>
    request<{ verification: StationVerification; message: string }>(
      `/operator/station/${stationId}/request-verification`,
      {
        method: 'POST',
        body: JSON.stringify({ document_ref, notes }),
      }
    ),

  // Admin
  getAdminDashboard: () =>
    request<{
      stats: {
        total_users: number;
        total_stations: number;
        active_stations: number;
        verified_stations: number;
        pending_verifications: number;
        total_reports: number;
      };
      verifications: StationVerification[];
      recent_reports: DriverReport[];
    }>('/admin/dashboard'),

  getAdminUsers: () =>
    request<{ users: Array<User & { assigned_stations: Array<{ station_id: number; station_name: string }> }> }>(
      '/admin/users'
    ),

  updateAdminUser: (userId: number, payload: Partial<User>) =>
    request<{ user: User }>(`/admin/users/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  getAdminStations: () => request<{ stations: Station[] }>('/admin/stations'),

  verifyStation: (stationId: number, decision: 'approved' | 'rejected', review_notes: string) =>
    request<{ station: Station; message: string }>(`/admin/stations/${stationId}/verify`, {
      method: 'PUT',
      body: JSON.stringify({ decision, review_notes }),
    }),

  // Analytics & Subscriptions & Notifications
  getAnalyticsOverview: () => request<AnalyticsOverview>('/analytics/overview'),

  getSubscriptionStatus: () =>
    request<{
      current_tier: 'free' | 'premium';
      payment_gateway_configured: boolean;
      payment_mode: string;
      is_test_mode?: boolean;
      plan_price_inr: number;
      plan_price_paise: number;
      currency: string;
      pricing_notice: string;
      subscription?: {
        plan: string;
        status: string;
        payment_provider: string;
        payment_reference?: string;
        pricing_note: string;
        expires_at?: string;
      } | null;
    }>('/subscriptions/status'),

  createSubscriptionOrder: () =>
    request<{
      mode: 'razorpay' | 'demo';
      key_id: string | null;
      order_id: string;
      amount: number;
      currency: string;
      plan_price_inr: number;
      message?: string;
      prefill?: {
        name: string;
        email: string;
        contact: string;
      };
    }>('/subscriptions/create-order', {
      method: 'POST',
      body: JSON.stringify({}),
    }),

  verifySubscriptionPayment: (payload: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) =>
    request<{ user: User; message: string }>('/subscriptions/verify-payment', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  confirmUpiQrPayment: (utr_reference: string) =>
    request<{ user: User; message: string }>('/subscriptions/confirm-upi-qr', {
      method: 'POST',
      body: JSON.stringify({ utr_reference }),
    }),

  upgradeSubscription: () =>
    request<{ user: User; message: string }>('/subscriptions/upgrade', {
      method: 'POST',
      body: JSON.stringify({}),
    }),

  downgradeSubscription: () =>
    request<{ user: User }>('/subscriptions/downgrade', {
      method: 'POST',
      body: JSON.stringify({}),
    }),

  getNotifications: () => request<{ notifications: NotificationItem[] }>('/notifications'),

  markNotificationRead: (id: number) =>
    request<{ notification: NotificationItem }>(`/notifications/${id}/read`, {
      method: 'PUT',
    }),
};
