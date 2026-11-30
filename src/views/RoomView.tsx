import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Cat,
  Check,
  Dog,
  DoorOpen,
  Fish,
  Hand,
  HeartHandshake,
  HelpCircle,
  Lock,
  Menu,
  Plus,
  ShoppingBag,
  Sparkles,
  Sprout,
  X,
} from 'lucide-react';
import {
  EXP_PER_LEVEL,
  formatRelativeTimeZh,
  IDLE_DUST_DAYS,
  IDLE_VANISH_DAYS,
  OKRA_HARVEST_FEED_REWARD,
  OKRA_PHASE_LABELS,
  OkraPhase,
  PetSpecies,
  SPECIES_META,
  STAGE_A_EXP,
  STAGE_A_FEED_COST,
  STAGE_B_PROXY_EXP,
  STAGE_B_STANDARD_EXP,
  useMockDb,
} from '../store/mockDb';
import { RoofCatScene } from '../components/RoofCatScene';
import { IndoorRoomScene } from '../components/IndoorRoomScene';

const SPECIES_LIST: { id: PetSpecies; shortLabel: string; label: string; icon: typeof Cat }[] = [
  { id: 'cat', shortLabel: '貓', label: '屋頂橘貓', icon: Cat },
  { id: 'dog', shortLabel: '狗', label: '小柴犬', icon: Dog },
  { id: 'okra', shortLabel: '秋葵', label: '盆栽秋葵', icon: Sprout },
];

const OKRA_STEPS: OkraPhase[] = ['sprout', 'leaf', 'flower', 'pod'];

interface RoomViewProps {
  onOpenMenu?: () => void;
}

