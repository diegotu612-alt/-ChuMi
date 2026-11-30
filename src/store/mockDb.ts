import React, { createContext, useContext, useMemo, useState, useCallback, useRef } from 'react';
import hualienTeaImg from '../assets/images/hualien_tea_morning_1795852331471.jpg';
import taipeiRainyImg from '../assets/images/taipei_rainy_window_1795852332868.jpg';
import sydneyHarbourImg from '../assets/images/sydney_harbour_walk_1795852334576.jpg';
import {
  ACHIEVEMENT_CATEGORY_LABELS,
  ACHIEVEMENTS_CATALOG,
  AchievementCatalogItem,
  AchievementCategory,
  AchievementCounters,
  AchievementEventRecord,
  AchievementToastItem,
  createInitialAchievementCounters,
  createInitialFamilyAchievements,
  evaluateAchievementEvents,
  FamilyAchievementRecord,
  formatAchievementRewardLabel,
  IncomingAchievementEvent,
  PermanentSouvenirKey,
} from './achievementEngine';

export {
  ACHIEVEMENT_CATEGORY_LABELS,
  ACHIEVEMENTS_CATALOG,
  formatAchievementRewardLabel,
};
export type {
  AchievementCatalogItem,
  AchievementCategory,
  AchievementCounters,
  AchievementEventRecord,
  AchievementToastItem,
  FamilyAchievementRecord,
  PermanentSouvenirKey,
};

export type MemberRole = 'elder' | 'youth' | 'adult';

export type MemberStatus = 'active' | 'pending';

export type InactivityAlertHours = 24 | 36 | 48 | 72;

export type WellbeingNotificationType =
  | 'daily_wakeup_ping'
  | 'inactivity_alert'
  | 'elder_recovered';

export type PetSpecies = 'cat' | 'dog' | 'okra';

export type PetMoodState = 'cozy' | 'happy' | 'sleepy' | 'missing_family';

export type RelayStage = 'awaiting_stage_a' | 'awaiting_stage_b';

export type OkraPhase = 'sprout' | 'leaf' | 'flower' | 'pod';

export type WeatherCode = 'sunny' | 'rainy' | 'cloudy';

export type ModerationStatus = 'visible' | 'hidden';

export type PetStageAAction = 'feed_cat' | 'feed_dog' | 'water_okra';

export type PetStageBAction =
  | 'play_cat'
  | 'scoop_litter'
  | 'walk_dog'
  | 'fetch_ball'
  | 'sunbathe_okra'
  | 'remove_pests'
  | 'harvest_okra';

export type PetCareAction = PetStageAAction | PetStageBAction;

export type DecorItemKey =
  | 'red_lantern'
  | 'potted_fern'
  | 'tea_mug'
  | 'wind_chime'
  | 'rattan_chair'
  | 'paper_star'
  | 'persimmon_tray'
  | 'bamboo_curtain'
  | 'gold_magnifier'
  | 'golden_okra';

export type DecorSlot =
  | 'eaves'
  | 'roof_corner'
  | 'windowsill'
  | 'sky'
  | 'porch'
  | 'ridge'
  | 'souvenir';

export type IdleDecayStage = 1 | 2 | 3;

export type AiLensRiskCategory = 'general' | 'medicine' | 'wild_food' | 'other_sensitive';

export const DAILY_AI_LENS_SCAN_CAP = 30;
export const DAILY_AI_LENS_DROP_CAP = 5;
export const DAILY_SNAPSHOT_DROP_CAP = 1;
export const SNAPSHOT_DROP_FEED_REWARD = 1;

export const EXP_PER_LEVEL = 100;
export const STAGE_A_FEED_COST = 2;
export const STAGE_A_EXP = 10;
export const STAGE_B_STANDARD_EXP = 30;
export const STAGE_B_PROXY_EXP = 15;
export const OKRA_HARVEST_FEED_REWARD = 5;
export const PROXY_CARE_WAIT_HOURS = 24;
export const SINGLE_MEMBER_PROXY_CAP_24H = 3;
export const IDLE_DUST_DAYS = 4;
export const IDLE_VANISH_DAYS = 8;

export const WELLBEING_CONSENT_VERSION = '2026-11-v1';
export const WELLBEING_CONSENT_COPY =
  '我同意厝咪在我使用 App 時，通知我所加入家族中、已選擇接收的家人我今天有上線；若超過我設定的時數沒有使用，也會溫柔提醒他們關心我。我可以隨時在設定中關閉。';
export const INACTIVITY_HOURS_OPTIONS: InactivityAlertHours[] = [24, 36, 48, 72];
export const INACTIVITY_ALERT_COOLDOWN_HOURS = 24;
export const INACTIVITY_ALERT_MAX_CONSECUTIVE = 3;

export const INVITE_CODE_CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const INVITE_CODE_LENGTH = 8;
export const INVITE_MAX_USES = 10;
export const INVITE_VALID_DAYS = 7;
export const INVITE_REWARD_FEED = 5;
export const INVITE_REWARD_MONTHLY_CAP = 3;

export const MEDICINE_SAFETY_WARNING =
  '這看起來和藥品有關，請拿給藥師或醫師確認，不要自己判斷喔。';
export const WILD_FOOD_SAFETY_WARNING =
  '野外的植物或菇類不確定能不能吃，請不要食用，先問問懂的人。';

export const SAMPLE_SNAPSHOT_PHOTOS = [
  {
    id: 'sample_hualien',
    label: '花蓮早晨泡茶',
    defaultCaption: '早晨太陽剛出來，在木頭陽台泡一壺高山烏龍茶看遠山。',
    imageUrl: hualienTeaImg,
  },
  {
    id: 'sample_taipei',
    label: '台北雨天窗邊',
    defaultCaption: '台北今天下起毛毛雨，泡杯熱奶茶聽雨聲休息一下。',
    imageUrl: taipeiRainyImg,
  },
  {
    id: 'sample_sydney',
    label: '雪梨港灣散步',
    defaultCaption: '多雲微涼的雪梨港灣步道，出來走走順便跟大家報個平安。',
    imageUrl: sydneyHarbourImg,
  },
] as const;

export const CITY_PRESETS: Record<
  string,
  {
    country: string;
    timezone_iana: string;
    lat: number;
    lng: number;
    weather_code: WeatherCode;
    weather_condition: string;
    temperature_c: number;
  }
> = {
  高雄市: {
    country: '台灣',
    timezone_iana: 'Asia/Taipei',
    lat: 22.63,
    lng: 120.3,
    weather_code: 'sunny',
    weather_condition: '晴天',
    temperature_c: 28,
  },
  台中市: {
    country: '台灣',
    timezone_iana: 'Asia/Taipei',
    lat: 24.15,
    lng: 120.67,
    weather_code: 'sunny',
    weather_condition: '晴天',
    temperature_c: 25,
  },
  台南市: {
    country: '台灣',
    timezone_iana: 'Asia/Taipei',
    lat: 22.99,
    lng: 120.21,
    weather_code: 'sunny',
    weather_condition: '晴天',
    temperature_c: 27,
  },
  台北市: {
    country: '台灣',
    timezone_iana: 'Asia/Taipei',
    lat: 25.03,
    lng: 121.56,
    weather_code: 'rainy',
    weather_condition: '雨天',
    temperature_c: 19,
  },
  花蓮市: {
    country: '台灣',
    timezone_iana: 'Asia/Taipei',
    lat: 23.98,
    lng: 121.6,
    weather_code: 'sunny',
    weather_condition: '晴天',
    temperature_c: 26,
  },
  東京: {
    country: '日本',
    timezone_iana: 'Asia/Tokyo',
    lat: 35.68,
    lng: 139.65,
    weather_code: 'rainy',
    weather_condition: '小雨',
    temperature_c: 16,
  },
  舊金山: {
    country: '美國',
    timezone_iana: 'America/Los_Angeles',
    lat: 37.77,
    lng: -122.42,
    weather_code: 'cloudy',
    weather_condition: '晴時多雲',
    temperature_c: 14,
  },
};

/** PostgreSQL table: families */
export interface FamilyRecord {
  id: string;
  name: string;
  invite_code: string;
  primary_timezone: string;
  feed_balance: number;
  max_decor_slots: number;
  idle_decay_destroyed_count: number;
  family_last_active_at: string;
  created_at: string;
}

/** PostgreSQL table: family_members */
export interface FamilyMemberRecord {
  id: string;
  family_id: string;
  display_name: string;
  relation_label: string;
  avatar_url?: string | null;
  role: MemberRole;
  is_admin: boolean;
  status: MemberStatus;
  invited_by_invite_id: string | null;
  invite_reward_granted: boolean;
  city: string;
  country: string;
  timezone_iana: string;
  timezone_label: string;
  city_lat: number;
  city_lng: number;
  weather_code: WeatherCode;
  weather_condition: string;
  temperature_c: number;
  has_wellbeing_consent: boolean;
  peace_of_mind_consent: boolean;
  inactivity_alert_hours: InactivityAlertHours;
  alerts_paused_until: string | null;
  inactivity_alert_open: boolean;
  inactivity_alert_count: number;
  last_inactivity_alert_at: string | null;
  receive_wellbeing_alerts: boolean;
  daily_ping_enabled: boolean;
  last_active_at: string;
  recent_note: string;
}

/** PostgreSQL table: wellbeing_consents */
export interface WellbeingConsentRecord {
  id: string;
  user_id: string;
  family_id: string;
  consent_version: string;
  consented_at: string;
  revoked_at: string | null;
  inactivity_alert_hours: InactivityAlertHours;
  alerts_paused_until: string | null;
}

/** PostgreSQL table: notification_logs（嚴格限 3 類，不含互動快訊） */
export interface NotificationLogRecord {
  id: string;
  family_id: string;
  elder_user_id: string;
  recipient_member_ids: string[];
  recipient_names: string[];
  notification_type: WellbeingNotificationType;
  title: string;
  body: string;
  created_at: string;
}

/** PostgreSQL table: user_daily_activities */
export interface UserDailyActivityRecord {
  user_id: string;
  date_key: string;
  activity_count: number;
  wakeup_ping_sent: boolean;
  last_activity_type: string;
}

/** PostgreSQL table: family_invites */
export interface FamilyInviteRecord {
  id: string;
  family_id: string;
  code: string;
  created_by_member_id: string;
  max_uses: number;
  used_count: number;
  expires_at: string;
  is_active: boolean;
  created_at: string;
}

export interface PetSpeciesState {
  experienced_species: PetSpecies[];
  okra_phase: OkraPhase;
  okra_harvest_count: number;
  dog_visited_cities: string[];
}

/** PostgreSQL table: family_pets */
export interface FamilyPetRecord {
  id: string;
  family_id: string;
  name: string;
  species: PetSpecies;
  shared_level: number;
  shared_exp: number;
  relay_stage: RelayStage;
  stage_a_user_id: string | null;
  stage_a_completed_at: string | null;
  last_proxy_care_at: string | null;
  species_state: PetSpeciesState;
  mood_state: PetMoodState;
  food_balance: number;
  total_feedings: number;
  last_fed_at: string;
  last_fed_by_member_id: string;
  updated_at: string;
}

/** PostgreSQL table: family_room_decors */
export interface FamilyRoomDecorRecord {
  id: string;
  family_id: string;
  item_key: DecorItemKey;
  name: string;
  description: string;
  slot: DecorSlot;
  feed_cost: number;
  is_owned: boolean;
  is_equipped: boolean;
  is_permanent: boolean;
  unlocked_at: string | null;
  vanished_at: string | null;
}

/** PostgreSQL table: pet_care_logs */
export interface PetCareLogRecord {
  id: string;
  family_id: string;
  member_id: string;
  species: PetSpecies;
  stage: 'stage_a' | 'stage_b';
  action_type: PetCareAction;
  action_label: string;
  exp_gained: number;
  feed_delta: number;
  is_proxy_care: boolean;
  okra_phase_after: OkraPhase | null;
  leveled_up_to: number | null;
  created_at: string;
}

/** PostgreSQL table: globe_snapshots */
export interface GlobeSnapshotRecord {
  id: string;
  family_id: string;
  member_id: string;
  image_url: string;
  caption: string;
  city: string;
  city_lat: number;
  city_lng: number;
  weather_code: WeatherCode;
  weather_condition: string;
  temperature_c: number;
  feed_awarded: number;
  moderation_status: ModerationStatus;
  created_at: string;
}

/** PostgreSQL table: snapshot_interactions */
export interface SnapshotInteractionRecord {
  id: string;
  family_id: string;
  snapshot_id: string;
  member_id: string;
  interaction_type: 'voice' | 'text';
  text_content: string | null;
  audio_url: string | null;
  audio_duration_sec: number | null;
  is_simulated_audio: boolean;
  moderation_status: ModerationStatus;
  created_at: string;
}

/** PostgreSQL table: content_reports */
export interface ContentReportRecord {
  id: string;
  family_id: string;
  reporter_member_id: string;
  target_type: 'snapshot' | 'interaction';
  target_id: string;
  reason: string;
  created_at: string;
}

/** PostgreSQL table: feed_transactions */
export interface FeedTransactionRecord {
  id: string;
  family_id: string;
  member_id: string;
  amount: number;
  reason:
    | 'ai_lens_drop'
    | 'snapshot_drop'
    | 'pet_care_cost'
    | 'okra_harvest'
    | 'decor_purchase'
    | 'achievement_reward'
    | 'invite_reward'
    | 'pet_feed'
    | 'sample_refill';
  idempotency_key: string;
  is_critical: boolean;
  created_at: string;
}

/** PostgreSQL table: ai_lens_logs */
export interface AiLensLogRecord {
  id: string;
  family_id: string;
  member_id: string;
  client_request_id: string;
  question: string;
  detected_item_name: string;
  risk_category: AiLensRiskCategory;
  ai_summary_text: string;
  feed_awarded: number;
  bonus_amount: number;
  is_critical: boolean;
  thumbnail_data_url: string | null;
  created_at: string;
}

export interface DailyQuotaRecord {
  ai_lens_scan_count: number;
  ai_lens_drop_count: number;
  snapshot_drop_count: number;
}

/** Simulated OS top status-bar notification banner (strictly 3 wellbeing types, zero voice reply buttons) */
export interface SystemNotificationItem {
  id: string;
  app_title: string;
  title: string;
  body: string;
  timestamp_label: string;
  category: WellbeingNotificationType;
  recipient_summary?: string;
}

/** Root database snapshot mirroring future Supabase / PostgreSQL tables */
export interface MockDatabaseState {
  families: FamilyRecord[];
  family_members: FamilyMemberRecord[];
  family_pets: FamilyPetRecord[];
  family_room_decors: FamilyRoomDecorRecord[];
  pet_care_logs: PetCareLogRecord[];
  globe_snapshots: GlobeSnapshotRecord[];
  snapshot_interactions: SnapshotInteractionRecord[];
  content_reports: ContentReportRecord[];
  wellbeing_consents: WellbeingConsentRecord[];
  notification_logs: NotificationLogRecord[];
  user_daily_activities: Record<string, UserDailyActivityRecord>;
  achievements: AchievementCatalogItem[];
  family_achievements: FamilyAchievementRecord[];
  achievement_events: AchievementEventRecord[];
  achievement_counters: AchievementCounters;
  family_invites: FamilyInviteRecord[];
  feed_transactions: FeedTransactionRecord[];
  ai_lens_logs: AiLensLogRecord[];
  member_daily_quotas: Record<string, DailyQuotaRecord>;
  last_vanished_decor_names: string[];
}

export interface AiLensSuccessInput {
  clientRequestId: string;
  memberId: string;
  dateKey: string;
  question: string;
  detectedItemName: string;
  riskCategory: AiLensRiskCategory;
  aiSummaryText: string;
  thumbnailDataUrl: string | null;
}

export interface AiLensRewardOutcome {
  log: AiLensLogRecord;
  feedAwarded: number;
  baseAmount: number;
  bonusAmount: number;
  isCritical: boolean;
  dropCapReached: boolean;
  alreadyProcessed: boolean;
}

export interface ActionResult {
  ok: boolean;
  message: string;
  leveledUpTo?: number | null;
  feedDelta?: number;
  expGained?: number;
  isProxyCare?: boolean;
}

export interface SnapshotPostResult extends ActionResult {
  snapshot?: GlobeSnapshotRecord;
  feedAwarded: number;
  dogCityAdded: string | null;
}

export interface StageBAvailability {
  canAct: boolean;
  isProxyCare: boolean;
  expPreview: number;
  hoursRemainingForProxy: number;
  reasonMessage: string | null;
}

const BASE_SIMULATED_ISO = '2026-11-28T09:30:00+08:00';

export const SPECIES_META: Record<
  PetSpecies,
  {
    label: string;
    defaultTitle: string;
    stageAAction: PetStageAAction;
    stageALabel: string;
    stageADesc: string;
    stageBActions: { action: PetStageBAction; label: string; desc: string; requiresPod?: boolean }[];
  }
> = {
  cat: {
    label: '屋頂橘貓',
    defaultTitle: '厝咪（橘貓）',
    stageAAction: 'feed_cat',
    stageALabel: '餵食放飯',
    stageADesc: '倒一把香脆小魚乾到屋頂餐碗',
    stageBActions: [
      { action: 'play_cat', label: '逗貓棒互動', desc: '陪厝咪伸伸懶腰、輕輕撲蝴蝶' },
      { action: 'scoop_litter', label: '鏟貓砂', desc: '把貓砂盆整理得乾乾淨淨' },
    ],
  },
  dog: {
    label: '小柴犬',
    defaultTitle: '厝咪（小柴犬）',
    stageAAction: 'feed_dog',
    stageALabel: '放飯換水',
    stageADesc: '裝滿乾糧再換一碗清涼開水',
    stageBActions: [
      { action: 'walk_dog', label: '出門散步', desc: '沿著老厝巷口慢慢散步吹微風' },
      { action: 'fetch_ball', label: '撿球陪玩', desc: '在門廊丟軟球讓柴柴開心跑回來' },
    ],
  },
  okra: {
    label: '盆栽秋葵',
    defaultTitle: '厝咪（盆栽秋葵）',
    stageAAction: 'water_okra',
    stageALabel: '澆水施肥',
    stageADesc: '幫窗台陶盆澆透水、補點有機養分',
    stageBActions: [
      { action: 'sunbathe_okra', label: '屋頂曬太陽', desc: '移到暖陽下讓葉片行光合作用' },
      { action: 'remove_pests', label: '抓小蚜蟲', desc: '細心檢查葉背、撥掉小蚜蟲' },
      {
        action: 'harvest_okra',
        label: '採收秋葵',
        desc: '結莢期限定！採收現摘秋葵可得 +5 份飼料',
        requiresPod: true,
      },
    ],
  },
};

export const OKRA_PHASE_LABELS: Record<OkraPhase, string> = {
  sprout: '發芽期',
  leaf: '長葉期',
  flower: '開鵝黃花',
  pod: '結秋葵果莢',
};

const OKRA_NEXT_PHASE: Record<OkraPhase, OkraPhase> = {
  sprout: 'leaf',
  leaf: 'flower',
  flower: 'pod',
  pod: 'pod',
};

const ACTION_LABEL_MAP: Record<PetCareAction, string> = {
  feed_cat: '餵食放飯',
  feed_dog: '放飯換水',
  water_okra: '澆水施肥',
  play_cat: '逗貓棒互動',
  scoop_litter: '鏟貓砂',
  walk_dog: '出門散步',
  fetch_ball: '撿球陪玩',
  sunbathe_okra: '屋頂曬太陽',
  remove_pests: '抓小蚜蟲',
  harvest_okra: '採收秋葵',
};

