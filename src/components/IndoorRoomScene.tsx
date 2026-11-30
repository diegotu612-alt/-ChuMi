import { Sparkles, Wind } from 'lucide-react';
import { FamilyRoomDecorRecord, IdleDecayStage } from '../store/mockDb';

interface IndoorRoomSceneProps {
  decors: FamilyRoomDecorRecord[];
  idleDecayStage: IdleDecayStage;
  familyIdleDays: number;
  lastVanishedNames: string[];
  onDustOff: () => void;
  onOpenShop: () => void;
}

/**
 * 老厝屋內客廳 SVG 場景：
 * - 分層設計：背景暖牆與實木地板鋪滿全螢幕；所有可互動家具、木窗、掛飾與永久成就展示架置於 preserveAspectRatio="xMidYMid meet" 的安全區容器內，左右至少保留 16px 安全邊距。
 * - 完整呈現全部 8 件常規屋內佈景（屋簷暖燈籠、木樑暖光串燈、手工細竹簾、玻璃小風鈴、窗台山蘇盆栽、屋角熱烏龍茶杯、柿餅茶點盤、懷舊藤編小椅）
 * - 專屬右側「永久成就紀念架」陳列 2 件永久紀念品（gold_magnifier 黃金放大鏡、golden_okra 黃金秋葵），永不積灰也不消滅
 * - 呈現 3 階段閒置積灰（第 2 階段 4~7 天浮出「一鍵拍灰塵」按鈕）與漸進消散狀態（第 3 階段 ≥8 天）
 */
