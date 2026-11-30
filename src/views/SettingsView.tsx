import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Bell,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  KeyRound,
  PauseCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import {
  ACHIEVEMENT_CATEGORY_LABELS,
  AchievementCategory,
  CITY_PRESETS,
  formatAchievementRewardLabel,
  formatRelativeTimeZh,
  formatSimulatedDateZh,
  INACTIVITY_ALERT_MAX_CONSECUTIVE,
  INACTIVITY_HOURS_OPTIONS,
  InactivityAlertHours,
  INVITE_REWARD_FEED,
  INVITE_REWARD_MONTHLY_CAP,
  MemberRole,
  useMockDb,
  WELLBEING_CONSENT_COPY,
  WELLBEING_CONSENT_VERSION,
  WellbeingNotificationType,
} from '../store/mockDb';

export interface SubPageNavProps {
  onBack: () => void;
  returnLabel?: string;
}

type SettingsSectionTab = 'wellbeing' | 'family';

const ROLE_LABELS: Record<MemberRole, string> = {
  elder: '長輩（elder）',
  youth: '晚輩（youth）',
  adult: '家族成員（adult）',
};

const NOTIFICATION_TYPE_LABELS: Record<WellbeingNotificationType, string> = {
  daily_wakeup_ping: '每日開機快報',
  inactivity_alert: '靜音關懷提醒',
  elder_recovered: '恢復上線報平安',
};

const ACHIEVEMENT_TABS: (AchievementCategory | 'all')[] = [
  'all',
  'care',
  'lens',
  'room',
  'family',
];

