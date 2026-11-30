/**
 * v2.0 20 項資料驅動成就引擎（對應 PostgreSQL: achievements, family_achievements, achievement_events）
 * 支援 event_key 冪等防重發、進度自動計算，以及飼料 / 佈景格位 / 永久紀念品獎勵發放。
 */

export type AchievementCategory = 'care' | 'lens' | 'room' | 'family';

export type AchievementEventType =
  | 'AI_LENS_SCANNED'
  | 'PET_CARE_COMPLETED'
  | 'PET_LEVEL_UP'
  | 'OKRA_HARVESTED'
  | 'DECOR_PURCHASED'
  | 'DECORS_RESCUED'
  | 'SNAPSHOT_POSTED'
  | 'INTERACTION_CREATED'
  | 'MEMBER_JOINED';

export type AchievementMetricKey =
  | 'relay_non_proxy_count'
  | 'proxy_care_count'
  | 'ai_lens_scan_total'
  | 'lucky_crit_count'
  | 'pet_level_max'
  | 'okra_harvest_total'
  | 'total_care_count'
  | 'decor_purchased_total'
  | 'equipped_regular_decors'
  | 'decors_rescued_total'
  | 'snapshot_posted_total'
  | 'active_members_count'
  | 'voice_interaction_total';

export type PermanentSouvenirKey = 'gold_magnifier' | 'golden_okra';

/** PostgreSQL table: achievements (主目錄 20 項) */
export interface AchievementCatalogItem {
  id: string;
  code: string;
  title: string;
  description: string;
  category: AchievementCategory;
  metric: AchievementMetricKey;
  progress_target: number;
  reward_feed: number;
  reward_slots: number;
  reward_souvenir_key: PermanentSouvenirKey | null;
  reward_souvenir_name: string | null;
}

/** PostgreSQL table: family_achievements */
export interface FamilyAchievementRecord {
  id: string;
  family_id: string;
  achievement_code: string;
  progress_current: number;
  progress_target: number;
  unlocked_at: string | null;
  reward_claimed_at: string | null;
}

/** PostgreSQL table: achievement_events */
export interface AchievementEventRecord {
  id: string;
  family_id: string;
  member_id: string;
  event_type: AchievementEventType;
  event_key: string;
  payload: Record<string, unknown>;
  created_at: string;
}

export interface AchievementCounters {
  relay_non_proxy_count: number;
  proxy_care_count: number;
  ai_lens_scan_total: number;
  lucky_crit_count: number;
  pet_level_max: number;
  okra_harvest_total: number;
  total_care_count: number;
  decor_purchased_total: number;
  equipped_regular_decors: number;
  decors_rescued_total: number;
  snapshot_posted_total: number;
  active_members_count: number;
  voice_interaction_total: number;
}

export interface AchievementToastItem {
  id: string;
  code: string;
  title: string;
  rewardSummary: string;
}

export const ACHIEVEMENT_CATEGORY_LABELS: Record<AchievementCategory | 'all', string> = {
  all: '全部（20）',
  care: '共同照護',
  lens: 'AI 鏡頭',
  room: '老厝佈景',
  family: '家族連結',
};

