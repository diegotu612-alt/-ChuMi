import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Award, Sparkles, X } from 'lucide-react';
import { useMockDb } from '../store/mockDb';

/**
 * 成就解鎖慶祝提示（Toast）
 * 獨立於頂部手機狀態列報平安橫幅，固定在底部導覽上方溫柔浮出。
 */
export function AchievementToast() {
  const { activeAchievementToast, dismissAchievementToast } = useMockDb();

  useEffect(() => {
    if (!activeAchievementToast) return;
    const timer = window.setTimeout(() => {
      dismissAchievementToast();
    }, 5500);
    return () => window.clearTimeout(timer);
  }, [activeAchievementToast, dismissAchievementToast]);

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-[calc(6.25rem+env(safe-area-inset-bottom))] z-[60] flex justify-center px-4"
      aria-live="polite"
    >
      <AnimatePresence>
        {activeAchievementToast && (
          <motion.div
            key={activeAchievementToast.id}
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            role="status"
            className="pointer-events-auto w-full max-w-md rounded-2xl bg-[#FFF8EC]/94 p-4 shadow-[0_14px_38px_-8px_rgba(92,50,24,0.3)] backdrop-blur-xl"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#D4653E] text-[#FFFDF9]">
                <Award className="h-6 w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#B54F2C]">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>解鎖家族成就！</span>
                </div>
                <p className="mt-0.5 text-[17px] font-bold text-[#2C211B]">
                  {activeAchievementToast.title}
                </p>
                <p className="mt-0.5 text-sm leading-relaxed text-[#5A4232]">
                  {activeAchievementToast.rewardSummary}
                </p>
              </div>
              <button
                type="button"
                onClick={dismissAchievementToast}
                aria-label="關閉成就通知"
                className="flex h-12 w-12 -mr-1.5 -mt-1.5 shrink-0 items-center justify-center rounded-full text-[#7A675B] hover:bg-[#F3E2CC]/80 hover:text-[#2C211B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E]"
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