export function RoomView({ onOpenMenu }: RoomViewProps) {
  const {
    db,
    currentFamily,
    currentMember,
    currentPet,
    pendingMembers,
    simulatedNow,
    familyIdleDays,
    idleDecayStage,
    effectivePetMood,
    stageBAvailability,
    switchPetSpecies,
    performStageACare,
    performStageBCare,
    purchaseDecor,
    toggleDecor,
    dustOffRoom,
    refillFoodSample,
  } = useMockDb();

  const [roomMode, setRoomMode] = useState<'exterior' | 'interior'>('exterior');
  const [careSheetOpen, setCareSheetOpen] = useState(false);
  const [shopSheetOpen, setShopSheetOpen] = useState(false);
  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [decorTab, setDecorTab] = useState<'owned' | 'shop'>('owned');
  const [purring, setPurring] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; tone: 'warm' | 'alert' } | null>(null);

  useEffect(() => {
    if (!purring) return;
    const t = window.setTimeout(() => setPurring(false), 1800);
    return () => window.clearTimeout(t);
  }, [purring]);

  useEffect(() => {
    if (!feedback) return;
    const t = window.setTimeout(() => setFeedback(null), 4200);
    return () => window.clearTimeout(t);
  }, [feedback]);

  const activeSpeciesMeta = SPECIES_META[currentPet.species];
  const stageAMember = currentPet.stage_a_user_id
    ? db.family_members.find((m) => m.id === currentPet.stage_a_user_id)
    : null;

  const expPercent = Math.min(100, Math.round((currentPet.shared_exp / EXP_PER_LEVEL) * 100));
  const ownedDecors = db.family_room_decors.filter((d) => d.is_owned);
  const shopDecors = db.family_room_decors.filter((d) => !d.is_owned);
  const equippedRegularCount = ownedDecors.filter((d) => d.is_equipped && !d.is_permanent).length;
  const recentCareLogs = db.pet_care_logs.slice(0, 6);

  // 計算寵物頭上懸浮狀態氣泡文案
  const statusBubbleText = (() => {
    if (currentPet.relay_stage === 'awaiting_stage_a') {
      if (currentPet.species === 'cat') return '肚子餓了，點我放飯';
      if (currentPet.species === 'dog') return '點我放飯換水囉！';
      return '點我澆水施肥～';
    }
    if (!stageBAvailability.canAct) {
      if (currentPet.species === 'cat') return '紙箱打瞌睡，等家人接力';
      if (currentPet.species === 'dog') return '門口望信箱，等家人接棒';
      return '葉子歇會兒，等家人接力';
    }
    if (stageBAvailability.isProxyCare) {
      return '滿 24 小時！點我愛心代班';
    }
    if (currentPet.species === 'okra' && currentPet.species_state.okra_phase === 'pod') {
      return '秋葵結莢啦！點我採收';
    }
    return `輪到${currentMember.relation_label}接棒囉！`;
  })();

  const handlePetTap = () => {
    setPurring(true);
    setCareSheetOpen(true);
  };

  const handleGentlePat = () => {
    setPurring(true);
    const tapCopy =
      currentPet.species === 'cat'
        ? `厝咪蹭了蹭${currentMember.relation_label}的手心，發出舒服的呼嚕聲。`
        : currentPet.species === 'dog'
          ? `小柴犬開心地搖著捲捲尾巴，湊近${currentMember.relation_label}撒嬌。`
          : `${currentMember.relation_label}輕輕摸了摸秋葵葉片，感受陽光留下的暖意。`;
    setFeedback({ text: tapCopy, tone: 'warm' });
  };

  const handleSpeciesSwitch = (species: PetSpecies) => {
    const res = switchPetSpecies(species);
    setFeedback({ text: res.message, tone: 'warm' });
  };

  const handleStageA = () => {
    const res = performStageACare(activeSpeciesMeta.stageAAction);
    setFeedback({ text: res.message, tone: res.ok ? 'warm' : 'alert' });
    if (res.ok) {
      setPurring(true);
    }
  };

  const handleStageB = (action: (typeof activeSpeciesMeta.stageBActions)[number]['action']) => {
    const res = performStageBCare(action);
    setFeedback({ text: res.message, tone: res.ok ? 'warm' : 'alert' });
    if (res.ok) {
      setPurring(true);
    }
  };

  const handleToggleDecor = (decorId: string) => {
    const res = toggleDecor(decorId);
    setFeedback({ text: res.message, tone: res.ok ? 'warm' : 'alert' });
  };

  const handleBuyDecor = (decorId: string) => {
    const res = purchaseDecor(decorId);
    setFeedback({ text: res.message, tone: res.ok ? 'warm' : 'alert' });
  };

  const handleDustOff = () => {
    const res = dustOffRoom();
    setFeedback({ text: res.message, tone: 'warm' });
  };

  const handleEnterHouse = () => {
    setCareSheetOpen(false);
    setRoomMode('interior');
  };

  const handleExitHouse = () => {
    setShopSheetOpen(false);
    setRoomMode('exterior');
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#F7EBDA]">
      {/* ===== 1. 全螢幕主場景（老厝外部 ⇄ 屋內客廳平滑過場） ===== */}
      <AnimatePresence mode="wait">
        {roomMode === 'exterior' ? (
          <motion.div
            key="exterior-scene"
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.03 }}
            transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0 pb-20"
          >
            <RoofCatScene
              species={currentPet.species}
              okraPhase={currentPet.species_state.okra_phase}
              relayStage={currentPet.relay_stage}
              mood={effectivePetMood}
              idleDecayStage={idleDecayStage}
              purring={purring}
              statusBubbleText={statusBubbleText}
              equippedCount={equippedRegularCount}
              hasDustAlert={idleDecayStage >= 2}
              onPetTap={handlePetTap}
              onEnterHouse={handleEnterHouse}
            />
          </motion.div>
        ) : (
          <motion.div
            key="interior-scene"
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0"
          >
            <IndoorRoomScene
              decors={db.family_room_decors}
              idleDecayStage={idleDecayStage}
              familyIdleDays={familyIdleDays}
              lastVanishedNames={db.last_vanished_decor_names}
              onDustOff={handleDustOff}
              onOpenShop={() => {
                setDecorTab('shop');
                setShopSheetOpen(true);
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===== 2. 頂部兩層精簡半透明 HUD（360px 窄螢幕絕不爆版裁切） ===== */}
      <div className="pointer-events-none absolute inset-x-0 top-3 z-20 mx-auto flex w-full max-w-5xl flex-col gap-2 px-3 sm:px-6">
        {/* 第一列：左側「Lv.X ＋ 飼料數」精簡膠囊；右側「？」與「☰」圓形按鈕 */}
        <div className="flex w-full items-start justify-between gap-2">
          <div className="pointer-events-auto flex min-w-0 max-w-[calc(100%-104px)] flex-col gap-1 rounded-[22px] bg-[#FFFDF9]/76 px-3.5 py-2 shadow-[0_8px_24px_rgba(88,54,32,0.12)] backdrop-blur-md ring-1 ring-white/65">
            <div className="flex items-center gap-2.5">
              <span className="text-[16px] font-bold tracking-tight text-[#2C211B] tabular-nums whitespace-nowrap">
                Lv.{currentPet.shared_level}
              </span>
              <span aria-hidden="true" className="text-[#C8B5A2]">·</span>
              <span className="inline-flex items-center gap-1 text-[15px] font-bold text-[#B54F2C] tabular-nums whitespace-nowrap">
                <Fish className="h-4 w-4 shrink-0" />
                <span>{currentFamily.feed_balance} 份</span>
              </span>
            </div>

            <div className="flex min-w-0 items-center gap-2">
              <div className="h-1.5 w-16 sm:w-24 shrink-0 overflow-hidden rounded-full bg-[#E5D3BE]/80">
                <div
                  className="h-full rounded-full bg-[#D4653E] transition-all duration-300"
                  style={{ width: `${expPercent}%` }}
                />
              </div>
              <span className="truncate text-[11px] font-medium text-[#7A675B] tabular-nums">
                {currentMember.display_name}
                {roomMode === 'interior' ? ' · 屋內客廳' : ''}
              </span>
            </div>
          </div>

          <div className="pointer-events-auto flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setHelpModalOpen(true)}
              aria-label="查看厝咪照護與佈置說明"
              className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full bg-[#FFFDF9]/80 text-[#7A5038] shadow-[0_8px_22px_rgba(88,54,32,0.12)] backdrop-blur-md ring-1 ring-white/65 transition-transform hover:bg-[#FFFDF9]/95 active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E]"
            >
              <HelpCircle className="h-5 w-5" />
            </button>

            {onOpenMenu && (
              <button
                type="button"
                onClick={onOpenMenu}
                aria-label="開啟功能選單（成就與設定）"
                className="relative flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full bg-[#FFFDF9]/84 text-[#4E3526] shadow-[0_8px_22px_rgba(88,54,32,0.14)] backdrop-blur-md ring-1 ring-white/70 transition-transform hover:bg-[#FFFDF9]/95 active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E]"
              >
                <Menu className="h-5 w-5" />
                {pendingMembers.length > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#D4653E] px-1 text-[11px] font-bold text-[#FFFDF9] ring-2 ring-[#FFFDF9] tabular-nums">
                    {pendingMembers.length}
                  </span>
                )}
              </button>
            )}
          </div>
        </div>

        {/* 第二列：靠右對齊，緊貼第一列下方的「貓／狗／秋葵」精簡物種切換膠囊 */}
        <div className="flex w-full justify-end">
          <div
            role="tablist"
            aria-label="切換家族寵物物種"
            className="pointer-events-auto inline-flex items-center gap-0.5 rounded-full bg-[#FFFDF9]/76 p-1 shadow-[0_6px_22px_rgba(88,54,32,0.11)] backdrop-blur-md ring-1 ring-white/65"
          >
            {SPECIES_LIST.map(({ id, shortLabel, label, icon: Icon }) => {
              const active = currentPet.species === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`切換為${label}`}
                  onClick={() => handleSpeciesSwitch(id)}
                  className={`flex min-h-[38px] items-center justify-center gap-1 rounded-full px-2.5 sm:px-3 py-1 text-[13px] font-bold transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E] ${
                    active
                      ? 'bg-[#D4653E] text-[#FFFDF9] shadow-[0_4px_12px_rgba(212,101,62,0.3)]'
                      : 'text-[#66554A] hover:bg-[#F3E7D8]/70 hover:text-[#2C211B]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ===== 3. 柔和浮動互動回饋氣泡（無硬框，自動淡出） ===== */}
      <AnimatePresence>
        {feedback && (
          <motion.div
            key={feedback.text}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            role="status"
            className="pointer-events-none fixed inset-x-4 top-[132px] z-[48] mx-auto flex max-w-md justify-center"
          >
            <div
              className={`rounded-2xl px-4 py-2.5 text-center text-[15px] font-semibold leading-snug shadow-[0_12px_32px_rgba(78,48,28,0.18)] backdrop-blur-xl ring-1 ring-white/65 ${
                feedback.tone === 'alert'
                  ? 'bg-[#FFF0E8]/92 text-[#8E3519]'
                  : 'bg-[#FFFDF9]/90 text-[#5C3620]'
              }`}
            >
              {feedback.text}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===== 4. 屋內客廳底部雙柔和浮動按鈕（懸浮於底部 Dock 上方） ===== */}
      <AnimatePresence>
        {roomMode === 'interior' && !shopSheetOpen && (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 14 }}
            transition={{ duration: 0.24 }}
            className="pointer-events-none absolute inset-x-0 bottom-[96px] z-30 flex justify-center px-4"
          >
            <div className="pointer-events-auto flex items-center gap-3">
              <button
                type="button"
                onClick={handleExitHouse}
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-[#FFFDF9]/82 px-5 py-3 text-[16px] font-bold text-[#4A3326] shadow-[0_10px_28px_rgba(78,48,28,0.16)] backdrop-blur-xl ring-1 ring-white/70 transition-transform hover:bg-[#FFFDF9]/95 active:scale-[0.97] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E]"
              >
                <DoorOpen className="h-5 w-5 shrink-0 text-[#8C5234]" />
                <span>走出大門</span>
              </button>

              <button
                type="button"
                onClick={() => setShopSheetOpen(true)}
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-[#D4653E]/92 px-5 py-3 text-[16px] font-bold text-[#FFFDF9] shadow-[0_12px_30px_rgba(181,79,44,0.34)] backdrop-blur-xl ring-1 ring-[#FFB89C]/40 transition-transform hover:bg-[#BE5531] active:scale-[0.97] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E] focus-visible:ring-offset-2"
              >
                <ShoppingBag className="h-5 w-5 shrink-0" />
                <span>
                  家具商店與收納（{equippedRegularCount}/{currentFamily.max_decor_slots}）
                </span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===== 5. 寵物互動精簡半透明底部抽屜（Pet Care Bottom Sheet） ===== */}
      <AnimatePresence>
        {careSheetOpen && (
          <div className="fixed inset-0 z-[45] flex items-end justify-center">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setCareSheetOpen(false)}
              className="absolute inset-0 bg-[#2C1D14]/28 backdrop-blur-[2px]"
            />

            <motion.section
              role="dialog"
              aria-modal="true"
              aria-label="照顧屋頂夥伴"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-full max-w-lg rounded-t-[32px] bg-[#FFFDF9]/90 px-5 pt-3 pb-[max(24px,env(safe-area-inset-bottom))] shadow-[0_-16px_48px_rgba(68,40,22,0.18)] backdrop-blur-2xl ring-1 ring-white/75"
            >
              {/* 拖曳指示小條 */}
              <div className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-[#D8C5B2]" />

              {/* 抽屜頂列：寵物名稱、等級與關閉按鈕 */}
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-baseline gap-2">
                    <h2 className="text-[22px] font-bold text-[#2C211B]">{currentPet.name}</h2>
                    <span className="text-sm font-semibold text-[#8C6D5A]">
                      {activeSpeciesMeta.label} · Lv.{currentPet.shared_level}
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm text-[#6E594C] tabular-nums">
                    經驗 {currentPet.shared_exp} / {EXP_PER_LEVEL} EXP · 家族飼料 {currentFamily.feed_balance} 份
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setCareSheetOpen(false)}
                  aria-label="關閉照護抽屜"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F3E7D8]/80 text-[#66554A] transition-colors hover:bg-[#EBD8C3]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* 物種專屬精簡進度條（秋葵四階段 / 小柴犬旅行城市） */}
              {currentPet.species === 'okra' && (
                <div className="mt-3.5 grid grid-cols-4 gap-1.5">
                  {OKRA_STEPS.map((phase, idx) => {
                    const currentIdx = OKRA_STEPS.indexOf(currentPet.species_state.okra_phase);
                    const isDone = idx < currentIdx;
                    const isCurrent = idx === currentIdx;
                    return (
                      <div
                        key={phase}
                        className={`rounded-xl px-2 py-1.5 text-center text-xs font-bold ${
                          isCurrent
                            ? 'bg-[#4F7558] text-[#FFFDF9]'
                            : isDone
                              ? 'bg-[#E3EFE0] text-[#3B5F42]'
                              : 'bg-[#F3EBE0] text-[#8A7B6F]'
                        }`}
                      >
                        {OKRA_PHASE_LABELS[phase]}
                      </div>
                    );
                  })}
                </div>
              )}

              {currentPet.species === 'dog' && (
                <p className="mt-2.5 text-sm text-[#7A5B47]">
                  小柴犬旅行足跡：{currentPet.species_state.dog_visited_cities.join('、')}（共{' '}
                  {currentPet.species_state.dog_visited_cities.length} 座城市）
                </p>
              )}

              {/* 接力操作區：階段 A 或 階段 B */}
              <div className="mt-4 space-y-3">
                {currentPet.relay_stage === 'awaiting_stage_a' ? (
                  <>
                    <button
                      type="button"
                      onClick={handleStageA}
                      className="flex min-h-[58px] w-full items-center justify-center gap-2 rounded-2xl bg-[#D4653E] px-5 py-3.5 text-[18px] font-bold text-[#FFFDF9] shadow-[0_8px_22px_rgba(212,101,62,0.3)] transition-transform hover:bg-[#BE5531] active:scale-[0.98] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E] focus-visible:ring-offset-2"
                    >
                      <Fish className="h-5 w-5 shrink-0" />
                      <span>
                        {activeSpeciesMeta.stageALabel}（-{STAGE_A_FEED_COST} 飼料 · +{STAGE_A_EXP} EXP）
                      </span>
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleGentlePat}
                        className="flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-2xl bg-[#F4E9DC]/90 px-4 py-2.5 text-[15px] font-bold text-[#5C4334] transition-colors hover:bg-[#EADACA] whitespace-nowrap"
                      >
                        <Hand className="h-4 w-4 shrink-0" />
                        <span>摸摸頭打招呼</span>
                      </button>

                      {currentFamily.feed_balance < 6 && (
                        <button
                          type="button"
                          onClick={refillFoodSample}
                          className="flex min-h-[48px] items-center justify-center gap-1 rounded-2xl bg-[#FCECE4] px-4 py-2.5 text-sm font-bold text-[#9A4022] transition-colors hover:bg-[#F7DDD0] whitespace-nowrap"
                        >
                          <Plus className="h-4 w-4 shrink-0" />
                          <span>補測試飼料 +10</span>
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="rounded-2xl bg-[#F5ECDF]/85 px-4 py-2.5 text-sm text-[#5E493C]">
                      <span>
                        階段 A 已由 <strong className="text-[#2C211B]">{stageAMember?.display_name ?? '家人'}</strong> 完成
                      </span>
                      {currentPet.stage_a_completed_at && (
                        <>
                          <span aria-hidden="true" className="mx-1.5 text-[#BBA694]">·</span>
                          <span className="tabular-nums">
                            {formatRelativeTimeZh(currentPet.stage_a_completed_at, simulatedNow)}
                          </span>
                        </>
                      )}
                    </div>

                    {!stageBAvailability.canAct ? (
                      <div className="rounded-2xl bg-[#FFF2E8]/90 px-4 py-3 text-[#8C3B1E] space-y-1">
                        <div className="flex items-start gap-2 font-bold text-[15px]">
                          <Lock className="mt-0.5 h-4 w-4 shrink-0" />
                          <span>{stageBAvailability.reasonMessage}</span>
                        </div>
                        {stageBAvailability.hoursRemainingForProxy > 0 && (
                          <p className="pl-6 text-xs text-[#7E543E] tabular-nums">
                            距開啟愛心代班剩約 {stageBAvailability.hoursRemainingForProxy} 小時（可在頂部控制台切換家人或快轉 +24 小時）
                          </p>
                        )}
                      </div>
                    ) : stageBAvailability.isProxyCare ? (
                      <div className="flex items-start gap-2 rounded-2xl bg-[#EEF5EC]/90 px-4 py-2.5 text-sm font-semibold text-[#35563B]">
                        <HeartHandshake className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{stageBAvailability.reasonMessage}</span>
                      </div>
                    ) : null}

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {activeSpeciesMeta.stageBActions.map((item) => {
                        const lockedByPod =
                          Boolean(item.requiresPod) &&
                          currentPet.species_state.okra_phase !== 'pod';
                        const isDisabled = !stageBAvailability.canAct || lockedByPod;
                        const isHarvestReady =
                          Boolean(item.requiresPod) &&
                          currentPet.species_state.okra_phase === 'pod' &&
                          stageBAvailability.canAct;

                        return (
                          <button
                            key={item.action}
                            type="button"
                            disabled={isDisabled}
                            onClick={() => handleStageB(item.action)}
                            className={`flex min-h-[58px] flex-col items-start justify-center rounded-2xl px-4 py-2.5 text-left transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E] ${
                              isDisabled
                                ? 'cursor-not-allowed bg-[#EFE7DD]/80 text-[#9A887B]'
                                : isHarvestReady
                                  ? 'bg-[#4F7558] text-[#FFFDF9] shadow-sm hover:bg-[#416349] active:scale-[0.98]'
                                  : stageBAvailability.isProxyCare
                                    ? 'bg-[#FCECE4] text-[#8E3519] hover:bg-[#F7DDD0] active:scale-[0.98]'
                                    : 'bg-[#D4653E] text-[#FFFDF9] shadow-sm hover:bg-[#BE5531] active:scale-[0.98]'
                            }`}
                          >
                            <div className="flex w-full items-center justify-between gap-2">
                              <span className="text-[16px] font-bold">
                                {stageBAvailability.isProxyCare && !isDisabled
                                  ? `代班：${item.label}`
                                  : item.label}
                              </span>
                              <span className="text-xs font-bold tabular-nums whitespace-nowrap">
                                {lockedByPod
                                  ? '結莢解鎖'
                                  : isHarvestReady
                                    ? `+${OKRA_HARVEST_FEED_REWARD} 飼料`
                                    : `+${stageBAvailability.expPreview} EXP`}
                              </span>
                            </div>
                            <span
                              className={`mt-0.5 text-xs ${
                                isDisabled
                                  ? 'text-[#A29185]'
                                  : isHarvestReady || !stageBAvailability.isProxyCare
                                    ? 'text-[#FFF2E8]'
                                    : 'text-[#7A442E]'
                              }`}
                            >
                              {item.desc}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={handleGentlePat}
                      className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-2xl bg-[#F4E9DC]/85 px-4 py-2 text-sm font-bold text-[#5C4334] transition-colors hover:bg-[#EADACA]"
                    >
                      <Hand className="h-4 w-4 shrink-0" />
                      <span>輕輕摸摸頭</span>
                    </button>
                  </>
                )}
              </div>
            </motion.section>
          </div>
        )}
      </AnimatePresence>

      {/* ===== 6. 家具商店與收納半透明底部抽屜（Shop & Storage Bottom Sheet） ===== */}
      <AnimatePresence>
        {shopSheetOpen && (
          <div className="fixed inset-0 z-[45] flex items-end justify-center">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setShopSheetOpen(false)}
              className="absolute inset-0 bg-[#2C1D14]/22 backdrop-blur-[1px]"
            />

            <motion.section
              role="dialog"
              aria-modal="true"
              aria-label="家具商店與收納"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 flex max-h-[70dvh] w-full max-w-lg flex-col rounded-t-[32px] bg-[#FFFDF9]/88 px-5 pt-3 pb-[max(20px,env(safe-area-inset-bottom))] shadow-[0_-16px_48px_rgba(68,40,22,0.18)] backdrop-blur-2xl ring-1 ring-white/75"
            >
              <div className="mx-auto mb-3 h-1.5 w-11 shrink-0 rounded-full bg-[#D8C5B2]" />

              <div className="flex shrink-0 items-start justify-between gap-3">
                <div>
                  <h2 className="text-[20px] font-bold text-[#2C211B]">家具商店與收納</h2>
                  <p className="mt-0.5 text-sm text-[#6E594C] tabular-nums">
                    客廳常規格位 {equippedRegularCount}/{currentFamily.max_decor_slots} · 飼料{' '}
                    <strong className="text-[#B54F2C]">{currentFamily.feed_balance} 份</strong>
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  {currentFamily.feed_balance < 6 && (
                    <button
                      type="button"
                      onClick={refillFoodSample}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-full bg-[#FCECE4] px-3 py-1.5 text-xs font-bold text-[#9A4022] hover:bg-[#F7DDD0] whitespace-nowrap"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>+10 飼料</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShopSheetOpen(false)}
                    aria-label="關閉家具抽屜"
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F3E7D8]/80 text-[#66554A] hover:bg-[#EBD8C3]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* 切換：已擁有收納 / 家具商店 */}
              <div className="mt-3 grid shrink-0 grid-cols-2 gap-1.5 rounded-2xl bg-[#EFE4D6]/85 p-1">
                <button
                  type="button"
                  onClick={() => setDecorTab('owned')}
                  className={`min-h-[42px] rounded-xl px-3 py-1.5 text-sm font-bold transition-colors whitespace-nowrap ${
                    decorTab === 'owned'
                      ? 'bg-[#FFFDF9] text-[#B54F2C] shadow-xs'
                      : 'text-[#66554A] hover:text-[#2C211B]'
                  }`}
                >
                  已擁有收納（{ownedDecors.length}）
                </button>
                <button
                  type="button"
                  onClick={() => setDecorTab('shop')}
                  className={`min-h-[42px] rounded-xl px-3 py-1.5 text-sm font-bold transition-colors whitespace-nowrap ${
                    decorTab === 'shop'
                      ? 'bg-[#FFFDF9] text-[#B54F2C] shadow-xs'
                      : 'text-[#66554A] hover:text-[#2C211B]'
                  }`}
                >
                  家具商店（{shopDecors.length}）
                </button>
              </div>

              {/* 清單區（無硬框，僅柔和分隔線） */}
              <div className="mt-2 flex-1 overflow-y-auto divide-y divide-[#E7D8C7]/60 pr-0.5">
                {decorTab === 'owned' ? (
                  ownedDecors.length === 0 ? (
                    <div className="py-8 text-center space-y-2">
                      <p className="text-[15px] font-semibold text-[#5A4437]">
                        儲藏櫃目前空空的喔
                      </p>
                      <button
                        type="button"
                        onClick={() => setDecorTab('shop')}
                        className="min-h-[44px] rounded-2xl bg-[#D4653E] px-5 py-2 text-sm font-bold text-[#FFFDF9]"
                      >
                        逛逛家具商店
                      </button>
                    </div>
                  ) : (
                    ownedDecors.map((decor) => (
                      <button
                        key={decor.id}
                        type="button"
                        onClick={() => handleToggleDecor(decor.id)}
                        className="flex min-h-[62px] w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:text-[#B54F2C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D4653E]"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-[16px] font-bold text-[#2C211B]">{decor.name}</p>
                          <p className="mt-0.5 text-xs leading-relaxed text-[#7A675B]">
                            {decor.description}
                          </p>
                        </div>
                        <span
                          className={`inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-bold whitespace-nowrap ${
                            decor.is_permanent
                              ? 'bg-[#FFF0CC] text-[#8E5718]'
                              : decor.is_equipped
                                ? 'bg-[#FCECE4] text-[#B54F2C]'
                                : 'bg-[#EFE4D6] text-[#6E5B4F]'
                          }`}
                        >
                          {decor.is_permanent ? (
                            <span>永久紀念架</span>
                          ) : decor.is_equipped ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              <span>擺放中</span>
                            </>
                          ) : (
                            <span>擺進客廳</span>
                          )}
                        </span>
                      </button>
                    ))
                  )
                ) : shopDecors.length === 0 ? (
                  <div className="py-8 text-center">
                    <p className="text-[15px] font-semibold text-[#3D5C43]">
                      所有老厝家具都已經收藏齊全囉！
                    </p>
                  </div>
                ) : (
                  shopDecors.map((decor) => {
                    const canAfford = currentFamily.feed_balance >= decor.feed_cost;
                    return (
                      <div
                        key={decor.id}
                        className="flex items-center justify-between gap-3 py-3.5"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-[16px] font-bold text-[#2C211B]">{decor.name}</p>
                          <p className="mt-0.5 text-xs leading-relaxed text-[#7A675B]">
                            {decor.description}
                          </p>
                          {decor.vanished_at && (
                            <p className="mt-0.5 text-xs font-medium text-[#A85334]">
                              曾隨微風消散，可重新添購佈置
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => handleBuyDecor(decor.id)}
                          className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold whitespace-nowrap transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E] ${
                            canAfford
                              ? 'bg-[#D4653E] text-[#FFFDF9] hover:bg-[#BE5531] active:scale-[0.97]'
                              : 'cursor-not-allowed bg-[#EAE0D5] text-[#9A887B]'
                          }`}
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          <span className="tabular-nums">{decor.feed_cost} 飼料</span>
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </motion.section>
          </div>
        )}
      </AnimatePresence>

      {/* ===== 7. 右上角「？」半透明說明與照護紀錄視窗 ===== */}
      <AnimatePresence>
        {helpModalOpen && (
          <div className="fixed inset-0 z-[45] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setHelpModalOpen(false)}
              className="absolute inset-0 bg-[#2C1D14]/35 backdrop-blur-xs"
            />

            <motion.section
              role="dialog"
              aria-modal="true"
              aria-label="厝咪玩法與家族紀錄說明"
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 flex max-h-[82dvh] w-full max-w-md flex-col rounded-[30px] bg-[#FFFDF9]/90 p-5 shadow-[0_24px_60px_rgba(68,40,22,0.22)] backdrop-blur-2xl ring-1 ring-white/75"
            >
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-[20px] font-bold text-[#2C211B]">老厝陪伴小指南</h2>
                <button
                  type="button"
                  onClick={() => setHelpModalOpen(false)}
                  aria-label="關閉說明視窗"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F3E7D8]/80 text-[#66554A] hover:bg-[#EBD8C3]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 flex-1 space-y-4 overflow-y-auto pr-1 text-[14px] leading-relaxed text-[#57453A]">
                <div className="space-y-1">
                  <h3 className="text-[15px] font-bold text-[#2C211B]">1. 點擊屋頂寵物 · 跨代接力</h3>
                  <p>
                    第 1 棒（階段 A）消耗 {STAGE_A_FEED_COST} 份飼料獲得 +{STAGE_A_EXP} EXP；第 2 棒（階段 B）由其他家人免費接力獲得 +{STAGE_B_STANDARD_EXP} EXP。若超過 24 小時未接棒，原成員可啟動愛心代班（+{STAGE_B_PROXY_EXP} EXP）。
                  </p>
                </div>

                <div className="space-y-1">
                  <h3 className="text-[15px] font-bold text-[#2C211B]">2. 貓・狗・秋葵自由切換</h3>
                  <p>
                    右上角可隨時切換物種並完整保留家族共用等級 Lv.{currentPet.shared_level} 與經驗。盆栽秋葵種到結莢期採收可獲 +{OKRA_HARVEST_FEED_REWARD} 份飼料；小柴犬會在家人發地球儀快照時打卡城市足跡。
                  </p>
                </div>

                <div className="space-y-1">
                  <h3 className="text-[15px] font-bold text-[#2C211B]">3. 推開木門 · 屋內佈置與守護</h3>
                  <p>
                    點擊老厝一樓發光木門即可進屋佈置（共 {currentFamily.max_decor_slots} 格常規家具與 2 件成就永久紀念品）。若全家族連續 {IDLE_DUST_DAYS} 天未互動，屋內家具會積灰（可一鍵拍灰塵）；滿 {IDLE_VANISH_DAYS} 天起每 3 天隨風消散 1 件最舊常規家具，但寵物絕不死亡、永久紀念品永不消失。
                  </p>
                </div>

                <div className="pt-2">
                  <div className="flex items-baseline justify-between">
                    <h3 className="text-[15px] font-bold text-[#2C211B]">最近家族照護紀錄</h3>
                    <span className="text-xs text-[#8C786B] tabular-nums">
                      共 {db.pet_care_logs.length} 筆
                    </span>
                  </div>
                  <div className="mt-2 divide-y divide-[#E9DBCB]/70">
                    {recentCareLogs.map((log) => {
                      const member = db.family_members.find((m) => m.id === log.member_id);
                      return (
                        <div key={log.id} className="flex items-center justify-between gap-2 py-2 text-xs">
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[#2C211B]">
                              {member?.display_name ?? '家人'} · {log.action_label}
                            </p>
                            <p className="text-[#8C786B] tabular-nums">
                              {SPECIES_META[log.species].label} · {formatRelativeTimeZh(log.created_at, simulatedNow)}
                            </p>
                          </div>
                          <span className="shrink-0 font-semibold text-[#4F7558] tabular-nums">
                            +{log.exp_gained} EXP
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.section>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
