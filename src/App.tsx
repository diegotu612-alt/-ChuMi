/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { MockDbProvider } from './store/mockDb';
import { DemoPanel } from './components/DemoPanel';
import { SystemNotificationBanner } from './components/SystemNotificationBanner';
import { AchievementToast } from './components/AchievementToast';
import { WelcomeSplash } from './components/WelcomeSplash';
import { AppTabId, BottomNav } from './components/BottomNav';
import { AppMenuDrawer, AppSubPageId } from './components/AppMenuDrawer';
import { RoomView } from './views/RoomView';
import { GlobeView } from './views/GlobeView';
import { CameraView } from './views/CameraView';
import { AchievementsView, SettingsView } from './views/SettingsView';

const TAB_LABELS: Record<AppTabId, string> = {
  room: '老厝',
  globe: '地球儀',
  camera: 'AI 鏡頭',
};

function ChuMiShell() {
  const [activeTab, setActiveTab] = useState<AppTabId>('room');
  const [activeSubPage, setActiveSubPage] = useState<AppSubPageId | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showWelcome, setShowWelcome] = useState(true);
  const [welcomeReplayKey, setWelcomeReplayKey] = useState(0);

  const handleReplayWelcome = () => {
    setWelcomeReplayKey((k) => k + 1);
    setShowWelcome(true);
  };

  const isMainTabView = activeSubPage === null;

  return (
    <div
      className={`bg-[#FAF6F0] text-[#2C211B] flex flex-col ${
        isMainTabView ? 'h-dvh overflow-hidden' : 'min-h-dvh'
      }`}
    >
      {/* 開場歡迎頁（z-[70]，位於 MockDbProvider 內部，重播時絕不清空 mockDb 資料） */}
      {showWelcome && (
        <WelcomeSplash key={welcomeReplayKey} onEnter={() => setShowWelcome(false)} />
      )}

      {/* 模擬手機頂部系統通知橫幅（z-50，位於 HUD/抽屜之上） */}
      <SystemNotificationBanner />

      {/* 成就解鎖慶祝提示（z-[60]，最高層級） */}
      <AchievementToast />

      {/* 仿 IG 右側滑出毛玻璃功能選單抽屜（z-[45]） */}
      <AppMenuDrawer
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        onSelectSubPage={(page) => setActiveSubPage(page)}
      />

      {/* 頂部可收合「開發展示控制台（Demo Panel）」 */}
      <div className="shrink-0 z-30">
        <DemoPanel onReplayWelcome={handleReplayWelcome} />
      </div>

      {/* 主畫面（3 大全螢幕分頁）或獨立子頁面（家族成就牆 / 設定與家族管理） */}
      {isMainTabView ? (
        <main className="relative flex-1 min-h-0 w-full overflow-hidden">
          {activeTab === 'room' && <RoomView onOpenMenu={() => setMenuOpen(true)} />}
          {activeTab === 'globe' && <GlobeView onOpenMenu={() => setMenuOpen(true)} />}
          {activeTab === 'camera' && <CameraView onOpenMenu={() => setMenuOpen(true)} />}
        </main>
      ) : (
        <main className="w-full flex-1">
          <div className="mx-auto w-full max-w-4xl px-4 pt-3 pb-[calc(2.5rem+env(safe-area-inset-bottom))]">
            {activeSubPage === 'achievements' && (
              <AchievementsView
                onBack={() => setActiveSubPage(null)}
                returnLabel={TAB_LABELS[activeTab]}
              />
            )}
            {activeSubPage === 'settings' && (
              <SettingsView
                onBack={() => setActiveSubPage(null)}
                returnLabel={TAB_LABELS[activeTab]}
              />
            )}
          </div>
        </main>
      )}

      {/* 底部懸浮羽化 Dock（精簡 3 頁；進入獨立子頁面時自動收起，由左上角「← 返回」回原分頁） */}
      {isMainTabView && (
        <BottomNav activeTab={activeTab} onSelectTab={setActiveTab} />
      )}
    </div>
  );
}

export default function App() {
  return (
    <MockDbProvider>
      <ChuMiShell />
    </MockDbProvider>
  );
}