export const ACHIEVEMENTS_CATALOG: AchievementCatalogItem[] = [
  // 1-4: 接力照護
  {
    id: 'ach_01',
    code: 'FIRST_RELAY',
    title: '第一次接力',
    description: '由不同家人完成跨代接力（非代班）1 次。',
    category: 'care',
    metric: 'relay_non_proxy_count',
    progress_target: 1,
    reward_feed: 5,
    reward_slots: 0,
    reward_souvenir_key: null,
    reward_souvenir_name: null,
  },
  {
    id: 'ach_02',
    code: 'RELAY_10',
    title: '十次接力',
    description: '累積完成跨代接力（非代班）10 次。',
    category: 'care',
    metric: 'relay_non_proxy_count',
    progress_target: 10,
    reward_feed: 10,
    reward_slots: 0,
    reward_souvenir_key: null,
    reward_souvenir_name: null,
  },
  {
    id: 'ach_03',
    code: 'RELAY_50',
    title: '接力達人',
    description: '累積完成跨代接力（非代班）50 次，解鎖屋頂格位 +1。',
    category: 'care',
    metric: 'relay_non_proxy_count',
    progress_target: 50,
    reward_feed: 20,
    reward_slots: 1,
    reward_souvenir_key: null,
    reward_souvenir_name: null,
  },
  {
    id: 'ach_04',
    code: 'HEART_PROXY',
    title: '愛心代班',
    description: '滿 24 小時貼心補位完成愛心代班照護 1 次。',
    category: 'care',
    metric: 'proxy_care_count',
    progress_target: 1,
    reward_feed: 3,
    reward_slots: 0,
    reward_souvenir_key: null,
    reward_souvenir_name: null,
  },
  // 5-8: AI 鏡頭
  {
    id: 'ach_05',
    code: 'FIRST_LENS',
    title: '好奇第一步',
    description: '使用 AI 語音生活鏡頭完成掃描辨識 1 次。',
    category: 'lens',
    metric: 'ai_lens_scan_total',
    progress_target: 1,
    reward_feed: 3,
    reward_slots: 0,
    reward_souvenir_key: null,
    reward_souvenir_name: null,
  },
  {
    id: 'ach_06',
    code: 'LENS_30',
    title: '生活百科王',
    description: '累積使用 AI 鏡頭探索辨識生活物品達 30 次。',
    category: 'lens',
    metric: 'ai_lens_scan_total',
    progress_target: 30,
    reward_feed: 15,
    reward_slots: 0,
    reward_souvenir_key: null,
    reward_souvenir_name: null,
  },
  {
    id: 'ach_07',
    code: 'LUCKY_CRIT',
    title: '手氣大爆發',
    description: '於 AI 鏡頭掉落中觸發 5% 驚喜大暴擊 1 次。',
    category: 'lens',
    metric: 'lucky_crit_count',
    progress_target: 1,
    reward_feed: 5,
    reward_slots: 0,
    reward_souvenir_key: null,
    reward_souvenir_name: null,
  },
  {
    id: 'ach_08',
    code: 'LENS_100',
    title: '百科全書',
    description: '累積 AI 鏡頭掃描達 100 次，獲贈永久紀念品「黃金放大鏡」。',
    category: 'lens',
    metric: 'ai_lens_scan_total',
    progress_target: 100,
    reward_feed: 30,
    reward_slots: 0,
    reward_souvenir_key: 'gold_magnifier',
    reward_souvenir_name: '黃金放大鏡',
  },
  // 9-13: 寵物成長、秋葵與總照護
  {
    id: 'ach_09',
    code: 'LEVEL_5',
    title: '小有成就',
    description: '家族寵物共用等級達到 Lv.5。',
    category: 'care',
    metric: 'pet_level_max',
    progress_target: 5,
    reward_feed: 10,
    reward_slots: 0,
    reward_souvenir_key: null,
    reward_souvenir_name: null,
  },
  {
    id: 'ach_10',
    code: 'LEVEL_10',
    title: '資深家人',
    description: '家族寵物共用等級達到 Lv.10，解鎖屋頂格位 +1。',
    category: 'care',
    metric: 'pet_level_max',
    progress_target: 10,
    reward_feed: 20,
    reward_slots: 1,
    reward_souvenir_key: null,
    reward_souvenir_name: null,
  },
  {
    id: 'ach_11',
    code: 'OKRA_FIRST',
    title: '第一次採收',
    description: '將盆栽秋葵種到結莢期並完成採收 1 次。',
    category: 'care',
    metric: 'okra_harvest_total',
    progress_target: 1,
    reward_feed: 5,
    reward_slots: 0,
    reward_souvenir_key: null,
    reward_souvenir_name: null,
  },
  {
    id: 'ach_12',
    code: 'OKRA_HARVEST_20',
    title: '秋葵大豐收',
    description: '累積採收秋葵達 20 次，獲贈永久紀念品「黃金秋葵」。',
    category: 'care',
    metric: 'okra_harvest_total',
    progress_target: 20,
    reward_feed: 30,
    reward_slots: 0,
    reward_souvenir_key: 'golden_okra',
    reward_souvenir_name: '黃金秋葵',
  },
  {
    id: 'ach_13',
    code: 'CARE_100',
    title: '照護百次',
    description: '家族成員共同完成寵物照護累計達 100 次。',
    category: 'care',
    metric: 'total_care_count',
    progress_target: 100,
    reward_feed: 20,
    reward_slots: 0,
    reward_souvenir_key: null,
    reward_souvenir_name: null,
  },
  // 14-16: 老厝佈景
  {
    id: 'ach_14',
    code: 'FIRST_DECOR',
    title: '第一件佈景',
    description: '在老厝佈景商店用飼料添購佈景 1 次。',
    category: 'room',
    metric: 'decor_purchased_total',
    progress_target: 1,
    reward_feed: 3,
    reward_slots: 0,
    reward_souvenir_key: null,
    reward_souvenir_name: null,
  },
  {
    id: 'ach_15',
    code: 'DECOR_FULL',
    title: '房間客滿',
    description: '同時在老厝屋頂擺放 8 件佈景小物。',
    category: 'room',
    metric: 'equipped_regular_decors',
    progress_target: 8,
    reward_feed: 10,
    reward_slots: 0,
    reward_souvenir_key: null,
    reward_souvenir_name: null,
  },
  {
    id: 'ach_16',
    code: 'DUST_HERO',
    title: '神救援大掃除',
    description: '於第 2 階段積灰時累積救回 10 件積灰佈景。',
    category: 'room',
    metric: 'decors_rescued_total',
    progress_target: 10,
    reward_feed: 10,
    reward_slots: 0,
    reward_souvenir_key: null,
    reward_souvenir_name: null,
  },
  // 17-20: 家族地球儀與成員
  {
    id: 'ach_17',
    code: 'FIRST_SNAPSHOT',
    title: '第一張快照',
    description: '在家族地球儀發布生活快照 1 次。',
    category: 'family',
    metric: 'snapshot_posted_total',
    progress_target: 1,
    reward_feed: 3,
    reward_slots: 0,
    reward_souvenir_key: null,
    reward_souvenir_name: null,
  },
  {
    id: 'ach_18',
    code: 'SNAPSHOT_30',
    title: '生活紀錄家',
    description: '在家族地球儀累積發布生活快照達 30 次。',
    category: 'family',
    metric: 'snapshot_posted_total',
    progress_target: 30,
    reward_feed: 15,
    reward_slots: 0,
    reward_souvenir_key: null,
    reward_souvenir_name: null,
  },
  {
    id: 'ach_19',
    code: 'BIG_FAMILY',
    title: '熱鬧大家庭',
    description: '家族中已核准的有效成員達 5 人，解鎖屋頂格位 +2。',
    category: 'family',
    metric: 'active_members_count',
    progress_target: 5,
    reward_feed: 10,
    reward_slots: 2,
    reward_souvenir_key: null,
    reward_souvenir_name: null,
  },
  {
    id: 'ach_20',
    code: 'FIRST_VOICE',
    title: '聽見你的聲音',
    description: '在家族生活快照下送出語音留言 1 次。',
    category: 'family',
    metric: 'voice_interaction_total',
    progress_target: 1,
    reward_feed: 5,
    reward_slots: 0,
    reward_souvenir_key: null,
    reward_souvenir_name: null,
  },
];

