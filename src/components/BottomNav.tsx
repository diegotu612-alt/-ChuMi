import { Camera, Globe2, Home } from 'lucide-react';

export type AppTabId = 'camera' | 'globe' | 'room';

interface BottomNavProps {
  activeTab: AppTabId;
  onSelectTab: (tab: AppTabId) => void;
}

const NAV_ITEMS: { id: AppTabId; label: string; icon: typeof Home }[] = [
  { id: 'camera', label: 'AI 鏡頭', icon: Camera },
  { id: 'globe', label: '地球儀', icon: Globe2 },
  { id: 'room', label: '老厝', icon: Home },
];

/**
 * 懸浮於底部的半透明羽化浮島 Dock（精簡為 3 個核心大按鈕，寬敞好按、樂齡友善）
 */
export function BottomNav({ activeTab, onSelectTab }: BottomNavProps) {
  return (
    <nav
      aria-label="主要功能分頁"
      className="pointer-events-none fixed inset-x-0 bottom-3 z-40 px-5 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="pointer-events-auto mx-auto grid max-w-[360px] grid-cols-3 items-center gap-2 rounded-[30px] bg-[#FFFDF9]/82 p-1.5 shadow-[0_14px_38px_rgba(78,48,28,0.18),0_2px_10px_rgba(78,48,28,0.06)] backdrop-blur-xl ring-1 ring-white/70">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-[24px] px-2 py-2 transition-all duration-200 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E] ${
                isActive
                  ? 'bg-[#D4653E]/15 text-[#B54F2C] shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]'
                  : 'text-[#6F5C50] hover:bg-[#F3E7D8]/55 hover:text-[#2C211B]'
              }`}
            >
              <Icon className="h-[24px] w-[24px] shrink-0" strokeWidth={isActive ? 2.4 : 1.95} />
              <span
                className={`text-[13px] leading-none whitespace-nowrap ${
                  isActive ? 'font-bold text-[#B54F2C]' : 'font-semibold'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
