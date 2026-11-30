import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { useMockDb } from '../store/mockDb';
import { ChuMiLogo } from './ChuMiLogo';

/**
 * 模擬手機狀態列系統通知橫幅
 * 用於展示「無感報平安」與溫柔提醒，刻意不包含任何語音回覆按鈕，維持低壓力體驗。
 */
export function SystemNotificationBanner() {
  const { activeNotification, dismissNotification } = useMockDb();

  useEffect(() => {
    if (!activeNotification) return;
    const timer = window.setTimeout(() => {
      dismissNotification();
    }, 6500);
    return () => window.clearTimeout(timer);
  }, [activeNotification, dismissNotification]);

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-[calc(3.1rem+env(safe-area-inset-top))] z-50 flex justify-center px-3"
      aria-live="polite"
    >
      <AnimatePresence>
        {activeNotification && (
          <motion.div
            key={activeNotification.id}
            initial={{ opacity: 0, y: -28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -24, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            role="status"
            className="pointer-events-auto w-full max-w-md rounded-2xl bg-[#FFFDF9]/92 p-3.5 shadow-[0_14px_36px_-8px_rgba(44,33,27,0.26)] backdrop-blur-xl"
          >
            <div className="flex items-start gap-3">
              <ChuMiLogo size={36} className="shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2 text-xs text-[#6B574B]">
                  <span className="font-semibold text-[#4B3A30]">
                    {activeNotification.app_title}
                  </span>
                  <span className="tabular-nums">{activeNotification.timestamp_label}</span>
                </div>
                <p className="mt-0.5 text-[15px] font-bold leading-snug text-[#2C211B]">
                  {activeNotification.title}
                </p>
                <p className="mt-1 text-[14px] leading-relaxed text-[#4A3B32]">
                  {activeNotification.body}
                </p>
                {activeNotification.recipient_summary && (
                  <p className="mt-1 text-xs text-[#7A675B]">
                    {activeNotification.recipient_summary}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={dismissNotification}
                aria-label="關閉通知橫幅"
                className="flex h-12 w-12 -mr-1.5 -mt-1.5 shrink-0 items-center justify-center rounded-full text-[#7A675B] transition-colors hover:bg-[#F3E7D8]/80 hover:text-[#2C211B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