export function createInitialAchievementCounters(): AchievementCounters {
  return {
    relay_non_proxy_count: 0,
    proxy_care_count: 0,
    ai_lens_scan_total: 0,
    lucky_crit_count: 0,
    pet_level_max: 3,
    okra_harvest_total: 0,
    total_care_count: 42,
    decor_purchased_total: 0,
    equipped_regular_decors: 3,
    decors_rescued_total: 0,
    snapshot_posted_total: 0,
    active_members_count: 3,
    voice_interaction_total: 0,
  };
}

export function createInitialFamilyAchievements(
  familyId: string,
  counters: AchievementCounters
): FamilyAchievementRecord[] {
  return ACHIEVEMENTS_CATALOG.map((item) => {
    const raw = counters[item.metric];
    return {
      id: `fa_${familyId}_${item.code}`,
      family_id: familyId,
      achievement_code: item.code,
      progress_current: Math.min(item.progress_target, raw),
      progress_target: item.progress_target,
      unlocked_at: null,
      reward_claimed_at: null,
    };
  });
}

export function formatAchievementRewardLabel(item: AchievementCatalogItem): string {
  const parts: string[] = [];
  if (item.reward_feed > 0) parts.push(`+${item.reward_feed} 飼料`);
  if (item.reward_slots > 0) parts.push(`佈景格位 +${item.reward_slots}`);
  if (item.reward_souvenir_name) parts.push(`永久紀念品「${item.reward_souvenir_name}」`);
  return parts.join(' · ');
}

export interface IncomingAchievementEvent {
  familyId: string;
  memberId: string;
  eventType: AchievementEventType;
  eventKey: string;
  payload?: Record<string, unknown>;
  createdAt: string;
}

export interface AchievementEvaluationResult {
  nextCounters: AchievementCounters;
  nextFamilyAchievements: FamilyAchievementRecord[];
  nextEvents: AchievementEventRecord[];
  newlyUnlocked: AchievementCatalogItem[];
}

/**
 * 冪等套用一或多筆成就事件並計算最新進度與新解鎖成就清單
 */