export function generateSafeInviteCode(length = INVITE_CODE_LENGTH): string {
  let out = '';
  for (let i = 0; i < length; i++) {
    const idx = Math.floor(Math.random() * INVITE_CODE_CHARSET.length);
    out += INVITE_CODE_CHARSET[idx];
  }
  return out;
}

export function getSimulatedDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getMonthKey(isoOrDate: string | Date): string {
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function makeQuotaKey(memberId: string, dateKey: string): string {
  return `${memberId}::${dateKey}`;
}

function emptyDailyQuota(): DailyQuotaRecord {
  return {
    ai_lens_scan_count: 0,
    ai_lens_drop_count: 0,
    snapshot_drop_count: 0,
  };
}

export function formatLocalTimeInZone(date: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat('zh-TW', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      weekday: 'short',
    }).format(date);
  } catch {
    return formatSimulatedDateZh(date);
  }
}

export function formatDesensitizedCoords(lat: number, lng: number): string {
  const latStr = `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? 'N' : 'S'}`;
  const lngStr = `${Math.abs(lng).toFixed(2)}°${lng >= 0 ? 'E' : 'W'}`;
  return `${latStr}, ${lngStr}`;
}

export interface MemberAvatarPalette {
  from: string;
  to: string;
  fill: string;
}

const CURATED_MEMBER_AVATAR_PALETTES: Record<string, MemberAvatarPalette> = {
  mem_elder_hualien: { from: '#E07248', to: '#B84926', fill: '#D4653E' },
  mem_youth_taipei: { from: '#EB895D', to: '#C45834', fill: '#DF7449' },
  mem_adult_australia: { from: '#E1994A', to: '#B46A25', fill: '#D18538' },
  mem_adult_taichung: { from: '#C97B4B', to: '#944D28', fill: '#B66639' },
  mem_elder_tainan: { from: '#DF775A', to: '#B34A34', fill: '#CF6347' },
  mem_youth_kaohsiung: { from: '#D7943F', to: '#A86620', fill: '#C6802F' },
  mem_youth_tokyo: { from: '#D97469', to: '#AA483F', fill: '#C75E54' },
  mem_adult_sf: { from: '#BA834E', to: '#8A582C', fill: '#A76F3C' },
};

const FALLBACK_WARM_AVATAR_PALETTES: MemberAvatarPalette[] = [
  { from: '#E07248', to: '#B84926', fill: '#D4653E' },
  { from: '#DF775A', to: '#B34A34', fill: '#CF6347' },
  { from: '#D7943F', to: '#A86620', fill: '#C6802F' },
  { from: '#C97B4B', to: '#944D28', fill: '#B66639' },
  { from: '#D97469', to: '#AA483F', fill: '#C75E54' },
  { from: '#BA834E', to: '#8A582C', fill: '#A76F3C' },
];

export function getMemberAvatarLabel(
  member: Pick<FamilyMemberRecord, 'relation_label' | 'display_name'>
): string {
  const rel = (member.relation_label ?? '').trim();
  if (rel) return rel.slice(0, 2);
  const name = (member.display_name ?? '').trim();
  if (name) return name.slice(0, 2);
  return '家人';
}

export function getMemberAvatarColors(seed: string): MemberAvatarPalette {
  if (CURATED_MEMBER_AVATAR_PALETTES[seed]) {
    return CURATED_MEMBER_AVATAR_PALETTES[seed];
  }
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_WARM_AVATAR_PALETTES[hash % FALLBACK_WARM_AVATAR_PALETTES.length];
}

type AvatarIllustrationVariant =
  | 'hualien_grandpa'
  | 'taipei_granddaughter'
  | 'australia_aunt'
  | 'taichung_dad'
  | 'tainan_grandma'
  | 'kaohsiung_cousin'
  | 'tokyo_sister'
  | 'sf_uncle'
  | 'generic_elder'
  | 'generic_adult'
  | 'generic_youth';

function resolveAvatarIllustrationVariant(
  memberId?: string,
  role?: MemberRole
): AvatarIllustrationVariant {
  switch (memberId) {
    case 'mem_elder_hualien':
      return 'hualien_grandpa';
    case 'mem_youth_taipei':
      return 'taipei_granddaughter';
    case 'mem_adult_australia':
      return 'australia_aunt';
    case 'mem_adult_taichung':
      return 'taichung_dad';
    case 'mem_elder_tainan':
      return 'tainan_grandma';
    case 'mem_youth_kaohsiung':
      return 'kaohsiung_cousin';
    case 'mem_youth_tokyo':
      return 'tokyo_sister';
    case 'mem_adult_sf':
      return 'sf_uncle';
    default:
      if (role === 'elder') return 'generic_elder';
      if (role === 'adult') return 'generic_adult';
      return 'generic_youth';
  }
}

function buildAvatarIllustrationLayers(
  variant: AvatarIllustrationVariant
): { backHair: string; outfit: string; frontHairAndAccessories: string; facialExtras: string } {
  switch (variant) {
    case 'tainan_grandma':
      return {
        // 慈祥銀髮左右蓬鬆鬢髮與側捲
        backHair: [
          '<circle cx="60" cy="40" r="24" fill="#E6E1DA"/>',
          '<circle cx="35" cy="56" r="9.5" fill="#DFD9D1"/>',
          '<circle cx="85" cy="56" r="9.5" fill="#DFD9D1"/>',
        ].join(''),
        // 溫暖針織開襟外套與米白領口
        outfit: [
          '<path d="M22 122 C24 91 41 83 60 83 C79 83 96 91 98 122 Z" fill="#C96A4E"/>',
          '<path d="M47 84 L60 100 L73 84 Z" fill="#FCF4E8"/>',
          '<path d="M47 84 Q53 95 60 101 Q67 95 73 84" fill="none" stroke="#9F4932" stroke-width="2" stroke-linecap="round"/>',
        ].join(''),
        // 溫暖米色針織帽（含帽頂毛球與羅紋帽緣）＋ 銀白瀏海
        frontHairAndAccessories: [
          '<path d="M37 47 Q48 41 59 44 Q71 41 83 47" fill="none" stroke="#ECE7E0" stroke-width="6.5" stroke-linecap="round"/>',
          '<circle cx="60" cy="18" r="6.5" fill="#FBF1E1" stroke="#DFC4A0" stroke-width="1.2"/>',
          '<path d="M33 44 C34 25 46 19 60 19 C74 19 86 25 87 44 Z" fill="#F1DEC4"/>',
          '<path d="M47 22 Q45 31 46 38 M60 20 V38 M73 22 Q75 31 74 38" fill="none" stroke="#D8BA92" stroke-width="1.4" stroke-linecap="round"/>',
          '<rect x="31" y="36" width="58" height="11" rx="5.5" fill="#E4C7A1" stroke="#CCA97E" stroke-width="1.1"/>',
          '<path d="M39 37 V46 M46 37 V46 M53 37 V46 M60 37 V46 M67 37 V46 M74 37 V46 M81 37 V46" stroke="#CAA579" stroke-width="1.1" opacity="0.65"/>',
        ].join(''),
        // 親切圓框眼鏡
        facialExtras: [
          '<circle cx="49.5" cy="59.5" r="7.5" fill="#FFFDF9" fill-opacity="0.18" stroke="#8C5B3C" stroke-width="2"/>',
          '<circle cx="70.5" cy="59.5" r="7.5" fill="#FFFDF9" fill-opacity="0.18" stroke="#8C5B3C" stroke-width="2"/>',
          '<path d="M57 59.5 H63" stroke="#8C5B3C" stroke-width="2" stroke-linecap="round"/>',
        ].join(''),
      };

    case 'kaohsiung_cousin':
      return {
        backHair: '<path d="M35 55 C34 32 46 23 60 23 C74 23 86 32 85 55 Z" fill="#3B271D"/>',
        // 陽光海洋青滾邊休閒圓領 T 恤
        outfit: [
          '<path d="M22 122 C24 91 41 83 60 83 C79 83 96 91 98 122 Z" fill="#FAF5EC"/>',
          '<path d="M45 84 Q60 97 75 84" fill="none" stroke="#2F6E7D" stroke-width="4.2" stroke-linecap="round"/>',
          '<path d="M30 98 L36 122 M90 98 L84 122" stroke="#2F6E7D" stroke-width="2.2" opacity="0.45"/>',
        ].join(''),
        // 陽光俐落短髮（帶微微上揚前額層次）
        frontHairAndAccessories: [
          '<path d="M34 55 C34 33 45 23 61 23 C77 23 86 33 86 55 C82 44 76 38 69 40 C62 34 52 36 45 43 C40 42 37 48 34 55 Z" fill="#3F2A1F"/>',
          '<path d="M47 32 Q59 26 71 32" fill="none" stroke="#5E4132" stroke-width="2.2" stroke-linecap="round" opacity="0.7"/>',
        ].join(''),
        facialExtras: '',
      };

    case 'hualien_grandpa':
      return {
        backHair: '<path d="M35 55 C35 33 46 25 60 25 C74 25 85 33 85 55 Z" fill="#D5CFC7"/>',
        outfit: [
          '<path d="M22 122 C24 91 41 83 60 83 C79 83 96 91 98 122 Z" fill="#6E825E"/>',
          '<path d="M48 84 L60 98 L72 84 Z" fill="#F8EFE2"/>',
        ].join(''),
        frontHairAndAccessories:
          '<path d="M35 54 C36 33 46 25 60 25 C74 25 84 33 85 54 C80 42 71 38 61 39 C51 38 40 42 35 54 Z" fill="#DFDAD2"/>',
        facialExtras: [
          '<circle cx="49.5" cy="59.5" r="7.2" fill="none" stroke="#7A5035" stroke-width="2"/>',
          '<circle cx="70.5" cy="59.5" r="7.2" fill="none" stroke="#7A5035" stroke-width="2"/>',
          '<path d="M56.7 59.5 H63.3" stroke="#7A5035" stroke-width="2"/>',
        ].join(''),
      };

    case 'taipei_granddaughter':
      return {
        backHair:
          '<path d="M31 79 C29 52 36 25 60 25 C84 25 91 52 89 79 C83 75 78 68 78 60 L42 60 C42 68 37 75 31 79 Z" fill="#593727"/>',
        outfit: [
          '<path d="M22 122 C24 91 41 83 60 83 C79 83 96 91 98 122 Z" fill="#E37E59"/>',
          '<path d="M47 84 Q60 94 73 84" fill="none" stroke="#FCEEE2" stroke-width="3.4" stroke-linecap="round"/>',
        ].join(''),
        frontHairAndAccessories: [
          '<path d="M35 54 C37 32 48 25 60 25 C72 25 83 32 85 54 C77 44 68 41 60 44 C52 41 43 44 35 54 Z" fill="#613D2C"/>',
          '<rect x="70" y="38" width="9" height="3.6" rx="1.8" transform="rotate(18 74 40)" fill="#F7C278"/>',
        ].join(''),
        facialExtras: '',
      };

    case 'australia_aunt':
      return {
        backHair:
          '<path d="M30 82 C27 54 35 24 60 24 C85 24 93 54 90 82 C83 78 78 70 78 60 L42 60 C42 70 37 78 30 82 Z" fill="#4B3022"/>',
        outfit: [
          '<path d="M22 122 C24 91 41 83 60 83 C79 83 96 91 98 122 Z" fill="#D59548"/>',
          '<path d="M43 85 Q60 99 77 85 Q72 95 60 96 Q48 95 43 85 Z" fill="#FAF0E1"/>',
        ].join(''),
        frontHairAndAccessories:
          '<path d="M35 54 C36 32 47 25 60 25 C73 25 84 32 85 54 C76 41 66 37 59 42 C50 38 41 43 35 54 Z" fill="#563828"/>',
        facialExtras: '',
      };

    case 'taichung_dad':
      return {
        backHair: '<path d="M35 54 C35 32 46 24 60 24 C74 24 85 32 85 54 Z" fill="#3A261C"/>',
        outfit: [
          '<path d="M22 122 C24 91 41 83 60 83 C79 83 96 91 98 122 Z" fill="#58775E"/>',
          '<path d="M46 84 L55 97 L60 90 L65 97 L74 84" fill="#F5EBDC"/>',
        ].join(''),
        frontHairAndAccessories:
          '<path d="M35 54 C35 33 45 24 60 24 C75 24 85 33 85 54 C79 42 70 37 60 39 C49 37 40 42 35 54 Z" fill="#442D22"/>',
        facialExtras: [
          '<rect x="42" y="54" width="14.5" height="10.5" rx="3" fill="none" stroke="#6B4229" stroke-width="2"/>',
          '<rect x="63.5" y="54" width="14.5" height="10.5" rx="3" fill="none" stroke="#6B4229" stroke-width="2"/>',
          '<path d="M56.5 58.5 H63.5" stroke="#6B4229" stroke-width="2"/>',
        ].join(''),
      };

    case 'tokyo_sister':
      return {
        backHair:
          '<path d="M30 84 C29 53 36 25 60 25 C84 25 91 53 90 84 L79 76 L41 76 Z" fill="#462C20"/>',
        outfit: [
          '<path d="M22 122 C24 91 41 83 60 83 C79 83 96 91 98 122 Z" fill="#5F463F"/>',
          '<path d="M39 85 Q60 98 81 85 Q80 98 60 100 Q40 98 39 85 Z" fill="#E69586"/>',
        ].join(''),
        frontHairAndAccessories:
          '<path d="M35 54 C36 32 47 25 60 25 C73 25 84 32 85 54 C77 45 68 43 60 44 C52 43 43 45 35 54 Z" fill="#523528"/>',
        facialExtras: '',
      };

    case 'sf_uncle':
      return {
        backHair: '<path d="M35 54 C34 31 46 24 60 24 C74 24 86 31 85 54 Z" fill="#3D281D"/>',
        outfit: [
          '<path d="M22 122 C24 91 41 83 60 83 C79 83 96 91 98 122 Z" fill="#4E687D"/>',
          '<path d="M47 84 L60 102 L73 84 Z" fill="#F7EFE4"/>',
        ].join(''),
        frontHairAndAccessories:
          '<path d="M35 54 C35 32 46 24 60 24 C74 24 85 32 85 54 C80 42 71 37 62 39 C52 36 41 42 35 54 Z" fill="#473023"/>',
        facialExtras:
          '<path d="M53 69 Q60 66 67 69" fill="none" stroke="#5B3D2D" stroke-width="2.2" stroke-linecap="round"/>',
      };

    case 'generic_elder':
      return {
        backHair: '<path d="M34 55 C34 32 46 25 60 25 C74 25 86 32 86 55 Z" fill="#DDD7CF"/>',
        outfit: [
          '<path d="M22 122 C24 91 41 83 60 83 C79 83 96 91 98 122 Z" fill="#C67754"/>',
          '<path d="M48 84 L60 98 L72 84 Z" fill="#FBF4E8"/>',
        ].join(''),
        frontHairAndAccessories:
          '<path d="M35 54 C36 33 46 25 60 25 C74 25 84 33 85 54 C79 42 70 38 60 39 C50 38 41 42 35 54 Z" fill="#E5E0D8"/>',
        facialExtras: [
          '<circle cx="49.5" cy="59.5" r="7.2" fill="none" stroke="#85563B" stroke-width="2"/>',
          '<circle cx="70.5" cy="59.5" r="7.2" fill="none" stroke="#85563B" stroke-width="2"/>',
          '<path d="M56.7 59.5 H63.3" stroke="#85563B" stroke-width="2"/>',
        ].join(''),
      };

    case 'generic_adult':
      return {
        backHair: '<path d="M35 55 C34 32 46 24 60 24 C74 24 86 32 85 55 Z" fill="#483024"/>',
        outfit: [
          '<path d="M22 122 C24 91 41 83 60 83 C79 83 96 91 98 122 Z" fill="#6F8467"/>',
          '<path d="M48 84 L60 97 L72 84 Z" fill="#FAF2E4"/>',
        ].join(''),
        frontHairAndAccessories:
          '<path d="M35 54 C36 32 46 24 60 24 C74 24 84 32 85 54 C79 42 70 38 60 39 C50 38 41 42 35 54 Z" fill="#52372A"/>',
        facialExtras: '',
      };

    case 'generic_youth':
    default:
      return {
        backHair: '<path d="M35 55 C34 32 46 24 60 24 C74 24 86 32 85 55 Z" fill="#432C21"/>',
        outfit: [
          '<path d="M22 122 C24 91 41 83 60 83 C79 83 96 91 98 122 Z" fill="#FAF4EA"/>',
          '<path d="M45 84 Q60 96 75 84" fill="none" stroke="#D4653E" stroke-width="3.8" stroke-linecap="round"/>',
        ].join(''),
        frontHairAndAccessories:
          '<path d="M35 54 C35 33 46 24 60 24 C74 24 85 33 85 54 C80 43 72 38 63 40 C53 36 42 42 35 54 Z" fill="#4D3427"/>',
        facialExtras: '',
      };
  }
}

export function createMemberAvatarSvgDataUrl(
  label: string,
  palette: MemberAvatarPalette,
  options?: {
    memberId?: string;
    role?: MemberRole;
  }
): string {
  const safeAria = (label.trim().slice(0, 4) || '家人')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
  const variant = resolveAvatarIllustrationVariant(options?.memberId, options?.role);
  const layers = buildAvatarIllustrationLayers(variant);

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120" role="img" aria-label="${safeAria}">`,
    '<defs>',
    '<radialGradient id="g" cx="35%" cy="28%" r="74%">',
    `<stop offset="0%" stop-color="${palette.from}"/>`,
    `<stop offset="100%" stop-color="${palette.to}"/>`,
    '</radialGradient>',
    '<clipPath id="c"><circle cx="60" cy="60" r="60"/></clipPath>',
    '</defs>',
    '<g clip-path="url(#c)">',
    '<circle cx="60" cy="60" r="60" fill="url(#g)"/>',
    '<circle cx="60" cy="56" r="42" fill="#FFFDF9" fill-opacity="0.14"/>',
    layers.backHair,
    layers.outfit,
    '<rect x="52" y="74" width="16" height="14" rx="7" fill="#F2C4A0"/>',
    '<ellipse cx="60" cy="79" rx="7.5" ry="3.2" fill="#DC9F79" fill-opacity="0.45"/>',
    '<circle cx="35" cy="60" r="5.5" fill="#F3C3A0"/>',
    '<circle cx="85" cy="60" r="5.5" fill="#F3C3A0"/>',
    '<ellipse cx="60" cy="58" rx="23" ry="25" fill="#FBE0C8"/>',
    '<ellipse cx="44" cy="65.5" rx="4.2" ry="2.4" fill="#EB8F79" fill-opacity="0.46"/>',
    '<ellipse cx="76" cy="65.5" rx="4.2" ry="2.4" fill="#EB8F79" fill-opacity="0.46"/>',
    '<path d="M44 53 Q49.5 50.5 54 52.5 M66 52.5 Q70.5 50.5 76 53" fill="none" stroke="#593A2B" stroke-width="1.8" stroke-linecap="round"/>',
    '<circle cx="49.5" cy="59.5" r="2.7" fill="#3B251B"/>',
    '<circle cx="70.5" cy="59.5" r="2.7" fill="#3B251B"/>',
    '<circle cx="48.6" cy="58.5" r="0.9" fill="#FFFFFF"/>',
    '<circle cx="69.6" cy="58.5" r="0.9" fill="#FFFFFF"/>',
    '<path d="M58.5 64.5 Q60 66.2 61.5 64.5" fill="none" stroke="#CE906D" stroke-width="1.5" stroke-linecap="round"/>',
    '<path d="M53.5 72 Q60 77.5 66.5 72" fill="none" stroke="#9C4D34" stroke-width="2.1" stroke-linecap="round"/>',
    layers.frontHairAndAccessories,
    layers.facialExtras,
    '</g>',
    '</svg>',
  ].join('');
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function getPetWeatherLinkageCopy(
  species: PetSpecies,
  weatherCode: WeatherCode,
  city: string
): string {
  if (weatherCode === 'rainy') {
    if (species === 'dog') return `${city}正在下雨，小柴犬穿上黃色小雨衣，在門廊聽雨等你回家。`;
    if (species === 'okra') return `${city}下雨了，盆栽秋葵已移到屋簷下躲雨，葉片水亮亮的。`;
    return `${city}下雨了，屋頂橘貓正躲在溫暖的紅磚屋簷下看雨滴發呆。`;
  }
  if (weatherCode === 'sunny') {
    if (species === 'dog') return `${city}陽光暖暖的，小柴犬在門廊翻肚曬太陽、開心地搖尾巴。`;
    if (species === 'okra') return `${city}天氣晴朗，盆栽秋葵迎著暖陽大口行光合作用！`;
    return `${city}出大太陽了，屋頂橘貓正攤在紅磚瓦上曬得暖呼呼打呼嚕。`;
  }
  if (species === 'dog') return `${city}多雲微涼最舒服，小柴犬戴好牽繩隨時想跟大家去公園散步。`;
  if (species === 'okra') return `${city}雲層柔和不悶熱，微風輕輕吹過秋葵葉片。`;
  return `${city}多雲涼爽，屋頂橘貓趴在木質屋脊上吹風看雲朵慢慢飄過。`;
}

