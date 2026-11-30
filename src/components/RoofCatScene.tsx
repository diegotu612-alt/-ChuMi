import {
  IdleDecayStage,
  OkraPhase,
  PetMoodState,
  PetSpecies,
  RelayStage,
} from '../store/mockDb';

interface RoofCatSceneProps {
  species: PetSpecies;
  okraPhase: OkraPhase;
  relayStage: RelayStage;
  mood: PetMoodState;
  idleDecayStage: IdleDecayStage;
  purring: boolean;
  statusBubbleText: string;
  equippedCount: number;
  hasDustAlert: boolean;
  onPetTap: () => void;
  onEnterHouse: () => void;
}

/**
 * 全螢幕老厝外部主場景（純淨屋頂 ＋ 可點擊寵物互動 ＋ 一樓微光木質大門「進屋佈置」）
 * - 所有常規家具與成就紀念品已移至屋內客廳（IndoorRoomScene），屋頂外部維持溫暖純淨。
 */
export function RoofCatScene({
  species,
  okraPhase,
  relayStage,
  mood,
  idleDecayStage,
  purring,
  statusBubbleText,
  equippedCount,
  hasDustAlert,
  onPetTap,
  onEnterHouse,
}: RoofCatSceneProps) {
  const isWaitingGentle = relayStage === 'awaiting_stage_b' || idleDecayStage >= 2;

  const skyTop =
    idleDecayStage === 3 ? '#E6DDD3' : idleDecayStage === 2 ? '#F2DFC9' : '#F9E6CB';
  const skyMid =
    idleDecayStage === 3 ? '#F2EAE1' : idleDecayStage === 2 ? '#FAF0E2' : '#FDF3E3';
  const skyBottom = '#F7EBDA';

  const petAriaLabel =
    species === 'cat'
      ? '點擊屋頂橘貓厝咪進行照護與互動'
      : species === 'dog'
        ? '點擊屋頂小柴犬進行照護與互動'
        : '點擊屋頂盆栽秋葵進行照護與採收';

  const bubbleBottomClass =
    species === 'okra'
      ? okraPhase === 'pod' || okraPhase === 'flower'
        ? 'bottom-[81.5%]'
        : okraPhase === 'leaf'
          ? 'bottom-[78%]'
          : 'bottom-[73.5%]'
      : species === 'dog'
        ? 'bottom-[74.5%]'
        : 'bottom-[73.5%]';

  return (
    <div className="relative flex h-full w-full items-end justify-center overflow-hidden select-none [container-type:size]">
      {/* 全幅柔和天空與遠山底色 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: `linear-gradient(180deg, ${skyTop} 0%, ${skyMid} 52%, ${skyBottom} 78%, #DFCBB2 100%)`,
        }}
      />

      {/* 與 SVG 460:560 等比例貼齊的舞台容器，讓寵物上方氣泡在各種螢幕寬度皆精準水平置中於屋頂寵物正上方 */}
      <div
        className="relative z-10 shrink-0"
        style={{
          width: 'min(100cqw, 720px, calc(100cqh * 460 / 560))',
          aspectRatio: '460 / 560',
        }}
      >
        {/* 寵物正上方懸浮提示氣泡（外層負責 left-1/2 -translate-x-1/2 水平置中，內層負責微幅上下漂浮，絕不互搶 transform） */}
        <div
          className={`pointer-events-none absolute left-1/2 z-20 -translate-x-1/2 px-3 ${bubbleBottomClass}`}
        >
          <button
            type="button"
            onClick={onPetTap}
            aria-label={petAriaLabel}
            className="chumi-float-gentle pointer-events-auto relative flex min-h-[38px] items-center justify-center rounded-full bg-[#FFFDF9]/92 px-4 py-1.5 text-[14px] font-bold text-[#8C3B1E] shadow-[0_8px_22px_rgba(110,68,39,0.18)] backdrop-blur-md ring-1 ring-white/80 whitespace-nowrap transition-colors hover:bg-[#FFFDF9] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E]"
          >
            <span>{purring ? '呼嚕嚕～好開心！' : statusBubbleText}</span>
            <span
              aria-hidden="true"
              className="absolute -bottom-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 rounded-[2px] bg-[#FFFDF9]/92"
            />
          </button>
        </div>

        {/* 老厝全景互動 SVG（1:1 填滿等比例舞台） */}
        <svg
          viewBox="0 0 460 560"
          preserveAspectRatio="xMidYMax meet"
          className="block h-full w-full"
          xmlns="http://www.w3.org/2000/svg"
        >
        <defs>
          <radialGradient id="extSunGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFE19D" stopOpacity="0.88" />
            <stop offset="55%" stopColor="#F9CA7F" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#F9CA7F" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="extBrickRoof" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#CE6544" />
            <stop offset="100%" stopColor="#A64429" />
          </linearGradient>
          <linearGradient id="extWallCream" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFBF4" />
            <stop offset="100%" stopColor="#F3E5D2" />
          </linearGradient>
          <linearGradient id="extWarmWindow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFEAAD" />
            <stop offset="100%" stopColor="#F2B963" />
          </linearGradient>
          <linearGradient id="extWoodDoor" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#9B6240" />
            <stop offset="100%" stopColor="#744429" />
          </linearGradient>
          <radialGradient id="extDoorAura" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFE39E" stopOpacity="0.85" />
            <stop offset="65%" stopColor="#F8B968" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#F8B968" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="extGround" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E6D2B8" />
            <stop offset="100%" stopColor="#D4B897" />
          </linearGradient>
          <filter id="extSoftShadow" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#6E4427" floodOpacity="0.16" />
          </filter>
        </defs>

        {/* 暖陽與柔和遠景 */}
        <circle cx="368" cy="118" r="68" fill="url(#extSunGlow)" opacity={idleDecayStage === 3 ? 0.5 : 1} />
        <circle cx="368" cy="118" r="26" fill="#FAD284" opacity={idleDecayStage === 3 ? 0.55 : 0.85} />

        {/* 輕柔白雲 */}
        <g fill="#FFFDF9" opacity="0.82">
          <ellipse cx="94" cy="128" rx="34" ry="12" />
          <ellipse cx="116" cy="121" rx="22" ry="10" />
          <ellipse cx="274" cy="108" rx="28" ry="9.5" />
          <ellipse cx="294" cy="104" rx="18" ry="8" />
        </g>

        {/* 層疊花蓮遠山 */}
        <path
          d="M-40 370 Q70 285 182 325 T380 302 T520 338 L520 560 L-40 560 Z"
          fill="#E5D6C3"
          opacity="0.7"
        />
        <path
          d="M-40 402 Q90 336 218 368 T430 348 T520 378 L520 560 L-40 560 Z"
          fill="#D9C8B2"
          opacity="0.6"
        />

        {/* 庭院地面與溫潤石階 */}
        <path d="M-40 442 Q230 426 500 442 L500 560 L-40 560 Z" fill="url(#extGround)" />
        {/* 門前小徑踏石 */}
        <g fill="#EFE2CF" opacity="0.86">
          <ellipse cx="230" cy="466" rx="44" ry="8" />
          <ellipse cx="228" cy="490" rx="32" ry="6.5" />
          <ellipse cx="234" cy="512" rx="26" ry="5.5" />
        </g>

        {/* 老厝左右柔和綠植灌木 */}
        <g opacity="0.92">
          <circle cx="72" cy="430" r="24" fill="#89A97E" />
          <circle cx="54" cy="436" r="18" fill="#75986B" />
          <circle cx="92" cy="438" r="16" fill="#9BB88E" />
          <circle cx="388" cy="432" r="23" fill="#89A97E" />
          <circle cx="408" cy="438" r="17" fill="#75986B" />
          <circle cx="368" cy="440" r="15" fill="#9BB88E" />
        </g>

        {/* 紅磚煙囪 */}
        <g>
          <rect x="322" y="196" width="32" height="58" rx="4" fill="#B55035" />
          <rect x="317" y="190" width="42" height="9" rx="3" fill="#963D26" />
          <line x1="322" y1="212" x2="354" y2="212" stroke="#D97E63" strokeWidth="1.4" opacity="0.5" />
          <line x1="322" y1="227" x2="354" y2="227" stroke="#D97E63" strokeWidth="1.4" opacity="0.5" />
          {/* 柔和炊煙光點 */}
          <circle cx="338" cy="176" r="5" fill="#FFFDF9" opacity="0.55" className="chumi-steam-rise" />
        </g>

        {/* 老厝牆體主結構 */}
        <g filter="url(#extSoftShadow)">
          <rect x="86" y="302" width="288" height="146" rx="6" fill="url(#extWallCream)" />
          {/* 下緣紅磚腰牆（懷舊台式老厝質感） */}
          <rect x="86" y="408" width="288" height="40" rx="4" fill="#C76A4D" opacity="0.88" />
          <g stroke="#9E482E" strokeWidth="1" opacity="0.35">
            <line x1="86" y1="421" x2="374" y2="421" />
            <line x1="86" y1="434" x2="374" y2="434" />
          </g>
          {/* 門廊木柱 */}
          <rect x="92" y="302" width="12" height="146" fill="#8A573B" />
          <rect x="356" y="302" width="12" height="146" fill="#8A573B" />
        </g>

        {/* 紅磚斜屋頂（純淨屋頂，不放雜亂家具） */}
        <polygon points="44,306 230,214 416,306" fill="url(#extBrickRoof)" />
        <g stroke="#8E3822" strokeWidth="1.5" opacity="0.3">
          <line x1="94" y1="281" x2="366" y2="281" />
          <line x1="138" y1="259" x2="322" y2="259" />
          <line x1="180" y1="238" x2="280" y2="238" />
        </g>
        {/* 木質屋脊與屋簷橫樑 */}
        <path
          d="M36 308 L230 212 L424 308"
          stroke="#7A4C33"
          strokeWidth="12"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <path
          d="M48 310 L230 221 L412 310"
          stroke="#A66E4C"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <line x1="82" y1="306" x2="378" y2="306" stroke="#7A4C33" strokeWidth="5" />

        {/* 左右溫馨木窗（透出屋內暖黃燈光） */}
        <g transform="translate(116, 334)">
          <rect
            x="0"
            y="0"
            width="54"
            height="54"
            rx="6"
            fill="url(#extWarmWindow)"
            stroke="#875438"
            strokeWidth="4"
          />
          <line x1="27" y1="0" x2="27" y2="54" stroke="#875438" strokeWidth="2.8" />
          <line x1="0" y1="27" x2="54" y2="27" stroke="#875438" strokeWidth="2.4" />
          <rect x="-6" y="51" width="66" height="7" rx="3" fill="#875438" />
        </g>

        <g transform="translate(290, 334)">
          <rect
            x="0"
            y="0"
            width="54"
            height="54"
            rx="6"
            fill="url(#extWarmWindow)"
            stroke="#875438"
            strokeWidth="4"
          />
          <line x1="27" y1="0" x2="27" y2="54" stroke="#875438" strokeWidth="2.8" />
          <line x1="0" y1="27" x2="54" y2="27" stroke="#875438" strokeWidth="2.4" />
          <rect x="-6" y="51" width="66" height="7" rx="3" fill="#875438" />
        </g>

        {/* ===== 一樓正面：帶微光動畫的「木質大門（進屋佈置）」 ===== */}
        <g
          role="button"
          tabIndex={0}
          aria-label="推開老厝木質大門，進入屋內客廳佈置家具"
          onClick={onEnterHouse}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onEnterHouse();
            }
          }}
          className="cursor-pointer focus:outline-none group"
        >
          {/* 門周圍呼吸暖光暈 */}
          <ellipse
            cx="230"
            cy="392"
            rx="56"
            ry="66"
            fill="url(#extDoorAura)"
            className="chumi-door-glow"
          />

          {/* 門楣小屋簷與暖門燈 */}
          <path d="M184 328 L230 315 L276 328 Z" fill="#9A482F" />
          <rect x="184" y="326" width="92" height="6" rx="2.5" fill="#76472E" />
          <circle cx="230" cy="336" r="5" fill="#FFE79E" />
          <circle cx="230" cy="336" r="11" fill="#FFE79E" opacity="0.32" className="chumi-door-glow" />

          {/* 木門框 */}
          <rect x="190" y="338" width="80" height="110" rx="8" fill="#683C23" />
          {/* 雙開溫潤木質門板 */}
          <rect x="195" y="343" width="34" height="104" rx="4" fill="url(#extWoodDoor)" />
          <rect x="231" y="343" width="34" height="104" rx="4" fill="url(#extWoodDoor)" />
          {/* 門板內嵌暖光小格窗 */}
          <rect x="202" y="352" width="20" height="24" rx="3" fill="#FFE8A8" opacity="0.92" />
          <rect x="238" y="352" width="20" height="24" rx="3" fill="#FFE8A8" opacity="0.92" />
          <line x1="212" y1="352" x2="212" y2="376" stroke="#7E4C30" strokeWidth="1.6" />
          <line x1="248" y1="352" x2="248" y2="376" stroke="#7E4C30" strokeWidth="1.6" />
          {/* 門縫透出的溫暖光線 */}
          <line x1="230" y1="344" x2="230" y2="446" stroke="#FFE9A8" strokeWidth="1.6" opacity="0.7" />
          {/* 門板雕飾線與黃銅圓把手 */}
          <rect x="202" y="388" width="20" height="44" rx="2.5" fill="none" stroke="#683C23" strokeWidth="1.4" opacity="0.65" />
          <rect x="238" y="388" width="20" height="44" rx="2.5" fill="none" stroke="#683C23" strokeWidth="1.4" opacity="0.65" />
          <circle cx="224" cy="400" r="3.2" fill="#F2C777" />
          <circle cx="236" cy="400" r="3.2" fill="#F2C777" />

          {/* 門前浮動微光標牌：「進屋佈置」 */}
          <g transform="translate(230, 444)">
            <rect
              x="-60"
              y="-15"
              width="120"
              height="32"
              rx="16"
              fill="#FFFDF9"
              fillOpacity="0.9"
              filter="url(#extSoftShadow)"
            />
            <text
              x="0"
              y="5.5"
              textAnchor="middle"
              fill="#9E3F20"
              fontSize="13.5"
              fontWeight="700"
            >
              {hasDustAlert ? '進屋拍灰塵 · 佈置' : `進屋佈置 (${equippedCount})`}
            </text>
          </g>
        </g>

        {/* ===== 屋頂上的可點擊寵物互動區 ===== */}
        <g
          role="button"
          tabIndex={0}
          aria-label={petAriaLabel}
          onClick={onPetTap}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onPetTap();
            }
          }}
          className="cursor-pointer focus:outline-none"
        >
          {/* 寬敞透明點擊熱區，長輩輕鬆點得到 */}
          <circle cx="230" cy="186" r="76" fill="transparent" />

          {/* ---------- 物種 1：屋頂橘貓 (cat) ---------- */}
          {species === 'cat' && (
            <g transform={purring ? 'translate(230, 198) scale(1.16)' : 'translate(230, 200) scale(1.12)'}>
              {isWaitingGentle ? (
                <g transform="translate(0, 6)">
                  <polygon points="-44,-6 -54,-18 -26,-16 -22,-6" fill="#C99A6B" stroke="#8E633C" strokeWidth="1.6" />
                  <polygon points="44,-6 54,-18 26,-16 22,-6" fill="#C99A6B" stroke="#8E633C" strokeWidth="1.6" />
                  <g transform="translate(0, -16)">
                    <path d="M-19 -2 L-16 -22 L-3 -12 Z" fill="#F09446" />
                    <path d="M3 -12 L16 -22 L19 -2 Z" fill="#F09446" />
                    <path d="M-15 -5 L-13 -16 L-6 -10 Z" fill="#FAD2B3" />
                    <path d="M6 -10 L13 -16 L15 -5 Z" fill="#FAD2B3" />
                    <ellipse cx="0" cy="2" rx="22" ry="18" fill="#F5A158" />
                    <path d="M-5 -13 V-8 M0 -14.5 V-8 M5 -13 V-8" stroke="#C96426" strokeWidth="2.1" strokeLinecap="round" />
                    <path d="M-12 3 Q-7.5 7 -3 3" stroke="#3A2318" strokeWidth="2.2" strokeLinecap="round" fill="none" />
                    <path d="M3 3 Q7.5 7 12 3" stroke="#3A2318" strokeWidth="2.2" strokeLinecap="round" fill="none" />
                    <polygon points="-2.5,6.5 2.5,6.5 0,9" fill="#C95E38" />
                  </g>
                  <rect x="-44" y="-6" width="88" height="32" rx="4" fill="#D9AC7C" stroke="#8E633C" strokeWidth="2" />
                  <line x1="-44" y1="6" x2="44" y2="6" stroke="#B68557" strokeWidth="1.5" />
                  <text x="0" y="20" textAnchor="middle" fill="#7A5230" fontSize="10" fontWeight="700">
                    厝咪紙箱
                  </text>
                  <ellipse cx="-16" cy="-5" rx="7" ry="4.5" fill="#FBE0C3" />
                  <ellipse cx="16" cy="-5" rx="7" ry="4.5" fill="#FBE0C3" />
                  <text x="26" y="-26" fill="#9A765C" fontSize="13" fontWeight="700">
                    Zzz...
                  </text>
                </g>
              ) : (
                <>
                  <g className="chumi-anim-tail">
                    <path d="M34 4 C54 4 62 -10 56 -20" stroke="#E5843A" strokeWidth="9" strokeLinecap="round" fill="none" />
                    <path d="M46 -4 C51 -7 54 -10 56 -14" stroke="#C96426" strokeWidth="2.4" strokeLinecap="round" fill="none" />
                  </g>
                  <ellipse cx="4" cy="0" rx="37" ry="22" fill="#F09446" />
                  <path
                    d="M-6 -19 Q0 -12 -3 -5 M8 -21 Q13 -13 10 -6 M20 -17 Q24 -11 21 -5"
                    stroke="#C96426"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    fill="none"
                    opacity="0.75"
                  />
                  <g transform="translate(-26, -12)">
                    <path d="M-18 -6 L-15 -26 L-2 -15 Z" fill="#F09446" />
                    <path d="M2 -15 L15 -26 L18 -6 Z" fill="#F09446" />
                    <path d="M-14 -9 L-12 -20 L-5 -13 Z" fill="#FAD2B3" />
                    <path d="M5 -13 L12 -20 L14 -9 Z" fill="#FAD2B3" />
                    <ellipse cx="0" cy="0" rx="22" ry="19" fill="#F5A158" />
                    <path d="M-5 -16 V-11 M0 -17.5 V-11 M5 -16 V-11" stroke="#C96426" strokeWidth="2.2" strokeLinecap="round" />
                    <ellipse cx="-13" cy="5" rx="4.2" ry="2.4" fill="#E8846B" opacity="0.45" />
                    <ellipse cx="13" cy="5" rx="4.2" ry="2.4" fill="#E8846B" opacity="0.45" />
                    {mood === 'happy' || purring ? (
                      <>
                        <path d="M-11 1 Q-7 -4 -3 1" stroke="#3A2318" strokeWidth="2.4" strokeLinecap="round" fill="none" />
                        <path d="M3 1 Q7 -4 11 1" stroke="#3A2318" strokeWidth="2.4" strokeLinecap="round" fill="none" />
                      </>
                    ) : (
                      <g className="chumi-anim-eyes">
                        <circle cx="-7.5" cy="-0.5" r="2.6" fill="#3A2318" />
                        <circle cx="7.5" cy="-0.5" r="2.6" fill="#3A2318" />
                        <circle cx="-6.6" cy="-1.5" r="0.9" fill="#FFFDF9" />
                        <circle cx="8.4" cy="-1.5" r="0.9" fill="#FFFDF9" />
                      </g>
                    )}
                    <polygon points="-2.5,3.5 2.5,3.5 0,6.2" fill="#C95E38" />
                    <path d="M-4.5 7.5 Q-2 10 0 7.2 Q2 10 4.5 7.5" stroke="#4B2E1E" strokeWidth="1.7" strokeLinecap="round" fill="none" />
                    <g stroke="#7A4E34" strokeWidth="1.3" strokeLinecap="round" opacity="0.75">
                      <line x1="-18" y1="2" x2="-27" y2="0" />
                      <line x1="-18" y1="6" x2="-27" y2="7" />
                      <line x1="18" y1="2" x2="27" y2="0" />
                      <line x1="18" y1="6" x2="27" y2="7" />
                    </g>
                  </g>
                  <ellipse cx="-35" cy="14" rx="9" ry="6.2" fill="#FBE0C3" />
                  <ellipse cx="-11" cy="14" rx="9" ry="6.2" fill="#FBE0C3" />
                </>
              )}
            </g>
          )}

          {/* ---------- 物種 2：小柴犬 (dog) ---------- */}
          {species === 'dog' && (
            <g transform={purring ? 'translate(230, 200) scale(1.16)' : 'translate(230, 202) scale(1.12)'}>
              <g transform="translate(56, -10)">
                <rect x="10" y="12" width="6" height="24" rx="2" fill="#8D5B3E" />
                <rect x="-2" y="-2" width="30" height="18" rx="6" fill="#C9593B" stroke="#7E3924" strokeWidth="1.6" />
                <line x1="4" y1="5" x2="22" y2="5" stroke="#FFF8EE" strokeWidth="2" strokeLinecap="round" />
                <path d="M22 -2 V-11 H29 V-7 H24" fill="#F5C76E" stroke="#9B6E24" strokeWidth="1.2" />
              </g>
              {isWaitingGentle ? (
                <g transform="translate(-8, 4)">
                  <path d="M-36 0 C-48 -2 -52 -16 -41 -18 C-34 -19 -32 -10 -37 -8" stroke="#DE9043" strokeWidth="8" strokeLinecap="round" fill="none" />
                  <ellipse cx="-6" cy="4" rx="34" ry="16" fill="#E39648" />
                  <ellipse cx="-2" cy="10" rx="24" ry="9" fill="#FCECD8" />
                  <ellipse cx="22" cy="14" rx="13" ry="5.5" fill="#FCECD8" />
                  <ellipse cx="14" cy="17" rx="11" ry="5" fill="#F7DFC3" />
                  <g transform="translate(18, -10)">
                    <path d="M-16 -6 L-12 -24 L-1 -14 Z" fill="#DE9043" />
                    <path d="M2 -14 L13 -24 L17 -6 Z" fill="#DE9043" />
                    <path d="M-12 -9 L-10 -18 L-4 -12 Z" fill="#F9DFC5" />
                    <path d="M5 -12 L11 -18 L13 -9 Z" fill="#F9DFC5" />
                    <ellipse cx="0" cy="0" rx="21" ry="18" fill="#E69B4F" />
                    <path d="M-18 4 C-14 -3 -5 -3 0 1 C5 -3 14 -3 18 4 C16 14 8 18 0 18 C-8 18 -16 14 -18 4 Z" fill="#FFF7EB" />
                    <ellipse cx="-6" cy="-7" rx="3" ry="1.8" fill="#FFF7EB" />
                    <ellipse cx="7" cy="-7" rx="3" ry="1.8" fill="#FFF7EB" />
                    <circle cx="-4.5" cy="-1" r="2.4" fill="#3A2318" />
                    <circle cx="9.5" cy="-1" r="2.4" fill="#3A2318" />
                    <ellipse cx="3" cy="4.5" rx="3.4" ry="2.4" fill="#3A2318" />
                    <path d="M-1 9 Q3 11 7 9" stroke="#4B2E1E" strokeWidth="1.6" strokeLinecap="round" fill="none" />
                  </g>
                </g>
              ) : (
                <g transform="translate(-10, 0)">
                  <path d="M-32 4 C-46 -2 -48 -18 -36 -20 C-29 -21 -28 -12 -33 -10" stroke="#DE9043" strokeWidth="8.5" strokeLinecap="round" fill="none" />
                  <ellipse cx="-4" cy="2" rx="30" ry="20" fill="#E39648" />
                  <ellipse cx="4" cy="8" rx="18" ry="14" fill="#FFF6EA" />
                  <path d="M-12 -8 Q6 -1 20 -8 L6 4 Z" fill="#D45B3E" />
                  <g transform="translate(8, -22)">
                    <path d="M-17 -5 L-13 -25 L-1 -14 Z" fill="#DE9043" />
                    <path d="M2 -14 L14 -25 L18 -5 Z" fill="#DE9043" />
                    <path d="M-13 -8 L-11 -19 L-4 -12 Z" fill="#F9DFC5" />
                    <path d="M5 -12 L12 -19 L14 -8 Z" fill="#F9DFC5" />
                    <ellipse cx="0" cy="0" rx="22" ry="19" fill="#E69B4F" />
                    <path d="M-19 5 C-15 -3 -5 -3 0 2 C5 -3 15 -3 19 5 C17 15 9 19 0 19 C-9 19 -17 15 -19 5 Z" fill="#FFF7EB" />
                    <ellipse cx="-7" cy="-7" rx="3.2" ry="1.9" fill="#FFF7EB" />
                    <ellipse cx="7" cy="-7" rx="3.2" ry="1.9" fill="#FFF7EB" />
                    {mood === 'happy' || purring ? (
                      <>
                        <path d="M-11 0 Q-7 -4 -3 0" stroke="#3A2318" strokeWidth="2.4" strokeLinecap="round" fill="none" />
                        <path d="M3 0 Q7 -4 11 0" stroke="#3A2318" strokeWidth="2.4" strokeLinecap="round" fill="none" />
                      </>
                    ) : (
                      <>
                        <circle cx="-7" cy="-1" r="2.6" fill="#3A2318" />
                        <circle cx="7" cy="-1" r="2.6" fill="#3A2318" />
                        <circle cx="-6.2" cy="-2" r="0.9" fill="#FFFDF9" />
                        <circle cx="7.8" cy="-2" r="0.9" fill="#FFFDF9" />
                      </>
                    )}
                    <ellipse cx="0" cy="4" rx="3.6" ry="2.5" fill="#3A2318" />
                    <path d="M-4 8.5 Q0 12 4 8.5" stroke="#4B2E1E" strokeWidth="1.7" strokeLinecap="round" fill="none" />
                    <ellipse cx="0" cy="11.5" rx="3.2" ry="3.8" fill="#E87D7D" />
                  </g>
                  <ellipse cx="-10" cy="20" rx="8" ry="5" fill="#FFF6EA" />
                  <ellipse cx="14" cy="20" rx="8" ry="5" fill="#FFF6EA" />
                </g>
              )}
            </g>
          )}

          {/* ---------- 物種 3：盆栽秋葵 (okra 四階段) ---------- */}
          {species === 'okra' && (
            <g transform={purring ? 'translate(230, 202) scale(1.16)' : 'translate(230, 204) scale(1.12)'}>
              <path d="M-28 -2 H28 L22 26 H-22 Z" fill="#C96B48" stroke="#8F4329" strokeWidth="1.8" />
              <rect x="-32" y="-8" width="64" height="9" rx="3.5" fill="#D97A54" stroke="#8F4329" strokeWidth="1.8" />
              <ellipse cx="0" cy="-8" rx="26" ry="4" fill="#6E4A35" />
              <circle cx="-7" cy="10" r="1.8" fill="#5A2A1A" />
              <circle cx="7" cy="10" r="1.8" fill="#5A2A1A" />
              <path d="M-3 14 Q0 17 3 14" stroke="#5A2A1A" strokeWidth="1.6" strokeLinecap="round" fill="none" />

              <g transform={isWaitingGentle ? 'translate(0, 3) rotate(4)' : 'translate(0, 0)'}>
                {okraPhase === 'sprout' && (
                  <g>
                    <path d="M0 -8 Q-2 -24 0 -32" stroke="#5C8F55" strokeWidth="4" strokeLinecap="round" fill="none" />
                    <path
                      d={
                        isWaitingGentle
                          ? 'M0 -30 C-14 -34 -22 -24 -16 -18 C-10 -16 -3 -22 0 -30 Z'
                          : 'M0 -30 C-14 -42 -24 -34 -18 -26 C-12 -22 -4 -24 0 -30 Z'
                      }
                      fill="#79B368"
                    />
                    <path
                      d={
                        isWaitingGentle
                          ? 'M0 -30 C14 -34 22 -24 16 -18 C10 -16 3 -22 0 -30 Z'
                          : 'M0 -30 C14 -42 24 -34 18 -26 C12 -22 4 -24 0 -30 Z'
                      }
                      fill="#68A359"
                    />
                  </g>
                )}

                {okraPhase === 'leaf' && (
                  <g>
                    <path d="M0 -8 Q-2 -34 0 -54" stroke="#4D8047" strokeWidth="5" strokeLinecap="round" fill="none" />
                    <path
                      d={
                        isWaitingGentle
                          ? 'M0 -28 C-20 -34 -34 -18 -26 -10 C-18 -6 -6 -16 0 -28 Z'
                          : 'M0 -28 C-22 -46 -36 -32 -28 -22 C-20 -16 -8 -18 0 -28 Z'
                      }
                      fill="#629D56"
                    />
                    <path
                      d={
                        isWaitingGentle
                          ? 'M0 -34 C20 -40 34 -24 26 -16 C18 -12 6 -22 0 -34 Z'
                          : 'M0 -34 C22 -52 36 -38 28 -28 C20 -22 8 -24 0 -34 Z'
                      }
                      fill="#548E4A"
                    />
                    <path d="M0 -52 C-12 -68 12 -68 0 -52 Z" fill="#74B064" />
                  </g>
                )}

                {okraPhase === 'flower' && (
                  <g>
                    <path d="M0 -8 Q-2 -40 0 -64" stroke="#4D8047" strokeWidth="5.5" strokeLinecap="round" fill="none" />
                    <path
                      d={
                        isWaitingGentle
                          ? 'M0 -26 C-22 -30 -36 -14 -26 -8 C-16 -6 -6 -16 0 -26 Z'
                          : 'M0 -26 C-24 -44 -38 -28 -28 -20 C-18 -14 -8 -18 0 -26 Z'
                      }
                      fill="#5D9652"
                    />
                    <path
                      d={
                        isWaitingGentle
                          ? 'M0 -38 C22 -42 36 -26 26 -20 C16 -18 6 -28 0 -38 Z'
                          : 'M0 -38 C24 -56 38 -40 28 -32 C18 -26 8 -30 0 -38 Z'
                      }
                      fill="#4E8745"
                    />
                    <g transform="translate(0, -64)">
                      <circle cx="-11" cy="-6" r="10" fill="#FBE58C" />
                      <circle cx="11" cy="-6" r="10" fill="#FBE58C" />
                      <circle cx="-10" cy="8" r="10" fill="#F7DC76" />
                      <circle cx="10" cy="8" r="10" fill="#F7DC76" />
                      <circle cx="0" cy="-12" r="10" fill="#FDF0A8" />
                      <circle cx="0" cy="1" r="6.5" fill="#9E3B3B" />
                      <circle cx="0" cy="1" r="2.8" fill="#F8D86A" />
                    </g>
                  </g>
                )}

                {okraPhase === 'pod' && (
                  <g>
                    <path d="M0 -8 Q-2 -42 0 -64" stroke="#467841" strokeWidth="6" strokeLinecap="round" fill="none" />
                    <path d="M0 -24 C-24 -40 -36 -24 -26 -16 C-16 -12 -8 -16 0 -24 Z" fill="#5D9652" />
                    <path d="M0 -34 C24 -50 36 -34 26 -26 C16 -22 8 -26 0 -34 Z" fill="#4E8745" />
                    <path
                      d="M-5 -42 C-16 -52 -16 -72 -8 -80 C-2 -70 -2 -54 -3 -42 Z"
                      fill="#68AA52"
                      stroke="#3F7035"
                      strokeWidth="1.5"
                    />
                    <path
                      d="M4 -46 C15 -56 17 -76 9 -84 C2 -74 2 -58 2 -46 Z"
                      fill="#76BA5E"
                      stroke="#3F7035"
                      strokeWidth="1.5"
                    />
                    <circle cx="-22" cy="-70" r="3" fill="#F6C85F" />
                    <circle cx="24" cy="-76" r="3.5" fill="#F6C85F" />
                  </g>
                )}
              </g>
            </g>
          )}
        </g>
        </svg>
      </div>
    </div>
  );
}
