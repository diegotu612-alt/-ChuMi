import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCw } from 'lucide-react';
import {
  FamilyMemberRecord,
  getMemberAvatarColors,
  getMemberAvatarLabel,
} from '../store/mockDb';

interface InteractiveGlobeProps {
  members: FamilyMemberRecord[];
  selectedMemberId: string;
  membersWithSnapshots?: Set<string>;
  onSelectMember: (memberId: string) => void;
  onGlobeInteract: () => void;
}

const DEG2RAD = Math.PI / 180;
const CX = 200;
const CY = 185;
const R = 144;

/** 簡化亞太與澳洲大陸輪廓（經度, 緯度） */
const LAND_POLYGONS: [number, number][][] = [
  // 東亞與東南亞大陸
  [
    [102, 42],
    [114, 41],
    [122, 39],
    [126, 35],
    [121, 31],
    [120, 26],
    [114, 22],
    [108, 21],
    [109, 12],
    [104, 10],
    [101, 14],
    [98, 20],
    [96, 29],
    [102, 42],
  ],
  // 台灣本島
  [
    [121.6, 25.3],
    [122.0, 24.4],
    [121.3, 22.8],
    [120.7, 21.9],
    [120.1, 23.0],
    [120.6, 24.5],
    [121.6, 25.3],
  ],
  // 日本列島簡化
  [
    [131, 32],
    [136, 34],
    [140, 36],
    [142, 41],
    [139, 41],
    [135, 36],
    [130, 33],
    [131, 32],
  ],
  // 菲律賓群島簡化
  [
    [120, 18],
    [123, 15],
    [125, 10],
    [122, 8],
    [119, 13],
    [120, 18],
  ],
  // 印尼群島簡化
  [
    [106, -6],
    [115, -8],
    [124, -9],
    [122, -6],
    [114, -5],
    [106, -6],
  ],
  // 澳洲大陸
  [
    [114, -22],
    [122, -17],
    [131, -12],
    [136, -13],
    [142, -11],
    [146, -18],
    [153, -27],
    [151, -35],
    [145, -38],
    [137, -35],
    [129, -32],
    [116, -34],
    [114, -27],
    [114, -22],
  ],
  // 紐西蘭簡化
  [
    [173, -35],
    [177, -39],
    [172, -44],
    [168, -46],
    [171, -41],
    [173, -35],
  ],
  // 北美洲西岸簡化（含舊金山灣區）
  [
    [-142, 60],
    [-130, 54],
    [-124, 48],
    [-124, 40],
    [-122, 37],
    [-117, 32],
    [-108, 24],
    [-98, 28],
    [-92, 42],
    [-104, 54],
    [-124, 62],
    [-142, 60],
  ],
];

function projectPoint(
  latDeg: number,
  lngDeg: number,
  centerLatDeg: number,
  centerLngDeg: number
): { x: number; y: number; visible: boolean; depth: number } {
  const lat = latDeg * DEG2RAD;
  const lng = lngDeg * DEG2RAD;
  const cLat = centerLatDeg * DEG2RAD;
  const cLng = centerLngDeg * DEG2RAD;

  const dLng = lng - cLng;
  const cosC =
    Math.sin(cLat) * Math.sin(lat) + Math.cos(cLat) * Math.cos(lat) * Math.cos(dLng);

  const x = CX + R * Math.cos(lat) * Math.sin(dLng);
  const y =
    CY -
    R * (Math.cos(cLat) * Math.sin(lat) - Math.sin(cLat) * Math.cos(lat) * Math.cos(dLng));

  return { x, y, visible: cosC >= -0.05, depth: cosC };
}

function buildProjectedPath(
  points: [number, number][],
  cLat: number,
  cLng: number,
  closePath = false
): string {
  let d = '';
  let started = false;
  for (const [lng, lat] of points) {
    const p = projectPoint(lat, lng, cLat, cLng);
    if (p.depth > -0.1) {
      d += `${started ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)} `;
      started = true;
    } else {
      started = false;
    }
  }
  if (closePath && started) d += 'Z';
  return d;
}

function interpolateArc(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
  steps = 22
): [number, number][] {
  // 跨國際換日線時走太平洋最短航線（例如花蓮 121.6 → 舊金山 -122.42）
  const deltaLng = ((lng2 - lng1 + 540) % 360) - 180;
  const pts: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const lat = lat1 + (lat2 - lat1) * t;
    let lng = lng1 + deltaLng * t;
    if (lng > 180) lng -= 360;
    if (lng < -180) lng += 360;
    pts.push([lng, lat]);
  }
  return pts;
}