export function enforceAiLensSafetyText(
  riskCategory: AiLensRiskCategory,
  summaryText: string
): string {
  const clean = summaryText.trim();
  if (riskCategory === 'medicine') {
    return clean.startsWith(MEDICINE_SAFETY_WARNING)
      ? clean
      : `${MEDICINE_SAFETY_WARNING}${clean}`;
  }
  if (riskCategory === 'wild_food') {
    return clean.startsWith(WILD_FOOD_SAFETY_WARNING)
      ? clean
      : `${WILD_FOOD_SAFETY_WARNING}${clean}`;
  }
  return clean;
}

function rollFeedDropReward(): {
  baseAmount: number;
  bonusAmount: number;
  totalAmount: number;
  isCritical: boolean;
} {
  const baseAmount = 2;
  const r = Math.random();
  if (r < 0.7) {
    return { baseAmount, bonusAmount: 0, totalAmount: baseAmount, isCritical: false };
  }
  if (r < 0.95) {
    const bonusAmount = Math.random() < 0.5 ? 1 : 2;
    return {
      baseAmount,
      bonusAmount,
      totalAmount: baseAmount + bonusAmount,
      isCritical: false,
    };
  }
  return {
    baseAmount,
    bonusAmount: 5,
    totalAmount: baseAmount + 5,
    isCritical: true,
  };
}

function applyExpGain(
  currentLevel: number,
  currentExp: number,
  gain: number
): { nextLevel: number; nextExp: number; leveledUpTo: number | null } {
  const totalExp = currentExp + gain;
  const levelsGained = Math.floor(totalExp / EXP_PER_LEVEL);
  const nextLevel = currentLevel + levelsGained;
  const nextExp = totalExp % EXP_PER_LEVEL;
  return {
    nextLevel,
    nextExp,
    leveledUpTo: levelsGained > 0 ? nextLevel : null,
  };
}

function createPermanentSouvenirRecord(
  familyId: string,
  souvenirKey: PermanentSouvenirKey,
  nowIso: string
): FamilyRoomDecorRecord {
  if (souvenirKey === 'gold_magnifier') {
    return {
      id: `dec_perm_${souvenirKey}`,
      family_id: familyId,
      item_key: 'gold_magnifier',
      name: '黃金放大鏡（永久紀念品）',
      description: '完成「百科全書」成就獲贈！陳列於屋內紀念架，不佔常規格位、永不積灰消滅。',
      slot: 'souvenir',
      feed_cost: 0,
      is_owned: true,
      is_equipped: true,
      is_permanent: true,
      unlocked_at: nowIso,
      vanished_at: null,
    };
  }
  return {
    id: `dec_perm_${souvenirKey}`,
    family_id: familyId,
    item_key: 'golden_okra',
    name: '黃金秋葵（永久紀念品）',
    description: '完成「秋葵大豐收」成就獲贈！陳列於屋內紀念架，不佔常規格位、永不積灰消滅。',
    slot: 'souvenir',
    feed_cost: 0,
    is_owned: true,
    is_equipped: true,
    is_permanent: true,
    unlocked_at: nowIso,
    vanished_at: null,
  };
}

function computeDustyDecorCount(state: MockDatabaseState, nowDate: Date): number {
  const lastMs = new Date(state.families[0].family_last_active_at).getTime();
  const idleDays = Math.max(0, Math.floor((nowDate.getTime() - lastMs) / (1000 * 60 * 60 * 24)));
  if (idleDays >= IDLE_DUST_DAYS && idleDays < IDLE_VANISH_DAYS) {
    return state.family_room_decors.filter((d) => d.is_equipped && !d.is_permanent).length;
  }
  return 0;
}

function applyAchievementsAndRewards(
  state: MockDatabaseState,
  incomingEvents: IncomingAchievementEvent[],
  actingMemberId: string,
  nowIso: string
): { nextState: MockDatabaseState; newlyUnlocked: AchievementCatalogItem[] } {
  const equippedRegularCount = state.family_room_decors.filter(
    (d) => d.is_equipped && !d.is_permanent
  ).length;
  const activeMembersCount = state.family_members.filter((m) => m.status === 'active').length;
  const currentPetLevel = state.family_pets[0]?.shared_level ?? 1;

  const evalResult = evaluateAchievementEvents({
    counters: state.achievement_counters,
    familyAchievements: state.family_achievements,
    existingEvents: state.achievement_events,
    incomingEvents,
    equippedRegularDecorsCount: equippedRegularCount,
    activeMembersCount,
    currentPetLevel,
  });

  if (evalResult.newlyUnlocked.length === 0) {
    return {
      nextState: {
        ...state,
        achievement_counters: evalResult.nextCounters,
        family_achievements: evalResult.nextFamilyAchievements,
        achievement_events: evalResult.nextEvents,
      },
      newlyUnlocked: [],
    };
  }

  let bonusFeedTotal = 0;
  let bonusSlotsTotal = 0;
  const newTransactions: FeedTransactionRecord[] = [];
  const nextDecors = [...state.family_room_decors];
  const existingTxKeys = new Set(state.feed_transactions.map((tx) => tx.idempotency_key));

  for (const unlocked of evalResult.newlyUnlocked) {
    const idempKey = `ach_reward_${unlocked.code}`;
    if (unlocked.reward_feed > 0 && !existingTxKeys.has(idempKey)) {
      existingTxKeys.add(idempKey);
      bonusFeedTotal += unlocked.reward_feed;
      newTransactions.push({
        id: `tx_ach_${unlocked.code}_${Date.now()}`,
        family_id: state.families[0].id,
        member_id: actingMemberId,
        amount: unlocked.reward_feed,
        reason: 'achievement_reward',
        idempotency_key: idempKey,
        is_critical: false,
        created_at: nowIso,
      });
    }
    if (unlocked.reward_slots > 0) {
      bonusSlotsTotal += unlocked.reward_slots;
    }
    if (
      unlocked.reward_souvenir_key &&
      !nextDecors.some((d) => d.item_key === unlocked.reward_souvenir_key)
    ) {
      nextDecors.push(
        createPermanentSouvenirRecord(state.families[0].id, unlocked.reward_souvenir_key, nowIso)
      );
    }
  }

  const nextBalance = state.families[0].feed_balance + bonusFeedTotal;

  return {
    nextState: {
      ...state,
      families: [
        {
          ...state.families[0],
          feed_balance: nextBalance,
          max_decor_slots: state.families[0].max_decor_slots + bonusSlotsTotal,
        },
      ],
      family_pets: state.family_pets.map((p) => ({
        ...p,
        food_balance: nextBalance,
      })),
      family_room_decors: nextDecors,
      feed_transactions: [...newTransactions, ...state.feed_transactions],
      achievement_counters: evalResult.nextCounters,
      family_achievements: evalResult.nextFamilyAchievements,
      achievement_events: evalResult.nextEvents,
    },
    newlyUnlocked: evalResult.newlyUnlocked,
  };
}

/**
 * 處理長輩上線活動之「無感報平安」（方案 A）：
 * - 前提：has_wellbeing_consent 必須為 true 且有有效 wellbeing_consents 紀錄；否則絕不產生通知。
 */
function applyElderActivityWellbeing(
  state: MockDatabaseState,
  actingMemberId: string,
  activityType: string,
  activitySnippet: string,
  nowDate: Date
): { nextState: MockDatabaseState; banner: SystemNotificationItem | null } {
  const member = state.family_members.find((m) => m.id === actingMemberId);
  if (!member || member.status !== 'active') {
    return { nextState: state, banner: null };
  }

  const dateKey = getSimulatedDateKey(nowDate);
  const dailyKey = makeQuotaKey(actingMemberId, dateKey);
  const existingDaily = state.user_daily_activities[dailyKey] ?? {
    user_id: actingMemberId,
    date_key: dateKey,
    activity_count: 0,
    wakeup_ping_sent: false,
    last_activity_type: activityType,
  };

  let nextWakeupSent = existingDaily.wakeup_ping_sent;
  let nextNotificationLog: NotificationLogRecord | null = null;
  let banner: SystemNotificationItem | null = null;
  let nextMembers = state.family_members;

  const activeConsent = state.wellbeing_consents.find(
    (c) => c.user_id === member.id && c.revoked_at === null
  );

  if (member.role === 'elder' && member.has_wellbeing_consent && activeConsent) {
    const nowIso = nowDate.toISOString();
    const eligibleRecipients = state.family_members.filter(
      (m) => m.status === 'active' && m.role !== 'elder' && m.receive_wellbeing_alerts
    );

    if (member.inactivity_alert_open) {
      nextMembers = state.family_members.map((m) =>
        m.id === member.id
          ? {
              ...m,
              inactivity_alert_open: false,
              inactivity_alert_count: 0,
              last_inactivity_alert_at: null,
            }
          : m
      );
      nextWakeupSent = true;

      if (eligibleRecipients.length > 0) {
        const body = `🌿 厝咪報平安：${member.display_name}剛剛上線了，一切都好。`;
        const logId = `notif_rec_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
        nextNotificationLog = {
          id: logId,
          family_id: state.families[0].id,
          elder_user_id: member.id,
          recipient_member_ids: eligibleRecipients.map((r) => r.id),
          recipient_names: eligibleRecipients.map((r) => r.display_name),
          notification_type: 'elder_recovered',
          title: '🌿 厝咪報平安',
          body,
          created_at: nowIso,
        };
        banner = {
          id: logId,
          app_title: '厝咪 ChuMi',
          title: '🌿 厝咪報平安',
          body,
          timestamp_label: '剛剛',
          category: 'elder_recovered',
          recipient_summary: `已通知：${eligibleRecipients.map((r) => r.display_name).join('、')}`,
        };
      }
    } else if (!existingDaily.wakeup_ping_sent) {
      const dailyRecipients = eligibleRecipients.filter((r) => r.daily_ping_enabled);
      nextWakeupSent = true;

      if (dailyRecipients.length > 0) {
        const body = `🐾 厝咪快報：${member.display_name}今天很有精神！${activitySnippet}，一切平平安安。`;
        const logId = `notif_wake_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
        nextNotificationLog = {
          id: logId,
          family_id: state.families[0].id,
          elder_user_id: member.id,
          recipient_member_ids: dailyRecipients.map((r) => r.id),
          recipient_names: dailyRecipients.map((r) => r.display_name),
          notification_type: 'daily_wakeup_ping',
          title: '🐾 厝咪快報',
          body,
          created_at: nowIso,
        };
        banner = {
          id: logId,
          app_title: '厝咪 ChuMi',
          title: '🐾 厝咪快報',
          body,
          timestamp_label: '剛剛',
          category: 'daily_wakeup_ping',
          recipient_summary: `已通知：${dailyRecipients.map((r) => r.display_name).join('、')}`,
        };
      }
    }
  }

  return {
    nextState: {
      ...state,
      family_members: nextMembers,
      user_daily_activities: {
        ...state.user_daily_activities,
        [dailyKey]: {
          user_id: actingMemberId,
          date_key: dateKey,
          activity_count: existingDaily.activity_count + 1,
          wakeup_ping_sent: nextWakeupSent,
          last_activity_type: activityType,
        },
      },
      notification_logs: nextNotificationLog
        ? [nextNotificationLog, ...state.notification_logs]
        : state.notification_logs,
    },
    banner,
  };
}

/**
 * 處理邀請獎勵防刷：被邀請加入的新成員完成首次 pet_care 時發放 +5 飼料（每月上限 3 次、每人僅 1 次）
 */
