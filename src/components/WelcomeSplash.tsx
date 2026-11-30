import { useState } from 'react';
import { DoorOpen } from 'lucide-react';

interface WelcomeSplashProps {
  onEnter: () => void;
}

/**
 * 《厝咪 ChuMi》開場歡迎頁（Welcome / Splash Screen）
 * 使用純 SVG + CSS Keyframes 呈現三階段「橘貓爬上屋頂」動畫（總長約 2.8 秒）：
 * 1. 0.0s–0.6s：晨光暖暈展開，紅磚木質屋頂浮現
 * 2. 0.6s–2.0s：橘貓由左側屋簷輕巧爬上屋脊，於中央安穩趴下並進入尾巴輕擺與偶爾眨眼循環
 * 3. 2.0s–2.8s：品牌標題「厝咪 ChuMi」、副標與樂齡友善大按鈕「推開家門，進入厝咪」依序淡入
 */
export function WelcomeSplash({ onEnter }: WelcomeSplashProps) {
  const [exiting, setExiting] = useState(false);

  const handleEnter = () => {
    if (exiting) return;
    setExiting(true);
    window.setTimeout(() => {
      onEnter();
    }, 340);
  };

  return (
    <div
      className={`fixed inset-0 z-[70] flex min-h-dvh flex-col items-center justify-between overflow-hidden bg-gradient-to-b from-[#FAF5EC] via-[#F7EBDC] to-[#F1DAC5] px-5 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-[#2C211B] transition-all duration-300 ease-out ${
        exiting ? 'opacity-0 scale-[1.02] pointer-events-none' : 'opacity-100 scale-100'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="厝咪 ChuMi 開場歡迎畫面"
    >
      {/* 右上角低調「跳過動畫」小按鈕 */}
      <div className="flex w-full max-w-md justify-end">
        <button
          type="button"
          onClick={handleEnter}
          className="inline-flex min-h-[44px] items-center rounded-xl px-3.5 py-2 text-sm font-medium text-[#7D6658] transition-colors hover:bg-[#EAD7C4]/60 hover:text-[#3B2C24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E]"
        >
          跳過動畫
        </button>
      </div>

      {/* 中央主視覺：屋頂現身 → 橘貓爬上屋頂並趴下 → 品牌字樣浮現 */}
      <div className="flex w-full max-w-md flex-1 flex-col items-center justify-center">
        <div className="w-full max-w-[340px] sm:max-w-[380px]">
          <svg
            viewBox="0 0 360 280"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="mx-auto block h-auto w-full overflow-visible"
            aria-label="橘貓輕巧爬上溫暖紅磚屋頂並安心趴下的動畫"
          >
            <defs>
              <radialGradient id="splashMorningGlow" cx="50%" cy="46%" r="52%">
                <stop offset="0%" stopColor="#FFE1AC" stopOpacity="0.95" />
                <stop offset="52%" stopColor="#F8C894" stopOpacity="0.42" />
                <stop offset="100%" stopColor="#F5DEC8" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="splashWindowGlow" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFE9AD" />
                <stop offset="100%" stopColor="#F4BE6A" />
              </linearGradient>
              <linearGradient id="splashWall" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFFDF8" />
                <stop offset="100%" stopColor="#F7EBDC" />
              </linearGradient>
            </defs>

            {/* 階段 1a：柔和晨光／暖光暈開（0s–0.75s） */}
            <g className="chumi-anim-glow">
              <circle cx="180" cy="128" r="118" fill="url(#splashMorningGlow)" />
              <circle cx="180" cy="128" r="64" fill="#FFF3D6" opacity="0.52" />
              {/* 柔和遠雲 */}
              <ellipse cx="78" cy="78" rx="28" ry="10" fill="#FFFDF9" opacity="0.72" />
              <ellipse cx="96" cy="72" rx="18" ry="8" fill="#FFFDF9" opacity="0.72" />
              <ellipse cx="278" cy="86" rx="26" ry="9" fill="#FFFDF9" opacity="0.68" />
            </g>

            {/* 階段 1b：紅磚與木質屋頂浮現（0.06s–0.66s） */}
            <g className="chumi-anim-roof">
              {/* 底部柔和投影 */}
              <ellipse cx="180" cy="252" rx="116" ry="11" fill="#D9BFA8" opacity="0.55" />

              {/* 紅磚小煙囪與緩緩升起的暖意小圓煙 */}
              <g>
                <circle cx="248" cy="108" r="5" fill="#FFF8EC" className="chumi-anim-puff-1" />
                <circle cx="255" cy="102" r="4" fill="#FFE8C2" className="chumi-anim-puff-2" />
                <rect x="234" y="114" width="26" height="44" rx="4" fill="#B8543B" />
                <rect x="230" y="110" width="34" height="10" rx="3" fill="#9E422C" />
                <line x1="234" y1="129" x2="260" y2="129" stroke="#9E422C" strokeWidth="1.5" opacity="0.45" />
                <line x1="234" y1="141" x2="260" y2="141" stroke="#9E422C" strokeWidth="1.5" opacity="0.45" />
              </g>

              {/* 房屋米白牆面 */}
              <path
                d="M94 184 H266 V240 C266 247 260 252 253 252 H107 C100 252 94 247 94 240 Z"
                fill="url(#splashWall)"
                stroke="#DFCBB5"
                strokeWidth="2"
              />

              {/* 溫暖透光木框窗（家裡永遠有光） */}
              <g className="chumi-anim-window">
                <rect
                  x="150"
                  y="196"
                  width="60"
                  height="42"
                  rx="7"
                  fill="url(#splashWindowGlow)"
                  stroke="#8D5B3E"
                  strokeWidth="3"
                />
                {/* 窗格十字 */}
                <line x1="180" y1="196" x2="180" y2="238" stroke="#8D5B3E" strokeWidth="2.4" />
                <line x1="150" y1="217" x2="210" y2="217" stroke="#8D5B3E" strokeWidth="2.4" />
                {/* 窗台木條 */}
                <rect x="144" y="237" width="72" height="6" rx="3" fill="#8D5B3E" />
              </g>

              {/* 階段 2a：沿左側屋坡輕巧爬上屋頂的小橘貓（0.6s–1.88s） */}
              <g className="chumi-anim-cat-climb">
                {/* 尾巴微翹保持平衡 */}
                <path
                  d="M150 112 C136 106 130 96 136 86"
                  stroke="#E8873D"
                  strokeWidth="7"
                  strokeLinecap="round"
                />
                {/* 輕巧奔爬的橘貓身體 */}
                <ellipse cx="174" cy="112" rx="22" ry="13" fill="#F09446" />
                {/* 後腳與前腳交替小步伐 */}
                <ellipse cx="158" cy="124" rx="5.5" ry="4.5" fill="#F8C89B" className="chumi-anim-paw-a" />
                <ellipse cx="189" cy="123" rx="5.5" ry="4.5" fill="#F8C89B" className="chumi-anim-paw-b" />
                {/* 抬頭看往屋脊的貓頭與尖耳 */}
                <path d="M180 96 L184 82 L194 92 Z" fill="#F09446" />
                <path d="M196 92 L206 83 L208 97 Z" fill="#F09446" />
                <path d="M183.5 94 L185.8 86 L191.5 92 Z" fill="#FAD2B3" />
                <path d="M198 92 L204 86.5 L205.5 94.5 Z" fill="#FAD2B3" />
                <circle cx="195" cy="102" r="13.5" fill="#F4A056" />
                {/* 額頭虎斑 */}
                <path
                  d="M191 91 V95 M195 90 V95 M199 91 V95"
                  stroke="#C96426"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                {/* 好奇圓眼睛與小鼻 */}
                <circle cx="191.5" cy="102" r="2.1" fill="#3B2418" />
                <circle cx="200.5" cy="102" r="2.1" fill="#3B2418" />
                <circle cx="196.5" cy="105.5" r="1.8" fill="#C85A32" />
              </g>

              {/* 階段 2b：在屋頂中央安穩趴下的經典厝咪 Logo 橘貓（1.78s 起定格 + 擺尾/眨眼） */}
              <g className="chumi-anim-cat-rest">
                {/* 尾巴輕輕擺動 */}
                <g className="chumi-anim-tail">
                  <path
                    d="M214 128 C234 128 244 116 239 102"
                    stroke="#E8873D"
                    strokeWidth="9.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M239 102 C237 97 233 95 230 96"
                    stroke="#F4A056"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                </g>

                {/* 圓滾滾趴臥身體 */}
                <ellipse cx="182" cy="119" rx="38" ry="23" fill="#F09446" />
                {/* 背部暖虎斑條紋 */}
                <path
                  d="M196 101 Q202 108 198 116 M206 104 Q212 111 208 118"
                  stroke="#D97932"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  opacity="0.7"
                />

                {/* 貓耳（含粉色內耳） */}
                <path d="M144 102 L148 80 L166 93 Z" fill="#F09446" />
                <path d="M186 93 L204 80 L208 102 Z" fill="#F09446" />
                <path d="M149.5 98 L152 86.5 L161.5 94 Z" fill="#FAD2B3" />
                <path d="M190.5 94 L200 86.5 L202.5 98 Z" fill="#FAD2B3" />

                {/* 圓圓橘貓頭 */}
                <circle cx="176" cy="109" r="24.5" fill="#F4A056" />

                {/* 額頭經典三道橘貓虎斑 */}
                <path
                  d="M169.5 89 V96 M176 87.5 V95.5 M182.5 89 V96"
                  stroke="#C96426"
                  strokeWidth="3"
                  strokeLinecap="round"
                />

                {/* 腮紅 */}
                <ellipse cx="160" cy="115" rx="4.5" ry="2.6" fill="#E87D58" opacity="0.4" />
                <ellipse cx="192" cy="115" rx="4.5" ry="2.6" fill="#E87D58" opacity="0.4" />

                {/* 溫柔眨眼與微笑小鼻嘴 */}
                <g className="chumi-anim-eyes">
                  <path
                    d="M163.5 109.5 C165.5 106 169.5 106 171.5 109.5"
                    stroke="#3B2418"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  <path
                    d="M180.5 109.5 C182.5 106 186.5 106 188.5 109.5"
                    stroke="#3B2418"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </g>
                <circle cx="176" cy="114.5" r="2.5" fill="#C85A32" />
                <path
                  d="M172.5 118 Q176 121 179.5 118"
                  stroke="#8C4326"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </g>

              {/* 紅磚人字屋頂（主剪影，與 ChuMiLogo 一致） */}
              <path
                d="M64 185 L180 120 L296 185"
                stroke="#C45638"
                strokeWidth="20"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* 屋瓦細緻暖色高光 */}
              <path
                d="M78 179 L180 122 L282 179"
                stroke="#D96D4B"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.55"
              />
              {/* 木質屋簷橫樑 */}
              <path
                d="M84 189 L180 135 L276 189"
                stroke="#8D5B3E"
                strokeWidth="9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* 橘貓雙隻圓圓前爪安穩搭在屋脊上（覆蓋屋頂頂端，形成趴在屋頂的經典視覺） */}
              <g className="chumi-anim-cat-rest">
                <ellipse cx="160" cy="131" rx="9.5" ry="6.8" fill="#F8C89B" stroke="#E09458" strokeWidth="1.5" />
                <ellipse cx="192" cy="131" rx="9.5" ry="6.8" fill="#F8C89B" stroke="#E09458" strokeWidth="1.5" />
              </g>
            </g>
          </svg>
        </div>

        {/* 階段 3：品牌標題與副標優雅浮現（2.0s–2.8s） */}
        <div className="mt-4 text-center space-y-2.5">
          <h1 className="chumi-anim-title text-[36px] sm:text-[40px] font-bold tracking-tight text-[#2C211B] leading-tight">
            厝咪 ChuMi
          </h1>
          <p className="chumi-anim-subtitle text-[19px] sm:text-[20px] font-medium text-[#6B5446] tracking-wide">
            屋頂上有貓，家裡永遠有光
          </p>
        </div>
      </div>

      {/* 底部樂齡友善大按鈕（動畫播放完畢後淡入） */}
      <div className="chumi-anim-cta w-full max-w-md pb-4 pt-6">
        <button
          type="button"
          onClick={handleEnter}
          className="flex min-h-[60px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#D4653E] px-6 py-4 text-[19px] font-bold text-[#FFFDF9] shadow-[0_12px_28px_-8px_rgba(181,79,44,0.45)] transition-all hover:bg-[#BE5531] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F3DEC9]"
        >
          <DoorOpen className="h-6 w-6 shrink-0" />
          <span>推開家門，進入厝咪</span>
        </button>
      </div>
    </div>
  );
}
