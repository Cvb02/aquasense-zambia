export interface Profile {
  id: string; full_name: string; email: string | null; phone: string | null;
  province: string | null; district: string | null;
  notify_email: boolean; notify_digest: boolean;
  farmer_type: 'smallholder' | 'commercial' | 'cooperative' | 'hobbyist';
  years_experience: number;
  created_at?: string;
  primary_market: 'local_market' | 'restaurant' | 'contract' | 'self_consumption' | 'export';
  preferred_feed_brand: string | null;
  farm_latitude: number | null; farm_longitude: number | null;
  nearest_market_town: string | null;
  digest_hour: number;
  language: 'en' | 'bem' | 'nya';
  avatar_url: string | null;
  bio: string | null;
}
export interface Pond {
  id: string; name: string; latitude: number | null; longitude: number | null; address: string | null; area_m2: number; depth_m: number;
  lining: 'earthen' | 'liner' | 'concrete'; liner_installed_on: string | null; liner_guarantee_months: number | null;
  water_source: string; aeration: 'none' | 'splash' | 'mechanical'; single_feeding_point: boolean; device_key: string; species: string; archived: boolean; created_at: string;
}
export interface Batch { id: string; pond_id: string; name: string; stocked_on: string; fingerlings: number; start_weight_g: number; cost_per_fingerling: number; source: string | null; target_weight_g: number; status: 'active' | 'harvested'; harvested_on: string | null }
export interface WaterLog {
  id: string; pond_id: string; recorded_at: string; temperature_c: number | null; dissolved_oxygen: number | null; ph: number | null;
  ammonia_tan: number | null; secchi_cm: number | null; water_colour: string | null; fish_surfacing: boolean; source: string; notes: string | null;
}
export interface FeedLog { id: string; pond_id: string; batch_id: string | null; fed_at: string; feed_type: 'starter' | 'grower' | 'finisher'; amount_kg: number; cost: number; notes: string | null }
export interface Sampling { id: string; pond_id: string; batch_id: string; sampled_on: string; weights_g: number[]; avg_weight_g: number; notes: string | null }
export interface Mortality { id: string; pond_id: string; batch_id: string; recorded_on: string; count: number; cause: string; notes: string | null }
export interface Expense { id: string; pond_id: string | null; batch_id: string | null; spent_on: string; category: string; amount: number; description: string | null }
export interface Sale { id: string; pond_id: string; batch_id: string; sold_on: string; weight_kg: number; fish_count: number | null; price_per_kg: number; buyer: string | null; notes: string | null }
export interface Task { id: string; pond_id: string | null; title: string; detail: string | null; due_on: string; done: boolean; done_at: string | null; source: 'system' | 'ai' | 'manual'; priority: 'low' | 'normal' | 'high'; created_at: string }
export interface Alert { id: string; pond_id: string; parameter: string; value: number | null; severity: 'caution' | 'danger'; message: string; action: string | null; resolved: boolean; resolved_at: string | null; emailed_at: string | null; created_at: string }
export interface AiMessage { id: string; role: 'user' | 'assistant'; content: string; created_at: string }
export interface AiInsight { id: string; pond_id: string | null; summary: string | null; content: any; stats: any; created_at: string }
export interface ImageAnalysis { id: string; pond_id: string | null; analysis_type: 'fish_health' | 'water' | 'fish_size' | 'site'; storage_path: string; note: string | null; result: any; created_at: string }
export interface Article { id: string; slug: string; title: string; category: string; summary: string; body: string; read_minutes: number; sort_order: number }
export interface Listing {
  id: string; user_id: string; kind: 'offer' | 'wanted' | 'business'; category: string; title: string; description: string | null; price: number | null; unit: string;
  quantity: string | null; province: string | null; district: string | null; latitude: number | null; longitude: number | null; contact_name: string;
  phone: string | null; whatsapp: string | null; status: 'active' | 'closed'; created_at: string;
}
