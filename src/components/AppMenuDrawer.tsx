import { AnimatePresence, motion } from 'motion/react';
import { ChevronRight, Fish, Settings, Trophy, Users, X } from 'lucide-react';
import { useMockDb } from '../store/mockDb';

export type AppSubPageId = 'achievements' | 'settings';

interface AppMenuDrawerProps {
  open: boolean;
  onClose: () => void;
  onSelectSubPage: (page: AppSubPageId) => void;
}

/**
 * 仿 IG 右側滑出毛玻璃功能選單抽屜（Menu Drawer）
 * 清楚區隔「家族成就」與「設定與家族管理」兩個獨立大選項
 */
export function AppMenuDrawer({ open, onClose, onSelectSubPage }: AppMenuDrawerProps) {
  const { db, currentFamily, currentMember, activeMembers, pendingMembers } = useMockDb();

  const unlockedCount = db.family_achievements.filter((a) => a.unlocked_at !== null).length;
  const totalAchievements = db.achievements.length;
  const permanentSouvenirCount = db.family_room_decors.filter(
    (d) => d.is_permanent && d.is_owned
  ).length;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="chumi-menu-drawer-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-[45] flex justify-end bg-[#1D140E]/38 backdrop-blur-[4px]"
        >
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="厝咪功能選單"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 320 }}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-[min(86vw,340px)] flex-col bg-[#FFFDF9]/92 text-[#2C211B] shadow-[-18px_0_48px_rgba(44,28,18,0.22)] backdrop-blur-2xl ring-1 ring-white/80"
          >
            {/* 頂部家族資訊與關閉鈕 */}
            <div className="flex items-start justify-between gap-3 px-6 pt-6 pb-5 border-b border-[#EFE3D4]/85">
              <div className="min-w-0 space-y-1">
                <p className="text-[13px] font-medium text-[#8C786B]">
                  {currentFamily.name}
                </p>
                <h2 className="truncate text-[22px] font-bold leading-snug text-[#2C211B]">
                  {currentMember.display_name}
                  {currentMember.is_admin && (
                    <span className="ml-2 text-[13px] font-bold text-[#4F7558]">管理員</span>
                  )}
                </h2>
                <div className="flex items-center gap-3 pt-0.5 text-[14px] font-semibold text-[#7A5B49] tabular-nums">
                  <span className="inline-flex items-center gap-1 text-[#B54F2C]">
                    <Fish className="h-4 w-4 shrink-0" />
                    <span>{currentFamily.feed_balance} 份飼料</span>
                  </span>
                  <span aria-hidden="true" className="text-[#D4C2B0]">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-4 w-4 shrink-0" />
                    <span>{activeMembers.length} 位家人</span>
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="關閉選單"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F3E7D8]/85 text-[#5A4437] transition-colors hover:bg-[#EAD9C5] active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* 兩大核心獨立選項 */}
            <div className="flex-1 overflow-y-auto px-5 py-6 space-y-4">
              {/* 選項一：🏆 家族成就 */}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSelectSubPage('achievements');
                }}
                className="group flex w-full items-center gap-4 rounded-[26px] bg-gradient-to-br from-[#FFF5E6]/95 to-[#FCECE0]/85 p-5 text-left shadow-[0_8px_24px_rgba(181,79,44,0.09)] ring-1 ring-[#EBD3BE]/80 transition-all hover:shadow-[0_12px_28px_rgba(181,79,44,0.14)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E]"
              >
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#D4653E] text-[#FFFDF9] shadow-[0_6px_16px_rgba(212,101,62,0.3)]">
                  <Trophy className="h-7 w-7" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[20px] font-bold text-[#2C211B]">家族成就</p>
                  <p className="mt-1 text-[14px] font-medium text-[#6B5447] tabular-nums">
                    已解鎖 {unlockedCount}/{totalAchievements} 項 · 紀念品 {permanentSouvenirCount} 件
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-[#B54F2C] transition-transform group-hover:translate-x-0.5" />
              </button>

              {/* 選項二：⚙️ 設定與家族管理 */}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSelectSubPage('settings');
                }}
                className="group flex w-full items-center gap-4 rounded-[26px] bg-[#FAF4EC]/95 p-5 text-left shadow-[0_8px_24px_rgba(78,48,28,0.07)] ring-1 ring-[#E7D8C7]/85 transition-all hover:bg-[#F5EBDE] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E]"
              >
                <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#4F7558] text-[#FFFDF9] shadow-[0_6px_16px_rgba(79,117,88,0.28)]">
                  <Settings className="h-7 w-7" />
                  {pendingMembers.length > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-[#D4653E] px-1.5 text-[12px] font-bold text-[#FFFDF9] ring-2 ring-[#FFFDF9] tabular-nums">
                      {pendingMembers.length}
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[20px] font-bold text-[#2C211B]">設定與家族管理</p>
                  <p className="mt-1 text-[14px] font-medium text-[#6B5447]">
                    {pendingMembers.length > 0
                      ? `有 ${pendingMembers.length} 位新家人待核准 · 邀請碼與報平安`
                      : '邀請碼、成員核准與報平安設定'}
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-[#7A675B] transition-transform group-hover:translate-x-0.5" />
              </button>
            </div>

            {/* 底部溫馨小字 */}
            <div className="px-6 py-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] border-t border-[#EFE3D4]/75 text-[13px] text-[#8C786B]">
              厝咪 ChuMi · 跨世代溫暖陪伴空間
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