export function IndoorRoomScene({
  decors,
  idleDecayStage,
  familyIdleDays,
  lastVanishedNames,
  onDustOff,
  onOpenShop,
}: IndoorRoomSceneProps) {
  const isEquipped = (key: FamilyRoomDecorRecord['item_key']) =>
    decors.some((d) => d.item_key === key && d.is_equipped);

  const hasLantern = isEquipped('red_lantern');
  const hasFairyLights = isEquipped('paper_star');
  const hasBambooCurtain = isEquipped('bamboo_curtain');
  const hasWindChime = isEquipped('wind_chime');
  const hasFern = isEquipped('potted_fern');
  const hasTeaMug = isEquipped('tea_mug');
  const hasPersimmonTray = isEquipped('persimmon_tray');
  const hasRattanChair = isEquipped('rattan_chair');

  const hasGoldMagnifier = isEquipped('gold_magnifier');
  const hasGoldenOkra = isEquipped('golden_okra');

  const isDusty = idleDecayStage === 2;
  const isVanishing = idleDecayStage === 3;

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden select-none">
      {/* 第 1 層：全螢幕柔和牆壁與實木地板底色（鋪滿任何螢幕尺寸無白邊） */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: isVanishing
            ? 'linear-gradient(180deg, #E9DFD3 0%, #DDD0C2 58%, #C9A989 62%, #B1845C 100%)'
            : 'linear-gradient(180deg, #F8EFE2 0%, #EFE0CB 58%, #D7B28B 62%, #B8895E 100%)',
        }}
      />

      {/* 第 2 層：安全區客廳場景容器（左右至少保留 16px 安全邊距，並避開頂部兩層 HUD 與底部按鈕） */}
      <div className="relative z-10 flex h-full w-full items-center justify-center px-4 pt-[122px] pb-[154px] sm:px-6 sm:pt-[124px] sm:pb-[160px]">
        <svg
          viewBox="0 0 460 560"
          preserveAspectRatio="xMidYMid meet"
          className="h-full w-full max-w-[920px] overflow-visible"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="inWallGrad" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="352">
              <stop offset="0%" stopColor={isVanishing ? '#E9DFD3' : '#F8EFE2'} />
              <stop offset="100%" stopColor={isVanishing ? '#DDD0C2' : '#EFE0CB'} />
            </linearGradient>
            <linearGradient id="inFloorGrad" gradientUnits="userSpaceOnUse" x1="0" y1="352" x2="0" y2="620">
              <stop offset="0%" stopColor="#D7B28B" />
              <stop offset="100%" stopColor="#B8895E" />
            </linearGradient>
            <linearGradient id="inWindowSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isVanishing ? '#DCE2E4' : '#FBEBD1'} />
              <stop offset="100%" stopColor={isVanishing ? '#ECE8E0' : '#FFF7E8'} />
            </linearGradient>
            <linearGradient id="inSunbeam" x1="0.2" y1="0" x2="0.8" y2="1">
              <stop offset="0%" stopColor="#FFE9B3" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#FFE9B3" stopOpacity="0" />
            </linearGradient>
            <radialGradient id="inLanternGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFBC70" stopOpacity="0.72" />
              <stop offset="60%" stopColor="#F58D54" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#F58D54" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="inSouvenirGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFE699" stopOpacity="0.58" />
              <stop offset="100%" stopColor="#FFE699" stopOpacity="0" />
            </radialGradient>
            <filter id="inShadow" x="-15%" y="-15%" width="130%" height="130%">
              <feDropShadow dx="0" dy="5" stdDeviation="5" floodColor="#5C3920" floodOpacity="0.18" />
            </filter>
          </defs>

          {/* ===== 背景圖層（向左右上下無縫延伸鋪滿全螢幕，與家具層精準對齊地平線） ===== */}
          <g aria-hidden="true">
            {/* 1. 屋內粉刷暖牆 */}
            <rect x="-1400" y="-800" width="3260" height="1152" fill="url(#inWallGrad)" />

            {/* 屋頂天花板深木橫樑 */}
            <rect x="-1400" y="0" width="3260" height="42" fill="#7A4C32" />
            <rect x="-1400" y="0" width="3260" height="4" fill="#633B25" />
            <rect x="-1400" y="42" width="3260" height="10" fill="#633B25" />

            {/* 牆面木質腰線護牆板 */}
            <rect x="-1400" y="302" width="3260" height="50" fill="#E3CEB4" />
            <line x1="-1400" y1="302" x2="1860" y2="302" stroke="#B7926D" strokeWidth="3" />

            {/* 2. 溫潤實木地板（透視木板線） */}
            <rect x="-1400" y="352" width="3260" height="1100" fill="url(#inFloorGrad)" />
            <g stroke="#9D7048" strokeWidth="1.2" opacity="0.38">
              <line x1="-1400" y1="382" x2="1860" y2="382" />
              <line x1="-1400" y1="418" x2="1860" y2="418" />
              <line x1="-1400" y1="462" x2="1860" y2="462" />
              <line x1="-1400" y1="514" x2="1860" y2="514" />
              <line x1="-1400" y1="576" x2="1860" y2="576" />
              <line x1="-1400" y1="648" x2="1860" y2="648" />
              <line x1="-30" y1="352" x2="-220" y2="960" />
              <line x1="110" y1="352" x2="-10" y2="960" />
              <line x1="230" y1="352" x2="230" y2="960" />
              <line x1="350" y1="352" x2="470" y2="960" />
              <line x1="490" y1="352" x2="680" y2="960" />
            </g>

            {/* 客廳安全區兩側原木立柱 */}
            <rect x="0" y="42" width="14" height="310" fill="#8C593C" />
            <rect x="446" y="42" width="14" height="310" fill="#8C593C" />
          </g>

          {/* 閒置積灰／消散全畫面柔和濾鏡（置於永久成就展示架下方，確保紀念品永不沾灰） */}
          {isDusty && (
            <rect
              x="-1400"
              y="-800"
              width="3260"
              height="2250"
              fill="#A9998A"
              opacity="0.16"
              pointerEvents="none"
            />
          )}
          {isVanishing && (
            <rect
              x="-1400"
              y="-800"
              width="3260"
              height="2250"
              fill="#9E9083"
              opacity="0.2"
              pointerEvents="none"
            />
          )}

          {/* ===== 安全區家具／窗戶／牆面裝飾圖層（嚴格限制於 x:16..444 內，絕不被手機左右邊界裁切） ===== */}
          <g>
            {/* 客廳中央編織暖色地毯 */}
            <ellipse cx="250" cy="434" rx="136" ry="50" fill="#E9D6BE" opacity="0.92" />
            <ellipse
              cx="250"
              cy="434"
              rx="122"
              ry="41"
              fill="none"
              stroke="#C89F79"
              strokeWidth="2"
              strokeDasharray="6 5"
            />

            {/* 3. 中央偏左木格大窗（縮小寬度並左移，騰出右側牆面給永久成就架） */}
            <g transform="translate(112, 120)">
              {/* 窗外天空與遠山 */}
              <rect x="0" y="0" width="152" height="144" rx="6" fill="url(#inWindowSky)" />
              <circle cx="120" cy="33" r="14.5" fill="#FAD284" opacity={isVanishing ? 0.4 : 0.85} />
              <path
                d="M0 112 Q36 80 82 99 T152 90 L152 144 L0 144 Z"
                fill="#C7D5B8"
                opacity="0.82"
              />
              <path
                d="M0 128 Q54 105 106 120 T152 112 L152 144 L0 144 Z"
                fill="#A6BE96"
                opacity="0.88"
              />

              {/* 【常規佈景 #8】手工細竹簾（bamboo_curtain）掛於木窗上方 */}
              {hasBambooCurtain && (
                <g>
                  <rect x="2" y="2" width="148" height="55" fill="#D4B27D" opacity="0.88" />
                  <g stroke="#9F7844" strokeWidth="1.2" opacity="0.7">
                    <line x1="2" y1="10" x2="150" y2="10" />
                    <line x1="2" y1="18" x2="150" y2="18" />
                    <line x1="2" y1="26" x2="150" y2="26" />
                    <line x1="2" y1="34" x2="150" y2="34" />
                    <line x1="2" y1="42" x2="150" y2="42" />
                    <line x1="2" y1="50" x2="150" y2="50" />
                  </g>
                  {/* 竹簾下方捲筒與綁繩 */}
                  <rect
                    x="0"
                    y="53"
                    width="152"
                    height="9"
                    rx="4.5"
                    fill="#B88E54"
                    stroke="#855E2E"
                    strokeWidth="1.2"
                  />
                  <line x1="36" y1="2" x2="36" y2="60" stroke="#7A5228" strokeWidth="1.6" />
                  <line x1="116" y1="2" x2="116" y2="60" stroke="#7A5228" strokeWidth="1.6" />
                </g>
              )}

              {/* 【常規佈景 #4】玻璃小風鈴（wind_chime）掛於窗框右側 */}
              {hasWindChime && (
                <g transform="translate(110, 6)">
                  <line x1="12" y1="0" x2="12" y2="22" stroke="#7A4C32" strokeWidth="1.4" />
                  <path
                    d="M2 35 C2 24 22 24 22 35 L20 41 H4 Z"
                    fill="#D7EEEC"
                    fillOpacity="0.9"
                    stroke="#6D9E9A"
                    strokeWidth="1.6"
                  />
                  <circle cx="9" cy="31" r="2.2" fill="#FFFFFF" opacity="0.7" />
                  <line x1="12" y1="41" x2="12" y2="56" stroke="#7A4C32" strokeWidth="1.2" />
                  <rect x="8" y="54" width="8" height="22" rx="1.5" fill="#E47A57" />
                  <line x1="12" y1="58" x2="12" y2="72" stroke="#FFF4E6" strokeWidth="1" opacity="0.75" />
                </g>
              )}

              {/* 木窗框與細格子 */}
              <rect
                x="0"
                y="0"
                width="152"
                height="144"
                rx="6"
                fill="none"
                stroke="#875438"
                strokeWidth="7"
              />
              <line x1="76" y1="0" x2="76" y2="144" stroke="#875438" strokeWidth="4" />
              <line x1="0" y1="72" x2="152" y2="72" stroke="#875438" strokeWidth="3.2" />
              {/* 寬木窗台 */}
              <rect x="-10" y="142" width="172" height="12" rx="4" fill="#8C593C" />
              <rect x="-10" y="150" width="172" height="4" rx="2" fill="#6E432B" />

              {/* 【常規佈景 #2】窗台山蘇盆栽（potted_fern）擺在木窗台左側 */}
              {hasFern && (
                <g transform="translate(8, 98)">
                  <path d="M22 34 C8 20 4 10 13 6 C19 14 23 24 25 34 Z" fill="#5D8F60" />
                  <path d="M27 34 C25 16 32 4 40 7 C38 18 34 26 30 34 Z" fill="#497A4E" />
                  <path d="M30 34 C38 22 49 18 52 24 C45 30 39 34 32 34 Z" fill="#6FA471" />
                  <path d="M18 34 C12 28 2 24 4 19 C11 21 17 26 22 34 Z" fill="#77AD76" />
                  <path d="M14 34 H40 L35 50 H19 Z" fill="#C9704A" />
                  <rect x="11.5" y="30" width="31" height="5.5" rx="2" fill="#B25A37" />
                </g>
              )}
            </g>

            {/* 窗戶斜射進屋的柔和暖陽光束 */}
            {!isVanishing && (
              <polygon
                points="112,120 264,120 330,388 86,388"
                fill="url(#inSunbeam)"
                pointerEvents="none"
              />
            )}

            {/* 【常規佈景 #6】屋脊／木樑暖光串燈（paper_star）橫跨天花板木樑，避開左側燈籠 */}
            {hasFairyLights && (
              <g>
                <path
                  d="M20 52 Q125 90 230 60 Q335 90 440 52"
                  fill="none"
                  stroke="#6B432C"
                  strokeWidth="1.8"
                />
                {[
                  [88, 72],
                  [134, 76],
                  [182, 70],
                  [230, 62],
                  [278, 70],
                  [326, 76],
                  [374, 72],
                  [418, 62],
                ].map(([cx, cy], idx) => (
                  <g key={idx}>
                    <circle cx={cx} cy={cy} r="9.5" fill="#FFE08A" opacity="0.36" />
                    <circle cx={cx} cy={cy} r="4.2" fill="#FFF7D6" stroke="#E0A545" strokeWidth="1.2" />
                  </g>
                ))}
              </g>
            )}

            {/* 【常規佈景 #1】屋簷／客廳暖燈籠（red_lantern）吊掛於左上方木樑安全區內 */}
            {hasLantern && (
              <g transform="translate(24, 52)">
                <circle cx="24" cy="42" r="40" fill="url(#inLanternGlow)" />
                <line x1="24" y1="0" x2="24" y2="18" stroke="#6E4229" strokeWidth="2.4" />
                <ellipse cx="24" cy="40" rx="19" ry="22" fill="#E15D3D" />
                <ellipse cx="24" cy="40" rx="11.5" ry="18" fill="#F9B46E" opacity="0.62" />
                <path
                  d="M12 22 Q16 40 12 58 M36 22 Q32 40 36 58"
                  stroke="#B63F24"
                  strokeWidth="1.2"
                  fill="none"
                  opacity="0.55"
                />
                <rect x="16" y="16" width="16" height="5" rx="1.5" fill="#5B3520" />
                <rect x="16" y="59" width="16" height="5" rx="1.5" fill="#5B3520" />
                <line x1="24" y1="64" x2="24" y2="79" stroke="#D9623D" strokeWidth="2.6" strokeLinecap="round" />
                <circle cx="24" cy="69" r="2.8" fill="#F2C672" />
              </g>
            )}

            {/* 【永久紀念品專屬牆面展示架】（完整置於右側安全區 x:298..422 內，永不積灰也不消滅） */}
            <g transform="translate(298, 146)">
              {/* 柔和防塵潔淨背襯 */}
              <rect x="-4" y="-32" width="132" height="164" rx="14" fill="#FBF4E9" opacity="0.55" />

              {/* 展示架標題小木牌 */}
              <rect x="3" y="-26" width="118" height="22" rx="11" fill="#7D4F35" opacity="0.94" />
              <text x="62" y="-11.5" textAnchor="middle" fill="#FFF8EB" fontSize="10.5" fontWeight="700">
                永久成就紀念架
              </text>

              {/* 兩層溫潤實木壁架 */}
              <rect x="0" y="42" width="124" height="9" rx="3" fill="#8C593C" filter="url(#inShadow)" />
              <rect x="10" y="51" width="8" height="10" rx="2" fill="#6E432B" />
              <rect x="106" y="51" width="8" height="10" rx="2" fill="#6E432B" />

              <rect x="0" y="108" width="124" height="9" rx="3" fill="#8C593C" filter="url(#inShadow)" />
              <rect x="10" y="117" width="8" height="10" rx="2" fill="#6E432B" />
              <rect x="106" y="117" width="8" height="10" rx="2" fill="#6E432B" />

              {/* 上層：【永久紀念品 #1】黃金放大鏡 (gold_magnifier) */}
              {hasGoldMagnifier ? (
                <g transform="translate(62, 18)">
                  <circle cx="0" cy="0" r="24" fill="url(#inSouvenirGlow)" />
                  {/* 木底座 */}
                  <rect x="-16" y="18" width="32" height="6" rx="2" fill="#683C23" />
                  {/* 金色把手與鏡框 */}
                  <line x1="6" y1="6" x2="16" y2="17" stroke="#C88E24" strokeWidth="5" strokeLinecap="round" />
                  <circle cx="-3" cy="-3" r="12" fill="#FFF7D4" stroke="#E3AD39" strokeWidth="4" />
                  <path d="M-9 -6 Q-6 -11 0 -10" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" fill="none" />
                  <circle cx="-18" cy="-12" r="2.2" fill="#FFE07D" />
                  <circle cx="15" cy="-10" r="1.8" fill="#FFE07D" />
                </g>
              ) : (
                <g transform="translate(62, 18)" opacity="0.58">
                  <circle cx="-2" cy="-2" r="9.5" fill="none" stroke="#7A5A43" strokeWidth="1.6" strokeDasharray="3 3" />
                  <line x1="5" y1="5" x2="11" y2="11" stroke="#7A5A43" strokeWidth="2" strokeLinecap="round" />
                  <text x="0" y="21" textAnchor="middle" fill="#684B36" fontSize="8.5" fontWeight="600">
                    百科全書解鎖
                  </text>
                </g>
              )}

              {/* 下層：【永久紀念品 #2】黃金秋葵 (golden_okra) */}
              {hasGoldenOkra ? (
                <g transform="translate(62, 84)">
                  <circle cx="0" cy="0" r="24" fill="url(#inSouvenirGlow)" />
                  <rect x="-18" y="18" width="36" height="6" rx="2" fill="#683C23" />
                  <path
                    d="M-6 18 C-16 6 -16 -12 -6 -20 C1 -10 1 6 -1 18 Z"
                    fill="#F4C446"
                    stroke="#B57E17"
                    strokeWidth="1.6"
                  />
                  <path
                    d="M4 18 C15 8 17 -10 8 -18 C1 -8 1 6 2 18 Z"
                    fill="#FFD76A"
                    stroke="#B57E17"
                    strokeWidth="1.6"
                  />
                  <circle cx="-16" cy="-8" r="2" fill="#FFF0A8" />
                  <circle cx="18" cy="-6" r="2.2" fill="#FFF0A8" />
                </g>
              ) : (
                <g transform="translate(62, 84)" opacity="0.58">
                  <path
                    d="M-3 11 C-9 1 -9 -10 -2 -14 C4 -6 4 4 1 11 Z"
                    fill="none"
                    stroke="#7A5A43"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                  />
                  <text x="0" y="21" textAnchor="middle" fill="#684B36" fontSize="8.5" fontWeight="600">
                    秋葵豐收解鎖
                  </text>
                </g>
              )}
            </g>

            {/* 【常規佈景 #5】懷舊藤編小椅（rattan_chair）擺在客廳左側木地板安全區 */}
            {hasRattanChair && (
              <g transform="translate(24, 326)" filter="url(#inShadow)">
                {/* 圓弧藤編椅背 */}
                <path
                  d="M12 52 V22 C12 4 72 4 72 22 V52"
                  fill="#DFB480"
                  stroke="#8C593C"
                  strokeWidth="3.2"
                />
                <g stroke="#A67445" strokeWidth="1.8">
                  <line x1="24" y1="12" x2="24" y2="52" />
                  <line x1="36" y1="8" x2="36" y2="52" />
                  <line x1="48" y1="8" x2="48" y2="52" />
                  <line x1="60" y1="12" x2="60" y2="52" />
                </g>
                {/* 暖橘小坐墊 */}
                <ellipse cx="42" cy="52" rx="30" ry="8" fill="#E2845A" />
                {/* 椅面與四隻竹腳 */}
                <rect x="6" y="50" width="72" height="12" rx="5" fill="#C48E57" stroke="#855336" strokeWidth="2.4" />
                <line x1="16" y1="62" x2="11" y2="94" stroke="#855336" strokeWidth="4" strokeLinecap="round" />
                <line x1="68" y1="62" x2="73" y2="94" stroke="#855336" strokeWidth="4" strokeLinecap="round" />
                <line x1="26" y1="62" x2="24" y2="86" stroke="#76472E" strokeWidth="3.2" strokeLinecap="round" />
                <line x1="58" y1="62" x2="60" y2="86" stroke="#76472E" strokeWidth="3.2" strokeLinecap="round" />
              </g>
            )}

            {/* 4. 老厝實木矮茶几（位於地毯中央，承載茶杯與柿餅茶點盤） */}
            <g transform="translate(172, 376)" filter="url(#inShadow)">
              {/* 茶几桌腳 */}
              <rect x="14" y="24" width="12" height="44" rx="4" fill="#6E432B" />
              <rect x="130" y="24" width="12" height="44" rx="4" fill="#6E432B" />
              {/* 實木桌面 */}
              <rect x="0" y="14" width="156" height="18" rx="6" fill="#9E6743" />
              <rect x="4" y="10" width="148" height="10" rx="4" fill="#B67E57" />

              {/* 【常規佈景 #3】屋角／茶几熱烏龍茶杯（tea_mug） */}
              {hasTeaMug && (
                <g transform="translate(26, -16)">
                  <path
                    d="M10 0 Q7 -7 11 -13 M19 -2 Q16 -9 20 -15"
                    stroke="#B58E72"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    fill="none"
                    className="chumi-steam-rise"
                  />
                  <rect x="2" y="4" width="24" height="23" rx="5" fill="#F6EBDC" stroke="#8D5B3E" strokeWidth="2.2" />
                  <path d="M26 9 C33 9 33 21 26 21" stroke="#8D5B3E" strokeWidth="2.6" fill="none" />
                  <ellipse cx="14" cy="7" rx="9" ry="2.6" fill="#C48B45" opacity="0.7" />
                </g>
              )}

              {/* 【常規佈景 #7】柿餅茶點盤（persimmon_tray） */}
              {hasPersimmonTray && (
                <g transform="translate(78, -6)">
                  {/* 深色漆木小點心盤 */}
                  <ellipse cx="30" cy="14" rx="28" ry="8" fill="#7D492D" stroke="#5A311B" strokeWidth="1.6" />
                  <ellipse cx="30" cy="12" rx="23" ry="5.5" fill="#9B603D" />
                  {/* 兩顆圓潤橘紅新竹柿餅與花生糖 */}
                  <ellipse cx="21" cy="9" rx="8.5" ry="5.5" fill="#E87A35" />
                  <ellipse cx="21" cy="7.5" rx="4" ry="2" fill="#F8C69A" opacity="0.7" />
                  <ellipse cx="37" cy="10" rx="8.5" ry="5.5" fill="#DC6A28" />
                  <ellipse cx="37" cy="8.5" rx="4" ry="2" fill="#F8C69A" opacity="0.7" />
                  <rect x="26" y="10" width="9" height="5" rx="2" fill="#F2D29B" />
                </g>
              )}
            </g>

            {/* 5. 閒置積灰細節（角落小蛛網與漂浮細塵，避開右側紀念架區域） */}
            {isDusty && (
              <g pointerEvents="none">
                <g stroke="#B8A99A" strokeWidth="1.3" fill="none" opacity="0.78">
                  <path d="M14 52 Q38 60 50 88 M14 68 Q30 74 38 94 M14 52 L54 92 M14 52 L34 98" />
                  <path d="M112 120 Q130 126 140 144 M112 120 L142 146" />
                </g>
                <g fill="#C8B9A8" opacity="0.78">
                  <circle cx="80" cy="210" r="2.6" />
                  <circle cx="192" cy="396" r="2.4" />
                  <circle cx="246" cy="402" r="2.2" />
                  <circle cx="106" cy="364" r="2.5" />
                  <circle cx="268" cy="284" r="2.2" />
                  <circle cx="154" cy="240" r="1.9" />
                </g>
              </g>
            )}

            {/* 6. 閒置漸進消散微風線條（第 3 階段：≥8 天） */}
            {isVanishing && (
              <g pointerEvents="none" stroke="#B5A493" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.75">
                <path d="M48 214 Q104 202 148 216" />
                <path d="M188 296 Q244 286 286 298" />
                <path d="M70 446 Q124 438 164 448" />
              </g>
            )}
          </g>
        </svg>
      </div>

      {/* 第 2 階段積灰提醒：屋內中央浮出柔和「一鍵拍灰塵」按鈕 */}
      {isDusty && (
        <div className="pointer-events-auto absolute inset-x-4 top-[132px] z-20 flex flex-col items-center gap-2.5 text-center sm:top-[18%]">
          <div className="max-w-sm rounded-3xl bg-[#FFFDF9]/82 px-5 py-3.5 shadow-[0_12px_32px_rgba(92,58,38,0.14)] backdrop-blur-md ring-1 ring-white/70">
            <p className="text-[16px] font-bold text-[#7A4B14] tabular-nums">
              客廳已閒置 {familyIdleDays} 天，家具積了一層薄灰
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#7D5728]">
              滿 8 天起每 3 天會隨風消散 1 件最舊常規佈景（永久紀念品永不受影響）
            </p>
            <button
              type="button"
              onClick={onDustOff}
              className="mt-3 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#D4653E] px-6 py-2.5 text-[16px] font-bold text-[#FFFDF9] shadow-[0_8px_20px_rgba(212,101,62,0.32)] transition-transform hover:bg-[#BE5531] active:scale-[0.97] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E] focus-visible:ring-offset-2"
            >
              <Sparkles className="h-5 w-5 shrink-0" />
              <span>一鍵拍灰塵</span>
            </button>
          </div>
        </div>
      )}

      {/* 第 3 階段消散溫柔提示：顯示消散紀錄並可快速拍灰塵或補買 */}
      {isVanishing && (
        <div className="pointer-events-auto absolute inset-x-4 top-[132px] z-20 flex justify-center sm:top-[17%]">
          <div className="max-w-sm rounded-3xl bg-[#FFFDF9]/84 px-5 py-3.5 text-center shadow-[0_12px_32px_rgba(92,58,38,0.14)] backdrop-blur-md ring-1 ring-white/70">
            <div className="inline-flex items-center gap-1.5 text-[16px] font-bold text-[#8C361A] tabular-nums">
              <Wind className="h-4 w-4 shrink-0" />
              <span>已閒置 {familyIdleDays} 天，部分佈景隨風消散</span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#6E3B2A]">
              {lastVanishedNames.length > 0
                ? `本次消散：${lastVanishedNames.join('、')}。`
                : '屋內佈景正隨時間漸進消散。'}
              寵物等級與永久紀念品皆完好無缺！
            </p>
            <div className="mt-3 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={onDustOff}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl bg-[#D4653E] px-4 py-2 text-sm font-bold text-[#FFFDF9] shadow-sm transition-transform hover:bg-[#BE5531] active:scale-[0.97] whitespace-nowrap"
              >
                <Sparkles className="h-4 w-4 shrink-0" />
                <span>一鍵拍灰塵</span>
              </button>
              <button
                type="button"
                onClick={onOpenShop}
                className="inline-flex min-h-[44px] items-center justify-center rounded-2xl bg-[#F3E7D8]/90 px-4 py-2 text-sm font-bold text-[#6E432B] transition-colors hover:bg-[#E9D7C2] whitespace-nowrap"
              >
                去家具商店
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
