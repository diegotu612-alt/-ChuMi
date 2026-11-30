import { useState } from 'react';
import {
  Bell,
  ChevronDown,
  ChevronUp,
  Clock,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import {
  DAILY_AI_LENS_DROP_CAP,
  DAILY_AI_LENS_SCAN_CAP,
  useMockDb,
} from '../store/mockDb';

interface DemoPanelProps {
  onReplayWelcome?: () => void;
}

/**
 * 頂部可收合「開發展示控制台（Demo Panel）」
 * 預設收起為不干擾主畫面的細長條，點開可切換跨世代身分、模擬時間推進、測試頂部通知橫幅與重播開場動畫。
 */
export function DemoPanel({ onReplayWelcome }: DemoPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [demoNotice, setDemoNotice] = useState<string | null>(null);
  const {
    activeMembers,
    pendingMembers,
    currentMember,
    currentMemberId,
    simulatedDateLabel,
    currentMemberDailyQuota,
    familyIdleDays,
    switchMember,
    advanceTimeHours,
    resetTime,
    triggerPeaceOfMindNotification,
  } = useMockDb();

  const handleTestNotif = (variant: 'checkin' | 'idle_reminder') => {
    const res = triggerPeaceOfMindNotification(variant);
    setDemoNotice(res.message);
    window.setTimeout(() => setDemoNotice(null), 4500);
  };

  return (
    <section
      aria-label="開發展示控制台"
      className="relative z-30 w-full shrink-0 border-b border-[#E7DAC9]/80 bg-[#F3E9DC]/92 pt-[env(safe-area-inset-top)] text-[#3B2C24] backdrop-blur-md"
    >
      <div className="mx-auto max-w-4xl px-4">
        {/* 細長收合列（預設收起） */}
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          className="flex min-h-[40px] w-full items-center justify-between gap-2 py-1.5 text-left text-xs transition-colors hover:text-[#B54F2C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D4653E]"
        >
          <div className="flex min-w-0 items-center gap-2">
            <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 text-[#B54F2C]" />
            <span className="font-semibold whitespace-nowrap shrink-0">展示控制台</span>
            <span aria-hidden="true" className="text-[#A89282]">·</span>
            <span className="truncate text-[#5E4B40]">
              {currentMember.display_name}（{currentMember.role}
              {currentMember.is_admin ? '·管理員' : ''}）
            </span>
            <span aria-hidden="true" className="hidden sm:inline text-[#A89282]">·</span>
            <span className="hidden sm:inline tabular-nums text-[#5E4B40] whitespace-nowrap">
              {simulatedDateLabel}
            </span>
            <span aria-hidden="true" className="text-[#A89282]">·</span>
            <span className="tabular-nums font-medium text-[#9A4728] whitespace-nowrap shrink-0">
              閒置 {familyIdleDays} 天
            </span>
          </div>

          <span className="inline-flex items-center gap-1 font-medium text-[#7A5B49] whitespace-nowrap shrink-0">
            <span>{isOpen ? '收合' : '展開'}</span>
            {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </span>
        </button>

        {/* 展開後的控制區 */}
        {isOpen && (
          <div className="max-h-[72dvh] overflow-y-auto border-t border-[#E4D4C0] py-4 space-y-4">
            {/* 1. 身分快速切換器（8 位成員以上於手機單列水平滑動，絕不撐爆版面） */}
            <div>
              <div className="mb-2 flex items-center justify-between gap-2 text-xs font-semibold text-[#5E4B40]">
                <span className="inline-flex items-center gap-1.5">
                  <UserCheck className="h-3.5 w-3.5 text-[#B54F2C]" />
                  <span>身分快速切換（有效成員 {activeMembers.length} 位）</span>
                </span>
                {pendingMembers.length > 0 ? (
                  <span className="text-[#B54F2C]">
                    尚有 {pendingMembers.length} 位待管理員核准
                  </span>
                ) : (
                  <span className="text-[11px] font-normal text-[#8C786B] sm:hidden">
                    左右滑動切換 →
                  </span>
                )}
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:grid sm:grid-cols-4 sm:overflow-visible sm:pb-0">
                {activeMembers.map((member) => {
                  const isActive = member.id === currentMemberId;
                  return (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => switchMember(member.id)}
                      className={`flex min-h-[42px] shrink-0 items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E] ${
                        isActive
                          ? 'border-[#D4653E] bg-[#D4653E] text-[#FFFDF9]'
                          : 'border-[#DFCEBA] bg-[#FAF6F0] text-[#3B2C24] hover:border-[#C9A88E] hover:bg-[#FFFDF9]'
                      }`}
                    >
                      <span className="truncate">
                        {member.display_name}
                        {member.is_admin ? '（管）' : ''}
                      </span>
                      <span
                        className={`font-mono text-[11px] ${
                          isActive ? 'text-[#FFE6DB]' : 'text-[#8C786B]'
                        }`}
                      >
                        {member.role}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. 時間模擬器（含 +36 小時方便測試靜音關懷） */}
            <div className="border-t border-[#E6D7C5] pt-3.5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#5E4B40]">
                  <Clock className="h-3.5 w-3.5 text-[#B54F2C]" />
                  <span>時間模擬器（推進時自動掃描靜音關懷）</span>
                </span>
                <div className="flex flex-wrap items-center gap-2 text-[#5A463B] tabular-nums">
                  <span>模擬日期：{simulatedDateLabel}</span>
                  <span aria-hidden="true" className="text-[#B59F8F]">/</span>
                  <span className="font-semibold text-[#B54F2C]">
                    家族閒置：{familyIdleDays} 天
                  </span>
                  <span aria-hidden="true" className="text-[#B59F8F]">/</span>
                  <span>
                    當日鏡頭：{currentMemberDailyQuota.ai_lens_scan_count}/{DAILY_AI_LENS_SCAN_CAP} 次 · 掉飼料{' '}
                    {currentMemberDailyQuota.ai_lens_drop_count}/{DAILY_AI_LENS_DROP_CAP} 次
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                <button
                  type="button"
                  onClick={() => advanceTimeHours(24)}
                  className="min-h-[44px] rounded-xl border border-[#DFCEBA] bg-[#FAF6F0] px-3 py-2 text-sm font-medium text-[#2C211B] transition-colors hover:bg-[#FFFDF9] active:scale-[0.98] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E]"
                >
                  +24 小時
                </button>
                <button
                  type="button"
                  onClick={() => advanceTimeHours(36)}
                  className="min-h-[44px] rounded-xl border border-[#DFBFA3] bg-[#FFF4EA] px-3 py-2 text-sm font-semibold text-[#9A4728] transition-colors hover:bg-[#FFEAD8] active:scale-[0.98] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E]"
                >
                  +36 小時
                </button>
                <button
                  type="button"
                  onClick={() => advanceTimeHours(24 * 4)}
                  className="min-h-[44px] rounded-xl border border-[#DFCEBA] bg-[#FAF6F0] px-3 py-2 text-sm font-medium text-[#2C211B] transition-colors hover:bg-[#FFFDF9] active:scale-[0.98] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E]"
                >
                  +4 天
                </button>
                <button
                  type="button"
                  onClick={() => advanceTimeHours(24 * 8)}
                  className="min-h-[44px] rounded-xl border border-[#DFCEBA] bg-[#FAF6F0] px-3 py-2 text-sm font-medium text-[#2C211B] transition-colors hover:bg-[#FFFDF9] active:scale-[0.98] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E]"
                >
                  +8 天
                </button>
                <button
                  type="button"
                  onClick={resetTime}
                  className="col-span-2 sm:col-span-1 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#D8BFA8] bg-[#EFE1D1] px-3 py-2 text-sm font-medium text-[#5A3E2E] transition-colors hover:bg-[#E7D3BE] active:scale-[0.98] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>重置時間</span>
                </button>
              </div>
            </div>

            {/* 3. 模擬手機狀態列通知測試（嚴格遵守方案 A 長輩同意前提） */}
            <div className="border-t border-[#E6D7C5] pt-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#5E4B40]">
                  <Bell className="h-3.5 w-3.5 text-[#B54F2C]" />
                  <span>模擬狀態列無感報平安（嚴格限 3 類，無語音回覆鍵）</span>
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => handleTestNotif('checkin')}
                  className="min-h-[44px] rounded-xl border border-[#DFCEBA] bg-[#FAF6F0] px-3.5 py-2 text-sm font-medium text-[#2C211B] transition-colors hover:bg-[#FFFDF9] active:scale-[0.98] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E]"
                >
                  測試：每日開機快報
                </button>
                <button
                  type="button"
                  onClick={() => handleTestNotif('idle_reminder')}
                  className="min-h-[44px] rounded-xl border border-[#DFCEBA] bg-[#FAF6F0] px-3.5 py-2 text-sm font-medium text-[#2C211B] transition-colors hover:bg-[#FFFDF9] active:scale-[0.98] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E]"
                >
                  測試：靜音關懷提醒
                </button>
                {onReplayWelcome && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                      onReplayWelcome();
                    }}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#DFBFA3] bg-[#FFF4EA] px-3.5 py-2 text-sm font-semibold text-[#9A4728] transition-colors hover:bg-[#FFEAD8] active:scale-[0.98] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E]"
                  >
                    <Sparkles className="h-4 w-4 shrink-0" />
                    <span>重播開場動畫</span>
                  </button>
                )}
              </div>
              {demoNotice && (
                <p className="rounded-xl bg-[#FFF7EE] px-3 py-2 text-xs font-medium text-[#8C3B1E]">
                  {demoNotice}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
