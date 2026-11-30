interface ChuMiLogoProps {
  size?: number;
  className?: string;
}

/**
 * 厝咪 ChuMi 品牌標誌：一隻橘貓安心趴在溫暖的紅磚與木質屋頂上
 */
export function ChuMiLogo({ size = 40, className = '' }: ChuMiLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="厝咪 ChuMi 屋頂橘貓標誌"
    >
      {/* 溫暖米杏底圓 */}
      <rect x="2" y="2" width="60" height="60" rx="18" fill="#F6E8D7" />

      {/* 小煙囪（紅磚） */}
      <rect x="42" y="22" width="7" height="12" rx="1.5" fill="#B8543B" />
      <rect x="41" y="21" width="9" height="3" rx="1" fill="#9E422C" />

      {/* 趴在屋頂上的橘貓身體與尾巴 */}
      <path
        d="M42 32C47 32 49.5 29 48.5 26"
        stroke="#E8873D"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <ellipse cx="32" cy="29.5" rx="11.5" ry="7.2" fill="#F09446" />

      {/* 橘貓頭與尖耳 */}
      <path d="M21 24.5L22.2 18.2L27.5 21.8Z" fill="#F09446" />
      <path d="M33.2 21.8L38.3 18.2L39.6 24.5Z" fill="#F09446" />
      <path d="M22.7 23.2L23.4 20.1L26.2 22Z" fill="#FAD2B3" />
      <path d="M34.5 22L37.3 20.1L38 23.2Z" fill="#FAD2B3" />

      <circle cx="30.3" cy="26.5" r="7.5" fill="#F4A056" />

      {/* 額頭橘貓虎斑 */}
      <path
        d="M28.3 20.4V22.5M30.3 19.9V22.4M32.3 20.4V22.5"
        stroke="#C96426"
        strokeWidth="1.4"
        strokeLinecap="round"
      />

      {/* 微笑瞇瞇眼與小鼻子 */}
      <path
        d="M26.6 26.5C27.2 25.5 28.4 25.5 29 26.5"
        stroke="#3B2418"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M31.6 26.5C32.2 25.5 33.4 25.5 34 26.5"
        stroke="#3B2418"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="30.3" cy="28.1" r="1.1" fill="#C85A32" />

      {/* 雙隻圓圓前爪搭在屋脊上 */}
      <ellipse cx="25.5" cy="33.2" rx="2.8" ry="2.1" fill="#F8C89B" />
      <ellipse cx="35.1" cy="33.2" rx="2.8" ry="2.1" fill="#F8C89B" />

      {/* 紅磚人字屋頂 */}
      <path
        d="M10 43.5L32 29.5L54 43.5"
        stroke="#C45638"
        strokeWidth="6.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* 木質屋簷橫樑 */}
      <path
        d="M15 44.5L32 33.8L49 44.5"
        stroke="#8D5B3E"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* 屋簷下方溫暖米白牆面與透光小窗 */}
      <path d="M18 44.5H46V53.5C46 55.1 44.7 56.5 43 56.5H21C19.3 56.5 18 55.1 18 53.5V44.5Z" fill="#FFFBF5" />
      <rect x="27" y="46.5" width="10" height="7.5" rx="1.8" fill="#F8D286" stroke="#8D5B3E" strokeWidth="1.4" />
      <line x1="32" y1="46.5" x2="32" y2="54" stroke="#8D5B3E" strokeWidth="1.2" />
    </svg>
  );
}