export function evaluateAchievementEvents(params: {
  counters: AchievementCounters;
  familyAchievements: FamilyAchievementRecord[];
  existingEvents: AchievementEventRecord[];
  incomingEvents: IncomingAchievementEvent[];
  equippedRegularDecorsCount?: number;
  activeMembersCount?: number;
  currentPetLevel?: number;
}): AchievementEvaluationResult {
  const seenKeys = new Set(params.existingEvents.map((e) => e.event_key));
  const nextCounters: AchievementCounters = { ...params.counters };
  const appendedEvents: AchievementEventRecord[] = [];

  for (const ev of params.incomingEvents) {
    if (seenKeys.has(ev.eventKey)) continue;
    seenKeys.add(ev.eventKey);

    appendedEvents.push({
      id: `aev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      family_id: ev.familyId,
      member_id: ev.memberId,
      event_type: ev.eventType,
      event_key: ev.eventKey,
      payload: ev.payload ?? {},
      created_at: ev.createdAt,
    });

    const payload = ev.payload ?? {};

    switch (ev.eventType) {
      case 'AI_LENS_SCANNED': {
        nextCounters.ai_lens_scan_total += 1;
        if (payload.isCritical === true) {
          nextCounters.lucky_crit_count += 1;
        }
        break;
      }
      case 'PET_CARE_COMPLETED': {
        nextCounters.total_care_count += 1;
        if (payload.stage === 'stage_b') {
          if (payload.isProxyCare === true) {
            nextCounters.proxy_care_count += 1;
          } else {
            nextCounters.relay_non_proxy_count += 1;
          }
        }
        break;
      }
      case 'PET_LEVEL_UP': {
        const lvl = typeof payload.level === 'number' ? payload.level : nextCounters.pet_level_max;
        nextCounters.pet_level_max = Math.max(nextCounters.pet_level_max, lvl);
        break;
      }
      case 'OKRA_HARVESTED': {
        nextCounters.okra_harvest_total += 1;
        break;
      }
      case 'DECOR_PURCHASED': {
        if (payload.isPurchase !== false) {
          nextCounters.decor_purchased_total += 1;
        }
        if (typeof payload.equippedCount === 'number') {
          nextCounters.equipped_regular_decors = Math.max(
            nextCounters.equipped_regular_decors,
            payload.equippedCount
          );
        }
        break;
      }
      case 'DECORS_RESCUED': {
        const count = typeof payload.rescuedCount === 'number' ? payload.rescuedCount : 0;
        nextCounters.decors_rescued_total += Math.max(0, count);
        break;
      }
      case 'SNAPSHOT_POSTED': {
        nextCounters.snapshot_posted_total += 1;
        break;
      }
      case 'INTERACTION_CREATED': {
        if (payload.interactionType === 'voice') {
          nextCounters.voice_interaction_total += 1;
        }
        break;
      }
      case 'MEMBER_JOINED': {
        const count =
          typeof payload.activeMembersCount === 'number'
            ? payload.activeMembersCount
            : nextCounters.active_members_count + 1;
        nextCounters.active_members_count = Math.max(nextCounters.active_members_count, count);
        break;
      }
    }
  }

  if (typeof params.equippedRegularDecorsCount === 'number') {
    nextCounters.equipped_regular_decors = params.equippedRegularDecorsCount;
  }
  if (typeof params.activeMembersCount === 'number') {
    nextCounters.active_members_count = Math.max(
      nextCounters.active_members_count,
      params.activeMembersCount
    );
  }
  if (typeof params.currentPetLevel === 'number') {
    nextCounters.pet_level_max = Math.max(nextCounters.pet_level_max, params.currentPetLevel);
  }

  const nowIso = params.incomingEvents[0]?.createdAt ?? new Date().toISOString();
  const newlyUnlocked: AchievementCatalogItem[] = [];

  const nextFamilyAchievements = params.familyAchievements.map((fa) => {
    const catalogItem = ACHIEVEMENTS_CATALOG.find((c) => c.code === fa.achievement_code);
    if (!catalogItem) return fa;

    if (fa.unlocked_at !== null) {
      return fa;
    }

    const currentVal = nextCounters[catalogItem.metric];
    const nextProgress =
      catalogItem.metric === 'equipped_regular_decors'
        ? Math.min(catalogItem.progress_target, Math.max(0, currentVal))
        : Math.min(catalogItem.progress_target, Math.max(fa.progress_current, currentVal));

    if (nextProgress >= catalogItem.progress_target) {
      newlyUnlocked.push(catalogItem);
      return {
        ...fa,
        progress_current: catalogItem.progress_target,
        unlocked_at: nowIso,
        reward_claimed_at: nowIso,
      };
    }

    if (nextProgress !== fa.progress_current) {
      return {
        ...fa,
        progress_current: nextProgress,
      };
    }
    return fa;
  });

  return {
    nextCounters,
    nextFamilyAchievements,
    nextEvents: appendedEvents.length > 0 ? [...appendedEvents, ...params.existingEvents] : params.existingEvents,
    newlyUnlocked,
  };
}