function SubPageTopBar({
  title,
  subtitle,
  onBack,
  returnLabel,
}: {
  title: string;
  subtitle?: string;
  onBack: () => void;
  returnLabel?: string;
}) {
  return (
    <header className="sticky top-0 z-20 -mx-4 mb-5 bg-[#FAF6F0]/86 px-4 py-3 backdrop-blur-xl border-b border-[#EADCCB]/75 sm:mx-0 sm:rounded-3xl sm:border sm:px-5">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[46px] shrink-0 items-center gap-2 rounded-full bg-[#FFFDF9]/90 px-4 py-2 text-[16px] font-bold text-[#2C211B] shadow-[0_4px_14px_rgba(78,48,28,0.08)] ring-1 ring-[#E5D5C3]/80 transition-all hover:bg-[#F3E7D8] active:scale-[0.97] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E]"
        >
          <ArrowLeft className="h-5 w-5 text-[#B54F2C] shrink-0" />
          <span>{returnLabel ? `返回${returnLabel}` : '返回'}</span>
        </button>

        <div className="min-w-0 text-right">
          <h1 className="truncate text-[20px] font-bold leading-snug text-[#2C211B]">
            {title}
          </h1>
          {subtitle && (
            <p className="truncate text-[13px] font-medium text-[#7A675B] tabular-nums">
              {subtitle}
            </p>
          )}
        </div>
      </div>
    </header>
  );
}

/**
 * 獨立頁面 1：🏆 家族成就牆（完整顯示 20 項成就進度、已解鎖勳章與永久紀念品）
 */
export function AchievementsView({ onBack, returnLabel }: SubPageNavProps) {
  const { db, currentFamily, currentMember } = useMockDb();
  const [achievementCategory, setAchievementCategory] = useState<AchievementCategory | 'all'>('all');

  const unlockedCount = useMemo(
    () => db.family_achievements.filter((a) => a.unlocked_at !== null).length,
    [db.family_achievements]
  );

  const allPermanentSouvenirs = useMemo(
    () => db.family_room_decors.filter((d) => d.is_permanent),
    [db.family_room_decors]
  );

  const ownedPermanentSouvenirs = useMemo(
    () => allPermanentSouvenirs.filter((d) => d.is_owned),
    [allPermanentSouvenirs]
  );

  const unlockedAchievements = useMemo(
    () =>
      db.achievements
        .map((item) => {
          const progress = db.family_achievements.find((fa) => fa.achievement_code === item.code);
          return {
            catalog: item,
            unlockedAt: progress?.unlocked_at ?? null,
          };
        })
        .filter((entry) => entry.unlockedAt !== null),
    [db.achievements, db.family_achievements]
  );

  const filteredAchievements = useMemo(() => {
    return db.achievements
      .filter((item) => achievementCategory === 'all' || item.category === achievementCategory)
      .map((item) => {
        const progress = db.family_achievements.find((fa) => fa.achievement_code === item.code);
        return {
          catalog: item,
          progressCurrent: progress?.progress_current ?? 0,
          progressTarget: progress?.progress_target ?? item.progress_target,
          unlockedAt: progress?.unlocked_at ?? null,
        };
      });
  }, [db.achievements, db.family_achievements, achievementCategory]);

  const overallPercent = Math.round(
    (unlockedCount / Math.max(1, db.achievements.length)) * 100
  );

  return (
    <div className="space-y-6">
      <SubPageTopBar
        title="家族成就牆"
        subtitle={`${currentFamily.name} · ${currentMember.display_name}`}
        onBack={onBack}
        returnLabel={returnLabel}
      />

      {/* 總覽進度 ＋ 永久紀念品與已解鎖勳章展示 */}
      <section className="rounded-3xl bg-[#FFFDF9]/90 p-5 shadow-[0_8px_28px_rgba(88,54,32,0.06)] ring-1 ring-[#E7D8C7]/80 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F29263] to-[#D4653E] text-[#FFFDF9] shadow-[0_8px_20px_rgba(212,101,62,0.28)]">
              <Trophy className="h-7 w-7" />
            </div>
            <div>
              <h2 className="text-[22px] font-bold text-[#2C211B] tabular-nums">
                已解鎖 {unlockedCount} / {db.achievements.length} 項成就
              </h2>
              <p className="mt-0.5 text-[14px] text-[#7A675B] tabular-nums">
                屋內格位 {currentFamily.max_decor_slots} 格 · 永久紀念品 {ownedPermanentSouvenirs.length}/{allPermanentSouvenirs.length} 件 · 飼料餘額 {currentFamily.feed_balance} 份
              </p>
            </div>
          </div>

          <span className="font-mono text-[22px] font-bold text-[#B54F2C] tabular-nums">
            {overallPercent}%
          </span>
        </div>

        <div className="h-3 w-full overflow-hidden rounded-full bg-[#EFE2D2]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#E47F4F] to-[#4F7558] transition-all duration-500"
            style={{ width: `${overallPercent}%` }}
          />
        </div>

        {/* 永久成就紀念品陳列架 */}
        <div className="space-y-2.5 pt-1">
          <p className="text-[15px] font-bold text-[#4A3B32]">
            永久成就紀念品（絕不因閒置消失，已收藏於老厝屋內陳列架）
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {allPermanentSouvenirs.map((souvenir) => (
              <div
                key={souvenir.id}
                className={`flex items-center justify-between gap-3 rounded-2xl p-3.5 ring-1 ${
                  souvenir.is_owned
                    ? 'bg-[#FFF7EA] ring-[#E6C59C]'
                    : 'bg-[#FAF6F0] ring-[#EAE0D3] opacity-75'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-[16px] font-bold text-[#2C211B] truncate">
                    {souvenir.name}
                  </p>
                  <p className="mt-0.5 text-[13px] text-[#6E5B4F] line-clamp-1">
                    {souvenir.description}
                  </p>
                </div>
                <span
                  className={`shrink-0 text-[13px] font-bold whitespace-nowrap ${
                    souvenir.is_owned ? 'text-[#4F7558]' : 'text-[#9A8577]'
                  }`}
                >
                  {souvenir.is_owned ? '已珍藏' : '尚未解鎖'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 已解鎖勳章陳列 */}
        {unlockedAchievements.length > 0 && (
          <div className="space-y-2 border-t border-[#EFE3D4] pt-4">
            <p className="text-[15px] font-bold text-[#4A3B32]">
              已點亮的家族勳章（{unlockedAchievements.length} 枚）
            </p>
            <div className="flex flex-wrap gap-2">
              {unlockedAchievements.map(({ catalog }) => (
                <div
                  key={catalog.code}
                  className="inline-flex items-center gap-1.5 rounded-2xl bg-[#FFF4E6] px-3.5 py-2 text-[14px] font-bold text-[#9C3E1D] ring-1 ring-[#E9C9A8]"
                >
                  <Award className="h-4 w-4 shrink-0 text-[#D4653E]" />
                  <span>{catalog.title}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 20 項資料驅動成就清單 */}
      <section className="rounded-3xl bg-[#FFFDF9]/90 p-5 shadow-[0_8px_28px_rgba(88,54,32,0.06)] ring-1 ring-[#E7D8C7]/80 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-[#B54F2C]">
              <Award className="h-5 w-5 shrink-0" />
              <h2 className="text-xl font-bold text-[#2C211B]">
                20 項家族溫暖成就（事件驅動）
              </h2>
            </div>
            <p className="mt-1 text-[15px] text-[#66554A]">
              無排行榜壓力，每次拍物、接力照護、發快照、錄語音與邀請新家人皆會即時推進進度並自動發放獎勵。
            </p>
          </div>
          <span className="text-sm font-semibold text-[#7A675B] tabular-nums whitespace-nowrap">
            累計事件 {db.achievement_events.length} 筆
          </span>
        </div>

        {/* 分類篩選列 */}
        <div className="flex flex-wrap gap-2">
          {ACHIEVEMENT_TABS.map((cat) => {
            const active = achievementCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setAchievementCategory(cat)}
                className={`min-h-[44px] rounded-xl px-4 py-2 text-[15px] font-bold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#D4653E] text-[#FFFDF9] shadow-xs'
                    : 'bg-[#FAF4EC] text-[#5A4437] ring-1 ring-[#E2D2C0] hover:bg-[#F3E7D8]'
                }`}
              >
                {ACHIEVEMENT_CATEGORY_LABELS[cat]}
              </button>
            );
          })}
        </div>

        {/* 成就卡片清單 */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredAchievements.map(({ catalog, progressCurrent, progressTarget, unlockedAt }) => {
            const unlocked = unlockedAt !== null;
            const pct = Math.min(
              100,
              Math.round((progressCurrent / Math.max(1, progressTarget)) * 100)
            );

            return (
              <div
                key={catalog.code}
                className={`flex flex-col justify-between rounded-2xl p-4 ring-1 space-y-3 ${
                  unlocked
                    ? 'bg-[#FFF8F0] ring-[#E1BD9B]'
                    : 'bg-[#FAF6F0] ring-[#EDE2D4]'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-[11px] font-semibold text-[#9A8577]">
                        {catalog.code} · {ACHIEVEMENT_CATEGORY_LABELS[catalog.category]}
                      </span>
                      <h3 className="text-[18px] font-bold text-[#2C211B]">{catalog.title}</h3>
                    </div>
                    <span
                      className={`shrink-0 text-sm font-bold whitespace-nowrap ${
                        unlocked ? 'text-[#4F7558]' : 'text-[#8C786B]'
                      }`}
                    >
                      {unlocked ? '已解鎖' : '進行中'}
                    </span>
                  </div>

                  <p className="text-[15px] leading-relaxed text-[#5E4B40]">
                    {catalog.description}
                  </p>

                  <p className="inline-flex items-center gap-1 text-xs font-bold text-[#B54F2C]">
                    <Sparkles className="h-3.5 w-3.5 shrink-0" />
                    <span>獎勵：{formatAchievementRewardLabel(catalog)}</span>
                  </p>
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#EADCCB]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        unlocked ? 'bg-[#4F7558]' : 'bg-[#D4653E]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="font-mono text-sm font-bold text-[#5A4437] tabular-nums">
                    {progressCurrent}/{progressTarget}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

/**
 * 獨立頁面 2：⚙️ 設定與家族管理（完整保留邀請碼、管理員核准、方案 A 報平安同意與靜音警報設定）
 */
export function SettingsView({ onBack, returnLabel }: SubPageNavProps) {
  const {
    db,
    currentFamily,
    currentMember,
    currentMemberId,
    activeMembers,
    pendingMembers,
    latestActiveInvite,
    simulatedNow,
    switchMember,
    setElderWellbeingConsent,
    setElderInactivityHours,
    pauseElderWellbeingAlerts,
    updateReceiverWellbeingPrefs,
    generateFamilyInviteCode,
    joinFamilyWithInviteCode,
    approvePendingMember,
    rejectPendingMember,
  } = useMockDb();

  const [sectionTab, setSectionTab] = useState<SettingsSectionTab>('wellbeing');
  const [feedback, setFeedback] = useState<{ text: string; tone: 'warm' | 'alert' } | null>(null);
  const [copiedLineInvite, setCopiedLineInvite] = useState(false);

  // 模擬新家人輸入邀請碼加入表單
  const [joinCode, setJoinCode] = useState('');
  const [joinName, setJoinName] = useState('');
  const [joinRole, setJoinRole] = useState<MemberRole>('adult');
  const [joinCity, setJoinCity] = useState<string>('高雄市');

  useEffect(() => {
    if (!feedback) return;
    const t = window.setTimeout(() => setFeedback(null), 5000);
    return () => window.clearTimeout(t);
  }, [feedback]);

  const monthlyInviteRewardCount = useMemo(() => {
    const ym = `${simulatedNow.getFullYear()}-${String(simulatedNow.getMonth() + 1).padStart(2, '0')}`;
    return db.feed_transactions.filter((tx) => {
      if (tx.reason !== 'invite_reward') return false;
      const d = new Date(tx.created_at);
      const txYm = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      return txYm === ym;
    }).length;
  }, [db.feed_transactions, simulatedNow]);

  const isElderPaused = useMemo(() => {
    if (!currentMember.alerts_paused_until) return false;
    return simulatedNow.getTime() < new Date(currentMember.alerts_paused_until).getTime();
  }, [currentMember.alerts_paused_until, simulatedNow]);

  const activeConsentRecord = useMemo(
    () =>
      db.wellbeing_consents.find(
        (c) => c.user_id === currentMember.id && c.revoked_at === null
      ) ?? null,
    [db.wellbeing_consents, currentMember.id]
  );

  const elderMembers = useMemo(
    () => activeMembers.filter((m) => m.role === 'elder'),
    [activeMembers]
  );

  const lineInviteText = latestActiveInvite
    ? `【厝咪 ChuMi 家族邀請】\n我們在「${currentFamily.name}」一起養屋頂夥伴喔！\n請下載打開厝咪並輸入 8 碼邀請碼：${latestActiveInvite.code}\n（有效期限至 ${formatSimulatedDateZh(new Date(latestActiveInvite.expires_at))}，輸入後由管理員核准就能加入一起照護！）`
    : '';

  const handleCopyLineInvite = async () => {
    if (!lineInviteText) return;
    try {
      await navigator.clipboard.writeText(lineInviteText);
    } catch {
      // Sandbox fallback silently handled
    }
    setCopiedLineInvite(true);
    setFeedback({
      text: `已複製「${currentFamily.name}」LINE 邀請卡文案（邀請碼：${latestActiveInvite?.code}）！`,
      tone: 'warm',
    });
    window.setTimeout(() => setCopiedLineInvite(false), 2400);
  };

  const handleToggleElderConsent = () => {
    const res = setElderWellbeingConsent(!currentMember.has_wellbeing_consent);
    setFeedback({ text: res.message, tone: res.ok ? 'warm' : 'alert' });
  };

  const handleSelectHours = (hours: InactivityAlertHours) => {
    const res = setElderInactivityHours(hours);
    setFeedback({ text: res.message, tone: res.ok ? 'warm' : 'alert' });
  };

  const handleTogglePause = () => {
    const res = pauseElderWellbeingAlerts(isElderPaused ? 0 : 3);
    setFeedback({ text: res.message, tone: res.ok ? 'warm' : 'alert' });
  };

  const handleGenerateInvite = () => {
    const res = generateFamilyInviteCode();
    setFeedback({ text: res.message, tone: res.ok ? 'warm' : 'alert' });
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = joinFamilyWithInviteCode({
      code: joinCode,
      displayName: joinName,
      role: joinRole,
      city: joinCity,
    });
    setFeedback({ text: res.message, tone: res.ok ? 'warm' : 'alert' });
    if (res.ok) {
      setJoinName('');
    }
  };

  const handleApproveMember = (memberId: string) => {
    const res = approvePendingMember(memberId);
    setFeedback({ text: res.message, tone: res.ok ? 'warm' : 'alert' });
  };

  const handleRejectMember = (memberId: string) => {
    const res = rejectPendingMember(memberId);
    setFeedback({ text: res.message, tone: res.ok ? 'warm' : 'alert' });
  };

  const adminMember = activeMembers.find((m) => m.is_admin);

  return (
    <div className="space-y-6">
      <SubPageTopBar
        title="設定與家族管理"
        subtitle={`${currentFamily.name} · ${currentMember.display_name}${currentMember.is_admin ? '（管理員）' : ''}`}
        onBack={onBack}
        returnLabel={returnLabel}
      />

      {/* 即時回饋訊息 */}
      {feedback && (
        <div
          role="status"
          className={`rounded-2xl border px-4 py-3.5 text-[16px] font-semibold leading-relaxed ${
            feedback.tone === 'alert'
              ? 'border-[#E2B5A2] bg-[#FFF1EA] text-[#8E3519]'
              : 'border-[#E7D0BE] bg-[#FCECE4] text-[#8C3B1E]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* 兩大設定區塊切換列（樂齡大按鍵） */}
      <div
        role="tablist"
        aria-label="設定與家族管理分區"
        className="grid grid-cols-2 gap-2 rounded-2xl border border-[#E7D8C7] bg-[#F4EAD9] p-1.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={sectionTab === 'wellbeing'}
          onClick={() => setSectionTab('wellbeing')}
          className={`flex min-h-[52px] items-center justify-center gap-2 rounded-xl px-3 py-2 text-[16px] font-bold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E] ${
            sectionTab === 'wellbeing'
              ? 'bg-[#FFFDF9] text-[#B54F2C] shadow-xs'
              : 'text-[#66554A] hover:text-[#2C211B]'
          }`}
        >
          <ShieldCheck className="h-5 w-5 shrink-0" />
          <span>報平安與通知</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={sectionTab === 'family'}
          onClick={() => setSectionTab('family')}
          className={`flex min-h-[52px] items-center justify-center gap-2 rounded-xl px-3 py-2 text-[16px] font-bold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E] ${
            sectionTab === 'family'
              ? 'bg-[#FFFDF9] text-[#B54F2C] shadow-xs'
              : 'text-[#66554A] hover:text-[#2C211B]'
          }`}
        >
          <Users className="h-5 w-5 shrink-0" />
          <span>
            成員與邀請{pendingMembers.length > 0 ? `（${pendingMembers.length}）` : ''}
          </span>
        </button>
      </div>

      {/* =================================================================
          分區 1：長輩報平安同意（方案 A）+ 非長輩接收偏好 + 狀態列通知紀錄
      ================================================================== */}
      {sectionTab === 'wellbeing' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* 左欄：依目前登入身分顯示長輩同意或晚輩接收設定 */}
          <section className="lg:col-span-6 space-y-5">
            {currentMember.role === 'elder' ? (
              <div className="rounded-3xl bg-[#FFFDF9]/90 p-5 shadow-[0_8px_28px_rgba(88,54,32,0.06)] ring-1 ring-[#E7D8C7]/80 space-y-5">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[#B54F2C]">
                      <ShieldCheck className="h-5 w-5 shrink-0" />
                      <h2 className="text-xl font-bold text-[#2C211B]">
                        無感報平安同意設定（長輩本人）
                      </h2>
                    </div>
                    <span className="font-mono text-xs text-[#8C786B]">
                      條款版本 {WELLBEING_CONSENT_VERSION}
                    </span>
                  </div>
                  <p className="text-sm text-[#7A675B]">
                    採方案 A 主動同意機制：預設關閉，您可隨時開啟或撤銷，撤銷後立即停止所有推播並清除警報狀態。
                  </p>
                </div>

                {/* 同意書原文卡片 */}
                <div className="rounded-2xl border border-[#E7D5C2] bg-[#FAF4EC] p-4 space-y-4">
                  <p className="text-[16px] leading-relaxed text-[#3B2C24]">
                    「{WELLBEING_CONSENT_COPY}」
                  </p>

                  <div className="flex items-center justify-between gap-4 border-t border-[#E6D6C4] pt-3.5">
                    <div>
                      <p className="text-[17px] font-bold text-[#2C211B]">
                        無感報平安同意開關
                      </p>
                      <p className="text-sm font-semibold text-[#7A675B]">
                        {currentMember.has_wellbeing_consent
                          ? '已勾選同意（開啟守護中）'
                          : '未勾選（預設關閉，絕不發送任何通知）'}
                      </p>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={currentMember.has_wellbeing_consent}
                      aria-label="無感報平安同意開關"
                      onClick={handleToggleElderConsent}
                      className={`relative inline-flex h-10 w-[70px] shrink-0 items-center rounded-full p-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E] focus-visible:ring-offset-2 ${
                        currentMember.has_wellbeing_consent ? 'bg-[#D4653E]' : 'bg-[#CFC0B0]'
                      }`}
                    >
                      <span
                        className={`inline-block h-8 w-8 transform rounded-full bg-[#FFFDF9] shadow-sm transition-transform ${
                          currentMember.has_wellbeing_consent ? 'translate-x-[30px]' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  {activeConsentRecord && (
                    <p className="text-xs text-[#5B7A62] tabular-nums">
                      已記錄同意於 wellbeing_consents（時間：
                      {formatSimulatedDateZh(new Date(activeConsentRecord.consented_at))}）
                    </p>
                  )}
                </div>

                {/* 靜音關懷時數選擇（24 / 36 / 48 / 72 小時，預設 36 小時） */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[16px] font-bold text-[#2C211B]">
                      <Clock className="h-4 w-4 text-[#B54F2C]" />
                      <span>靜音關懷提醒時數</span>
                    </span>
                    <span className="text-sm font-semibold text-[#B54F2C] tabular-nums">
                      目前：{currentMember.inactivity_alert_hours} 小時
                    </span>
                  </div>
                  <p className="text-sm text-[#7A675B]">
                    超過以下時數未開啟厝咪時，會溫柔提醒已訂閱的家人（每 24 小時最多 1 次，連續上限 {INACTIVITY_ALERT_MAX_CONSECUTIVE} 次）。
                  </p>
                  <div className="grid grid-cols-4 gap-2">
                    {INACTIVITY_HOURS_OPTIONS.map((hrs) => {
                      const active = currentMember.inactivity_alert_hours === hrs;
                      return (
                        <button
                          key={hrs}
                          type="button"
                          onClick={() => handleSelectHours(hrs)}
                          className={`min-h-[48px] rounded-xl border text-[15px] font-bold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E] ${
                            active
                              ? 'border-[#D4653E] bg-[#D4653E] text-[#FFFDF9]'
                              : 'border-[#DFCEBA] bg-[#FAF6F0] text-[#3B2C24] hover:bg-[#F3E7D8]'
                          }`}
                        >
                          {hrs} 小時
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 暫停關懷（例如旅遊／住院暫停 3 天） */}
                <div className="rounded-2xl border border-[#E7D8C7] bg-[#FAF6F0] p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-0.5">
                      <p className="inline-flex items-center gap-1.5 text-[16px] font-bold text-[#2C211B]">
                        <PauseCircle className="h-4 w-4 text-[#B54F2C]" />
                        <span>暫停靜音關懷（外出旅遊／住院）</span>
                      </p>
                      <p className="text-sm text-[#6E5B4F]">
                        {isElderPaused && currentMember.alerts_paused_until
                          ? `目前暫停關懷中，預計至 ${formatSimulatedDateZh(new Date(currentMember.alerts_paused_until))} 自動恢復。`
                          : '若預計幾天不看手機，可先暫停 3 天靜音關懷，避免家人擔心。'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleTogglePause}
                    className={`flex min-h-[48px] w-full items-center justify-center rounded-xl border px-4 py-2 text-[15px] font-bold transition-colors ${
                      isElderPaused
                        ? 'border-[#4F7558] bg-[#4F7558] text-[#FFFDF9] hover:bg-[#416349]'
                        : 'border-[#DFCEBA] bg-[#FFFDF9] text-[#5A4437] hover:bg-[#F3E7D8]'
                    }`}
                  >
                    {isElderPaused ? '提前結束暫停，恢復關懷' : '暫停關懷 3 天（旅遊／住院）'}
                  </button>
                </div>

                {/* 警報狀態說明 */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#F5ECE0] px-4 py-3 text-xs text-[#6E5B4F] tabular-nums">
                  <span>
                    靜音警報狀態：{currentMember.inactivity_alert_open ? '已開啟（下次操作自動發恢復報平安）' : '正常無警報'}
                  </span>
                  <span>
                    連續警報次數：{currentMember.inactivity_alert_count} / {INACTIVITY_ALERT_MAX_CONSECUTIVE}
                  </span>
                </div>
              </div>
            ) : (
              /* 非長輩身分（如台北孫女、澳洲阿姨）顯示接收設定 */
              <div className="rounded-3xl bg-[#FFFDF9]/90 p-5 shadow-[0_8px_28px_rgba(88,54,32,0.06)] ring-1 ring-[#E7D8C7]/80 space-y-5">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[#B54F2C]">
                    <Bell className="h-5 w-5 shrink-0" />
                    <h2 className="text-xl font-bold text-[#2C211B]">
                      接收長輩無感報平安設定
                    </h2>
                  </div>
                  <p className="text-[15px] leading-relaxed text-[#66554A]">
                    目前以「{currentMember.display_name}」登入。您可自行決定是否接收已同意分享的長輩報平安與溫柔提醒。
                  </p>
                </div>

                {/* 開關 1：receive_wellbeing_alerts */}
                <div className="flex items-center justify-between gap-4 rounded-2xl bg-[#FAF4EC] p-4">
                  <div className="space-y-0.5">
                    <p className="text-[17px] font-bold text-[#2C211B]">接收長輩報平安</p>
                    <p className="text-sm text-[#6E5B4F]">
                      接收「靜音關懷提醒」與「長輩恢復上線報平安」狀態列通知。
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={currentMember.receive_wellbeing_alerts}
                    aria-label="接收長輩報平安"
                    onClick={() =>
                      updateReceiverWellbeingPrefs({
                        receive_wellbeing_alerts: !currentMember.receive_wellbeing_alerts,
                      })
                    }
                    className={`relative inline-flex h-9 w-16 shrink-0 items-center rounded-full p-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E] ${
                      currentMember.receive_wellbeing_alerts ? 'bg-[#D4653E]' : 'bg-[#CFC0B0]'
                    }`}
                  >
                    <span
                      className={`inline-block h-7 w-7 transform rounded-full bg-[#FFFDF9] shadow-sm transition-transform ${
                        currentMember.receive_wellbeing_alerts ? 'translate-x-7' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* 開關 2：daily_ping_enabled */}
                <div className="flex items-center justify-between gap-4 rounded-2xl bg-[#FAF4EC] p-4">
                  <div className="space-y-0.5">
                    <p className="text-[17px] font-bold text-[#2C211B]">接收每日開機快報</p>
                    <p className="text-sm text-[#6E5B4F]">
                      長輩當日首次使用厝咪時，收到一句安心快報（每日最多 1 則，不含互動洗版）。
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    disabled={!currentMember.receive_wellbeing_alerts}
                    aria-checked={currentMember.daily_ping_enabled}
                    aria-label="接收每日開機快報"
                    onClick={() =>
                      updateReceiverWellbeingPrefs({
                        daily_ping_enabled: !currentMember.daily_ping_enabled,
                      })
                    }
                    className={`relative inline-flex h-9 w-16 shrink-0 items-center rounded-full p-1 transition-colors disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E] ${
                      currentMember.daily_ping_enabled ? 'bg-[#D4653E]' : 'bg-[#CFC0B0]'
                    }`}
                  >
                    <span
                      className={`inline-block h-7 w-7 transform rounded-full bg-[#FFFDF9] shadow-sm transition-transform ${
                        currentMember.daily_ping_enabled ? 'translate-x-7' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* 隱私隔離說明與快速切回長輩測試按鈕 */}
                <div className="rounded-2xl border border-[#E7D8C7] bg-[#FAF6F0] p-4 space-y-2.5">
                  <p className="text-sm font-bold text-[#4A3B32]">隱私隔離原則</p>
                  <p className="text-sm leading-relaxed text-[#6E5B4F]">
                    為尊重長輩自主權，其他家人無法查看長輩的原始上線時間戳，僅在長輩本人開啟同意後，於狀態列接收溫柔的安心通知。
                  </p>
                  {elderMembers[0] && (
                    <button
                      type="button"
                      onClick={() => switchMember(elderMembers[0].id)}
                      className="min-h-[44px] rounded-xl border border-[#DFCEBA] bg-[#FFFDF9] px-4 py-2 text-sm font-bold text-[#8E3519] hover:bg-[#FCECE4]"
                    >
                      切換為「{elderMembers[0].display_name}」設定長輩同意開關
                    </button>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* 右欄：狀態列無感報平安通知紀錄（notification_logs，嚴格限 3 類） */}
          <section className="lg:col-span-6 rounded-3xl bg-[#FFFDF9]/90 p-5 shadow-[0_8px_28px_rgba(88,54,32,0.06)] ring-1 ring-[#E7D8C7]/80 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-xl font-bold text-[#2C211B]">狀態列無感報平安紀錄</h2>
                <p className="mt-0.5 text-sm text-[#7A675B]">
                  嚴格限定 3 類（每日開機快報／靜音關懷／恢復報平安），純閱讀不附語音回覆鍵。
                </p>
              </div>
              <span className="text-sm font-semibold text-[#7A675B] tabular-nums whitespace-nowrap">
                共 {db.notification_logs.length} 則
              </span>
            </div>

            {db.notification_logs.length === 0 ? (
              <div className="rounded-2xl bg-[#FAF4EC] p-5 space-y-2.5">
                <p className="text-[16px] font-bold text-[#3B2C24]">
                  目前尚無任何報平安通知紀錄
                </p>
                <p className="text-sm leading-relaxed text-[#6E5B4F]">
                  測試流程：先以「花蓮阿公」勾選同意 → 滑動地球儀或照護寵物（觸發每日開機快報，每日限 1 次）→ 點上方展示控制台「+36 小時」（觸發靜音關懷）→ 阿公再操作一次（觸發恢復上線報平安）。
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#EFE3D4]">
                {db.notification_logs.slice(0, 15).map((log) => (
                  <div key={log.id} className="py-3.5 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#B54F2C]">
                        {NOTIFICATION_TYPE_LABELS[log.notification_type]}
                      </span>
                      <span className="text-xs text-[#8C786B] tabular-nums">
                        {formatRelativeTimeZh(log.created_at, simulatedNow)}
                      </span>
                    </div>
                    <p className="text-[16px] font-medium leading-relaxed text-[#2C211B]">
                      {log.body}
                    </p>
                    <p className="text-xs text-[#7A675B]">
                      發送對象：{log.recipient_names.join('、')}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* =================================================================
          分區 2：8 碼家族邀請碼 + 管理員核准流程 + 隱私隔離成員名單
      ================================================================== */}
      {sectionTab === 'family' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* 左欄：8 碼邀請碼管理 + 模擬新家人加入 */}
          <div className="lg:col-span-6 space-y-5">
            {/* 8 碼家族邀請碼 */}
            <section className="rounded-3xl bg-[#FFFDF9]/90 p-5 shadow-[0_8px_28px_rgba(88,54,32,0.06)] ring-1 ring-[#E7D8C7]/80 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 text-[#B54F2C]">
                    <KeyRound className="h-5 w-5 shrink-0" />
                    <h2 className="text-xl font-bold text-[#2C211B]">8 碼家族邀請碼</h2>
                  </div>
                  <p className="mt-1 text-sm text-[#66554A]">
                    排除易混淆字元（無 I / O / 0 / 1），7 天有效、上限 10 次。
                  </p>
                </div>
                {currentMember.is_admin && (
                  <button
                    type="button"
                    onClick={handleGenerateInvite}
                    className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl border border-[#DFCEBA] bg-[#FAF6F0] px-3 py-1.5 text-sm font-bold text-[#7A3F25] hover:bg-[#F3E7D8] whitespace-nowrap"
                  >
                    <RefreshCw className="h-4 w-4" />
                    <span>產生新邀請碼</span>
                  </button>
                )}
              </div>

              {latestActiveInvite && (
                <div className="rounded-2xl bg-[#FAF4EC] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="font-mono text-3xl font-bold tracking-[0.18em] text-[#2C211B] tabular-nums">
                      {latestActiveInvite.code}
                    </span>
                    <span className="text-sm font-semibold text-[#6E5B4F] tabular-nums">
                      已使用 {latestActiveInvite.used_count} / {latestActiveInvite.max_uses} 次
                    </span>
                  </div>
                  <p className="text-xs text-[#7A675B] tabular-nums">
                    有效期限至：{formatSimulatedDateZh(new Date(latestActiveInvite.expires_at))}
                  </p>

                  <button
                    type="button"
                    onClick={handleCopyLineInvite}
                    className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-[#D4653E] px-4 py-2.5 text-[16px] font-bold text-[#FFFDF9] transition-colors hover:bg-[#BE5531] active:scale-[0.98]"
                  >
                    {copiedLineInvite ? <Check className="h-5 w-5" /> : <Copy className="h-5 w-5" />}
                    <span>
                      {copiedLineInvite ? '已複製 LINE 邀請卡文案' : '複製 LINE 邀請卡文案'}
                    </span>
                  </button>
                </div>
              )}

              {!currentMember.is_admin && adminMember && (
                <p className="text-xs text-[#8C786B]">
                  目前為非管理員身分；若需重新產生邀請碼，請切換至管理員「{adminMember.display_name}」。
                </p>
              )}

              <p className="text-xs leading-relaxed text-[#6E5B4F] tabular-nums">
                邀請獎勵防刷規則：受邀新家人經核准並完成首次寵物照護，家族即獲 +{INVITE_REWARD_FEED} 份飼料（每人限 1 次，本月已發放 {monthlyInviteRewardCount} / {INVITE_REWARD_MONTHLY_CAP} 次）。
              </p>
            </section>

            {/* 模擬新家人輸入邀請碼加入測試入口 */}
            <section className="rounded-3xl bg-[#FFFDF9]/90 p-5 shadow-[0_8px_28px_rgba(88,54,32,0.06)] ring-1 ring-[#E7D8C7]/80 space-y-4">
              <div className="flex items-center gap-2 text-[#B54F2C]">
                <UserPlus className="h-5 w-5 shrink-0" />
                <h2 className="text-xl font-bold text-[#2C211B]">
                  模擬新家人輸入邀請碼加入
                </h2>
              </div>
              <p className="text-sm text-[#66554A]">
                輸入 8 碼邀請碼送出後會先進入「待核准（pending）」狀態，需由管理員核准才正式加入家族。
              </p>

              <form onSubmit={handleJoinSubmit} className="space-y-3.5">
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label htmlFor="invite-code-input" className="text-sm font-bold text-[#3B2C24]">
                      8 碼家族邀請碼
                    </label>
                    {latestActiveInvite && (
                      <button
                        type="button"
                        onClick={() => setJoinCode(latestActiveInvite.code)}
                        className="text-xs font-bold text-[#B54F2C] underline underline-offset-2 hover:text-[#8E3519]"
                      >
                        帶入目前邀請碼（{latestActiveInvite.code}）
                      </button>
                    )}
                  </div>
                  <input
                    id="invite-code-input"
                    type="text"
                    maxLength={8}
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder="例如：CHUM8426"
                    className="min-h-[48px] w-full rounded-2xl border border-[#DFCEBA] bg-[#FAF6F0] px-4 py-2 font-mono text-[17px] uppercase tracking-widest text-[#2C211B] placeholder:text-[#9A887B] focus:border-[#D4653E] focus:bg-[#FFFDF9] focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="join-name-input" className="text-sm font-bold text-[#3B2C24]">
                    新家人暱稱
                  </label>
                  <input
                    id="join-name-input"
                    type="text"
                    value={joinName}
                    onChange={(e) => setJoinName(e.target.value)}
                    placeholder="例如：高雄二表哥"
                    className="min-h-[48px] w-full rounded-2xl border border-[#DFCEBA] bg-[#FAF6F0] px-4 py-2 text-[16px] text-[#2C211B] placeholder:text-[#9A887B] focus:border-[#D4653E] focus:bg-[#FFFDF9] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="join-role-select" className="text-sm font-bold text-[#3B2C24]">
                      角色身分
                    </label>
                    <select
                      id="join-role-select"
                      value={joinRole}
                      onChange={(e) => setJoinRole(e.target.value as MemberRole)}
                      className="min-h-[48px] w-full rounded-2xl border border-[#DFCEBA] bg-[#FAF6F0] px-3 py-2 text-[15px] text-[#2C211B] focus:border-[#D4653E] focus:bg-[#FFFDF9] focus:outline-none"
                    >
                      <option value="adult">家族成員（adult）</option>
                      <option value="youth">晚輩（youth）</option>
                      <option value="elder">長輩（elder）</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="join-city-select" className="text-sm font-bold text-[#3B2C24]">
                      所在城市
                    </label>
                    <select
                      id="join-city-select"
                      value={joinCity}
                      onChange={(e) => setJoinCity(e.target.value)}
                      className="min-h-[48px] w-full rounded-2xl border border-[#DFCEBA] bg-[#FAF6F0] px-3 py-2 text-[15px] text-[#2C211B] focus:border-[#D4653E] focus:bg-[#FFFDF9] focus:outline-none"
                    >
                      {Object.keys(CITY_PRESETS).map((city) => (
                        <option key={city} value={city}>
                          {city}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-[#4F7558] px-5 py-2.5 text-[16px] font-bold text-[#FFFDF9] transition-colors hover:bg-[#406148] active:scale-[0.98]"
                >
                  <UserPlus className="h-5 w-5" />
                  <span>送出加入申請（待核准）</span>
                </button>
              </form>
            </section>
          </div>

          {/* 右欄：待核准申請（管理員核准） + 有效家族成員（隱私隔離） */}
          <div className="lg:col-span-6 space-y-5">
            {/* 待核准成員列表 */}
            <section className="rounded-3xl bg-[#FFFDF9]/90 p-5 shadow-[0_8px_28px_rgba(88,54,32,0.06)] ring-1 ring-[#E7D8C7]/80 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[#B54F2C]">
                  <UserCheck className="h-5 w-5 shrink-0" />
                  <h2 className="text-xl font-bold text-[#2C211B]">待管理員核准申請</h2>
                </div>
                <span className="text-sm font-semibold text-[#B54F2C] tabular-nums">
                  {pendingMembers.length} 筆
                </span>
              </div>

              {pendingMembers.length === 0 ? (
                <p className="rounded-2xl bg-[#FAF4EC] p-4 text-sm text-[#7A675B]">
                  目前沒有待核准的新家人申請。可使用左側「模擬新家人輸入邀請碼加入」體驗完整核准與大家庭成就！
                </p>
              ) : (
                <div className="space-y-3">
                  {!currentMember.is_admin && adminMember && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#DFC0A8] bg-[#FFF5EB] p-3.5 text-sm text-[#8C3B1E]">
                      <span>目前身分非管理員，請切換至「{adminMember.display_name}」進行核准。</span>
                      <button
                        type="button"
                        onClick={() => switchMember(adminMember.id)}
                        className="min-h-[38px] rounded-xl bg-[#D4653E] px-3 py-1.5 text-xs font-bold text-[#FFFDF9] hover:bg-[#BE5531]"
                      >
                        切換為管理員
                      </button>
                    </div>
                  )}

                  {pendingMembers.map((member) => (
                    <div
                      key={member.id}
                      className="rounded-2xl border border-[#E5D3BE] bg-[#FAF4EC] p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div>
                          <p className="text-[18px] font-bold text-[#2C211B]">
                            {member.display_name}
                          </p>
                          <p className="text-sm text-[#6E5B4F]">
                            {ROLE_LABELS[member.role]} · {member.city} · 狀態：待核准（pending）
                          </p>
                        </div>
                      </div>

                      {currentMember.is_admin && (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleApproveMember(member.id)}
                            className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#4F7558] px-4 py-2 text-[15px] font-bold text-[#FFFDF9] hover:bg-[#406148]"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            <span>核准加入</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRejectMember(member.id)}
                            className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-[#DFC4B2] bg-[#FFFDF9] px-4 py-2 text-[15px] font-semibold text-[#8E3519] hover:bg-[#FFF0E8]"
                          >
                            <XCircle className="h-4 w-4" />
                            <span>婉拒</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* 有效家族成員（嚴格隱私隔離：只顯示暱稱、城市、角色，絕不暴露原始 last_active_at） */}
            <section className="rounded-3xl bg-[#FFFDF9]/90 p-5 shadow-[0_8px_28px_rgba(88,54,32,0.06)] ring-1 ring-[#E7D8C7]/80 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-[#B54F2C]" />
                  <h2 className="text-xl font-bold text-[#2C211B]">有效家族成員</h2>
                </div>
                <span className="text-sm font-semibold text-[#7A675B] tabular-nums">
                  共 {activeMembers.length} 位（達 5 人解鎖熱鬧大家庭）
                </span>
              </div>
              <p className="text-xs text-[#8C786B]">
                隱私保護：僅呈現暱稱、城市與角色等公開資訊，不對其他成員暴露長輩的原始上線時間。
              </p>

              <div className="divide-y divide-[#EFE3D4]">
                {activeMembers.map((member) => {
                  const isCurrent = member.id === currentMemberId;
                  return (
                    <div
                      key={member.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                    >
                      <div className="min-w-0">
                        <p className="text-[17px] font-bold text-[#2C211B]">
                          {member.display_name}
                          {member.is_admin && (
                            <span className="ml-2 text-xs font-bold text-[#4F7558]">
                              家族管理員
                            </span>
                          )}
                          {isCurrent && (
                            <span className="ml-2 text-xs font-bold text-[#B54F2C]">
                              目前使用中
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5 text-sm text-[#7A675B]">
                          {ROLE_LABELS[member.role]} · {member.city}
                          {member.invited_by_invite_id && (
                            <span className="ml-1.5 text-xs font-semibold text-[#4F7558]">
                              ·{' '}
                              {member.invite_reward_granted
                                ? '已領取首次照護邀請獎勵'
                                : `首次照護可獲 +${INVITE_REWARD_FEED} 飼料`}
                            </span>
                          )}
                        </p>
                      </div>

                      {!isCurrent && (
                        <button
                          type="button"
                          onClick={() => switchMember(member.id)}
                          className="min-h-[44px] rounded-xl border border-[#DFCEBA] bg-[#FAF6F0] px-3.5 py-2 text-sm font-semibold text-[#4B3A30] transition-colors hover:bg-[#F3E7D8] whitespace-nowrap"
                        >
                          切換此身分
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
