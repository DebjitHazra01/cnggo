export type UserRole = 'driver' | 'operator' | 'admin';
export type SubscriptionTier = 'free' | 'premium';
export type OperationalStatus = 'open' | 'closed' | 'low_pressure' | 'maintenance' | 'unknown';

export interface User {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  role: UserRole;
  vehicle_number?: string | null;
  vehicle_type?: string | null;
  subscription_tier: SubscriptionTier;
  is_active: boolean;
  created_at?: string;
}

export interface FreshnessInfo {
  status: 'fresh' | 'aging' | 'stale';
  minutes_ago: number | null;
  label: string;
}

export interface Station {
  id: number;
  name: string;
  address: string;
  city: string;
  state: string;
  latitude: number;
  longitude: number;
  operational_status: OperationalStatus;
  opening_hours: string;
  queue_length: number | null;
  queue_level: 'low' | 'moderate' | 'high' | 'unknown';
  estimated_wait_minutes: number | null;
  wait_is_predicted: boolean;
  data_source: 'operator_confirmed' | 'crowd_sourced' | 'osm_directory' | 'demo_seed';
  is_verified: boolean;
  verification_status: 'verified' | 'pending' | 'rejected' | 'demo';
  is_demo: boolean;
  sensor_connected: boolean;
  sensor_notice: string;
  dispenser_count: number;
  active_dispensers: number;
  cng_price_per_kg?: number | null;
  price_unit?: string;
  station_type?: string;
  reported_pressure?: string;
  phone?: string | null;
  facilities?: string[];
  navigation_count?: number;
  osm_id?: string | null;
  last_updated_at: string | null;
  freshness: FreshnessInfo;
  distance_km?: number | null;
  recommendation_score?: number;
  recommendation_reason?: string;
  is_favourite?: boolean;
  active_reports_count?: number;
  operators?: Array<{
    id: number;
    name: string;
    email: string;
    license_number?: string;
  }>;
}

export interface DriverReport {
  id: number;
  station_id: number;
  station_name?: string;
  user_id: number;
  reporter_name: string;
  reporter_role: string;
  reported_status: OperationalStatus;
  queue_length: number;
  estimated_wait_minutes: number;
  service_disruption: boolean;
  disruption_note?: string | null;
  comment?: string | null;
  report_source: 'driver' | 'operator';
  validation_status: 'active' | 'validated' | 'flagged' | 'expired';
  is_expired: boolean;
  upvotes: number;
  expires_at: string;
  created_at: string;
}

export interface StationVerification {
  id: number;
  station_id: number;
  station_name?: string;
  station_city?: string;
  submitted_by_id: number;
  submitted_by_name?: string;
  reviewed_by_id?: number | null;
  reviewed_by_name?: string | null;
  status: 'pending' | 'approved' | 'rejected';
  document_ref?: string;
  notes?: string;
  review_notes?: string;
  created_at: string;
  reviewed_at?: string | null;
}

export interface StationReview {
  id: number;
  station_id: number;
  user_id: number;
  reviewer_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface StationChatMessage {
  id: number;
  station_id: number;
  user_id: number;
  sender_name: string;
  sender_role: string;
  message: string;
  created_at: string;
}

export interface NearbyAlternative {
  id: number;
  name: string;
  address: string;
  city: string;
  distance_km: number;
  operational_status: OperationalStatus;
  cng_price_per_kg?: number | null;
  estimated_wait_minutes: number | null;
}

export interface NotificationItem {
  id: number;
  user_id: number;
  title: string;
  message: string;
  category: string;
  is_read: boolean;
  created_at: string;
}

export interface AnalyticsOverview {
  is_demo: boolean;
  sensor_telemetry_available: boolean;
  data_disclaimer: string;
  summary: {
    total_stations: number;
    verified_stations: number;
    open_stations: number;
    total_reports: number;
    avg_estimated_wait: number;
  };
  hourly_trends: Array<{
    hour: string;
    avg_queue: number;
    avg_wait_minutes: number;
    availability_pct: number;
    activity_reports: number;
    is_demo: boolean;
  }>;
  station_comparison: Array<{
    station_id: number;
    name: string;
    full_name: string;
    city: string;
    operational_status: string;
    avg_queue: number;
    avg_wait_minutes: number;
    availability_pct: number;
    is_verified: boolean;
    is_demo: boolean;
  }>;
  status_breakdown: Array<{
    status: string;
    count: number;
  }>;
}