function applyFirstCareInviteReward(
  state: MockDatabaseState,
  memberId: string,
  nowDate: Date
): { nextState: MockDatabaseState; rewardGranted: number } {
  const member = state.family_members.find((m) => m.id === memberId);
  if (!member || !member.invited_by_invite_id || member.invite_reward_granted) {
    return { nextState: state, rewardGranted: 0 };
  }

  const currentMonth = getMonthKey(nowDate);
  const monthlyCount = state.feed_transactions.filter(
    (tx) => tx.reason === 'invite_reward' && getMonthKey(tx.created_at) === currentMonth
  ).length;

  const idempKey = `invite_reward_${memberId}`;
  const alreadyTx = state.feed_transactions.some((tx) => tx.idempotency_key === idempKey);

  if (monthlyCount >= INVITE_REWARD_MONTHLY_CAP || alreadyTx) {
    return {
      nextState: {
        ...state,
        family_members: state.family_members.map((m) =>
          m.id === memberId ? { ...m, invite_reward_granted: true } : m
        ),
      },
      rewardGranted: 0,
    };
  }

  const nowIso = nowDate.toISOString();
  const nextBalance = state.families[0].feed_balance + INVITE_REWARD_FEED;

  return {
    nextState: {
      ...state,
      families: [
        {
          ...state.families[0],
          feed_balance: nextBalance,
        },
      ],
      family_pets: state.family_pets.map((p) => ({
        ...p,
        food_balance: nextBalance,
      })),
      family_members: state.family_members.map((m) =>
        m.id === memberId ? { ...m, invite_reward_granted: true } : m
      ),
      feed_transactions: [
        {
          id: `tx_inv_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          family_id: state.families[0].id,
          member_id: memberId,
          amount: INVITE_REWARD_FEED,
          reason: 'invite_reward',
          idempotency_key: idempKey,
          is_critical: false,
          created_at: nowIso,
        },
        ...state.feed_transactions,
      ],
    },
    rewardGranted: INVITE_REWARD_FEED,
  };
}

export function createInitialMockDb(): MockDatabaseState {
  const familyId = 'fam_lin_001';
  const baseDate = new Date(BASE_SIMULATED_ISO);
  const expiresDate = new Date(baseDate.getTime() + INVITE_VALID_DAYS * 24 * 60 * 60 * 1000);
  const initialCounters = createInitialAchievementCounters();

  return {
    families: [
      {
        id: familyId,
        name: '林家老厝',
        invite_code: 'CHUM8426',
        primary_timezone: 'Asia/Taipei',
        feed_balance: 18,
        max_decor_slots: 8,
        idle_decay_destroyed_count: 0,
        family_last_active_at: '2026-11-28T08:50:00+08:00',
        created_at: '2026-09-12T08:00:00+08:00',
      },
    ],
    family_members: [
      {
        id: 'mem_elder_hualien',
        family_id: familyId,
        display_name: '花蓮阿公',
        relation_label: '阿公',
        avatar_url: createMemberAvatarSvgDataUrl('阿公', getMemberAvatarColors('mem_elder_hualien'), {
          memberId: 'mem_elder_hualien',
          role: 'elder',
        }),
        role: 'elder',
        is_admin: false,
        status: 'active',
        invited_by_invite_id: null,
        invite_reward_granted: false,
        city: '花蓮市',
        country: '台灣',
        timezone_iana: 'Asia/Taipei',
        timezone_label: 'Asia/Taipei',
        city_lat: 23.98,
        city_lng: 121.6,
        weather_code: 'sunny',
        weather_condition: '晴天',
        temperature_c: 26,
        has_wellbeing_consent: false,
        peace_of_mind_consent: false,
        inactivity_alert_hours: 36,
        alerts_paused_until: null,
        inactivity_alert_open: false,
        inactivity_alert_count: 0,
        last_inactivity_alert_at: null,
        receive_wellbeing_alerts: false,
        daily_ping_enabled: false,
        last_active_at: '2026-11-28T07:45:00+08:00',
        recent_note: '早上剛泡完高山茶，在木頭陽台看山曬太陽。',
      },
      {
        id: 'mem_youth_taipei',
        family_id: familyId,
        display_name: '台北孫女',
        relation_label: '孫女',
        avatar_url: createMemberAvatarSvgDataUrl('孫女', getMemberAvatarColors('mem_youth_taipei'), {
          memberId: 'mem_youth_taipei',
          role: 'youth',
        }),
        role: 'youth',
        is_admin: true,
        status: 'active',
        invited_by_invite_id: null,
        invite_reward_granted: false,
        city: '台北市',
        country: '台灣',
        timezone_iana: 'Asia/Taipei',
        timezone_label: 'Asia/Taipei',
        city_lat: 25.03,
        city_lng: 121.56,
        weather_code: 'rainy',
        weather_condition: '雨天',
        temperature_c: 19,
        has_wellbeing_consent: false,
        peace_of_mind_consent: false,
        inactivity_alert_hours: 36,
        alerts_paused_until: null,
        inactivity_alert_open: false,
        inactivity_alert_count: 0,
        last_inactivity_alert_at: null,
        receive_wellbeing_alerts: true,
        daily_ping_enabled: true,
        last_active_at: '2026-11-28T08:50:00+08:00',
        recent_note: '台北今天下著細雨，出門前先幫厝咪加好小魚乾。',
      },
      {
        id: 'mem_adult_australia',
        family_id: familyId,
        display_name: '澳洲阿姨',
        relation_label: '阿姨',
        avatar_url: createMemberAvatarSvgDataUrl('阿姨', getMemberAvatarColors('mem_adult_australia'), {
          memberId: 'mem_adult_australia',
          role: 'adult',
        }),
        role: 'adult',
        is_admin: false,
        status: 'active',
        invited_by_invite_id: null,
        invite_reward_granted: false,
        city: '雪梨',
        country: '澳洲',
        timezone_iana: 'Australia/Sydney',
        timezone_label: 'Australia/Sydney',
        city_lat: -33.87,
        city_lng: 151.21,
        weather_code: 'cloudy',
        weather_condition: '多雲',
        temperature_c: 22,
        has_wellbeing_consent: false,
        peace_of_mind_consent: false,
        inactivity_alert_hours: 36,
        alerts_paused_until: null,
        inactivity_alert_open: false,
        inactivity_alert_count: 0,
        last_inactivity_alert_at: null,
        receive_wellbeing_alerts: true,
        daily_ping_enabled: true,
        last_active_at: '2026-11-27T21:15:00+08:00',
        recent_note: '在雪梨港邊散步吹微風，想到花蓮老家院子的桂花。',
      },
      {
        id: 'mem_adult_taichung',
        family_id: familyId,
        display_name: '台中爸爸',
        relation_label: '爸爸',
        avatar_url: createMemberAvatarSvgDataUrl('爸爸', getMemberAvatarColors('mem_adult_taichung'), {
          memberId: 'mem_adult_taichung',
          role: 'adult',
        }),
        role: 'adult',
        is_admin: false,
        status: 'active',
        invited_by_invite_id: null,
        invite_reward_granted: false,
        city: '台中市',
        country: '台灣',
        timezone_iana: 'Asia/Taipei',
        timezone_label: 'Asia/Taipei',
        city_lat: 24.15,
        city_lng: 120.67,
        weather_code: 'cloudy',
        weather_condition: '多雲',
        temperature_c: 24,
        has_wellbeing_consent: false,
        peace_of_mind_consent: false,
        inactivity_alert_hours: 36,
        alerts_paused_until: null,
        inactivity_alert_open: false,
        inactivity_alert_count: 0,
        last_inactivity_alert_at: null,
        receive_wellbeing_alerts: true,
        daily_ping_enabled: true,
        last_active_at: '2026-11-28T08:20:00+08:00',
        recent_note: '台中今天多雲涼爽，早上剛修剪完陽台的盆栽。',
      },
      {
        id: 'mem_elder_tainan',
        family_id: familyId,
        display_name: '台南阿嬤',
        relation_label: '阿嬤',
        avatar_url: createMemberAvatarSvgDataUrl('阿嬤', getMemberAvatarColors('mem_elder_tainan'), {
          memberId: 'mem_elder_tainan',
          role: 'elder',
        }),
        role: 'elder',
        is_admin: false,
        status: 'active',
        invited_by_invite_id: null,
        invite_reward_granted: false,
        city: '台南市',
        country: '台灣',
        timezone_iana: 'Asia/Taipei',
        timezone_label: 'Asia/Taipei',
        city_lat: 22.99,
        city_lng: 120.21,
        weather_code: 'sunny',
        weather_condition: '晴朗',
        temperature_c: 28,
        has_wellbeing_consent: false,
        peace_of_mind_consent: false,
        inactivity_alert_hours: 36,
        alerts_paused_until: null,
        inactivity_alert_open: false,
        inactivity_alert_count: 0,
        last_inactivity_alert_at: null,
        receive_wellbeing_alerts: false,
        daily_ping_enabled: false,
        last_active_at: '2026-11-28T07:30:00+08:00',
        recent_note: '台南出大太陽，早上買完菜順便在巷口跟鄰居聊天。',
      },
      {
        id: 'mem_youth_kaohsiung',
        family_id: familyId,
        display_name: '高雄表哥',
        relation_label: '表哥',
        avatar_url: createMemberAvatarSvgDataUrl('表哥', getMemberAvatarColors('mem_youth_kaohsiung'), {
          memberId: 'mem_youth_kaohsiung',
          role: 'youth',
        }),
        role: 'youth',
        is_admin: false,
        status: 'active',
        invited_by_invite_id: null,
        invite_reward_granted: false,
        city: '高雄市',
        country: '台灣',
        timezone_iana: 'Asia/Taipei',
        timezone_label: 'Asia/Taipei',
        city_lat: 22.63,
        city_lng: 120.3,
        weather_code: 'sunny',
        weather_condition: '微風',
        temperature_c: 29,
        has_wellbeing_consent: false,
        peace_of_mind_consent: false,
        inactivity_alert_hours: 36,
        alerts_paused_until: null,
        inactivity_alert_open: false,
        inactivity_alert_count: 0,
        last_inactivity_alert_at: null,
        receive_wellbeing_alerts: true,
        daily_ping_enabled: false,
        last_active_at: '2026-11-28T08:05:00+08:00',
        recent_note: '高雄海風吹起來很舒服，下班準備去駁二走走。',
      },
      {
        id: 'mem_youth_tokyo',
        family_id: familyId,
        display_name: '東京二姊',
        relation_label: '二姊',
        avatar_url: createMemberAvatarSvgDataUrl('二姊', getMemberAvatarColors('mem_youth_tokyo'), {
          memberId: 'mem_youth_tokyo',
          role: 'youth',
        }),
        role: 'youth',
        is_admin: false,
        status: 'active',
        invited_by_invite_id: null,
        invite_reward_granted: false,
        city: '東京',
        country: '日本',
        timezone_iana: 'Asia/Tokyo',
        timezone_label: 'Asia/Tokyo',
        city_lat: 35.68,
        city_lng: 139.65,
        weather_code: 'rainy',
        weather_condition: '小雨',
        temperature_c: 16,
        has_wellbeing_consent: false,
        peace_of_mind_consent: false,
        inactivity_alert_hours: 36,
        alerts_paused_until: null,
        inactivity_alert_open: false,
        inactivity_alert_count: 0,
        last_inactivity_alert_at: null,
        receive_wellbeing_alerts: true,
        daily_ping_enabled: true,
        last_active_at: '2026-11-28T08:30:00+08:00',
        recent_note: '東京今天飄著小雨微涼，喝杯熱咖啡想起大家。',
      },
      {
        id: 'mem_adult_sf',
        family_id: familyId,
        display_name: '舊金山舅舅',
        relation_label: '舅舅',
        avatar_url: createMemberAvatarSvgDataUrl('舅舅', getMemberAvatarColors('mem_adult_sf'), {
          memberId: 'mem_adult_sf',
          role: 'adult',
        }),
        role: 'adult',
        is_admin: false,
        status: 'active',
        invited_by_invite_id: null,
        invite_reward_granted: false,
        city: '舊金山',
        country: '美國',
        timezone_iana: 'America/Los_Angeles',
        timezone_label: 'America/Los_Angeles',
        city_lat: 37.77,
        city_lng: -122.42,
        weather_code: 'cloudy',
        weather_condition: '晴時多雲',
        temperature_c: 14,
        has_wellbeing_consent: false,
        peace_of_mind_consent: false,
        inactivity_alert_hours: 36,
        alerts_paused_until: null,
        inactivity_alert_open: false,
        inactivity_alert_count: 0,
        last_inactivity_alert_at: null,
        receive_wellbeing_alerts: true,
        daily_ping_enabled: true,
        last_active_at: '2026-11-28T06:40:00+08:00',
        recent_note: '舊金山傍晚晴時多雲有點涼，去港邊散步拍了風景。',
      },
    ],
    family_pets: [
      {
        id: 'pet_chumi_001',
        family_id: familyId,
        name: '厝咪',
        species: 'cat',
        shared_level: 3,
        shared_exp: 40,
        relay_stage: 'awaiting_stage_a',
        stage_a_user_id: null,
        stage_a_completed_at: null,
        last_proxy_care_at: null,
        species_state: {
          experienced_species: ['cat'],
          okra_phase: 'sprout',
          okra_harvest_count: 0,
          dog_visited_cities: ['花蓮市'],
        },
        mood_state: 'cozy',
        food_balance: 18,
        total_feedings: 42,
        last_fed_at: '2026-11-28T08:50:00+08:00',
        last_fed_by_member_id: 'mem_youth_taipei',
        updated_at: '2026-11-28T08:50:00+08:00',
      },
    ],
    family_room_decors: [
      {
        id: 'dec_lantern',
        family_id: familyId,
        item_key: 'red_lantern',
        name: '屋簷暖燈籠',
        description: '懸在屋簷下的紅暖燈籠，傍晚亮起像回到花蓮老家。',
        slot: 'eaves',
        feed_cost: 4,
        is_owned: true,
        is_equipped: true,
        is_permanent: false,
        unlocked_at: '2026-09-15T10:00:00+08:00',
        vanished_at: null,
      },
      {
        id: 'dec_fern',
        family_id: familyId,
        item_key: 'potted_fern',
        name: '窗台山蘇盆栽',
        description: '阿公最喜歡的翠綠小盆栽，擺在木窗台曬微風。',
        slot: 'windowsill',
        feed_cost: 4,
        is_owned: true,
        is_equipped: true,
        is_permanent: false,
        unlocked_at: '2026-09-22T14:20:00+08:00',
        vanished_at: null,
      },
      {
        id: 'dec_tea',
        family_id: familyId,
        item_key: 'tea_mug',
        name: '屋角熱烏龍茶杯',
        description: '冒著淡淡茶香的陶土馬克杯，陪大家一起歇口氣。',
        slot: 'roof_corner',
        feed_cost: 5,
        is_owned: true,
        is_equipped: true,
        is_permanent: false,
        unlocked_at: '2026-10-05T09:10:00+08:00',
        vanished_at: null,
      },
      {
        id: 'dec_chime',
        family_id: familyId,
        item_key: 'wind_chime',
        name: '玻璃小風鈴',
        description: '掛在屋簷掛鉤上，起風時發出清脆聲響。',
        slot: 'sky',
        feed_cost: 4,
        is_owned: false,
        is_equipped: false,
        is_permanent: false,
        unlocked_at: null,
        vanished_at: null,
      },
      {
        id: 'dec_rattan',
        family_id: familyId,
        item_key: 'rattan_chair',
        name: '懷舊藤編小椅',
        description: '放在老厝門廊曬太陽的古早味竹藤椅。',
        slot: 'porch',
        feed_cost: 6,
        is_owned: false,
        is_equipped: false,
        is_permanent: false,
        unlocked_at: null,
        vanished_at: null,
      },
      {
        id: 'dec_stars',
        family_id: familyId,
        item_key: 'paper_star',
        name: '屋脊暖光串燈',
        description: '沿著屋脊掛上的暖黃小燈泡，夜裡特別溫馨。',
        slot: 'ridge',
        feed_cost: 8,
        is_owned: false,
        is_equipped: false,
        is_permanent: false,
        unlocked_at: null,
        vanished_at: null,
      },
      {
        id: 'dec_persimmon',
        family_id: familyId,
        item_key: 'persimmon_tray',
        name: '柿餅茶點盤',
        description: '門廊小桌上的新竹柿餅與花生糖，留給回家的孩子。',
        slot: 'porch',
        feed_cost: 5,
        is_owned: false,
        is_equipped: false,
        is_permanent: false,
        unlocked_at: null,
        vanished_at: null,
      },
      {
        id: 'dec_bamboo',
        family_id: familyId,
        item_key: 'bamboo_curtain',
        name: '手工細竹簾',
        description: '垂在木窗邊透進柔和日影的古早味竹簾。',
        slot: 'eaves',
        feed_cost: 6,
        is_owned: false,
        is_equipped: false,
        is_permanent: false,
        unlocked_at: null,
        vanished_at: null,
      },
    ],
    pet_care_logs: [
      {
        id: 'care_seed_002',
        family_id: familyId,
        member_id: 'mem_youth_taipei',
        species: 'cat',
        stage: 'stage_b',
        action_type: 'play_cat',
        action_label: '逗貓棒互動',
        exp_gained: 30,
        feed_delta: 0,
        is_proxy_care: false,
        okra_phase_after: null,
        leveled_up_to: null,
        created_at: '2026-11-28T08:50:00+08:00',
      },
      {
        id: 'care_seed_001',
        family_id: familyId,
        member_id: 'mem_elder_hualien',
        species: 'cat',
        stage: 'stage_a',
        action_type: 'feed_cat',
        action_label: '餵食放飯',
        exp_gained: 10,
        feed_delta: -2,
        is_proxy_care: false,
        okra_phase_after: null,
        leveled_up_to: null,
        created_at: '2026-11-28T07:45:00+08:00',
      },
    ],
    globe_snapshots: [
      {
        id: 'snap_seed_hualien',
        family_id: familyId,
        member_id: 'mem_elder_hualien',
        image_url: SAMPLE_SNAPSHOT_PHOTOS[0].imageUrl,
        caption: '花蓮早上的山景真清楚，泡了一杯高山烏龍，精神很好喔！',
        city: '花蓮市',
        city_lat: 23.98,
        city_lng: 121.6,
        weather_code: 'sunny',
        weather_condition: '晴天',
        temperature_c: 26,
        feed_awarded: 1,
        moderation_status: 'visible',
        created_at: '2026-11-28T07:45:00+08:00',
      },
      {
        id: 'snap_seed_taipei',
        family_id: familyId,
        member_id: 'mem_youth_taipei',
        image_url: SAMPLE_SNAPSHOT_PHOTOS[1].imageUrl,
        caption: '台北今天下細雨涼涼的，在窗邊喝杯熱奶茶，阿公記得多添一件薄外套喔。',
        city: '台北市',
        city_lat: 25.03,
        city_lng: 121.56,
        weather_code: 'rainy',
        weather_condition: '雨天',
        temperature_c: 19,
        feed_awarded: 1,
        moderation_status: 'visible',
        created_at: '2026-11-28T08:40:00+08:00',
      },
      {
        id: 'snap_seed_sydney',
        family_id: familyId,
        member_id: 'mem_adult_australia',
        image_url: SAMPLE_SNAPSHOT_PHOTOS[2].imageUrl,
        caption: '雪梨午後多雲很舒服，去港邊散步拍張風景給大家看看。',
        city: '雪梨',
        city_lat: -33.87,
        city_lng: 151.21,
        weather_code: 'cloudy',
        weather_condition: '多雲',
        temperature_c: 22,
        feed_awarded: 1,
        moderation_status: 'visible',
        created_at: '2026-11-27T21:15:00+08:00',
      },
      {
        id: 'snap_seed_taichung',
        family_id: familyId,
        member_id: 'mem_adult_taichung',
        image_url: SAMPLE_SNAPSHOT_PHOTOS[0].imageUrl,
        caption: '台中今天多雲涼爽很舒服，早上泡壺茶看看綠意，祝大家週末愉快！',
        city: '台中市',
        city_lat: 24.15,
        city_lng: 120.67,
        weather_code: 'cloudy',
        weather_condition: '多雲',
        temperature_c: 24,
        feed_awarded: 1,
        moderation_status: 'visible',
        created_at: '2026-11-28T08:20:00+08:00',
      },
      {
        id: 'snap_seed_tokyo',
        family_id: familyId,
        member_id: 'mem_youth_tokyo',
        image_url: SAMPLE_SNAPSHOT_PHOTOS[1].imageUrl,
        caption: '東京下起綿綿小雨只有 16 度，在窗邊喝杯熱飲聽雨聲，好想念家裡的熱湯。',
        city: '東京',
        city_lat: 35.68,
        city_lng: 139.65,
        weather_code: 'rainy',
        weather_condition: '小雨',
        temperature_c: 16,
        feed_awarded: 1,
        moderation_status: 'visible',
        created_at: '2026-11-28T08:30:00+08:00',
      },
      {
        id: 'snap_seed_sf',
        family_id: familyId,
        member_id: 'mem_adult_sf',
        image_url: SAMPLE_SNAPSHOT_PHOTOS[2].imageUrl,
        caption: '舊金山晴時多雲 14 度微涼，趁空去港邊步道走走跟家人報個平安！',
        city: '舊金山',
        city_lat: 37.77,
        city_lng: -122.42,
        weather_code: 'cloudy',
        weather_condition: '晴時多雲',
        temperature_c: 14,
        feed_awarded: 1,
        moderation_status: 'visible',
        created_at: '2026-11-28T06:40:00+08:00',
      },
      {
        id: 'snap_seed_tainan',
        family_id: familyId,
        member_id: 'mem_elder_tainan',
        image_url: SAMPLE_SNAPSHOT_PHOTOS[0].imageUrl,
        caption: '台南早安出大太陽囉！吃完熱騰騰早點在院子曬太陽，祝大家一天平安順心。',
        city: '台南市',
        city_lat: 22.99,
        city_lng: 120.21,
        weather_code: 'sunny',
        weather_condition: '晴朗',
        temperature_c: 28,
        feed_awarded: 1,
        moderation_status: 'visible',
        created_at: '2026-11-28T07:30:00+08:00',
      },
      {
        id: 'snap_seed_kaohsiung',
        family_id: familyId,
        member_id: 'mem_youth_kaohsiung',
        image_url: SAMPLE_SNAPSHOT_PHOTOS[2].imageUrl,
        caption: '高雄港邊微風好涼爽，趁空到駁二散步拍張藍天海景跟大家分享！',
        city: '高雄市',
        city_lat: 22.63,
        city_lng: 120.3,
        weather_code: 'sunny',
        weather_condition: '微風',
        temperature_c: 29,
        feed_awarded: 1,
        moderation_status: 'visible',
        created_at: '2026-11-28T08:05:00+08:00',
      },
    ],
    snapshot_interactions: [
      {
        id: 'inter_seed_001',
        family_id: familyId,
        snapshot_id: 'snap_seed_hualien',
        member_id: 'mem_youth_taipei',
        interaction_type: 'text',
        text_content: '阿公的陽台山蘇長得好翠綠！這週末回去陪你一起喝茶。',
        audio_url: null,
        audio_duration_sec: null,
        is_simulated_audio: false,
        moderation_status: 'visible',
        created_at: '2026-11-28T08:15:00+08:00',
      },
      {
        id: 'inter_seed_002',
        family_id: familyId,
        snapshot_id: 'snap_seed_sydney',
        member_id: 'mem_elder_hualien',
        interaction_type: 'voice',
        text_content: null,
        audio_url: null,
        audio_duration_sec: 4,
        is_simulated_audio: true,
        moderation_status: 'visible',
        created_at: '2026-11-28T07:55:00+08:00',
      },
    ],
    content_reports: [],
    wellbeing_consents: [],
    notification_logs: [],
    user_daily_activities: {},
    achievements: ACHIEVEMENTS_CATALOG,
    family_achievements: createInitialFamilyAchievements(familyId, initialCounters),
    achievement_events: [],
    achievement_counters: initialCounters,
    family_invites: [
      {
        id: 'inv_seed_001',
        family_id: familyId,
        code: 'CHUM8426',
        created_by_member_id: 'mem_youth_taipei',
        max_uses: INVITE_MAX_USES,
        used_count: 0,
        expires_at: expiresDate.toISOString(),
        is_active: true,
        created_at: BASE_SIMULATED_ISO,
      },
    ],
    feed_transactions: [
      {
        id: 'tx_seed_001',
        family_id: familyId,
        member_id: 'mem_elder_hualien',
        amount: 2,
        reason: 'ai_lens_drop',
        idempotency_key: 'seed_req_001',
        is_critical: false,
        created_at: '2026-11-27T15:10:00+08:00',
      },
    ],
    ai_lens_logs: [
      {
        id: 'lens_seed_001',
        family_id: familyId,
        member_id: 'mem_elder_hualien',
        client_request_id: 'seed_req_001',
        question: '這台除濕機要按哪一顆開始除濕？',
        detected_item_name: '除濕機控制面板',
        risk_category: 'general',
        ai_summary_text:
          '這是家裡常見的除濕機按鍵面板。按最右邊的電源鍵開機後，選擇「舒適除濕」就會自動調節濕度，水箱滿了會亮紅燈提醒倒水喔。',
        feed_awarded: 2,
        bonus_amount: 0,
        is_critical: false,
        thumbnail_data_url: null,
        created_at: '2026-11-27T15:10:00+08:00',
      },
    ],
    member_daily_quotas: {},
    last_vanished_decor_names: [],
  };
}

export function formatSimulatedDateZh(isoOrDate: Date): string {
  const weekdays = ['日', '一', '二', '三', '四', '五', '六'];
  const y = isoOrDate.getFullYear();
  const m = String(isoOrDate.getMonth() + 1).padStart(2, '0');
  const d = String(isoOrDate.getDate()).padStart(2, '0');
  const w = weekdays[isoOrDate.getDay()];
  const hh = String(isoOrDate.getHours()).padStart(2, '0');
  const mm = String(isoOrDate.getMinutes()).padStart(2, '0');
  return `${y}/${m}/${d}（週${w}）${hh}:${mm}`;
}

export function formatRelativeTimeZh(targetIso: string, nowDate: Date): string {
  const diffMs = nowDate.getTime() - new Date(targetIso).getTime();
  if (diffMs < 60 * 1000) return '剛剛';
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  if (diffHours < 1) {
    const mins = Math.max(1, Math.floor(diffMs / (1000 * 60)));
    return `${mins} 分鐘前`;
  }
  if (diffHours < 24) return `${diffHours} 小時前`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} 天前`;
}

export interface MockDbContextValue {
  db: MockDatabaseState;
  currentFamily: FamilyRecord;
  currentMember: FamilyMemberRecord;
  currentPet: FamilyPetRecord;
  currentMemberId: string;
  activeMembers: FamilyMemberRecord[];
  pendingMembers: FamilyMemberRecord[];
  latestActiveInvite: FamilyInviteRecord | null;
  simulatedNow: Date;
  simulatedDateKey: string;
  simulatedDateLabel: string;
  currentMemberDailyQuota: DailyQuotaRecord;
  familyIdleDays: number;
  elderIdleDays: number;
  idleDecayStage: IdleDecayStage;
  effectivePetMood: PetMoodState;
  stageBAvailability: StageBAvailability;
  activeNotification: SystemNotificationItem | null;
  activeAchievementToast: AchievementToastItem | null;
  switchMember: (memberId: string) => void;
  advanceTimeHours: (hours: number) => void;
  resetTime: () => void;
  switchPetSpecies: (species: PetSpecies) => ActionResult;
  performStageACare: (action: PetStageAAction) => ActionResult;
  performStageBCare: (action: PetStageBAction) => ActionResult;
  purchaseDecor: (decorId: string) => ActionResult;
  toggleDecor: (decorId: string) => ActionResult;
  dustOffRoom: () => ActionResult;
  recordGlobeViewActivity: () => void;
  postGlobeSnapshot: (input: { imageUrl: string; caption: string }) => SnapshotPostResult;
  postSnapshotInteraction: (input: {
    snapshotId: string;
    interactionType: 'voice' | 'text';
    textContent?: string;
    audioUrl?: string | null;
    audioDurationSec?: number | null;
    isSimulatedAudio?: boolean;
  }) => ActionResult;
  reportAndHideContent: (input: {
    targetType: 'snapshot' | 'interaction';
    targetId: string;
    reason?: string;
  }) => ActionResult;
  feedPet: () => ActionResult;
  refillFoodSample: () => void;
  setElderWellbeingConsent: (consented: boolean) => ActionResult;
  setElderInactivityHours: (hours: InactivityAlertHours) => ActionResult;
  pauseElderWellbeingAlerts: (days: number) => ActionResult;
  updateReceiverWellbeingPrefs: (prefs: {
    receive_wellbeing_alerts?: boolean;
    daily_ping_enabled?: boolean;
  }) => void;
  togglePeaceOfMindConsent: (memberId: string) => void;
  triggerPeaceOfMindNotification: (variant?: 'checkin' | 'idle_reminder') => ActionResult;
  dismissNotification: () => void;
  dismissAchievementToast: () => void;
  generateFamilyInviteCode: () => ActionResult;
  joinFamilyWithInviteCode: (input: {
    code: string;
    displayName: string;
    role: MemberRole;
    city: string;
  }) => ActionResult;
  approvePendingMember: (memberId: string) => ActionResult;
  rejectPendingMember: (memberId: string) => ActionResult;
  reserveAiLensScanSlot: () => { ok: boolean; message?: string; memberId: string; dateKey: string };
  refundAiLensScanSlot: (memberId: string, dateKey: string) => void;
  recordAiLensSuccess: (input: AiLensSuccessInput) => AiLensRewardOutcome;
}

const MockDbContext = createContext<MockDbContextValue | null>(null);

export function MockDbProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<MockDatabaseState>(() => createInitialMockDb());
  const [currentMemberId, setCurrentMemberId] = useState<string>('mem_elder_hualien');
  const [simulatedNow, setSimulatedNow] = useState<Date>(() => new Date(BASE_SIMULATED_ISO));
  const [activeNotification, setActiveNotification] = useState<SystemNotificationItem | null>(null);
  const [activeAchievementToast, setActiveAchievementToast] = useState<AchievementToastItem | null>(
    null
  );

  const dbRef = useRef(db);
  dbRef.current = db;

  /** 同步提交狀態，避免 React updater 競態導致外部 banner / toast 讀到 null */
  const commitDb = useCallback((nextState: MockDatabaseState) => {
    dbRef.current = nextState;
    setDb(nextState);
  }, []);

  const currentFamily = db.families[0];

  const activeMembers = useMemo(
    () => db.family_members.filter((m) => m.status === 'active'),
    [db.family_members]
  );

  const pendingMembers = useMemo(
    () => db.family_members.filter((m) => m.status === 'pending'),
    [db.family_members]
  );

  const currentMember = useMemo(
    () =>
      activeMembers.find((m) => m.id === currentMemberId) ??
      activeMembers[0] ??
      db.family_members[0],
    [activeMembers, currentMemberId, db.family_members]
  );

  const latestActiveInvite = useMemo(
    () => db.family_invites.find((inv) => inv.is_active) ?? db.family_invites[0] ?? null,
    [db.family_invites]
  );

  const currentPet = db.family_pets[0];

  const simulatedDateKey = useMemo(() => getSimulatedDateKey(simulatedNow), [simulatedNow]);

  const currentMemberDailyQuota: DailyQuotaRecord = useMemo(() => {
    const key = makeQuotaKey(currentMember.id, simulatedDateKey);
    return db.member_daily_quotas[key] ?? emptyDailyQuota();
  }, [db.member_daily_quotas, currentMember.id, simulatedDateKey]);

  const familyIdleDays = useMemo(() => {
    const latestActiveMs = new Date(currentFamily.family_last_active_at).getTime();
    const diffMs = simulatedNow.getTime() - latestActiveMs;
    return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
  }, [currentFamily.family_last_active_at, simulatedNow]);

  const elderIdleDays = useMemo(() => {
    const elder = activeMembers.find((m) => m.role === 'elder');
    if (!elder) return 0;
    const diffMs = simulatedNow.getTime() - new Date(elder.last_active_at).getTime();
    return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
  }, [activeMembers, simulatedNow]);

  const idleDecayStage: IdleDecayStage = useMemo(() => {
    if (familyIdleDays >= IDLE_VANISH_DAYS) return 3;
    if (familyIdleDays >= IDLE_DUST_DAYS) return 2;
    return 1;
  }, [familyIdleDays]);

  const effectivePetMood: PetMoodState = useMemo(() => {
    if (familyIdleDays >= IDLE_VANISH_DAYS) return 'missing_family';
    if (familyIdleDays >= IDLE_DUST_DAYS || currentPet.relay_stage === 'awaiting_stage_b') {
      return 'sleepy';
    }
    return currentPet.mood_state;
  }, [familyIdleDays, currentPet.relay_stage, currentPet.mood_state]);

  const stageBAvailability: StageBAvailability = useMemo(() => {
    if (currentPet.relay_stage !== 'awaiting_stage_b') {
      return {
        canAct: false,
        isProxyCare: false,
        expPreview: STAGE_B_STANDARD_EXP,
        hoursRemainingForProxy: 0,
        reasonMessage: '請先完成階段 A 基礎補給。',
      };
    }

    const isSingleMemberFamily = activeMembers.length <= 1;
    const isSameUser = currentPet.stage_a_user_id === currentMember.id;

    if (!isSameUser) {
      return {
        canAct: true,
        isProxyCare: false,
        expPreview: STAGE_B_STANDARD_EXP,
        hoursRemainingForProxy: 0,
        reasonMessage: null,
      };
    }

    if (isSingleMemberFamily) {
      const windowMs = PROXY_CARE_WAIT_HOURS * 60 * 60 * 1000;
      const nowMs = simulatedNow.getTime();
      const recentProxyLogs = db.pet_care_logs.filter((log) => {
        if (!log.is_proxy_care) return false;
        const t = new Date(log.created_at).getTime();
        return nowMs >= t && nowMs - t < windowMs;
      });

      if (recentProxyLogs.length >= SINGLE_MEMBER_PROXY_CAP_24H) {
        const oldestMs = Math.min(...recentProxyLogs.map((l) => new Date(l.created_at).getTime()));
        const waitHours = Math.max(1, Math.ceil((oldestMs + windowMs - nowMs) / (1000 * 60 * 60)));
        return {
          canAct: false,
          isProxyCare: true,
          expPreview: STAGE_B_PROXY_EXP,
          hoursRemainingForProxy: waitHours,
          reasonMessage: `單人家族滾動 24 小時內愛心代班上限為 ${SINGLE_MEMBER_PROXY_CAP_24H} 次，請約 ${waitHours} 小時後再試。`,
        };
      }

      return {
        canAct: true,
        isProxyCare: true,
        expPreview: STAGE_B_PROXY_EXP,
        hoursRemainingForProxy: 0,
        reasonMessage: `單人家族可直接啟動愛心代班（+15 EXP，24 小時內已用 ${recentProxyLogs.length}/${SINGLE_MEMBER_PROXY_CAP_24H} 次）。`,
      };
    }

    const stageATime = currentPet.stage_a_completed_at
      ? new Date(currentPet.stage_a_completed_at).getTime()
      : simulatedNow.getTime();
    const hoursElapsed = Math.max(0, (simulatedNow.getTime() - stageATime) / (1000 * 60 * 60));

    if (hoursElapsed < PROXY_CARE_WAIT_HOURS) {
      const remaining = Math.max(1, Math.ceil(PROXY_CARE_WAIT_HOURS - hoursElapsed));
      return {
        canAct: false,
        isProxyCare: false,
        expPreview: STAGE_B_PROXY_EXP,
        hoursRemainingForProxy: remaining,
        reasonMessage: '現在輪到其他家人接棒囉！滿 24 小時後可啟動愛心代班',
      };
    }

    if (currentPet.last_proxy_care_at) {
      const hoursSinceLastProxy =
        (simulatedNow.getTime() - new Date(currentPet.last_proxy_care_at).getTime()) /
        (1000 * 60 * 60);
      if (hoursSinceLastProxy < PROXY_CARE_WAIT_HOURS) {
        const waitMore = Math.max(1, Math.ceil(PROXY_CARE_WAIT_HOURS - hoursSinceLastProxy));
        return {
          canAct: false,
          isProxyCare: true,
          expPreview: STAGE_B_PROXY_EXP,
          hoursRemainingForProxy: waitMore,
          reasonMessage: `多人家族 24 小時內愛心代班上限為 1 次，請等待家人接棒（或約 ${waitMore} 小時後再試）。`,
        };
      }
    }

    return {
      canAct: true,
      isProxyCare: true,
      expPreview: STAGE_B_PROXY_EXP,
      hoursRemainingForProxy: 0,
      reasonMessage: '已滿 24 小時，可啟動愛心代班完成本次接力（經驗值折半為 +15 EXP）。',
    };
  }, [currentPet, currentMember.id, activeMembers.length, db.pet_care_logs, simulatedNow]);

  const simulatedDateLabel = useMemo(() => formatSimulatedDateZh(simulatedNow), [simulatedNow]);

  const emitAchievementCelebration = useCallback((items: AchievementCatalogItem[]) => {
    if (items.length === 0) return;
    const first = items[0];
    const extraCount = items.length > 1 ? `（共解鎖 ${items.length} 項成就）` : '';
    const rewardSummary = items
      .map((it) => `${it.title}：${formatAchievementRewardLabel(it)}`)
      .join(' ｜ ');

    setActiveAchievementToast({
      id: `ach_toast_${Date.now()}_${first.code}`,
      code: first.code,
      title: `${first.title}${extraCount}`,
      rewardSummary,
    });
  }, []);

  const dismissNotification = useCallback(() => {
    setActiveNotification(null);
  }, []);

  const dismissAchievementToast = useCallback(() => {
    setActiveAchievementToast(null);
  }, []);

  const switchMember = useCallback((memberId: string) => {
    setCurrentMemberId(memberId);
  }, []);

  const setElderWellbeingConsent = useCallback(
    (consented: boolean): ActionResult => {
      const prev = dbRef.current;
      const target = prev.family_members.find((m) => m.id === currentMember.id);
      if (!target || target.role !== 'elder') {
        return { ok: false, message: '僅長輩身分可變更報平安同意設定。' };
      }

      const nowIso = simulatedNow.toISOString();

      if (consented) {
        const consentId = `wc_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
        const nextState: MockDatabaseState = {
          ...prev,
          wellbeing_consents: [
            {
              id: consentId,
              user_id: target.id,
              family_id: prev.families[0].id,
              consent_version: WELLBEING_CONSENT_VERSION,
              consented_at: nowIso,
              revoked_at: null,
              inactivity_alert_hours: target.inactivity_alert_hours,
              alerts_paused_until: null,
            },
            ...prev.wellbeing_consents.map((c) =>
              c.user_id === target.id && c.revoked_at === null ? { ...c, revoked_at: nowIso } : c
            ),
          ],
          family_members: prev.family_members.map((m) =>
            m.id === target.id
              ? {
                  ...m,
                  has_wellbeing_consent: true,
                  peace_of_mind_consent: true,
                  inactivity_alert_open: false,
                  inactivity_alert_count: 0,
                  last_inactivity_alert_at: null,
                  alerts_paused_until: null,
                }
              : m
          ),
        };
        commitDb(nextState);

        return {
          ok: true,
          message: `已同意開啟無感報平安（版本 ${WELLBEING_CONSENT_VERSION}），之後每日首次使用厝咪會安心通知家人。`,
        };
      }

      const nextState: MockDatabaseState = {
        ...prev,
        wellbeing_consents: prev.wellbeing_consents.map((c) =>
          c.user_id === target.id && c.revoked_at === null ? { ...c, revoked_at: nowIso } : c
        ),
        family_members: prev.family_members.map((m) =>
          m.id === target.id
            ? {
                ...m,
                has_wellbeing_consent: false,
                peace_of_mind_consent: false,
                inactivity_alert_open: false,
                inactivity_alert_count: 0,
                last_inactivity_alert_at: null,
                alerts_paused_until: null,
              }
            : m
        ),
      };
      commitDb(nextState);
      setActiveNotification(null);

      return {
        ok: true,
        message: '已關閉無感報平安並撤銷同意，所有推播已立即停止且清除警報狀態。',
      };
    },
    [currentMember.id, simulatedNow, commitDb]
  );

  const togglePeaceOfMindConsent = useCallback(
    (memberId: string) => {
      const prev = dbRef.current;
      const target = prev.family_members.find((m) => m.id === memberId);
      if (!target || target.role !== 'elder') return;
      const nowIso = simulatedNow.toISOString();
      const nextVal = !target.has_wellbeing_consent;

      if (nextVal) {
        commitDb({
          ...prev,
          wellbeing_consents: [
            {
              id: `wc_${Date.now()}`,
              user_id: target.id,
              family_id: prev.families[0].id,
              consent_version: WELLBEING_CONSENT_VERSION,
              consented_at: nowIso,
              revoked_at: null,
              inactivity_alert_hours: target.inactivity_alert_hours,
              alerts_paused_until: null,
            },
            ...prev.wellbeing_consents,
          ],
          family_members: prev.family_members.map((m) =>
            m.id === target.id
              ? {
                  ...m,
                  has_wellbeing_consent: true,
                  peace_of_mind_consent: true,
                  inactivity_alert_open: false,
                  inactivity_alert_count: 0,
                  last_inactivity_alert_at: null,
                }
              : m
          ),
        });
      } else {
        commitDb({
          ...prev,
          wellbeing_consents: prev.wellbeing_consents.map((c) =>
            c.user_id === target.id && c.revoked_at === null ? { ...c, revoked_at: nowIso } : c
          ),
          family_members: prev.family_members.map((m) =>
            m.id === target.id
              ? {
                  ...m,
                  has_wellbeing_consent: false,
                  peace_of_mind_consent: false,
                  inactivity_alert_open: false,
                  inactivity_alert_count: 0,
                  last_inactivity_alert_at: null,
                  alerts_paused_until: null,
                }
              : m
          ),
        });
        setActiveNotification(null);
      }
    },
    [simulatedNow, commitDb]
  );

  const setElderInactivityHours = useCallback(
    (hours: InactivityAlertHours): ActionResult => {
      if (currentMember.role !== 'elder') {
        return { ok: false, message: '僅長輩本人可調整靜音關懷時數。' };
      }
      const prev = dbRef.current;
      commitDb({
        ...prev,
        family_members: prev.family_members.map((m) =>
          m.id === currentMember.id ? { ...m, inactivity_alert_hours: hours } : m
        ),
        wellbeing_consents: prev.wellbeing_consents.map((c) =>
          c.user_id === currentMember.id && c.revoked_at === null
            ? { ...c, inactivity_alert_hours: hours }
            : c
        ),
      });
      return {
        ok: true,
        message: `已將靜音關懷提醒時數設為 ${hours} 小時。`,
      };
    },
    [currentMember.id, currentMember.role, commitDb]
  );

  const pauseElderWellbeingAlerts = useCallback(
    (days: number): ActionResult => {
      if (currentMember.role !== 'elder') {
        return { ok: false, message: '僅長輩本人可設定暫停關懷期間。' };
      }
      const pausedUntil =
        days > 0
          ? new Date(simulatedNow.getTime() + days * 24 * 60 * 60 * 1000).toISOString()
          : null;

      const prev = dbRef.current;
      commitDb({
        ...prev,
        family_members: prev.family_members.map((m) =>
          m.id === currentMember.id
            ? {
                ...m,
                alerts_paused_until: pausedUntil,
                inactivity_alert_open: days > 0 ? false : m.inactivity_alert_open,
              }
            : m
        ),
        wellbeing_consents: prev.wellbeing_consents.map((c) =>
          c.user_id === currentMember.id && c.revoked_at === null
            ? { ...c, alerts_paused_until: pausedUntil }
            : c
        ),
      });

      return {
        ok: true,
        message:
          days > 0
            ? `已設定暫停靜音關懷 ${days} 天（至 ${formatSimulatedDateZh(new Date(pausedUntil!))}），外出旅遊或休息不打擾。`
            : '已提前結束暫停，恢復正常靜音關懷守護。',
      };
    },
    [currentMember.id, currentMember.role, simulatedNow, commitDb]
  );

  const updateReceiverWellbeingPrefs = useCallback(
    (prefs: { receive_wellbeing_alerts?: boolean; daily_ping_enabled?: boolean }) => {
      const prev = dbRef.current;
      commitDb({
        ...prev,
        family_members: prev.family_members.map((m) => {
          if (m.id !== currentMember.id) return m;
          const nextReceive = prefs.receive_wellbeing_alerts ?? m.receive_wellbeing_alerts;
          const nextDaily = nextReceive
            ? (prefs.daily_ping_enabled ?? m.daily_ping_enabled)
            : false;
          return {
            ...m,
            receive_wellbeing_alerts: nextReceive,
            daily_ping_enabled: nextDaily,
          };
        }),
      });
    },
    [currentMember.id, commitDb]
  );

  const triggerPeaceOfMindNotification = useCallback(
    (variant?: 'checkin' | 'idle_reminder'): ActionResult => {
      const snapshot = dbRef.current;
      const elder = snapshot.family_members.find(
        (m) => m.role === 'elder' && m.status === 'active'
      );
      if (!elder || !elder.has_wellbeing_consent) {
        return {
          ok: false,
          message:
            '長輩尚未同意開啟無感報平安（方案 A 預設關閉），系統依隱私規範不會產生任何通知。請先切換至長輩身分勾選同意。',
        };
      }

      const eligibleRecipients = snapshot.family_members.filter(
        (m) => m.status === 'active' && m.role !== 'elder' && m.receive_wellbeing_alerts
      );
      if (eligibleRecipients.length === 0) {
        return {
          ok: false,
          message: '目前沒有已開啟「接收長輩報平安」的家人。',
        };
      }

      const nowIso = simulatedNow.toISOString();
      const logId = `notif_demo_${Date.now()}`;

      if (variant === 'idle_reminder') {
        const body = `💛 厝咪溫柔提醒：已經 ${elder.inactivity_alert_hours} 小時沒看到${elder.display_name}上線囉，有空可以打通電話聽聽他的聲音。`;
        const logEntry: NotificationLogRecord = {
          id: logId,
          family_id: snapshot.families[0].id,
          elder_user_id: elder.id,
          recipient_member_ids: eligibleRecipients.map((r) => r.id),
          recipient_names: eligibleRecipients.map((r) => r.display_name),
          notification_type: 'inactivity_alert',
          title: '💛 厝咪溫柔提醒',
          body,
          created_at: nowIso,
        };
        commitDb({
          ...snapshot,
          family_members: snapshot.family_members.map((m) =>
            m.id === elder.id
              ? {
                  ...m,
                  inactivity_alert_open: true,
                  inactivity_alert_count: Math.min(
                    INACTIVITY_ALERT_MAX_CONSECUTIVE,
                    m.inactivity_alert_count + 1
                  ),
                  last_inactivity_alert_at: nowIso,
                }
              : m
          ),
          notification_logs: [logEntry, ...snapshot.notification_logs],
        });
        setActiveNotification({
          id: logId,
          app_title: '厝咪 ChuMi',
          title: '💛 厝咪溫柔提醒',
          body,
          timestamp_label: '模擬通知',
          category: 'inactivity_alert',
          recipient_summary: `已通知：${eligibleRecipients.map((r) => r.display_name).join('、')}`,
        });
        return { ok: true, message: '已送出模擬「靜音關懷提醒」通知。' };
      }

      const dailyRecipients = eligibleRecipients.filter((r) => r.daily_ping_enabled);
      if (dailyRecipients.length === 0) {
        return { ok: false, message: '目前沒有開啟「每日開機快報」的家人。' };
      }

      const body = `🐾 厝咪快報：${elder.display_name}今天很有精神！剛剛打開厝咪看屋頂夥伴，一切平平安安。`;
      const logEntry: NotificationLogRecord = {
        id: logId,
        family_id: snapshot.families[0].id,
        elder_user_id: elder.id,
        recipient_member_ids: dailyRecipients.map((r) => r.id),
        recipient_names: dailyRecipients.map((r) => r.display_name),
        notification_type: 'daily_wakeup_ping',
        title: '🐾 厝咪快報',
        body,
        created_at: nowIso,
      };
      commitDb({
        ...snapshot,
        notification_logs: [logEntry, ...snapshot.notification_logs],
      });
      setActiveNotification({
        id: logId,
        app_title: '厝咪 ChuMi',
        title: '🐾 厝咪快報',
        body,
        timestamp_label: '模擬通知',
        category: 'daily_wakeup_ping',
        recipient_summary: `已通知：${dailyRecipients.map((r) => r.display_name).join('、')}`,
      });
      return { ok: true, message: '已送出模擬「每日開機快報」通知。' };
    },
    [simulatedNow, commitDb]
  );

  /**
   * 時間快轉（同步計算 nextState，無競態）：
   * 1) v2.0 佈景漸進消滅規則：滿 8 天起以 dueTotal = Math.floor((idleDays - 8) / 3) + 1
   *    每次依 unlocked_at 由舊到新消滅 dueTotal - idle_decay_destroyed_count 件常規佈景（永不動永久紀念品）
   * 2) 掃描所有已同意報平安的長輩是否符合靜音關懷條件（inactivity_alert）
   */
  const advanceTimeHours = useCallback(
    (hours: number) => {
      const nextDate = new Date(simulatedNow.getTime() + hours * 60 * 60 * 1000);
      setSimulatedNow(nextDate);

      const prev = dbRef.current;
      let nextState = prev;
      const nextIso = nextDate.toISOString();
      let bannerToShow: SystemNotificationItem | null = null;

      // 1. 漸進消滅屋內常規佈景（非永久）
      const familyLastMs = new Date(prev.families[0].family_last_active_at).getTime();
      const nextFamilyIdleDays = Math.max(
        0,
        Math.floor((nextDate.getTime() - familyLastMs) / (1000 * 60 * 60 * 24))
      );

      if (nextFamilyIdleDays >= IDLE_VANISH_DAYS) {
        const dueTotal = Math.floor((nextFamilyIdleDays - IDLE_VANISH_DAYS) / 3) + 1;
        const alreadyDestroyed = prev.families[0].idle_decay_destroyed_count;
        const toDestroyCount = Math.max(0, dueTotal - alreadyDestroyed);

        if (toDestroyCount > 0) {
          const equippedRegularOldestFirst = prev.family_room_decors
            .filter((d) => d.is_equipped && !d.is_permanent)
            .sort((a, b) => {
              const tA = a.unlocked_at ? new Date(a.unlocked_at).getTime() : 0;
              const tB = b.unlocked_at ? new Date(b.unlocked_at).getTime() : 0;
              return tA - tB;
            });

          const victims = equippedRegularOldestFirst.slice(0, toDestroyCount);
          if (victims.length > 0) {
            const victimIds = new Set(victims.map((v) => v.id));
            const vanishedNames = victims.map((v) => v.name);
            const updatedDecors = nextState.family_room_decors.map((d) =>
              victimIds.has(d.id)
                ? {
                    ...d,
                    is_equipped: false,
                    is_owned: false,
                    vanished_at: nextIso,
                  }
                : d
            );
            const remainingEquippedCount = updatedDecors.filter(
              (d) => d.is_equipped && !d.is_permanent
            ).length;

            nextState = {
              ...nextState,
              families: [
                {
                  ...nextState.families[0],
                  idle_decay_destroyed_count: alreadyDestroyed + victims.length,
                },
              ],
              family_room_decors: updatedDecors,
              last_vanished_decor_names: [...nextState.last_vanished_decor_names, ...vanishedNames],
              achievement_counters: {
                ...nextState.achievement_counters,
                equipped_regular_decors: remainingEquippedCount,
              },
              family_achievements: nextState.family_achievements.map((fa) =>
                fa.achievement_code === 'DECOR_FULL' && fa.unlocked_at === null
                  ? { ...fa, progress_current: Math.min(fa.progress_target, remainingEquippedCount) }
                  : fa
              ),
            };
          }
        }
      }

      // 2. 掃描長輩靜音關懷提醒
      const eligibleRecipients = nextState.family_members.filter(
        (m) => m.status === 'active' && m.role !== 'elder' && m.receive_wellbeing_alerts
      );

      if (eligibleRecipients.length > 0) {
        const newAlertLogs: NotificationLogRecord[] = [];
        const updatedMembers = nextState.family_members.map((member) => {
          if (member.role !== 'elder' || member.status !== 'active') return member;
          if (!member.has_wellbeing_consent) return member;

          const activeConsent = nextState.wellbeing_consents.find(
            (c) => c.user_id === member.id && c.revoked_at === null
          );
          if (!activeConsent) return member;

          if (
            member.alerts_paused_until &&
            nextDate.getTime() < new Date(member.alerts_paused_until).getTime()
          ) {
            return member;
          }

          if (member.inactivity_alert_count >= INACTIVITY_ALERT_MAX_CONSECUTIVE) {
            return member;
          }

          if (member.last_inactivity_alert_at) {
            const hoursSinceAlert =
              (nextDate.getTime() - new Date(member.last_inactivity_alert_at).getTime()) /
              (1000 * 60 * 60);
            if (hoursSinceAlert < INACTIVITY_ALERT_COOLDOWN_HOURS) {
              return member;
            }
          }

          const refMs = Math.max(
            new Date(member.last_active_at).getTime(),
            new Date(activeConsent.consented_at).getTime()
          );
          const elapsedHours = (nextDate.getTime() - refMs) / (1000 * 60 * 60);

          if (elapsedHours < member.inactivity_alert_hours) {
            return member;
          }

          const displayHours = Math.max(member.inactivity_alert_hours, Math.floor(elapsedHours));
          const body = `💛 厝咪溫柔提醒：已經 ${displayHours} 小時沒看到${member.display_name}上線囉，有空可以打通電話聽聽他的聲音。`;
          const logId = `notif_inact_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;

          const logItem: NotificationLogRecord = {
            id: logId,
            family_id: nextState.families[0].id,
            elder_user_id: member.id,
            recipient_member_ids: eligibleRecipients.map((r) => r.id),
            recipient_names: eligibleRecipients.map((r) => r.display_name),
            notification_type: 'inactivity_alert',
            title: '💛 厝咪溫柔提醒',
            body,
            created_at: nextIso,
          };
          newAlertLogs.push(logItem);
          bannerToShow = {
            id: logId,
            app_title: '厝咪 ChuMi',
            title: '💛 厝咪溫柔提醒',
            body,
            timestamp_label: '剛剛',
            category: 'inactivity_alert',
            recipient_summary: `已通知：${eligibleRecipients.map((r) => r.display_name).join('、')}`,
          };

          return {
            ...member,
            inactivity_alert_open: true,
            inactivity_alert_count: member.inactivity_alert_count + 1,
            last_inactivity_alert_at: nextIso,
          };
        });

        if (newAlertLogs.length > 0) {
          nextState = {
            ...nextState,
            family_members: updatedMembers,
            notification_logs: [...newAlertLogs, ...nextState.notification_logs],
          };
        }
      }

      commitDb(nextState);
      if (bannerToShow) {
        setActiveNotification(bannerToShow);
      }
    },
    [simulatedNow, commitDb]
  );

  const resetTime = useCallback(() => {
    setSimulatedNow(new Date(BASE_SIMULATED_ISO));
    commitDb(createInitialMockDb());
    setCurrentMemberId('mem_elder_hualien');
    setActiveNotification(null);
    setActiveAchievementToast(null);
  }, [commitDb]);

  /**
   * 輕度活動（globe_view）：僅更新個人 last_active_at 與報平安活動，絕不重置家族閒置與消滅計數
   */
  const recordGlobeViewActivity = useCallback(() => {
    const prev = dbRef.current;
    const nowIso = simulatedNow.toISOString();
    const updated: MockDatabaseState = {
      ...prev,
      family_members: prev.family_members.map((m) =>
        m.id === currentMember.id ? { ...m, last_active_at: nowIso } : m
      ),
    };
    const wb = applyElderActivityWellbeing(
      updated,
      currentMember.id,
      'globe_view',
      '剛剛打開地球儀看了看遠方家人的天氣',
      simulatedNow
    );

    commitDb(wb.nextState);
    if (wb.banner) {
      setActiveNotification(wb.banner);
    }
  }, [simulatedNow, currentMember.id, commitDb]);

  /**
   * 有效活動（snapshot_post）
   */
  const postGlobeSnapshot = useCallback(
    (input: { imageUrl: string; caption: string }): SnapshotPostResult => {
      const cleanCaption = input.caption.trim();
      if (!input.imageUrl.trim()) {
        return {
          ok: false,
          message: '請先上傳一張照片或選擇內建範例生活照喔。',
          feedAwarded: 0,
          dogCityAdded: null,
        };
      }
      if (!cleanCaption) {
        return {
          ok: false,
          message: '請寫一句簡短的說明再分享給家人喔。',
          feedAwarded: 0,
          dogCityAdded: null,
        };
      }

      const prev = dbRef.current;
      const nowIso = simulatedNow.toISOString();
      const quotaKey = makeQuotaKey(currentMember.id, simulatedDateKey);
      const existingQuota = prev.member_daily_quotas[quotaKey] ?? emptyDailyQuota();
      const canDropFeed = existingQuota.snapshot_drop_count < DAILY_SNAPSHOT_DROP_CAP;
      const feedAwarded = canDropFeed ? SNAPSHOT_DROP_FEED_REWARD : 0;

      const snapId = `snap_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const txId = `tx_snap_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

      const f = prev.families[0];
      const p = prev.family_pets[0];
      const shouldRecordDogCity =
        p.species === 'dog' && !p.species_state.dog_visited_cities.includes(currentMember.city);

      const newSnapshot: GlobeSnapshotRecord = {
        id: snapId,
        family_id: f.id,
        member_id: currentMember.id,
        image_url: input.imageUrl,
        caption: cleanCaption.slice(0, 200),
        city: currentMember.city,
        city_lat: Number(currentMember.city_lat.toFixed(2)),
        city_lng: Number(currentMember.city_lng.toFixed(2)),
        weather_code: currentMember.weather_code,
        weather_condition: currentMember.weather_condition,
        temperature_c: currentMember.temperature_c,
        feed_awarded: feedAwarded,
        moderation_status: 'visible',
        created_at: nowIso,
      };

      const dustyCount = computeDustyDecorCount(prev, simulatedNow);
      const nextBalance = f.feed_balance + feedAwarded;
      const nextDogCities = shouldRecordDogCity
        ? [...p.species_state.dog_visited_cities, currentMember.city]
        : p.species_state.dog_visited_cities;

      const nextTransactions =
        feedAwarded > 0
          ? [
              {
                id: txId,
                family_id: f.id,
                member_id: currentMember.id,
                amount: feedAwarded,
                reason: 'snapshot_drop' as const,
                idempotency_key: snapId,
                is_critical: false,
                created_at: nowIso,
              },
              ...prev.feed_transactions,
            ]
          : prev.feed_transactions;

      const baseNext: MockDatabaseState = {
        ...prev,
        families: [
          {
            ...f,
            feed_balance: nextBalance,
            idle_decay_destroyed_count: 0,
            family_last_active_at: nowIso,
          },
        ],
        family_pets: [
          {
            ...p,
            food_balance: nextBalance,
            species_state: {
              ...p.species_state,
              dog_visited_cities: nextDogCities,
            },
            updated_at: nowIso,
          },
        ],
        family_members: prev.family_members.map((m) =>
          m.id === currentMember.id
            ? {
                ...m,
                last_active_at: nowIso,
                recent_note: cleanCaption.slice(0, 60),
              }
            : m
        ),
        globe_snapshots: [newSnapshot, ...prev.globe_snapshots],
        feed_transactions: nextTransactions,
        last_vanished_decor_names: [],
        member_daily_quotas: {
          ...prev.member_daily_quotas,
          [quotaKey]: {
            ...existingQuota,
            snapshot_drop_count: canDropFeed
              ? existingQuota.snapshot_drop_count + 1
              : existingQuota.snapshot_drop_count,
          },
        },
      };

      const events: IncomingAchievementEvent[] = [
        {
          familyId: f.id,
          memberId: currentMember.id,
          eventType: 'SNAPSHOT_POSTED',
          eventKey: `snapshot_${snapId}`,
          createdAt: nowIso,
        },
      ];
      if (dustyCount > 0) {
        events.push({
          familyId: f.id,
          memberId: currentMember.id,
          eventType: 'DECORS_RESCUED',
          eventKey: `rescue_${snapId}`,
          payload: { rescuedCount: dustyCount },
          createdAt: nowIso,
        });
      }

      const achRes = applyAchievementsAndRewards(baseNext, events, currentMember.id, nowIso);
      const wb = applyElderActivityWellbeing(
        achRes.nextState,
        currentMember.id,
        'snapshot_post',
        `剛剛分享了${currentMember.city}的生活快照`,
        simulatedNow
      );

      commitDb(wb.nextState);
      if (wb.banner) setActiveNotification(wb.banner);
      if (achRes.newlyUnlocked.length > 0) emitAchievementCelebration(achRes.newlyUnlocked);

      const feedNote =
        feedAwarded > 0
          ? `獲得 +${feedAwarded} 份家族飼料！`
          : '（今日快照飼料獎勵已領滿，仍成功分享給家人）';
      const dogNote = shouldRecordDogCity
        ? ` 小柴犬也跟著打卡了「${currentMember.city}」！`
        : '';

      return {
        ok: true,
        message: `已分享${currentMember.city}的生活快照！${feedNote}${dogNote}`,
        snapshot: newSnapshot,
        feedAwarded,
        feedDelta: feedAwarded,
        dogCityAdded: shouldRecordDogCity ? currentMember.city : null,
      };
    },
    [simulatedNow, simulatedDateKey, currentMember, commitDb, emitAchievementCelebration]
  );

  /**
   * 有效活動（interaction）
   */
  const postSnapshotInteraction = useCallback(
    (input: {
      snapshotId: string;
      interactionType: 'voice' | 'text';
      textContent?: string;
      audioUrl?: string | null;
      audioDurationSec?: number | null;
      isSimulatedAudio?: boolean;
    }): ActionResult => {
      if (input.interactionType === 'text') {
        const clean = (input.textContent ?? '').trim();
        if (!clean) {
          return { ok: false, message: '請先輸入想對家人說的話再送出喔。' };
        }
      }

      const prev = dbRef.current;
      const nowIso = simulatedNow.toISOString();
      const interactionId = `inter_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const dustyCount = computeDustyDecorCount(prev, simulatedNow);
      const f = prev.families[0];

      const newInteraction: SnapshotInteractionRecord = {
        id: interactionId,
        family_id: f.id,
        snapshot_id: input.snapshotId,
        member_id: currentMember.id,
        interaction_type: input.interactionType,
        text_content:
          input.interactionType === 'text' ? (input.textContent ?? '').trim().slice(0, 300) : null,
        audio_url: input.interactionType === 'voice' ? input.audioUrl ?? null : null,
        audio_duration_sec:
          input.interactionType === 'voice'
            ? Math.max(1, Math.min(60, input.audioDurationSec ?? 3))
            : null,
        is_simulated_audio: Boolean(input.isSimulatedAudio),
        moderation_status: 'visible',
        created_at: nowIso,
      };

      const baseNext: MockDatabaseState = {
        ...prev,
        families: [
          {
            ...f,
            idle_decay_destroyed_count: 0,
            family_last_active_at: nowIso,
          },
        ],
        family_members: prev.family_members.map((m) =>
          m.id === currentMember.id ? { ...m, last_active_at: nowIso } : m
        ),
        snapshot_interactions: [...prev.snapshot_interactions, newInteraction],
        last_vanished_decor_names: [],
      };

      const events: IncomingAchievementEvent[] = [
        {
          familyId: f.id,
          memberId: currentMember.id,
          eventType: 'INTERACTION_CREATED',
          eventKey: `inter_${interactionId}`,
          payload: { interactionType: input.interactionType },
          createdAt: nowIso,
        },
      ];
      if (dustyCount > 0) {
        events.push({
          familyId: f.id,
          memberId: currentMember.id,
          eventType: 'DECORS_RESCUED',
          eventKey: `rescue_${interactionId}`,
          payload: { rescuedCount: dustyCount },
          createdAt: nowIso,
        });
      }

      const achRes = applyAchievementsAndRewards(baseNext, events, currentMember.id, nowIso);
      const wb = applyElderActivityWellbeing(
        achRes.nextState,
        currentMember.id,
        'interaction',
        input.interactionType === 'voice'
          ? '剛剛留了一段溫暖語音給家人'
          : '剛剛在地球儀留言回覆了家人',
        simulatedNow
      );

      commitDb(wb.nextState);
      if (wb.banner) setActiveNotification(wb.banner);
      if (achRes.newlyUnlocked.length > 0) emitAchievementCelebration(achRes.newlyUnlocked);

      return {
        ok: true,
        message:
          input.interactionType === 'voice'
            ? '語音留言已送出給家人，並已同步保持老厝潔淨！'
            : '文字留言已送出給家人，並已同步保持老厝潔淨！',
      };
    },
    [simulatedNow, currentMember.id, commitDb, emitAchievementCelebration]
  );

  const reportAndHideContent = useCallback(
    (input: {
      targetType: 'snapshot' | 'interaction';
      targetId: string;
      reason?: string;
    }): ActionResult => {
      const prev = dbRef.current;
      const nowIso = simulatedNow.toISOString();
      const reportId = `rep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const reasonText = input.reason?.trim() || '家人檢舉並隱藏此內容';

      const newReport: ContentReportRecord = {
        id: reportId,
        family_id: prev.families[0].id,
        reporter_member_id: currentMember.id,
        target_type: input.targetType,
        target_id: input.targetId,
        reason: reasonText,
        created_at: nowIso,
      };

      commitDb({
        ...prev,
        content_reports: [newReport, ...prev.content_reports],
        globe_snapshots:
          input.targetType === 'snapshot'
            ? prev.globe_snapshots.map((s) =>
                s.id === input.targetId ? { ...s, moderation_status: 'hidden' } : s
              )
            : prev.globe_snapshots,
        snapshot_interactions:
          input.targetType === 'interaction'
            ? prev.snapshot_interactions.map((item) =>
                item.id === input.targetId ? { ...item, moderation_status: 'hidden' } : item
              )
            : prev.snapshot_interactions,
      });

      return {
        ok: true,
        message:
          input.targetType === 'snapshot'
            ? '已記錄檢舉並從地球儀隱藏這則快照。'
            : '已記錄檢舉並隱藏這則留言。',
      };
    },
    [simulatedNow, currentMember.id, commitDb]
  );

  const switchPetSpecies = useCallback(
    (species: PetSpecies): ActionResult => {
      const prev = dbRef.current;
      const pet = prev.family_pets[0];
      if (pet.species === species) {
        return { ok: true, message: `目前已經是「${SPECIES_META[species].label}」囉。` };
      }

      const nowIso = simulatedNow.toISOString();
      const nextExperienced = pet.species_state.experienced_species.includes(species)
        ? pet.species_state.experienced_species
        : [...pet.species_state.experienced_species, species];

      commitDb({
        ...prev,
        family_pets: [
          {
            ...pet,
            species,
            species_state: {
              ...pet.species_state,
              experienced_species: nextExperienced,
            },
            updated_at: nowIso,
          },
        ],
      });

      return {
        ok: true,
        message: `已切換為「${SPECIES_META[species].label}」，共用等級 Lv.${pet.shared_level} 與經驗值完整保留！`,
      };
    },
    [simulatedNow, commitDb]
  );

  const performStageACare = useCallback(
    (action: PetStageAAction): ActionResult => {
      const prev = dbRef.current;
      const f = prev.families[0];
      const p = prev.family_pets[0];

      if (p.relay_stage !== 'awaiting_stage_a') {
        return {
          ok: false,
          message: '目前已完成基礎補給，正在等待家人接力照料喔！',
        };
      }

      if (f.feed_balance < STAGE_A_FEED_COST) {
        return {
          ok: false,
          message: `家族飼料不足（需要 ${STAGE_A_FEED_COST} 份），可以先到「AI 鏡頭」拍照探索賺小魚乾喔！`,
        };
      }

      const nowIso = simulatedNow.toISOString();
      const actionLabel = ACTION_LABEL_MAP[action];
      const careId = `care_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const txId = `tx_care_a_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const { nextLevel, nextExp, leveledUpTo } = applyExpGain(
        p.shared_level,
        p.shared_exp,
        STAGE_A_EXP
      );

      const dustyCount = computeDustyDecorCount(prev, simulatedNow);
      const nextBalance = Math.max(0, f.feed_balance - STAGE_A_FEED_COST);
      const nextFeedings = p.total_feedings + 1;

      const newLog: PetCareLogRecord = {
        id: careId,
        family_id: f.id,
        member_id: currentMember.id,
        species: p.species,
        stage: 'stage_a',
        action_type: action,
        action_label: actionLabel,
        exp_gained: STAGE_A_EXP,
        feed_delta: -STAGE_A_FEED_COST,
        is_proxy_care: false,
        okra_phase_after: p.species === 'okra' ? p.species_state.okra_phase : null,
        leveled_up_to: leveledUpTo,
        created_at: nowIso,
      };

      const baseNext: MockDatabaseState = {
        ...prev,
        families: [
          {
            ...f,
            feed_balance: nextBalance,
            idle_decay_destroyed_count: 0,
            family_last_active_at: nowIso,
          },
        ],
        family_pets: [
          {
            ...p,
            shared_level: nextLevel,
            shared_exp: nextExp,
            relay_stage: 'awaiting_stage_b',
            stage_a_user_id: currentMember.id,
            stage_a_completed_at: nowIso,
            mood_state: 'cozy',
            food_balance: nextBalance,
            total_feedings: nextFeedings,
            last_fed_at: nowIso,
            last_fed_by_member_id: currentMember.id,
            updated_at: nowIso,
          },
        ],
        family_members: prev.family_members.map((m) =>
          m.id === currentMember.id
            ? {
                ...m,
                last_active_at: nowIso,
                recent_note: `剛完成「${actionLabel}」，換其他家人接棒照料厝咪囉！`,
              }
            : m
        ),
        feed_transactions: [
          {
            id: txId,
            family_id: f.id,
            member_id: currentMember.id,
            amount: -STAGE_A_FEED_COST,
            reason: 'pet_care_cost',
            idempotency_key: txId,
            is_critical: false,
            created_at: nowIso,
          },
          ...prev.feed_transactions,
        ],
        pet_care_logs: [newLog, ...prev.pet_care_logs],
        last_vanished_decor_names: [],
      };

      const invRes = applyFirstCareInviteReward(baseNext, currentMember.id, simulatedNow);
      const inviteRewardBonus = invRes.rewardGranted;

      const events: IncomingAchievementEvent[] = [
        {
          familyId: f.id,
          memberId: currentMember.id,
          eventType: 'PET_CARE_COMPLETED',
          eventKey: `care_${careId}`,
          payload: { stage: 'stage_a', isProxyCare: false },
          createdAt: nowIso,
        },
      ];
      if (leveledUpTo) {
        events.push({
          familyId: f.id,
          memberId: currentMember.id,
          eventType: 'PET_LEVEL_UP',
          eventKey: `lvl_${leveledUpTo}_${careId}`,
          payload: { level: leveledUpTo },
          createdAt: nowIso,
        });
      }
      if (dustyCount > 0) {
        events.push({
          familyId: f.id,
          memberId: currentMember.id,
          eventType: 'DECORS_RESCUED',
          eventKey: `rescue_${careId}`,
          payload: { rescuedCount: dustyCount },
          createdAt: nowIso,
        });
      }

      const achRes = applyAchievementsAndRewards(invRes.nextState, events, currentMember.id, nowIso);
      const wb = applyElderActivityWellbeing(
        achRes.nextState,
        currentMember.id,
        'pet_care',
        `剛剛幫${SPECIES_META[p.species].label}完成了「${actionLabel}」`,
        simulatedNow
      );

      commitDb(wb.nextState);
      if (wb.banner) setActiveNotification(wb.banner);
      if (achRes.newlyUnlocked.length > 0) emitAchievementCelebration(achRes.newlyUnlocked);

      const inviteExtra =
        inviteRewardBonus > 0 ? ` 新家人首次照護額外獲得邀請獎勵 +${inviteRewardBonus} 份飼料！` : '';

      return {
        ok: true,
        message: leveledUpTo
          ? `完成「${actionLabel}」！消耗 2 份飼料，獲得 +${STAGE_A_EXP} EXP 並升級到 Lv.${leveledUpTo}，現在換家人接力囉！${inviteExtra}`
          : `完成「${actionLabel}」！消耗 2 份飼料、+${STAGE_A_EXP} EXP，接下來輪到家人接棒照料。${inviteExtra}`,
        leveledUpTo,
        feedDelta: -STAGE_A_FEED_COST + inviteRewardBonus,
        expGained: STAGE_A_EXP,
      };
    },
    [simulatedNow, currentMember, commitDb, emitAchievementCelebration]
  );

  const performStageBCare = useCallback(
    (action: PetStageBAction): ActionResult => {
      const prev = dbRef.current;
      const f = prev.families[0];
      const p = prev.family_pets[0];

      if (p.relay_stage !== 'awaiting_stage_b') {
        return {
          ok: false,
          message: '請先完成階段 A 基礎補給，才能進行接力照料喔。',
        };
      }

      if (!stageBAvailability.canAct) {
        return {
          ok: false,
          message:
            stageBAvailability.reasonMessage ??
            '現在輪到其他家人接棒囉！滿 24 小時後可啟動愛心代班',
        };
      }

      if (action === 'harvest_okra') {
        if (p.species !== 'okra' || p.species_state.okra_phase !== 'pod') {
          return {
            ok: false,
            message: '秋葵還沒進入結莢期，先多曬曬太陽或抓小蚜蟲喔！',
          };
        }
      }

      const nowIso = simulatedNow.toISOString();
      const actionLabel = ACTION_LABEL_MAP[action];
      const isProxy = stageBAvailability.isProxyCare;
      const expGain = isProxy ? STAGE_B_PROXY_EXP : STAGE_B_STANDARD_EXP;
      const isOkraHarvest = action === 'harvest_okra';
      const feedDelta = isOkraHarvest ? OKRA_HARVEST_FEED_REWARD : 0;

      const { nextLevel, nextExp, leveledUpTo } = applyExpGain(
        p.shared_level,
        p.shared_exp,
        expGain
      );

      let nextOkraPhase: OkraPhase = p.species_state.okra_phase;
      let nextHarvestCount = p.species_state.okra_harvest_count;
      if (p.species === 'okra') {
        if (isOkraHarvest) {
          nextOkraPhase = 'sprout';
          nextHarvestCount += 1;
        } else {
          nextOkraPhase = OKRA_NEXT_PHASE[p.species_state.okra_phase];
        }
      }

      const careId = `care_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const harvestTxId = `tx_okra_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const dustyCount = computeDustyDecorCount(prev, simulatedNow);
      const nextBalance = f.feed_balance + feedDelta;
      const nextFeedings = p.total_feedings + 1;

      const newLog: PetCareLogRecord = {
        id: careId,
        family_id: f.id,
        member_id: currentMember.id,
        species: p.species,
        stage: 'stage_b',
        action_type: action,
        action_label: actionLabel,
        exp_gained: expGain,
        feed_delta: feedDelta,
        is_proxy_care: isProxy,
        okra_phase_after: p.species === 'okra' ? nextOkraPhase : null,
        leveled_up_to: leveledUpTo,
        created_at: nowIso,
      };

      const nextTransactions = isOkraHarvest
        ? [
            {
              id: harvestTxId,
              family_id: f.id,
              member_id: currentMember.id,
              amount: OKRA_HARVEST_FEED_REWARD,
              reason: 'okra_harvest' as const,
              idempotency_key: harvestTxId,
              is_critical: false,
              created_at: nowIso,
            },
            ...prev.feed_transactions,
          ]
        : prev.feed_transactions;

      const baseNext: MockDatabaseState = {
        ...prev,
        families: [
          {
            ...f,
            feed_balance: nextBalance,
            idle_decay_destroyed_count: 0,
            family_last_active_at: nowIso,
          },
        ],
        family_pets: [
          {
            ...p,
            shared_level: nextLevel,
            shared_exp: nextExp,
            relay_stage: 'awaiting_stage_a',
            stage_a_user_id: null,
            stage_a_completed_at: null,
            last_proxy_care_at: isProxy ? nowIso : p.last_proxy_care_at,
            species_state: {
              ...p.species_state,
              okra_phase: nextOkraPhase,
              okra_harvest_count: nextHarvestCount,
            },
            mood_state: 'happy',
            food_balance: nextBalance,
            total_feedings: nextFeedings,
            updated_at: nowIso,
          },
        ],
        family_members: prev.family_members.map((m) =>
          m.id === currentMember.id
            ? {
                ...m,
                last_active_at: nowIso,
                recent_note: isOkraHarvest
                  ? `剛採收了新鮮秋葵，為家族賺回 +${OKRA_HARVEST_FEED_REWARD} 份飼料！`
                  : `剛接棒完成了「${actionLabel}」，厝咪非常開心。`,
              }
            : m
        ),
        feed_transactions: nextTransactions,
        pet_care_logs: [newLog, ...prev.pet_care_logs],
        last_vanished_decor_names: [],
      };

      const invRes = applyFirstCareInviteReward(baseNext, currentMember.id, simulatedNow);
      const inviteRewardBonus = invRes.rewardGranted;

      const events: IncomingAchievementEvent[] = [
        {
          familyId: f.id,
          memberId: currentMember.id,
          eventType: 'PET_CARE_COMPLETED',
          eventKey: `care_${careId}`,
          payload: { stage: 'stage_b', isProxyCare: isProxy },
          createdAt: nowIso,
        },
      ];
      if (leveledUpTo) {
        events.push({
          familyId: f.id,
          memberId: currentMember.id,
          eventType: 'PET_LEVEL_UP',
          eventKey: `lvl_${leveledUpTo}_${careId}`,
          payload: { level: leveledUpTo },
          createdAt: nowIso,
        });
      }
      if (isOkraHarvest) {
        events.push({
          familyId: f.id,
          memberId: currentMember.id,
          eventType: 'OKRA_HARVESTED',
          eventKey: `okra_${careId}`,
          createdAt: nowIso,
        });
      }
      if (dustyCount > 0) {
        events.push({
          familyId: f.id,
          memberId: currentMember.id,
          eventType: 'DECORS_RESCUED',
          eventKey: `rescue_${careId}`,
          payload: { rescuedCount: dustyCount },
          createdAt: nowIso,
        });
      }

      const achRes = applyAchievementsAndRewards(invRes.nextState, events, currentMember.id, nowIso);
      const wb = applyElderActivityWellbeing(
        achRes.nextState,
        currentMember.id,
        'pet_care',
        `剛剛完成接力照護「${actionLabel}」`,
        simulatedNow
      );

      commitDb(wb.nextState);
      if (wb.banner) setActiveNotification(wb.banner);
      if (achRes.newlyUnlocked.length > 0) emitAchievementCelebration(achRes.newlyUnlocked);

      const modePrefix = isProxy ? '愛心代班完成' : '跨代接力成功';
      const harvestExtra = isOkraHarvest
        ? `並收成秋葵獲得 +${OKRA_HARVEST_FEED_REWARD} 份飼料（已播下新種子回到發芽期）！`
        : p.species === 'okra'
          ? `秋葵成長至「${OKRA_PHASE_LABELS[nextOkraPhase]}」！`
          : '';
      const levelExtra = leveledUpTo ? ` 恭喜升級到 Lv.${leveledUpTo}！` : '';
      const inviteExtra =
        inviteRewardBonus > 0 ? ` 新家人首次照護額外獲得邀請獎勵 +${inviteRewardBonus} 份飼料！` : '';

      return {
        ok: true,
        message: `${modePrefix}「${actionLabel}」，獲得 +${expGain} EXP！${harvestExtra}${levelExtra}${inviteExtra}`,
        leveledUpTo,
        feedDelta: feedDelta + inviteRewardBonus,
        expGained: expGain,
        isProxyCare: isProxy,
      };
    },
    [stageBAvailability, simulatedNow, currentMember, commitDb, emitAchievementCelebration]
  );

  const purchaseDecor = useCallback(
    (decorId: string): ActionResult => {
      const prev = dbRef.current;
      const f = prev.families[0];
      const target = prev.family_room_decors.find((d) => d.id === decorId);
      if (!target) return { ok: false, message: '找不到該項家具佈景。' };
      if (target.is_owned) {
        return { ok: false, message: `「${target.name}」已經在家族收藏裡了，直接點擊擺放即可。` };
      }
      if (f.feed_balance < target.feed_cost) {
        return {
          ok: false,
          message: `飼料不足（需要 ${target.feed_cost} 份），可用 AI 鏡頭探索或採收秋葵賺飼料喔！`,
        };
      }

      const nowIso = simulatedNow.toISOString();
      const txId = `tx_decor_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const currentEquippedRegular = prev.family_room_decors.filter(
        (d) => d.is_equipped && !d.is_permanent
      ).length;
      const canAutoEquip = currentEquippedRegular < f.max_decor_slots;

      const dustyCount = computeDustyDecorCount(prev, simulatedNow);
      const nextBalance = Math.max(0, f.feed_balance - target.feed_cost);
      const nextDecors = prev.family_room_decors.map((d) =>
        d.id === decorId
          ? {
              ...d,
              is_owned: true,
              is_equipped: canAutoEquip,
              unlocked_at: nowIso,
              vanished_at: null,
            }
          : d
      );
      const nextEquippedCount = nextDecors.filter((d) => d.is_equipped && !d.is_permanent).length;

      const baseNext: MockDatabaseState = {
        ...prev,
        families: [
          {
            ...f,
            feed_balance: nextBalance,
            idle_decay_destroyed_count: 0,
            family_last_active_at: nowIso,
          },
        ],
        family_pets: prev.family_pets.map((p) => ({
          ...p,
          food_balance: nextBalance,
          updated_at: nowIso,
        })),
        family_members: prev.family_members.map((m) =>
          m.id === currentMember.id ? { ...m, last_active_at: nowIso } : m
        ),
        family_room_decors: nextDecors,
        feed_transactions: [
          {
            id: txId,
            family_id: f.id,
            member_id: currentMember.id,
            amount: -target.feed_cost,
            reason: 'decor_purchase',
            idempotency_key: txId,
            is_critical: false,
            created_at: nowIso,
          },
          ...prev.feed_transactions,
        ],
        last_vanished_decor_names: [],
      };

      const events: IncomingAchievementEvent[] = [
        {
          familyId: f.id,
          memberId: currentMember.id,
          eventType: 'DECOR_PURCHASED',
          eventKey: `decor_${txId}`,
          payload: { isPurchase: true, equippedCount: nextEquippedCount },
          createdAt: nowIso,
        },
      ];
      if (dustyCount > 0) {
        events.push({
          familyId: f.id,
          memberId: currentMember.id,
          eventType: 'DECORS_RESCUED',
          eventKey: `rescue_${txId}`,
          payload: { rescuedCount: dustyCount },
          createdAt: nowIso,
        });
      }

      const achRes = applyAchievementsAndRewards(baseNext, events, currentMember.id, nowIso);
      const wb = applyElderActivityWellbeing(
        achRes.nextState,
        currentMember.id,
        'decor_purchase',
        `剛剛幫老厝添購了新佈景「${target.name}」`,
        simulatedNow
      );

      commitDb(wb.nextState);
      if (wb.banner) setActiveNotification(wb.banner);
      if (achRes.newlyUnlocked.length > 0) emitAchievementCelebration(achRes.newlyUnlocked);

      return {
        ok: true,
        message: canAutoEquip
          ? `已用 ${target.feed_cost} 份飼料添購「${target.name}」並擺上屋頂！`
          : `已用 ${target.feed_cost} 份飼料添購「${target.name}」並收入收藏（目前擺放格位 ${f.max_decor_slots} 格已滿）。`,
        feedDelta: -target.feed_cost,
      };
    },
    [simulatedNow, currentMember.id, commitDb, emitAchievementCelebration]
  );

  /**
   * 切換屋頂佈景擺放／收起，並即時同步 DECOR_FULL 成就當前擺放數進度
   */
  const toggleDecor = useCallback(
    (decorId: string): ActionResult => {
      const prev = dbRef.current;
      const target = prev.family_room_decors.find((d) => d.id === decorId);
      if (!target) return { ok: false, message: '找不到該項佈景。' };
      if (!target.is_owned) {
        return { ok: false, message: `請先在佈景商店添購「${target.name}」。` };
      }
      if (target.is_permanent) {
        return {
          ok: true,
          message: `「${target.name}」是成就永久紀念品，會一直陳列於老厝中，不佔常規格位喔！`,
        };
      }

      const nextEquipped = !target.is_equipped;
      if (nextEquipped) {
        const equippedRegular = prev.family_room_decors.filter(
          (d) => d.is_equipped && !d.is_permanent
        ).length;
        if (equippedRegular >= prev.families[0].max_decor_slots) {
          return {
            ok: false,
            message: `目前已擺滿 ${prev.families[0].max_decor_slots} 格常規佈景！請先收起一件，或解鎖成就擴充格位。`,
          };
        }
      }

      const nowIso = simulatedNow.toISOString();
      const nextDecors = prev.family_room_decors.map((d) =>
        d.id === decorId ? { ...d, is_equipped: nextEquipped } : d
      );

      const baseNext: MockDatabaseState = {
        ...prev,
        family_room_decors: nextDecors,
      };

      // 每次切換擺放都透過成就引擎同步 DECOR_FULL 當前進度（達 8 件時自動解鎖發獎）
      const achRes = applyAchievementsAndRewards(baseNext, [], currentMember.id, nowIso);
      commitDb(achRes.nextState);
      if (achRes.newlyUnlocked.length > 0) {
        emitAchievementCelebration(achRes.newlyUnlocked);
      }

      return {
        ok: true,
        message: nextEquipped
          ? `已把「${target.name}」放上老厝屋頂。`
          : `已暫時收起「${target.name}」。`,
      };
    },
    [simulatedNow, currentMember.id, commitDb, emitAchievementCelebration]
  );

  const dustOffRoom = useCallback((): ActionResult => {
    const prev = dbRef.current;
    const nowIso = simulatedNow.toISOString();
    const rescueKey = `dustoff_${Date.now()}`;
    const rescuedCount = computeDustyDecorCount(prev, simulatedNow);

    const baseNext: MockDatabaseState = {
      ...prev,
      families: prev.families.map((f) => ({
        ...f,
        idle_decay_destroyed_count: 0,
        family_last_active_at: nowIso,
      })),
      family_members: prev.family_members.map((m) =>
        m.id === currentMember.id
          ? {
              ...m,
              last_active_at: nowIso,
              recent_note: '幫老厝屋頂拍了拍灰塵，佈景又煥然一新了。',
            }
          : m
      ),
      last_vanished_decor_names: [],
    };

    const events: IncomingAchievementEvent[] =
      rescuedCount > 0
        ? [
            {
              familyId: prev.families[0].id,
              memberId: currentMember.id,
              eventType: 'DECORS_RESCUED',
              eventKey: rescueKey,
              payload: { rescuedCount },
              createdAt: nowIso,
            },
          ]
        : [];

    const achRes =
      events.length > 0
        ? applyAchievementsAndRewards(baseNext, events, currentMember.id, nowIso)
        : { nextState: baseNext, newlyUnlocked: [] };

    const wb = applyElderActivityWellbeing(
      achRes.nextState,
      currentMember.id,
      'dust_off',
      '剛剛幫老厝屋頂拍了拍灰塵',
      simulatedNow
    );

    commitDb(wb.nextState);
    if (wb.banner) setActiveNotification(wb.banner);
    if (achRes.newlyUnlocked.length > 0) emitAchievementCelebration(achRes.newlyUnlocked);

    return {
      ok: true,
      message:
        rescuedCount > 0
          ? `${currentMember.relation_label}成功救回 ${rescuedCount} 件積灰佈景，老厝恢復明亮如新！`
          : `${currentMember.relation_label}幫老厝拍拍灰塵，屋頂恢復明亮如新！`,
    };
  }, [simulatedNow, currentMember, commitDb, emitAchievementCelebration]);

  const feedPet = useCallback((): ActionResult => {
    const species = dbRef.current.family_pets[0].species;
    return performStageACare(SPECIES_META[species].stageAAction);
  }, [performStageACare]);

  const refillFoodSample = useCallback(() => {
    const prev = dbRef.current;
    const nowIso = simulatedNow.toISOString();
    const txId = `tx_refill_${Date.now()}`;
    const family = prev.families[0];
    const nextBalance = family.feed_balance + 10;

    commitDb({
      ...prev,
      families: [
        {
          ...family,
          feed_balance: nextBalance,
        },
      ],
      family_pets: prev.family_pets.map((p) => ({
        ...p,
        food_balance: nextBalance,
        updated_at: nowIso,
      })),
      feed_transactions: [
        {
          id: txId,
          family_id: family.id,
          member_id: currentMember.id,
          amount: 10,
          reason: 'sample_refill',
          idempotency_key: txId,
          is_critical: false,
          created_at: nowIso,
        },
        ...prev.feed_transactions,
      ],
    });
  }, [simulatedNow, currentMember.id, commitDb]);

  const generateFamilyInviteCode = useCallback((): ActionResult => {
    if (!currentMember.is_admin) {
      return {
        ok: false,
        message: '僅家族管理員（台北孫女）可產生新的 8 碼邀請碼喔。',
      };
    }

    const prev = dbRef.current;
    const nowIso = simulatedNow.toISOString();
    const expiresIso = new Date(
      simulatedNow.getTime() + INVITE_VALID_DAYS * 24 * 60 * 60 * 1000
    ).toISOString();
    const newCode = generateSafeInviteCode(INVITE_CODE_LENGTH);
    const invId = `inv_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;

    commitDb({
      ...prev,
      families: prev.families.map((f) => ({ ...f, invite_code: newCode })),
      family_invites: [
        {
          id: invId,
          family_id: prev.families[0].id,
          code: newCode,
          created_by_member_id: currentMember.id,
          max_uses: INVITE_MAX_USES,
          used_count: 0,
          expires_at: expiresIso,
          is_active: true,
          created_at: nowIso,
        },
        ...prev.family_invites.map((inv) => ({ ...inv, is_active: false })),
      ],
    });

    return {
      ok: true,
      message: `已產生新 8 碼家族邀請碼「${newCode}」，7 天內有效、最多供 ${INVITE_MAX_USES} 位家人使用。`,
    };
  }, [currentMember.is_admin, currentMember.id, simulatedNow, commitDb]);

  const joinFamilyWithInviteCode = useCallback(
    (input: {
      code: string;
      displayName: string;
      role: MemberRole;
      city: string;
    }): ActionResult => {
      const normalizedCode = input.code.trim().toUpperCase();
      const cleanName = input.displayName.trim();

      if (!normalizedCode) {
        return { ok: false, message: '請先輸入 8 碼家族邀請碼。' };
      }
      if (!cleanName) {
        return { ok: false, message: '請輸入新家人的暱稱（例如：高雄二表哥）。' };
      }

      const prev = dbRef.current;
      const invite = prev.family_invites.find(
        (inv) => inv.code.toUpperCase() === normalizedCode && inv.is_active
      );

      if (!invite) {
        return { ok: false, message: `找不到有效邀請碼「${normalizedCode}」，請確認是否輸入正確。` };
      }
      if (simulatedNow.getTime() > new Date(invite.expires_at).getTime()) {
        return { ok: false, message: '這組邀請碼已超過 7 天有效期限，請管理員重新產生。' };
      }
      if (invite.used_count >= invite.max_uses) {
        return { ok: false, message: '這組邀請碼已達 10 次使用上限，請管理員重新產生。' };
      }

      const cityMeta = CITY_PRESETS[input.city] ?? CITY_PRESETS['高雄市'];
      const nowIso = simulatedNow.toISOString();
      const newMemberId = `mem_join_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;

      const newMemberLabel = cleanName.slice(-2) || cleanName.slice(0, 2);
      const newMember: FamilyMemberRecord = {
        id: newMemberId,
        family_id: prev.families[0].id,
        display_name: cleanName.slice(0, 16),
        relation_label: newMemberLabel,
        avatar_url: createMemberAvatarSvgDataUrl(
          newMemberLabel,
          getMemberAvatarColors(newMemberId),
          { memberId: newMemberId, role: input.role }
        ),
        role: input.role,
        is_admin: false,
        status: 'pending',
        invited_by_invite_id: invite.id,
        invite_reward_granted: false,
        city: input.city || '高雄市',
        country: cityMeta.country,
        timezone_iana: cityMeta.timezone_iana,
        timezone_label: cityMeta.timezone_iana,
        city_lat: cityMeta.lat,
        city_lng: cityMeta.lng,
        weather_code: cityMeta.weather_code,
        weather_condition: cityMeta.weather_condition,
        temperature_c: cityMeta.temperature_c,
        has_wellbeing_consent: false,
        peace_of_mind_consent: false,
        inactivity_alert_hours: 36,
        alerts_paused_until: null,
        inactivity_alert_open: false,
        inactivity_alert_count: 0,
        last_inactivity_alert_at: null,
        receive_wellbeing_alerts: input.role !== 'elder',
        daily_ping_enabled: input.role !== 'elder',
        last_active_at: nowIso,
        recent_note: '剛透過邀請碼申請加入老厝，等待管理員核准！',
      };

      commitDb({
        ...prev,
        family_members: [...prev.family_members, newMember],
        family_invites: prev.family_invites.map((inv) =>
          inv.id === invite.id ? { ...inv, used_count: inv.used_count + 1 } : inv
        ),
      });

      return {
        ok: true,
        message: `「${cleanName}」已送出加入申請（狀態：待核准），請切換至管理員「台北孫女」點擊核准加入！`,
      };
    },
    [simulatedNow, commitDb]
  );

  const approvePendingMember = useCallback(
    (memberId: string): ActionResult => {
      if (!currentMember.is_admin) {
        return { ok: false, message: '僅家族管理員（台北孫女）可以核准新家人加入喔。' };
      }

      const prev = dbRef.current;
      const target = prev.family_members.find(
        (m) => m.id === memberId && m.status === 'pending'
      );
      if (!target) {
        return { ok: false, message: '找不到該筆待核准申請。' };
      }

      const nowIso = simulatedNow.toISOString();
      const nextMembers = prev.family_members.map((m) =>
        m.id === memberId
          ? {
              ...m,
              status: 'active' as const,
              last_active_at: nowIso,
              recent_note: `歡迎${m.display_name}正式加入${prev.families[0].name}！`,
            }
          : m
      );
      const activeCount = nextMembers.filter((m) => m.status === 'active').length;
      const baseNext: MockDatabaseState = { ...prev, family_members: nextMembers };

      const achRes = applyAchievementsAndRewards(
        baseNext,
        [
          {
            familyId: prev.families[0].id,
            memberId: target.id,
            eventType: 'MEMBER_JOINED',
            eventKey: `member_joined_${target.id}`,
            payload: { activeMembersCount: activeCount },
            createdAt: nowIso,
          },
        ],
        currentMember.id,
        nowIso
      );

      commitDb(achRes.nextState);
      if (achRes.newlyUnlocked.length > 0) emitAchievementCelebration(achRes.newlyUnlocked);

      return {
        ok: true,
        message: `已核准「${target.display_name}」加入家族！現在可在上方控制台切換至其身分，完成首次寵物照護將額外獲得 +${INVITE_REWARD_FEED} 份邀請獎勵飼料。`,
      };
    },
    [currentMember.is_admin, currentMember.id, simulatedNow, commitDb, emitAchievementCelebration]
  );

  const rejectPendingMember = useCallback(
    (memberId: string): ActionResult => {
      if (!currentMember.is_admin) {
        return { ok: false, message: '僅家族管理員可管理入團申請。' };
      }
      const prev = dbRef.current;
      const target = prev.family_members.find(
        (m) => m.id === memberId && m.status === 'pending'
      );
      if (!target) return { ok: false, message: '找不到該筆申請。' };

      commitDb({
        ...prev,
        family_members: prev.family_members.filter((m) => m.id !== memberId),
      });
      return { ok: true, message: `已婉拒「${target.display_name}」的加入申請。` };
    },
    [currentMember.is_admin, commitDb]
  );

  const reserveAiLensScanSlot = useCallback(() => {
    const memberId = currentMember.id;
    const dateKey = simulatedDateKey;
    const quotaKey = makeQuotaKey(memberId, dateKey);
    const prev = dbRef.current;
    const existing = prev.member_daily_quotas[quotaKey] ?? emptyDailyQuota();

    if (existing.ai_lens_scan_count >= DAILY_AI_LENS_SCAN_CAP) {
      return {
        ok: false,
        message: '今天探索得夠多了，明天再來吧',
        memberId,
        dateKey,
      };
    }

    commitDb({
      ...prev,
      member_daily_quotas: {
        ...prev.member_daily_quotas,
        [quotaKey]: {
          ...existing,
          ai_lens_scan_count: existing.ai_lens_scan_count + 1,
        },
      },
    });

    return { ok: true, memberId, dateKey };
  }, [currentMember.id, simulatedDateKey, commitDb]);

  const refundAiLensScanSlot = useCallback(
    (memberId: string, dateKey: string) => {
      const prev = dbRef.current;
      const quotaKey = makeQuotaKey(memberId, dateKey);
      const curr = prev.member_daily_quotas[quotaKey];
      if (!curr) return;
      commitDb({
        ...prev,
        member_daily_quotas: {
          ...prev.member_daily_quotas,
          [quotaKey]: {
            ...curr,
            ai_lens_scan_count: Math.max(0, curr.ai_lens_scan_count - 1),
          },
        },
      });
    },
    [commitDb]
  );

  const recordAiLensSuccess = useCallback(
    (input: AiLensSuccessInput): AiLensRewardOutcome => {
      const prev = dbRef.current;

      const existingLog = prev.ai_lens_logs.find(
        (l) => l.client_request_id === input.clientRequestId
      );
      if (existingLog) {
        return {
          log: existingLog,
          feedAwarded: existingLog.feed_awarded,
          baseAmount: existingLog.feed_awarded > 0 ? 2 : 0,
          bonusAmount: existingLog.bonus_amount,
          isCritical: existingLog.is_critical,
          dropCapReached: existingLog.feed_awarded === 0,
          alreadyProcessed: true,
        };
      }

      const quotaKey = makeQuotaKey(input.memberId, input.dateKey);
      const currQuota = prev.member_daily_quotas[quotaKey] ?? emptyDailyQuota();

      const dropCapReached = currQuota.ai_lens_drop_count >= DAILY_AI_LENS_DROP_CAP;
      const roll = dropCapReached
        ? { baseAmount: 0, bonusAmount: 0, totalAmount: 0, isCritical: false }
        : rollFeedDropReward();

      const nowIso = simulatedNow.toISOString();
      const safeSummary = enforceAiLensSafetyText(input.riskCategory, input.aiSummaryText);
      const family = prev.families[0];

      const newLog: AiLensLogRecord = {
        id: `lens_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        family_id: family.id,
        member_id: input.memberId,
        client_request_id: input.clientRequestId,
        question: input.question,
        detected_item_name: input.detectedItemName,
        risk_category: input.riskCategory,
        ai_summary_text: safeSummary,
        feed_awarded: roll.totalAmount,
        bonus_amount: roll.bonusAmount,
        is_critical: roll.isCritical,
        thumbnail_data_url: input.thumbnailDataUrl,
        created_at: nowIso,
      };

      const dustyCount = computeDustyDecorCount(prev, simulatedNow);
      const nextBalance = family.feed_balance + roll.totalAmount;
      const nextTransactions =
        roll.totalAmount > 0
          ? [
              {
                id: `tx_lens_${Date.now()}`,
                family_id: family.id,
                member_id: input.memberId,
                amount: roll.totalAmount,
                reason: 'ai_lens_drop' as const,
                idempotency_key: input.clientRequestId,
                is_critical: roll.isCritical,
                created_at: nowIso,
              },
              ...prev.feed_transactions,
            ]
          : prev.feed_transactions;

      const baseNext: MockDatabaseState = {
        ...prev,
        families: [
          {
            ...family,
            feed_balance: nextBalance,
            idle_decay_destroyed_count: 0,
            family_last_active_at: nowIso,
          },
        ],
        family_pets: prev.family_pets.map((p) => ({
          ...p,
          food_balance: nextBalance,
          updated_at: nowIso,
        })),
        family_members: prev.family_members.map((m) =>
          m.id === input.memberId
            ? {
                ...m,
                last_active_at: nowIso,
                recent_note: `剛剛用 AI 鏡頭問了「${input.detectedItemName}」。`,
              }
            : m
        ),
        feed_transactions: nextTransactions,
        ai_lens_logs: [newLog, ...prev.ai_lens_logs],
        last_vanished_decor_names: [],
        member_daily_quotas: {
          ...prev.member_daily_quotas,
          [quotaKey]: {
            ...currQuota,
            ai_lens_drop_count: dropCapReached
              ? currQuota.ai_lens_drop_count
              : currQuota.ai_lens_drop_count + 1,
          },
        },
      };

      const events: IncomingAchievementEvent[] = [
        {
          familyId: family.id,
          memberId: input.memberId,
          eventType: 'AI_LENS_SCANNED',
          eventKey: `lens_${input.clientRequestId}`,
          payload: { isCritical: roll.isCritical },
          createdAt: nowIso,
        },
      ];
      if (dustyCount > 0) {
        events.push({
          familyId: family.id,
          memberId: input.memberId,
          eventType: 'DECORS_RESCUED',
          eventKey: `rescue_${input.clientRequestId}`,
          payload: { rescuedCount: dustyCount },
          createdAt: nowIso,
        });
      }

      const achRes = applyAchievementsAndRewards(baseNext, events, input.memberId, nowIso);
      const wb = applyElderActivityWellbeing(
        achRes.nextState,
        input.memberId,
        'ai_lens',
        '剛剛用鏡頭探索了新東西',
        simulatedNow
      );

      commitDb(wb.nextState);
      if (wb.banner) setActiveNotification(wb.banner);
      if (achRes.newlyUnlocked.length > 0) emitAchievementCelebration(achRes.newlyUnlocked);

      return {
        log: newLog,
        feedAwarded: roll.totalAmount,
        baseAmount: roll.baseAmount,
        bonusAmount: roll.bonusAmount,
        isCritical: roll.isCritical,
        dropCapReached,
        alreadyProcessed: false,
      };
    },
    [simulatedNow, commitDb, emitAchievementCelebration]
  );

  const value: MockDbContextValue = {
    db,
    currentFamily,
    currentMember,
    currentPet,
    currentMemberId,
    activeMembers,
    pendingMembers,
    latestActiveInvite,
    simulatedNow,
    simulatedDateKey,
    simulatedDateLabel,
    currentMemberDailyQuota,
    familyIdleDays,
    elderIdleDays,
    idleDecayStage,
    effectivePetMood,
    stageBAvailability,
    activeNotification,
    activeAchievementToast,
    switchMember,
    advanceTimeHours,
    resetTime,
    switchPetSpecies,
    performStageACare,
    performStageBCare,
    purchaseDecor,
    toggleDecor,
    dustOffRoom,
    recordGlobeViewActivity,
    postGlobeSnapshot,
    postSnapshotInteraction,
    reportAndHideContent,
    feedPet,
    refillFoodSample,
    setElderWellbeingConsent,
    setElderInactivityHours,
    pauseElderWellbeingAlerts,
    updateReceiverWellbeingPrefs,
    togglePeaceOfMindConsent,
    triggerPeaceOfMindNotification,
    dismissNotification,
    dismissAchievementToast,
    generateFamilyInviteCode,
    joinFamilyWithInviteCode,
    approvePendingMember,
    rejectPendingMember,
    reserveAiLensScanSlot,
    refundAiLensScanSlot,
    recordAiLensSuccess,
  };

  return React.createElement(MockDbContext.Provider, { value }, children);
}

export function useMockDb(): MockDbContextValue {
  const ctx = useContext(MockDbContext);
  if (!ctx) {
    throw new Error('useMockDb must be used inside MockDbProvider');
  }
  return ctx;
}