/**
 * 無框羽化全幅互動地球儀：
 * - 拖曳旋轉僅觸發輕度活動（onGlobeInteract）
 * - 點擊地球儀城市頭像節點直接開啟該成員生活快照檢視器
 * - 台灣五城（台北、台中、台南、高雄、花蓮）保留完整防重疊徑向偏移
 */
export function InteractiveGlobe({
  members,
  selectedMemberId,
  membersWithSnapshots,
  onSelectMember,
  onGlobeInteract,
}: InteractiveGlobeProps) {
  // 預設視角對準東亞與澳洲之間（看得到花蓮、台北、雪梨）
  const [rotLng, setRotLng] = useState(134);
  const [rotLat, setRotLat] = useState(-4);
  const [failedAvatars, setFailedAvatars] = useState<Record<string, boolean>>({});
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origLng: number;
    origLat: number;
    moved: boolean;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    origLng: 134,
    origLat: -4,
    moved: false,
  });

  useEffect(() => {
    const target = members.find((m) => m.id === selectedMemberId);
    if (!target) return;
    const targetLng = target.city_lng;
    const targetLat = Math.max(-28, Math.min(28, target.city_lat * 0.65));
    setRotLng(targetLng);
    setRotLat(targetLat);
  }, [selectedMemberId, members]);

  const graticulePaths = useMemo(() => {
    const paths: string[] = [];
    for (let lat = -60; lat <= 60; lat += 30) {
      const line: [number, number][] = [];
      for (let lng = -180; lng <= 180; lng += 12) {
        line.push([lng, lat]);
      }
      const d = buildProjectedPath(line, rotLat, rotLng);
      if (d) paths.push(d);
    }
    for (let lng = -180; lng < 180; lng += 30) {
      const line: [number, number][] = [];
      for (let lat = -75; lat <= 75; lat += 10) {
        line.push([lng, lat]);
      }
      const d = buildProjectedPath(line, rotLat, rotLng);
      if (d) paths.push(d);
    }
    return paths;
  }, [rotLat, rotLng]);

  const landPaths = useMemo(
    () => LAND_POLYGONS.map((poly) => buildProjectedPath(poly, rotLat, rotLng, true)),
    [rotLat, rotLng]
  );

  const memberArcs = useMemo(() => {
    const hub =
      members.find((m) => m.id === 'mem_elder_hualien') ??
      members.find((m) => m.role === 'elder');
    if (!hub) return [];
    return members
      .filter((m) => m.id !== hub.id)
      .map((other) => ({
        id: `${hub.id}-${other.id}`,
        d: buildProjectedPath(
          interpolateArc(hub.city_lat, hub.city_lng, other.city_lat, other.city_lng),
          rotLat,
          rotLng
        ),
      }));
  }, [members, rotLat, rotLng]);

  const projectedMembers = useMemo(() => {
    // 台灣 5 城與鄰近東京皆採徑向防重疊偏移（確保任兩點距 ≥ 68px，選取放大時城市標籤仍不重疊）
    const CITY_OFFSETS: Record<string, [number, number]> = {
      台北市: [-16, -58],
      台中市: [-74, -12],
      台南市: [-58, 56],
      高雄市: [14, 72],
      花蓮市: [56, 14],
      東京: [38, -28],
    };

    const citySeenCount = new Map<string, number>();

    return members.map((m) => {
      const p = projectPoint(m.city_lat, m.city_lng, rotLat, rotLng);
      const [baseX, baseY] = CITY_OFFSETS[m.city] ?? [0, 0];
      const sameCityIdx = citySeenCount.get(m.city) ?? 0;
      citySeenCount.set(m.city, sameCityIdx + 1);

      const fanX =
        sameCityIdx === 0
          ? 0
          : (sameCityIdx % 2 === 1 ? 1 : -1) * Math.ceil(sameCityIdx / 2) * 34;
      const fanY = sameCityIdx === 0 ? 0 : sameCityIdx * -18;

      return {
        member: m,
        x: p.x + baseX + fanX,
        y: p.y + baseY + fanY,
        rawX: p.x,
        rawY: p.y,
        visible: p.visible,
      };
    });
  }, [members, rotLat, rotLng]);

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origLng: rotLng,
      origLat: rotLat,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      dragRef.current.moved = true;
    }
    const nextLng = dragRef.current.origLng - dx * 0.42;
    const nextLat = Math.max(-52, Math.min(52, dragRef.current.origLat + dy * 0.35));
    setRotLng(nextLng);
    setRotLat(nextLat);
  };

  const handlePointerUp = () => {
    if (dragRef.current.active && dragRef.current.moved) {
      onGlobeInteract();
    }
    dragRef.current.active = false;
  };

  const resetGlobeView = () => {
    setRotLng(134);
    setRotLat(-4);
    onGlobeInteract();
  };

  return (
    <div className="relative flex h-full w-full items-center justify-center select-none">
      <svg
        viewBox="0 0 400 370"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="mx-auto block h-full max-h-[540px] w-full max-w-[540px] touch-none cursor-grab active:cursor-grabbing"
        aria-label="可拖曳旋轉的跨世代家族地球儀"
      >
        <defs>
          <radialGradient id="globeAtmosphere" cx="50%" cy="50%" r="50%">
            <stop offset="68%" stopColor="#F5DFC4" stopOpacity="0.48" />
            <stop offset="86%" stopColor="#F5DFC4" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#F5DFC4" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="globeOcean" cx="35%" cy="32%" r="72%">
            <stop offset="0%" stopColor="#FFFDF8" />
            <stop offset="64%" stopColor="#F1E3D1" />
            <stop offset="100%" stopColor="#DEC4A7" />
          </radialGradient>
          <linearGradient id="storyRingGrad" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#C94B2B" />
            <stop offset="50%" stopColor="#E67D46" />
            <stop offset="100%" stopColor="#F7C278" />
          </linearGradient>
          <filter id="globePinShadow" x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="0" dy="3" stdDeviation="3.5" floodColor="#6E4427" floodOpacity="0.18" />
          </filter>
          <filter id="storyRingGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="2.4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <clipPath id="globeClip">
            <circle cx={CX} cy={CY} r={R} />
          </clipPath>
          <clipPath id="globeAvatarClipNormal">
            <circle cx="0" cy="0" r="15" />
          </clipPath>
          <clipPath id="globeAvatarClipSelected">
            <circle cx="0" cy="0" r="17.5" />
          </clipPath>
        </defs>

        {/* 柔和羽化大氣光暈 */}
        <circle cx={CX} cy={CY} r={R + 34} fill="url(#globeAtmosphere)" />
        {/* 地球主球體（柔和無硬邊感） */}
        <circle
          cx={CX}
          cy={CY}
          r={R}
          fill="url(#globeOcean)"
          stroke="#D7BDA0"
          strokeWidth="1.2"
          filter="url(#globePinShadow)"
        />

        <g clipPath="url(#globeClip)">
          {/* 經緯線 */}
          {graticulePaths.map((d, idx) => (
            <path
              key={`grat-${idx}`}
              d={d}
              fill="none"
              stroke="#CFAF8E"
              strokeWidth="0.9"
              strokeDasharray="3 4"
              opacity="0.62"
            />
          ))}

          {/* 陸地輪廓 */}
          {landPaths.map(
            (d, idx) =>
              d && (
                <path
                  key={`land-${idx}`}
                  d={d}
                  fill="#C4D6B8"
                  stroke="#9CB390"
                  strokeWidth="1"
                  opacity="0.92"
                />
              )
          )}

          {/* 家族連結弧線 */}
          {memberArcs.map(
            (arc) =>
              arc.d && (
                <path
                  key={arc.id}
                  d={arc.d}
                  fill="none"
                  stroke="#D4653E"
                  strokeWidth="2.2"
                  strokeDasharray="5 4"
                  strokeLinecap="round"
                  opacity="0.86"
                />
              )
          )}
        </g>

        {/* 家族成員脫敏城市頭像節點（包含尚未發布生活快照的已核准成員） */}
        {projectedMembers.map(({ member, x, y, rawX, rawY, visible }) => {
          if (!visible) return null;
          const isSelected = member.id === selectedMemberId;
          const hasStory = membersWithSnapshots ? membersWithSnapshots.has(member.id) : false;
          const shortAvatar = getMemberAvatarLabel(member);
          const palette = getMemberAvatarColors(member.id);
          const avatarR = isSelected ? 17.5 : 15;
          const showAvatarImage = Boolean(member.avatar_url) && !failedAvatars[member.id];

          return (
            <g
              key={member.id}
              onClick={(e) => {
                e.stopPropagation();
                if (dragRef.current.moved) return;
                onSelectMember(member.id);
              }}
              className="cursor-pointer focus:outline-none"
              role="button"
              tabIndex={0}
              aria-label={
                hasStory
                  ? `查看${member.display_name}（${member.city}）的生活快照`
                  : `查看${member.display_name}（${member.city}）的近況`
              }
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectMember(member.id);
                }
              }}
            >
              {/* 指向真實脫敏座標的小引線 */}
              {(x !== rawX || y !== rawY) && (
                <line
                  x1={rawX}
                  y1={rawY}
                  x2={x}
                  y2={y}
                  stroke={hasStory ? '#B54F2C' : '#A6876C'}
                  strokeWidth="1.2"
                  opacity={hasStory ? '0.62' : '0.5'}
                />
              )}
              <circle cx={rawX} cy={rawY} r="3.2" fill={hasStory ? '#B54F2C' : '#9B7B5E'} />

              <g transform={`translate(${x}, ${y})`}>
                {/* 透明擴大觸控熱區，讓長輩在手機上點擊城市頭像更順手 */}
                <circle cx="0" cy="6" r="27" fill="transparent" />
                {/* 外框區分：有快照顯示溫暖發光外框；尚未發布顯示柔和常態外框 */}
                {hasStory ? (
                  <>
                    <circle
                      cx="0"
                      cy="0"
                      r={isSelected ? 22.5 : 19.5}
                      fill="none"
                      stroke="#E98249"
                      strokeWidth="3.2"
                      opacity="0.34"
                      filter="url(#storyRingGlow)"
                    />
                    <circle
                      cx="0"
                      cy="0"
                      r={isSelected ? 21.8 : 19}
                      fill="none"
                      stroke="url(#storyRingGrad)"
                      strokeWidth="2.8"
                      opacity="0.98"
                    />
                  </>
                ) : (
                  <circle
                    cx="0"
                    cy="0"
                    r={isSelected ? 21 : 18.2}
                    fill="#FFFDF9"
                    fillOpacity="0.82"
                    stroke={isSelected ? '#D4653E' : '#C9AE92'}
                    strokeWidth={isSelected ? '2.4' : '1.8'}
                  />
                )}

                {/* 暖色圓形頭像底層（亦作為載入中與退回機制底色） */}
                <circle
                  cx="0"
                  cy="0"
                  r={avatarR}
                  fill={palette.fill}
                  stroke="#FFFDF9"
                  strokeWidth="2"
                  filter="url(#globePinShadow)"
                />

                {showAvatarImage ? (
                  <image
                    href={member.avatar_url!}
                    x={-avatarR}
                    y={-avatarR}
                    width={avatarR * 2}
                    height={avatarR * 2}
                    preserveAspectRatio="xMidYMid slice"
                    clipPath={
                      isSelected
                        ? 'url(#globeAvatarClipSelected)'
                        : 'url(#globeAvatarClipNormal)'
                    }
                    onError={() =>
                      setFailedAvatars((prev) => ({
                        ...prev,
                        [member.id]: true,
                      }))
                    }
                  />
                ) : (
                  <text
                    x="0"
                    y="4.5"
                    textAnchor="middle"
                    fill="#FFFDF9"
                    fontSize={isSelected ? '12' : '11'}
                    fontWeight="700"
                  >
                    {shortAvatar}
                  </text>
                )}

                {/* 頭像內圈細白邊，讓圖片與外環之間乾淨分明 */}
                <circle
                  cx="0"
                  cy="0"
                  r={avatarR}
                  fill="none"
                  stroke="#FFFDF9"
                  strokeWidth="1.8"
                />

                {/* 城市名羽化浮動標籤 */}
                <g transform={`translate(0, ${isSelected ? 31 : 28})`}>
                  <rect
                    x="-28"
                    y="-9.5"
                    width="56"
                    height="18"
                    rx="9"
                    fill="#FFFDF9"
                    fillOpacity="0.9"
                    filter="url(#globePinShadow)"
                  />
                  <text
                    x="0"
                    y="3"
                    textAnchor="middle"
                    fill="#3B2C24"
                    fontSize="10.5"
                    fontWeight="700"
                  >
                    {member.city}
                  </text>
                </g>
              </g>
            </g>
          );
        })}
      </svg>

      {/* 左下柔和浮動「看全家族」重置視角小鈕 */}
      <button
        type="button"
        onClick={resetGlobeView}
        aria-label="重置地球儀視角看全家族"
        className="absolute bottom-[102px] left-4 sm:left-6 z-20 inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#FFFDF9]/78 px-4 py-2 text-sm font-bold text-[#6E4530] shadow-[0_8px_24px_rgba(88,54,32,0.12)] backdrop-blur-md ring-1 ring-white/65 transition-transform hover:bg-[#FFFDF9]/95 active:scale-[0.96] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4653E]"
      >
        <RotateCw className="h-4 w-4 shrink-0 text-[#B54F2C]" />
        <span>看全家族</span>
      </button>
    </div>
  );
}
