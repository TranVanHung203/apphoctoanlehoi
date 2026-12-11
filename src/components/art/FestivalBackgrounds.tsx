import React from 'react';
import type { CompletedAreas } from '../../game/types';

/**
 * Shared Ocean-Math-inspired 2D flat-vector Northwest Vietnam festival landscape elements:
 * - Lineless / soft-bevel vector craft with crisp value contrast and gentle atmospheric depth
 * - Physically grounded stilt houses, trees, poles, stalls, props, and contact shadows
 * - Back-facing / distant secondary characters dressed in authentic Thai ethnic attire
 */

function HoaBanBranch({
  x,
  y,
  scale = 1,
  flip = false,
}: {
  x: number;
  y: number;
  scale?: number;
  flip?: boolean;
}) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${flip ? -scale : scale}, ${scale})`}>
      {/* Woody curving branch with subtle top highlight */}
      <path
        d="M-6 78 Q28 48 62 24 Q94 4 128 -2"
        stroke="#6B422B"
        strokeWidth="8"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M-4 76 Q30 46 62 23 Q94 3 126 -3"
        stroke="#8A593D"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M40 36 Q48 14 66 2" stroke="#6B422B" strokeWidth="4.5" strokeLinecap="round" fill="none" />
      <path d="M74 17 Q94 28 112 31" stroke="#6B422B" strokeWidth="4" strokeLinecap="round" fill="none" />

      {/* Authentic two-lobed heart-shaped Lá Ban leaves */}
      <g transform="translate(30, 48) rotate(-26)">
        <path
          d="M0 0 C-10 -6 -13 -16 -3 -16 C-1 -16 0 -13 0 -11 C0 -13 1 -16 3 -16 C13 -16 10 -6 0 0 Z"
          fill="#5AA832"
        />
        <path d="M0 0 L0 -10" stroke="#8AD15E" strokeWidth="1.2" strokeLinecap="round" />
      </g>
      <g transform="translate(88, 25) rotate(128)">
        <path
          d="M0 0 C-9 -6 -12 -15 -3 -15 C-1 -15 0 -12 0 -10 C0 -12 1 -15 3 -15 C12 -15 9 -6 0 0 Z"
          fill="#67B83C"
        />
        <path d="M0 0 L0 -9" stroke="#9CE070" strokeWidth="1.2" strokeLinecap="round" />
      </g>

      {/* 5-petal Hoa Ban blossoms (clean flat-vector petals with magenta-pink veins) */}
      {[
        { cx: 56, cy: 14, s: 1.02 },
        { cx: 92, cy: 6, s: 0.9 },
        { cx: 116, cy: 2, s: 1.06 },
        { cx: 106, cy: 30, s: 0.86 },
        { cx: 22, cy: 34, s: 0.82 },
      ].map((f, idx) => (
        <g key={idx} transform={`translate(${f.cx}, ${f.cy}) scale(${f.s})`}>
          {[0, 72, 144, 216, 288].map((deg) => (
            <g key={deg} transform={`rotate(${deg})`}>
              <ellipse cx="0" cy="-8.5" rx="4.8" ry="7.8" fill="#FFFFFF" />
              <ellipse cx="0" cy="-7" rx="2.6" ry="5" fill="#FCE7F3" opacity="0.8" />
            </g>
          ))}
          <circle cx="0" cy="0" r="3.8" fill="#EC4899" opacity="0.88" />
          <circle cx="0" cy="0" r="1.7" fill="#FDE047" />
        </g>
      ))}
    </g>
  );
}

/**
 * Grounded Hoa Ban tree with contoured grass mound & contact shadow at local (x, y) base origin.
 * The trunk base sits squarely at local (0, 0) so placement on any terrain contour never floats.
 */
function GroundedHoaBanTree({
  x,
  y,
  scale = 1,
  highlight = false,
}: {
  x: number;
  y: number;
  scale?: number;
  highlight?: boolean;
}) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {/* Soft ground shadow anchored to meadow */}
      <ellipse cx="0" cy="2" rx="34" ry="9" fill="#529447" opacity="0.45" />
      {highlight && <circle cx="0" cy="-64" r="66" fill="#FEF9C3" opacity="0.62" filter="url(#softGlow)" />}

      {/* Organic tapered trunk & main branches rooted at y=0 */}
      <path
        d="M-7 2 Q-5 -24 -6 -48 L6 -48 Q5 -24 7 2 Z"
        fill="#754A33"
      />
      <path d="M-2 0 Q-1 -24 -2 -48 L3 -48 Q2 -24 3 0 Z" fill="#8C5B40" opacity="0.65" />
      <path d="M-2 -42 Q-18 -58 -26 -68" stroke="#754A33" strokeWidth="6" strokeLinecap="round" fill="none" />
      <path d="M2 -44 Q18 -60 28 -70" stroke="#754A33" strokeWidth="5.5" strokeLinecap="round" fill="none" />

      {/* Layered soft botanical blossom canopy (white & blush-pink) */}
      <circle cx="-26" cy="-66" r="24" fill="#FCE7F3" />
      <circle cx="26" cy="-64" r="23" fill="#FCE7F3" />
      <circle cx="0" cy="-80" r="30" fill="#FFF1F7" />
      <circle cx="-16" cy="-72" r="21" fill="#FFFFFF" />
      <circle cx="16" cy="-70" r="20" fill="#FFFFFF" />
      <circle cx="0" cy="-60" r="22" fill="#FFFFFF" />

      {/* Subtle green Lá Ban accents peeking through blossoms */}
      <ellipse cx="-24" cy="-54" rx="7" ry="4" transform="rotate(-24 -24 -54)" fill="#65A30D" />
      <ellipse cx="24" cy="-52" rx="7" ry="4" transform="rotate(22 24 -52)" fill="#65A30D" />
      <ellipse cx="4" cy="-96" rx="6" ry="3.5" transform="rotate(-12 4 -96)" fill="#84CC16" />

      {/* Blossom pink centers */}
      {[
        [-18, -74, 4.2],
        [4, -84, 4.8],
        [21, -69, 4],
        [-28, -62, 3.6],
        [10, -61, 3.8],
        [-4, -64, 4],
      ].map(([cx, cy, r], idx) => (
        <g key={idx}>
          <circle cx={cx} cy={cy} r={r} fill="#F472B6" opacity="0.85" />
          <circle cx={cx} cy={cy} r={r * 0.42} fill="#FDE047" />
        </g>
      ))}

      {/* Small grass tufts around roots to anchor firmly */}
      <path d="M-12 3 Q-9 -4 -6 3 M4 3 Q8 -5 11 3" stroke="#4D8C3F" strokeWidth="2.5" strokeLinecap="round" fill="none" />
    </g>
  );
}

/**
 * Physically grounded Thai Stilt House (Nhà sàn dân tộc Thái) in clean 3/4 flat-vector perspective.
 * Local origin (0, 0) is the bottom center of its earthen/grassy terrace base!
 * All stilts, crossbeams, and the wooden stair ladder connect directly onto the solid terrace so it NEVER floats.
 */
function ThaiStiltHouse({
  x,
  y,
  scale = 1,
  terraceColor = '#73B965',
  terraceHighlight = '#8AD078',
}: {
  x: number;
  y: number;
  scale?: number;
  terraceColor?: string;
  terraceHighlight?: string;
}) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {/* Grounded hillside terrace / earthen pad integrated into the hill */}
      <ellipse cx="0" cy="6" rx="108" ry="20" fill={terraceColor} />
      <ellipse cx="0" cy="2" rx="96" ry="13" fill={terraceHighlight} />
      {/* Soft under-house ground shadow cast beneath the stilt deck */}
      <ellipse cx="2" cy="1" rx="76" ry="9" fill="#467E45" opacity="0.42" />

      {/* Back row stilts (darker for depth) anchored into ground */}
      <rect x="-56" y="-44" width="8" height="44" rx="2" fill="#523527" />
      <rect x="64" y="-50" width="8" height="44" rx="2" fill="#523527" />

      {/* Horizontal timber tie-beams between stilts */}
      <rect x="-62" y="-22" width="102" height="5" rx="2" fill="#5E3D2D" />
      <polygon points="40,-22 76,-30 76,-25 40,-17" fill="#4C3022" />

      {/* Front row stilts planted onto flat stone footings on the terrace */}
      {[-66, -24, 18, 42].map((sx, idx) => (
        <g key={idx}>
          <ellipse cx={sx + 4.5} cy="2" rx="8" ry="3" fill="#9CA3AF" />
          <rect x={sx} y="-46" width="9" height="48" rx="2" fill="#6D4836" />
        </g>
      ))}
      {/* Rightmost side stilt matching 3/4 side wall */}
      <g>
        <ellipse cx="77" cy="-4" rx="7.5" ry="2.8" fill="#9CA3AF" />
        <rect x="72" y="-54" width="9" height="50" rx="2" fill="#5A3A2B" />
      </g>

      {/* 3/4 Floor deck matching exact 3/4 wall alignment */}
      <polygon points="-76,-46 46,-46 84,-55 84,-61 46,-52 -76,-52" fill="#7D5139" />
      <rect x="-76" y="-52" width="122" height="7" rx="1.5" fill="#946246" />
      <polygon points="46,-52 84,-61 84,-54 46,-45" fill="#704630" />

      {/* Bamboo walls (3/4 front & shaded side) */}
      <polygon points="-68,-52 42,-52 42,-92 -68,-92" fill="#ECD2A3" />
      <polygon points="42,-52 78,-61 78,-98 42,-92" fill="#D2B27E" />
      {/* Subtle woven bamboo wall strips */}
      <g stroke="#DFC08D" strokeWidth="1.5" opacity="0.65">
        <line x1="-66" y1="-65" x2="40" y2="-65" />
        <line x1="-66" y1="-78" x2="40" y2="-78" />
      </g>

      {/* Recessed windows with wooden frame & interior depth */}
      {[-48, -6].map((wx, idx) => (
        <g key={idx}>
          <rect x={wx} y="-83" width="22" height="19" rx="2" fill="#8B5A3C" />
          <rect x={wx + 2.5} y="-80.5" width="17" height="14" rx="1" fill="#4B3123" />
          <line x1={wx + 11} y1="-80.5" x2={wx + 11} y2="-66.5" stroke="#8B5A3C" strokeWidth="2" />
        </g>
      ))}
      {/* Side window */}
      <polygon points="53,-83 69,-86 69,-71 53,-68" fill="#4B3123" />

      {/* Grounded wooden access ladder (Cầu thang nhà sàn) leaning from front deck to stone step */}
      <g>
        <ellipse cx="-26" cy="5" rx="14" ry="4" fill="#9CA3AF" />
        <line x1="-22" y1="-48" x2="-34" y2="4" stroke="#784C35" strokeWidth="4" strokeLinecap="round" />
        <line x1="-10" y1="-48" x2="-22" y2="4" stroke="#784C35" strokeWidth="4" strokeLinecap="round" />
        {[0.22, 0.44, 0.66, 0.86].map((t, idx) => {
          const rx = -22 - t * 12;
          const ry = -48 + t * 52;
          return <line key={idx} x1={rx} y1={ry} x2={rx + 12} y2={ry} stroke="#9A6445" strokeWidth="3" strokeLinecap="round" />;
        })}
      </g>

      {/* Subtle shadow under roof eaves */}
      <polygon points="-68,-92 42,-92 78,-98 78,-93 42,-87 -68,-87" fill="#B59261" opacity="0.65" />

      {/* Thatch Roof with clean layered ridges & authentic Khau Cút gable ornaments */}
      <polygon points="-82,-86 -14,-128 52,-86" fill="#A97449" />
      <polygon points="-14,-128 52,-86 90,-95 28,-132" fill="#8C5C38" />
      {/* Clean thatch horizontal texture bands */}
      <line x1="-54" y1="-102" x2="26" y2="-102" stroke="#96633D" strokeWidth="2" opacity="0.65" />
      <line x1="-38" y1="-114" x2="10" y2="-114" stroke="#96633D" strokeWidth="2" opacity="0.65" />
      {/* Ridge beam */}
      <line x1="-14" y1="-128" x2="28" y2="-132" stroke="#684127" strokeWidth="4" strokeLinecap="round" />
      {/* Traditional Khau Cút crossed horn finials */}
      <path d="M-22 -137 L-6 -121 M-6 -137 L-22 -121" stroke="#5E3A24" strokeWidth="4.2" strokeLinecap="round" />
      <path d="M20 -141 L36 -125 M36 -141 L20 -125" stroke="#5E3A24" strokeWidth="3.8" strokeLinecap="round" />
    </g>
  );
}

/**
 * Distant / Back-facing secondary festival guest dressed in authentic Thai ethnic traditional attire.
 * Local origin (0, 0) is at ground contact between feet (grounded on elliptical contact shadow).
 * Zero facial features, zero names, zero dialogue.
 */
function DistantFestivalGuest({
  x,
  y,
  scale = 1,
  variant = 'female-white',
}: {
  x: number;
  y: number;
  scale?: number;
  variant?: 'female-white' | 'female-pink' | 'male-indigo';
}) {
  const isMale = variant === 'male-indigo';
  const topColor =
    variant === 'female-white'
      ? '#FFFDF9'
      : variant === 'female-pink'
        ? '#EC4899'
        : '#18181B';
  const sashColor = variant === 'female-pink' ? '#10B981' : '#22A84A';
  const accentColor = variant === 'female-pink' ? '#FDE047' : '#EC4899';

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {/* Contact shadow directly under shoes */}
      <ellipse cx="0" cy="1" rx="14" ry="4.5" fill="#3F6212" opacity="0.32" />

      {/* Shoes */}
      <ellipse cx="-5.5" cy="-1.5" rx="4.5" ry="2.5" fill="#111827" />
      <ellipse cx="5.5" cy="-1.5" rx="4.5" ry="2.5" fill="#111827" />

      {/* Lower body: Women wear long black Váy Thái; Men wear black traditional trousers */}
      {isMale ? (
        <>
          <rect x="-8.5" y="-22" width="7" height="20" rx="2.5" fill="#18181B" />
          <rect x="1.5" y="-22" width="7" height="20" rx="2.5" fill="#18181B" />
          <path d="M-9 -25 L9 -25 L8.5 -18 L-8.5 -18 Z" fill="#18181B" />
        </>
      ) : (
        <>
          {/* Long black Váy Thái skirt reaching near ankles */}
          <path d="M-10 -26 L10 -26 L12.5 -4 L-12.5 -4 Z" fill="#18181B" />
          {/* Traditional subtle woven hem stripe at bottom of skirt */}
          <path d="M-12.2 -7 L12.2 -7 L12.5 -4 L-12.5 -4 Z" fill={accentColor} opacity="0.7" />
        </>
      )}

      {/* Arms / Sleeves */}
      {isMale ? (
        <>
          {/* Black shirt sleeves with signature red embroidered ethnic cuffs (matching reference style) */}
          <path d="M-11 -42 L-16 -26 L-11 -24 L-8 -36 Z" fill="#18181B" />
          <path d="M11 -42 L16 -26 L11 -24 L8 -36 Z" fill="#18181B" />
          <polygon points="-16,-27 -11,-25 -12,-22 -17,-24" fill="#DC2626" />
          <polygon points="16,-27 11,-25 12,-22 17,-24" fill="#DC2626" />
          <circle cx="-14.5" cy="-21.5" r="2.2" fill="#FDBA8C" />
          <circle cx="14.5" cy="-21.5" r="2.2" fill="#FDBA8C" />
        </>
      ) : (
        <>
          {/* Fitted Áo Cóm sleeves */}
          <path d="M-10.5 -43 L-15 -31 L-10 -30 L-8 -37 Z" fill={topColor} />
          <path d="M10.5 -43 L15 -31 L10 -30 L8 -37 Z" fill={topColor} />
          <line x1="-15" y1="-31" x2="-10" y2="-30" stroke="#18181B" strokeWidth="1.5" />
          <line x1="15" y1="-31" x2="10" y2="-30" stroke="#18181B" strokeWidth="1.5" />
          <path d="M-14 -30 L-15 -22 L-11.5 -22 L-11 -30 Z" fill="#FDBA8C" />
          <path d="M14 -30 L15 -22 L11.5 -22 L11 -30 Z" fill="#FDBA8C" />
        </>
      )}

      {/* Torso: Fitted Áo Cóm or Men's indigo shirt */}
      <path d="M-11 -44 Q0 -46 11 -44 L9.5 -25 L-9.5 -25 Z" fill={topColor} />
      {!isMale && (
        <>
          {/* Standing collar trim + back seam detail */}
          <path d="M-4 -45 L4 -45 L3 -42 L-3 -42 Z" fill="#18181B" />
          <line x1="0" y1="-42" x2="0" y2="-28" stroke="#CBD5E1" strokeWidth="1" opacity="0.65" />
        </>
      )}

      {/* Vibrant Thai waist sash (Thắt lưng) with hanging sash tails on the back */}
      <rect x="-10" y="-28" width="20" height="4.5" rx="1.5" fill={sashColor} />
      <path d="M3 -25 L7 -14 L3.5 -13.5 L1 -24 Z" fill={sashColor} />
      {!isMale && <path d="M-4 -25 L-6 -15 L-3 -14.5 L-1.5 -24 Z" fill={sashColor} opacity="0.9" />}

      {/* Back of Head + Authentic Ethnic Hair / Khăn Piêu Headdress (zero face!) */}
      {isMale ? (
        <>
          <circle cx="0" cy="-53" r="8.5" fill="#1E1B18" />
          {/* Traditional round black cloth cap */}
          <path d="M-9 -52 Q0 -65 9 -52 Q7 -49 -7 -49 Z" fill="#111827" />
        </>
      ) : (
        <>
          {/* Long black hair visible below headdress */}
          <path d="M-8 -51 L-9 -40 L9 -40 L8 -51 Z" fill="#111827" />
          {/* Authentic folded Khăn Piêu headdress seen from behind (black body + pink/green/red folded border) */}
          <path d="M-10 -46 L0 -65 L10 -46 L11 -37 L-11 -37 Z" fill="#111827" />
          <path
            d="M-9 -46 L0 -61 L9 -46"
            stroke="#EF4444"
            strokeWidth="2.8"
            strokeLinejoin="round"
            fill="none"
          />
          <path
            d="M-7.5 -44 L0 -57 L7.5 -44"
            stroke="#22C55E"
            strokeWidth="2.4"
            strokeLinejoin="round"
            fill="none"
          />
          <path
            d="M-6 -42 L0 -53 L6 -42"
            stroke="#EC4899"
            strokeWidth="2.2"
            strokeLinejoin="round"
            fill="none"
          />
        </>
      )}
    </g>
  );
}

/** Shared Sky, Crisp Ocean-Math Clouds, Misty Layered Mountains & Smooth Valley Treeline */
function FestivalSkyAndMountains() {
  return (
    <>
      <defs>
        <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#BEE8FC" />
          <stop offset="55%" stopColor="#DFF4FE" />
          <stop offset="100%" stopColor="#F2FBFF" />
        </linearGradient>
        <linearGradient id="meadowMainGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#86CF68" />
          <stop offset="100%" stopColor="#72BD55" />
        </linearGradient>
        <linearGradient id="meadowForeGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#A0DC76" />
          <stop offset="100%" stopColor="#8ED063" />
        </linearGradient>
        <linearGradient id="tableWoodGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#945B35" />
          <stop offset="100%" stopColor="#764323" />
        </linearGradient>
        <linearGradient id="tableApronGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6D3C1E" />
          <stop offset="100%" stopColor="#582E15" />
        </linearGradient>
      </defs>

      <rect width="1280" height="720" fill="url(#skyGrad)" />

      {/* Crisp flat-vector clouds matching Ocean Math reference */}
      <g fill="#FFFFFF" opacity="0.92">
        <path d="M122 102 Q122 82 146 82 Q156 64 184 66 Q208 66 218 82 Q242 82 242 102 Z" />
        <path d="M510 74 Q510 60 528 60 Q536 48 556 50 Q574 50 582 62 Q598 62 598 74 Z" opacity="0.72" />
        <path d="M902 88 Q902 68 928 68 Q940 48 972 50 Q1000 50 1012 68 Q1038 68 1038 88 Z" />
      </g>

      {/* Atmospheric mountain silhouettes (smooth layered depth, zero harsh outlines) */}
      <path
        d="M0 310 Q155 182 340 255 Q525 145 735 235 Q965 138 1280 245 L1280 420 L0 420 Z"
        fill="#BEE0E3"
      />
      <path
        d="M0 328 Q220 220 455 292 Q695 202 935 282 Q1125 220 1280 278 L1280 440 L0 440 Z"
        fill="#9AD3AE"
      />
      {/* Rounded lush treeline horizon (inspired by backgroundxe.svg & backgroundchim.svg) */}
      <path
        d="M0 336 Q45 314 95 330 Q145 312 195 328 Q255 306 320 325 Q390 304 455 324 Q525 302 595 320 Q665 300 735 320 Q805 304 875 322 Q945 298 1015 318 Q1085 296 1160 316 Q1220 298 1280 315 L1280 440 L0 440 Z"
        fill="#5EB161"
      />
    </>
  );
}

/** 0. Opening Panorama Background showing all 3 festival areas in one unified scene */
export interface IntroPanoramaBgProps {
  highlightHoaBan?: boolean;
  highlightedAreas?: {
    'khan-pieu'?: boolean;
    'banh-giay'?: boolean;
    'tung-con'?: boolean;
  };
  completedAreas?: CompletedAreas;
}

export const IntroPanoramaBg: React.FC<IntroPanoramaBgProps> = ({
  highlightHoaBan = false,
  highlightedAreas = {},
  completedAreas,
}) => (
  <svg viewBox="0 0 1280 720" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <filter id="softGlow" x="-25%" y="-25%" width="150%" height="150%">
        <feGaussianBlur stdDeviation="8" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>

    <FestivalSkyAndMountains />

    {/* Contoured grassy hillside plateaus & festival valley meadow */}
    <path d="M0 330 Q180 295 360 328 Q640 310 920 326 Q1110 290 1280 322 L1280 720 L0 720 Z" fill="url(#meadowMainGrad)" />
    <path d="M0 492 Q640 456 1280 492 L1280 720 L0 720 Z" fill="url(#meadowForeGrad)" />

    {/* Grounded Stilt Houses sitting solidly on left & right hillside terraces */}
    <ThaiStiltHouse x={156} y={322} scale={0.76} terraceColor="#6AB45C" terraceHighlight="#86CE6E" />
    <ThaiStiltHouse x={1082} y={316} scale={0.8} terraceColor="#6AB45C" terraceHighlight="#86CE6E" />

    {/* Grounded blooming Hoa Ban trees planted firmly on meadow contour */}
    <GroundedHoaBanTree x={334} y={324} scale={0.84} highlight={highlightHoaBan} />
    <GroundedHoaBanTree x={715} y={318} scale={0.8} highlight={highlightHoaBan} />

    {/* Grounded decorative festival wooden poles & bunting flags (no floating rope!) */}
    <g>
      {/* Left festival pole rooted behind left booth */}
      <ellipse cx="50" cy="368" rx="14" ry="5" fill="#4D8C3F" opacity="0.45" />
      <rect x="45" y="138" width="10" height="230" rx="4" fill="#7C4A28" />
      <circle cx="50" cy="138" r="7" fill="#D97706" />
      {/* Right festival pole rooted near right meadow */}
      <ellipse cx="1226" cy="362" rx="14" ry="5" fill="#4D8C3F" opacity="0.45" />
      <rect x="1221" y="138" width="10" height="224" rx="4" fill="#7C4A28" />
      <circle cx="1226" cy="138" r="7" fill="#D97706" />

      {/* Catenary rope attached directly between the two poles */}
      <path d="M50 148 Q638 214 1226 148" stroke="#78350F" strokeWidth="2.5" fill="none" />
      {Array.from({ length: 18 }).map((_, i) => {
        const t = (i + 1) / 19;
        const omt = 1 - t;
        const bx = omt * omt * 50 + 2 * omt * t * 638 + t * t * 1226;
        const by = omt * omt * 148 + 2 * omt * t * 214 + t * t * 148;
        const colors = ['#EF4444', '#F59E0B', '#EC4899', '#10B981', '#0EA5E9'];
        return (
          <polygon
            key={i}
            points={`${bx - 11},${by} ${bx + 11},${by} ${bx},${by + 22}`}
            fill={colors[i % colors.length]}
          />
        );
      })}
    </g>

    {/* Area 1 (Left): Gian hàng khăn piêu — aligned with hit-zone left-[3.5%] top-[41%] w-[23.5%] h-[31%] */}
    <g transform="translate(55, 305)">
      {highlightedAreas['khan-pieu'] && (
        <ellipse
          cx="140"
          cy="108"
          rx="156"
          ry="114"
          fill="#FEF9C3"
          opacity="0.54"
          filter="url(#softGlow)"
        />
      )}
      {/* Ground contact shadow under stall & foreground table */}
      <ellipse cx="140" cy="200" rx="142" ry="18" fill="#529447" opacity="0.48" />

      {/* Inner bamboo screen & stall earthen floor */}
      <rect x="26" y="48" width="228" height="100" rx="4" fill="#FDF2DC" />
      <polygon points="254,48 272,42 272,144 254,148" fill="#DFBE8D" />
      <polygon points="24,148 256,148 268,170 16,170" fill="#DEC79B" />
      <line x1="26" y1="148" x2="254" y2="148" stroke="#C4AB7C" strokeWidth="2" />
      <g stroke="#EED8B4" strokeWidth="1.5" opacity="0.7">
        <line x1="34" y1="76" x2="246" y2="76" />
        <line x1="34" y1="102" x2="246" y2="102" />
        <line x1="34" y1="128" x2="246" y2="128" />
      </g>

      {/* Grounded timber posts on stone footings */}
      {[18, 250].map((px) => (
        <g key={px}>
          <ellipse cx={px + 6} cy="194" rx="10" ry="4" fill="#9CA3AF" />
          <rect x={px} y="44" width="12" height="150" rx="3" fill="#7C4A28" />
        </g>
      ))}
      <ellipse cx="272" cy="184" rx="8" ry="3.5" fill="#9CA3AF" />
      <rect x="267" y="40" width="10" height="144" rx="2.5" fill="#633A1E" />

      {/* 3/4 sloped roof + red-gold Thai brocade frieze */}
      <polygon points="-4,50 132,0 264,50" fill="#B45309" />
      <polygon points="132,0 264,50 288,42 158,-4" fill="#92400E" />
      <rect x="18" y="48" width="244" height="13" rx="3" fill="#991B1B" />
      <path
        d="M26 55 L46 49 L66 55 L86 49 L106 55 L126 49 L146 55 L166 49 L186 55 L206 49 L226 55 L246 49"
        stroke="#FCD34D"
        strokeWidth="2"
        fill="none"
      />

      {/* Display frames inside booth standing solidly ON THE GROUND (y=161) behind the foreground table */}
      {completedAreas?.['khan-pieu'] ? (
        <g>
          {/* Single 4-slot bamboo frame standing on ground with 4 draped Khăn Piêu */}
          <line x1="68" y1="126" x2="212" y2="126" stroke="#B68B3C" strokeWidth="2.5" />
          {[68, 104, 140, 176, 212].map((vx, i, arr) => {
            const isOuter = i === 0 || i === arr.length - 1;
            return (
              <g key={vx}>
                {isOuter && <ellipse cx={vx} cy="162" rx="6.5" ry="2.4" fill="#5C4422" opacity="0.35" />}
                <line
                  x1={vx}
                  y1="74"
                  x2={vx}
                  y2={isOuter ? 161 : 128}
                  stroke="#A67D33"
                  strokeWidth={isOuter ? '3' : '2.3'}
                  strokeLinecap="round"
                />
                {isOuter && <line x1={vx - 5} y1="161" x2={vx + 5} y2="161" stroke="#6B4A1B" strokeWidth="2.5" strokeLinecap="round" />}
              </g>
            );
          })}
          <rect x="64" y="70" width="152" height="6.5" rx="3" fill="#D4AE5E" stroke="#6B4A1B" strokeWidth="1" />
          {[
            { main: '#18181B', border: '#E11D48', stripe: '#4ADE80' },
            { main: '#1E1B4B', border: '#F59E0B', stripe: '#EC4899' },
            { main: '#14241C', border: '#DC2626', stripe: '#FACC15' },
            { main: '#2B192E', border: '#EC4899', stripe: '#22C55E' },
          ].map((sc, i) => (
            <g key={i} transform={`translate(${72 + i * 36}, 68)`}>
              <path d="M0 6 Q0 0 14 0 Q28 0 28 6 L29 48 L-1 48 Z" fill={sc.main} />
              <rect x="0" y="30" width="28" height="6" fill={sc.stripe} />
              <rect x="0" y="39" width="28" height="6" fill={sc.border} />
              <circle cx="5" cy="51" r="2.1" fill={sc.border} />
              <circle cx="14" cy="51" r="2.1" fill={sc.stripe} />
              <circle cx="23" cy="51" r="2.1" fill={sc.border} />
            </g>
          ))}
        </g>
      ) : (
        <g>
          {/* 3 standing bamboo frames (3 ô, 5 ô, 4 ô) planted cleanly on the ground behind the table */}
          {[
            { x: 38, slots: 3, w: 46 },
            { x: 96, slots: 5, w: 76 },
            { x: 184, slots: 4, w: 60 },
          ].map((frame, fIdx) => (
            <g key={fIdx}>
              <line
                x1={frame.x}
                y1="126"
                x2={frame.x + frame.w}
                y2="126"
                stroke="#B68B3C"
                strokeWidth="2"
              />
              {Array.from({ length: frame.slots + 1 }).map((_, sIdx) => {
                const vx = frame.x + (frame.w * sIdx) / frame.slots;
                const isOuter = sIdx === 0 || sIdx === frame.slots;
                return (
                  <g key={sIdx}>
                    {isOuter && <ellipse cx={vx} cy="162" rx="6" ry="2.2" fill="#5C4422" opacity="0.35" />}
                    <line
                      x1={vx}
                      y1="74"
                      x2={vx}
                      y2={isOuter ? 161 : 128}
                      stroke="#A67D33"
                      strokeWidth={isOuter ? '2.8' : '2'}
                      strokeLinecap="round"
                    />
                    {isOuter && (
                      <line
                        x1={vx - 4.5}
                        y1="161"
                        x2={vx + 4.5}
                        y2="161"
                        stroke="#6B4A1B"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                      />
                    )}
                  </g>
                );
              })}
              <rect
                x={frame.x - 2}
                y="70"
                width={frame.w + 4}
                height="5.5"
                rx="2.5"
                fill="#D4AE5E"
                stroke="#6B4A1B"
                strokeWidth="0.9"
              />
            </g>
          ))}
        </g>
      )}

      {/* Grounded 3/4 wooden foreground counter table standing IN FRONT of the bamboo frames */}
      <rect x="16" y="192" width="10" height="15" rx="2" fill="#633A1E" />
      <rect x="254" y="192" width="10" height="15" rx="2" fill="#633A1E" />
      <polygon points="22,167 258,167 272,194 8,194" fill="#9A613A" />
      <polygon points="8,194 272,194 272,201 8,201" fill="#6E3F20" />

      {/* 4 folded colorful Khăn Piêu waiting on the table before completion */}
      {!completedAreas?.['khan-pieu'] &&
        [
          { cx: 54, cy: 179, main: '#18181B', b1: '#E11D48', b2: '#4ADE80' },
          { cx: 110, cy: 182, main: '#1E1B4B', b1: '#F59E0B', b2: '#38BDF8' },
          { cx: 170, cy: 179, main: '#14241C', b1: '#DC2626', b2: '#FACC15' },
          { cx: 226, cy: 182, main: '#2B192E', b1: '#EC4899', b2: '#22C55E' },
        ].map((sc, idx) => (
          <g key={idx} transform={`translate(${sc.cx}, ${sc.cy})`}>
            <ellipse cx="0" cy="6" rx="17" ry="3.8" fill="#451A03" opacity="0.22" />
            <polygon points="-14,-6 14,-6 18,4.5 -18,4.5" fill={sc.main} />
            <polygon points="-14,-6 -8,-6 -10,4.5 -18,4.5" fill={sc.b1} />
            <polygon points="8,-6 14,-6 18,4.5 10,4.5" fill={sc.b2} />
            <circle cx="-16" cy="5.5" r="1.7" fill={sc.b1} />
            <circle cx="16" cy="5.5" r="1.7" fill={sc.b2} />
          </g>
        ))}
    </g>

    {/* Area 2 (Center): Gian hàng bánh giầy — aligned with hit-zone left-[29.8%] top-[40%] w-[24%] h-[31%] */}
    <g transform="translate(392, 295)">
      {highlightedAreas['banh-giay'] && (
        <ellipse
          cx="145"
          cy="110"
          rx="160"
          ry="114"
          fill="#FEF9C3"
          opacity="0.54"
          filter="url(#softGlow)"
        />
      )}
      <ellipse cx="145" cy="202" rx="146" ry="18" fill="#529447" opacity="0.48" />

      {/* Inner bamboo shelter & 3/4 side wall */}
      <rect x="26" y="48" width="238" height="118" rx="6" fill="#FBF0D6" />
      <polygon points="264,48 282,42 282,158 264,166" fill="#E3C796" />
      <g stroke="#EAD1A6" strokeWidth="1.5" opacity="0.65">
        <line x1="34" y1="78" x2="256" y2="78" />
        <line x1="34" y1="106" x2="256" y2="106" />
        <line x1="34" y1="134" x2="256" y2="134" />
      </g>

      {/* Grounded posts with stone footings */}
      {[18, 260].map((px) => (
        <g key={px}>
          <ellipse cx={px + 6} cy="196" rx="10" ry="4" fill="#9CA3AF" />
          <rect x={px} y="44" width="12" height="152" rx="3" fill="#7C4A28" />
        </g>
      ))}
      <ellipse cx="282" cy="186" rx="8" ry="3.5" fill="#9CA3AF" />
      <rect x="277" y="40" width="10" height="146" rx="2.5" fill="#633A1E" />

      {/* 3/4 green palm-thatch roof */}
      <polygon points="-4,50 137,2 276,50" fill="#16803C" />
      <polygon points="137,2 276,50 298,42 164,-2" fill="#116430" />
      <rect x="18" y="48" width="254" height="10" rx="3" fill="#7C4A28" />

      {/* Mini grounded bench holding wooden mortar/pestle AND orange chõ xôi steamer matching BanhGiayStallBg */}
      <rect x="38" y="132" width="76" height="18" rx="2" fill="#B77E4F" />
      <path d="M48 112 L68 112 L65 132 L51 132 Z" fill="#8B5A36" />
      <ellipse cx="58" cy="112" rx="10" ry="3" fill="#BA8256" />
      <ellipse cx="58" cy="112" rx="6" ry="1.8" fill="#FEF3C7" />
      <rect x="64" y="92" width="4.5" height="34" rx="2" transform="rotate(14 66 109)" fill="#A16B43" />
      <path d="M84 116 L104 116 L101 132 L87 132 Z" fill="#D97706" />
      <ellipse cx="94" cy="116" rx="10" ry="2.8" fill="#F59E0B" />
      <ellipse cx="94" cy="115" rx="7" ry="1.8" fill="#FFFBEB" />
      <path d="M91 110 Q89 105 92 101 M96 109 Q98 104 95 100" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.75" />

      {/* Grounded foreground wooden counter table */}
      <rect x="12" y="180" width="10" height="19" rx="2" fill="#633A1E" />
      <rect x="268" y="180" width="10" height="19" rx="2" fill="#633A1E" />
      <polygon points="14,148 276,148 286,184 4,184" fill="#9A613A" />
      <polygon points="4,184 286,184 286,192 4,192" fill="#6E3F20" />

      {completedAreas?.['banh-giay'] ? (
        <g>
          {/* Completed state: white ceramic plate with cakes, empty woven mẹt, closed storage box */}
          <ellipse cx="64" cy="166" rx="26" ry="10" fill="#CBD5E1" />
          <ellipse cx="64" cy="164" rx="26" ry="9.5" fill="#FFFFFF" />
          <ellipse cx="56" cy="163" rx="6" ry="3.2" fill="#F1F5F9" />
          <ellipse cx="71" cy="164" rx="6" ry="3.2" fill="#F1F5F9" />
          <ellipse cx="64" cy="167" rx="6" ry="3.2" fill="#FFFFFF" />

          <ellipse cx="145" cy="166" rx="34" ry="12" fill="#BA6522" />
          <ellipse cx="145" cy="165" rx="28" ry="9" fill="#F4D382" />

          <polygon points="196,154 252,154 249,176 199,176" fill="#B45309" />
          <polygon points="194,148 254,148 252,163 196,163" fill="#F59E0B" />
        </g>
      ) : (
        <g>
          {/* Beat 2_1 entry state: 3 covered bamboo mẹt (lồng bàn tre dome lids) */}
          {[64, 145, 226].map((mx) => (
            <g key={mx} transform={`translate(${mx}, 167)`}>
              <ellipse cx="0" cy="4" rx="28" ry="10" fill="#451A03" opacity="0.2" />
              <ellipse cx="0" cy="1.5" rx="27" ry="9.5" fill="#8C4414" />
              <ellipse cx="0" cy="0" rx="27" ry="9" fill="#D58235" />
              <path d="M-24 0 C-24 -15, -13 -19, 0 -19 C13 -19, 24 -15, 24 0 A24 7 0 0 1 -24 0 Z" fill="#E2A03D" />
              <path d="M-4 -19 C-4 -23, 4 -23, 4 -19" fill="none" stroke="#8C4414" strokeWidth="2.5" strokeLinecap="round" />
            </g>
          ))}
        </g>
      )}
    </g>

    {/* Area 3 (Right-Center): Sân tung còn — aligned with hit-zone left-[57%] top-[28.5%] w-[23%] h-[44%] */}
    <g transform="translate(740, 210)">
      {highlightedAreas['tung-con'] && (
        <ellipse
          cx="132"
          cy="158"
          rx="148"
          ry="168"
          fill="#FEF9C3"
          opacity="0.54"
          filter="url(#softGlow)"
        />
      )}
      {/* Grounded sandy throwing arena */}
      <ellipse cx="140" cy="276" rx="138" ry="40" fill="#EAD6A4" />
      <ellipse cx="140" cy="276" rx="124" ry="33" fill="#F2E2BA" />

      {/* Grounded Vạch mốc stake + throwing baseline matching TungConYardBg */}
      <line x1="112" y1="262" x2="106" y2="288" stroke="#B45309" strokeWidth="3" strokeLinecap="round" />
      <rect x="108" y="248" width="4" height="14" rx="1" fill="#7C4A28" />
      <rect x="93" y="239" width="34" height="11" rx="3" fill="#FEF3C7" stroke="#92400E" strokeWidth="1.2" />

      {/* Grounded earthen base mound & shadow for tall bamboo pole */}
      <ellipse cx="86" cy="276" rx="26" ry="8" fill="#D4B475" opacity="0.65" />
      <path d="M68 276 Q86 262 104 276 Z" fill="#926C41" />

      {/* Tall bamboo pole planted squarely into the mound */}
      <rect x="80" y="34" width="12" height="240" rx="4" fill="#65A30D" />
      {[85, 135, 185, 235].map((segY) => (
        <line key={segY} x1="79" y1={segY} x2="93" y2={segY} stroke="#3F6212" strokeWidth="2.5" />
      ))}
      <path d="M80 112 L92 126 M80 172 L92 186" stroke="#EF4444" strokeWidth="4.5" />

      {/* Prominent red & gold bamboo hoop */}
      <circle cx="86" cy="28" r="28" fill="#FEF9C3" fillOpacity="0.28" stroke="#DC2626" strokeWidth="7" />
      <circle cx="86" cy="28" r="22" fill="none" stroke="#FACC15" strokeWidth="3.5" />
      <path d="M70 50 Q62 76 68 98" stroke="#EF4444" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <path d="M102 50 Q110 76 104 98" stroke="#F59E0B" strokeWidth="3.5" fill="none" strokeLinecap="round" />

      {/* Colorful stitched diamond quả còn pouches matching QuaConSvg */}
      {[
        { x: 158, y: 266, c1: '#EF4444', c2: '#FACC15', c3: '#22C55E', c4: '#38BDF8' },
        { x: 194, y: 274, c1: '#EC4899', c2: '#FACC15', c3: '#10B981', c4: '#6366F1' },
      ].map((q, i) => (
        <g key={i} transform={`translate(${q.x}, ${q.y})`}>
          <ellipse cx="0" cy="14" rx="11" ry="4" fill="#B59B62" opacity="0.5" />
          <path d="M0 -8 Q4 -16 10 -18" stroke="#78350F" strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M-2 9 L-6 18 M0 9 L0 19 M2 9 L6 18" stroke={q.c2} strokeWidth="2.2" strokeLinecap="round" />
          <polygon points="0,-9 9,0 0,0" fill={q.c1} />
          <polygon points="0,-9 -9,0 0,0" fill={q.c2} />
          <polygon points="-9,0 0,0 0,9" fill={q.c3} />
          <polygon points="9,0 0,0 0,9" fill={q.c4} />
          <circle cx="0" cy="0" r="2" fill="#FFFBEB" />
        </g>
      ))}

      {/* Distant back-facing Thai-attired guests grounded on courtyard edge */}
      <DistantFestivalGuest x={182} y={248} scale={0.95} variant="female-white" />
      <DistantFestivalGuest x={222} y={256} scale={0.92} variant="male-indigo" />
    </g>

    {/* Distant background Thai-attired festival visitors grounded on meadow */}
    <DistantFestivalGuest x={358} y={448} scale={0.9} variant="female-pink" />
    <DistantFestivalGuest x={706} y={452} scale={0.9} variant="female-white" />

    {/* Gentle meadow grass tufts for organic warmth */}
    <g stroke="#65A30D" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.55">
      <path d="M295 572 Q299 560 303 572 M306 572 Q311 562 313 572" />
      <path d="M652 548 Q656 537 660 548 M663 548 Q667 539 670 548" />
      <path d="M936 592 Q940 581 944 592" />
    </g>

    {/* Hoa Ban framing branches clear of speech bubble & top bezel */}
    <g>
      {highlightHoaBan && (
        <>
          <circle cx="102" cy="142" r="74" fill="#FFFBEB" opacity="0.62" filter="url(#softGlow)" />
          <circle cx="1175" cy="84" r="78" fill="#FFFBEB" opacity="0.62" filter="url(#softGlow)" />
        </>
      )}
      <HoaBanBranch x={0} y={106} scale={1.16} />
      <HoaBanBranch x={1278} y={38} scale={1.2} flip />
    </g>
  </svg>
);

/** 1. Gian hàng thổ cẩm static background with grounded 3/4 booth & wooden table in foreground */
export const ThoCamStallBg: React.FC = () => (
  <svg viewBox="0 0 1280 720" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <FestivalSkyAndMountains />

    {/* Sunlit festival grass valley */}
    <path d="M0 365 Q640 338 1280 365 L1280 720 L0 720 Z" fill="url(#meadowMainGrad)" />
    <path d="M0 515 Q640 485 1280 515 L1280 720 L0 720 Z" fill="url(#meadowForeGrad)" />

    {/* Right hillside scenery matching Panorama right side of Gian hàng khăn piêu */}
    <ThaiStiltHouse x={1178} y={346} scale={0.68} terraceColor="#6AB45C" terraceHighlight="#86CE6E" />
    <GroundedHoaBanTree x={1035} y={356} scale={0.84} />
    <DistantFestivalGuest x={972} y={456} scale={0.96} variant="female-pink" />
    <DistantFestivalGuest x={1028} y={462} scale={0.94} variant="male-indigo" />

    {/* Grounded 3/4 Stall Structure enclosing all 3 bamboo display frames (inner wall x=42..904) */}
    <ellipse cx="485" cy="542" rx="475" ry="26" fill="#529447" opacity="0.38" />

    {/* 3/4 Stall side depth wall (right side) */}
    <polygon points="916,108 950,96 950,515 916,530" fill="#DFBE8D" />
    {/* Warm bamboo inner wall backdrop ending cleanly above ground floor (y=468) */}
    <rect x="32" y="108" width="884" height="360" rx="6" fill="#FDF2DC" />
    {/* Subtle woven horizontal bamboo slats */}
    <g stroke="#EED8B4" strokeWidth="2" opacity="0.65">
      <line x1="44" y1="172" x2="904" y2="172" />
      <line x1="44" y1="236" x2="904" y2="236" />
      <line x1="44" y1="300" x2="904" y2="300" />
      <line x1="44" y1="364" x2="904" y2="364" />
      <line x1="44" y1="428" x2="904" y2="428" />
    </g>

    {/* Solid earthen stall ground floor (nền đất gian hàng) supporting the 3 standing bamboo frames */}
    <polygon points="32,468 916,468 948,538 22,538" fill="#DEC79B" />
    <rect x="32" y="468" width="884" height="7" fill="#C4AB7C" opacity="0.5" />
    <path d="M120 502 Q475 496 840 503" stroke="#C9B080" strokeWidth="2.5" opacity="0.45" fill="none" />

    {/* Grounded wooden corner posts extending squarely to meadow stone footings */}
    {[20, 904].map((px) => (
      <g key={px}>
        <ellipse cx={px + 11} cy="536" rx="18" ry="6" fill="#9CA3AF" />
        <rect x={px} y="82" width="22" height="454" rx="4" fill="#7C4A28" />
        <rect x={px + 4} y="82" width="5" height="454" fill="#945D37" opacity="0.45" />
      </g>
    ))}
    <ellipse cx="950" cy="518" rx="14" ry="5" fill="#9CA3AF" />
    <rect x="942" y="92" width="16" height="426" rx="3" fill="#633A1E" />

    {/* Decorative Thai brocade frieze & 3/4 overhanging roof (kept clear below top bar) */}
    <polygon points="10,90 474,34 936,90" fill="#B45309" />
    <polygon points="474,34 936,90 966,80 512,28" fill="#92400E" />
    <rect x="20" y="88" width="906" height="30" rx="4" fill="#991B1B" />
    <path
      d="M42 103 L72 91 L102 103 L132 91 L162 103 L192 91 L222 103 L252 91 L282 103 L312 91 L342 103 L372 91 L402 103 L432 91 L462 103 L492 91 L522 103 L552 91 L582 103 L612 91 L642 103 L672 91 L702 103 L732 91 L762 103 L792 91 L822 103 L852 91 L882 103 L908 93"
      stroke="#FCD34D"
      strokeWidth="3"
      fill="none"
    />

    {/* Grounded 3/4 wooden foreground table standing IN FRONT of the bamboo racks (y=526..720) */}
    <polygon points="102,526 888,526 946,720 44,720" fill="url(#tableWoodGrad)" />
    {/* Subtle top front highlight bevel + clean woodgrain curves */}
    <polygon points="102,526 888,526 892,538 98,538" fill="#B27649" />
    <path d="M165 594 Q395 576 625 598" stroke="#683B1D" strokeWidth="3" opacity="0.34" fill="none" />
    <path d="M225 662 Q520 638 805 666" stroke="#683B1D" strokeWidth="3" opacity="0.34" fill="none" />

    <HoaBanBranch x={1278} y={42} scale={1.1} flip />
  </svg>
);

/** 2. Gian hàng bánh giầy static background with grounded preparation bench, mortar/steamer & large 3/4 wooden table */
export const BanhGiayStallBg: React.FC = () => (
  <svg viewBox="0 0 1280 720" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <FestivalSkyAndMountains />

    <path d="M0 365 Q640 338 1280 365 L1280 720 L0 720 Z" fill="url(#meadowMainGrad)" />
    <path d="M0 515 Q640 485 1280 515 L1280 720 L0 720 Z" fill="url(#meadowForeGrad)" />

    {/* Grounded stilt house, Hoa Ban tree & visitor on right hillside (unclipped) */}
    <ThaiStiltHouse x={1058} y={356} scale={0.82} terraceColor="#6AB45C" terraceHighlight="#86CE6E" />
    <GroundedHoaBanTree x={1210} y={352} scale={0.72} />
    <DistantFestivalGuest x={1004} y={450} scale={0.96} variant="female-white" />

    {/* Stall shadow on meadow */}
    <ellipse cx="486" cy="510" rx="460" ry="26" fill="#529447" opacity="0.38" />

    {/* 3/4 Stall inner & side wall */}
    <polygon points="924,104 956,92 956,472 924,492" fill="#E3C796" />
    <rect x="44" y="104" width="880" height="388" rx="6" fill="#FBF0D6" />
    {/* Subtle woven bamboo slat lines */}
    <g stroke="#EAD1A6" strokeWidth="2" opacity="0.6">
      <line x1="60" y1="158" x2="908" y2="158" />
      <line x1="60" y1="215" x2="908" y2="215" />
      <line x1="60" y1="272" x2="908" y2="272" />
      <line x1="60" y1="329" x2="908" y2="329" />
    </g>

    {/* Grounded wooden posts with stone footings */}
    {[34, 912].map((px) => (
      <g key={px}>
        <ellipse cx={px + 10} cy="498" rx="16" ry="5" fill="#9CA3AF" />
        <rect x={px} y="96" width="20" height="402" rx="4" fill="#7C4A28" />
      </g>
    ))}
    <ellipse cx="956" cy="476" rx="13" ry="4.5" fill="#9CA3AF" />
    <rect x="948" y="88" width="15" height="388" rx="3" fill="#633A1E" />

    {/* 3/4 Green thatched roof + wooden header beam */}
    <polygon points="20,104 474,34 934,104" fill="#16803C" />
    <polygon points="474,34 934,104 966,92 518,28" fill="#116430" />
    <rect x="34" y="102" width="898" height="16" rx="3" fill="#7C4A28" />

    {/* Grounded wooden preparation bench inside stall holding mortar, pestle & steamer (NO floating props!) */}
    <g>
      {/* Bench legs resting squarely inside stall floor behind foreground counter */}
      <rect x="118" y="348" width="14" height="62" rx="2" fill="#6E4124" />
      <rect x="366" y="348" width="14" height="62" rx="2" fill="#6E4124" />
      {/* Bench top surface in 3/4 view */}
      <polygon points="104,328 386,328 398,350 96,350" fill="#B77E4F" />
      <rect x="96" y="350" width="302" height="10" rx="2" fill="#8C5932" />

      {/* Wooden mortar (cối giã bánh) seated squarely on bench with contact shadow */}
      <ellipse cx="164" cy="340" rx="28" ry="6" fill="#7A4C2A" opacity="0.45" />
      <path d="M136 286 L192 286 L182 340 L146 340 Z" fill="#8B5A36" />
      <ellipse cx="164" cy="286" rx="28" ry="9" fill="#BA8256" />
      <ellipse cx="164" cy="286" rx="18" ry="5" fill="#FEF3C7" />
      {/* Wooden pestle (chày) resting inside mortar */}
      <rect x="180" y="236" width="11" height="92" rx="5" transform="rotate(14 185 282)" fill="#A16B43" />

      {/* Bamboo steamer (chõ xôi) seated squarely on bench */}
      <ellipse cx="294" cy="340" rx="28" ry="6" fill="#7A4C2A" opacity="0.45" />
      <path d="M266 296 L322 296 L314 340 L274 340 Z" fill="#D97706" />
      <ellipse cx="294" cy="296" rx="28" ry="8" fill="#F59E0B" />
      <ellipse cx="294" cy="294" rx="20" ry="5" fill="#FFFBEB" />
      {/* Gentle steam wisps rising from chõ xôi */}
      <path d="M284 282 Q278 270 286 258 M298 280 Q304 268 296 254" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.72" />
    </g>

    {/* Large 3/4 tilted wooden foreground counter table (aligned with BanhGiayStage Beat 1/2/3 zones) */}
    <polygon points="80,395 925,395 985,720 20,720" fill="url(#tableWoodGrad)" />
    <polygon points="80,395 925,395 928,408 77,408" fill="#B5784A" />
    <path d="M160 492 Q460 468 820 498" stroke="#683B1D" strokeWidth="3.5" opacity="0.32" fill="none" />
    <path d="M120 608 Q510 584 885 614" stroke="#683B1D" strokeWidth="3.5" opacity="0.32" fill="none" />

    <HoaBanBranch x={1278} y={42} scale={1.1} flip />
  </svg>
);

/** 3. Sân tung còn static background: grounded bamboo pole with hoop, grounded Vạch mốc stake & 3 distance lines */
export const TungConYardBg: React.FC<{
  showDistanceMarks?: boolean;
  highlightRing?: boolean;
  highlightBaseline?: boolean;
}> = ({ showDistanceMarks = true, highlightRing = false, highlightBaseline = false }) => (
  <svg viewBox="0 0 1280 720" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <FestivalSkyAndMountains />

    {/* Contoured festival valley & courtyard */}
    <path d="M0 368 Q360 342 740 362 Q1030 318 1280 356 L1280 720 L0 720 Z" fill="url(#meadowMainGrad)" />
    <path d="M0 445 Q640 415 1280 445 L1280 720 L0 720 Z" fill="url(#meadowForeGrad)" />

    {/* Grounded sandy dirt throwing courtyard */}
    <ellipse cx="620" cy="560" rx="548" ry="158" fill="#E6D09B" />
    <ellipse cx="620" cy="560" rx="518" ry="142" fill="#EFE0B7" />

    {/* Grounded Stilt House & Blooming Hoa Ban tree on right hillside terrace */}
    <ThaiStiltHouse x={868} y={352} scale={0.82} terraceColor="#6AB45C" terraceHighlight="#86CE6E" />
    <GroundedHoaBanTree x={1062} y={365} scale={0.82} />

    {/* Distant back-facing Thai-attired spectators standing cleanly in gaps between sign boards */}
    <DistantFestivalGuest x={456} y={396} scale={0.88} variant="female-pink" />
    <DistantFestivalGuest x={494} y={400} scale={0.86} variant="male-indigo" />
    <DistantFestivalGuest x={668} y={396} scale={0.87} variant="female-white" />

    {/* Tall bamboo pole (Cây nêu) on the left — rooted firmly into a contoured earthen mound */}
    <g transform="translate(145, 92)">
      {/* Ground shadow + earthen planting mound */}
      <ellipse cx="22" cy="438" rx="40" ry="12" fill="#C4AA70" opacity="0.62" />
      <path d="M-4 436 Q22 418 48 436 Z" fill="#8C683E" />

      {/* Segmented green bamboo pole */}
      <rect x="14" y="54" width="16" height="380" rx="4" fill="#65A30D" />
      <rect x="17" y="54" width="4.5" height="380" fill="#84CC16" opacity="0.55" />
      {[115, 185, 255, 325, 395].map((segY) => (
        <line key={segY} x1="13" y1={segY} x2="31" y2={segY} stroke="#3F6212" strokeWidth="2.8" />
      ))}

      {/* Festive red cloth ribbons wrapped around pole */}
      <path d="M14 140 L30 160 M14 225 L30 245 M14 310 L30 330" stroke="#EF4444" strokeWidth="6" />

      {/* Highlight halo when Xương mentions chiếc vòng trên cao */}
      {highlightRing && (
        <circle cx="22" cy="36" r="41" fill="#FEF08A" fillOpacity="0.32" stroke="#38BDF8" strokeWidth="4" />
      )}

      {/* Bamboo hoop (Vòng còn) at top wrapped in red/gold */}
      <circle cx="22" cy="36" r="34" fill="#FEF9C3" fillOpacity="0.28" stroke="#DC2626" strokeWidth="9" />
      <circle cx="22" cy="36" r="27" fill="none" stroke="#FACC15" strokeWidth="4" />
      <path d="M4 62 Q-6 94 2 122" stroke="#EF4444" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M40 62 Q52 94 44 122" stroke="#F59E0B" strokeWidth="4" fill="none" strokeLinecap="round" />
    </g>

    {/* Grounded Vạch mốc line + driven wooden marker stake & 3 midground distance lines */}
    {showDistanceMarks && (
      <g>
        {highlightBaseline && (
          <line x1="245" y1="448" x2="225" y2="528" stroke="#38BDF8" strokeWidth="16" strokeLinecap="round" opacity="0.6" />
        )}
        {/* Vạch mốc line on dirt */}
        <line x1="245" y1="448" x2="225" y2="528" stroke="#B45309" strokeWidth="6" strokeLinecap="round" />

        {/* Grounded wooden marker post beside Vạch mốc (not floating!) */}
        <ellipse cx="238" cy="448" rx="12" ry="4" fill="#B59B62" opacity="0.6" />
        <rect x="234" y="422" width="8" height="26" rx="2" fill="#7C4A28" />
        <rect
          x="192"
          y="400"
          width="94"
          height="26"
          rx="6"
          fill={highlightBaseline ? '#E0F2FE' : '#FEF3C7'}
          stroke={highlightBaseline ? '#0284C7' : '#92400E'}
          strokeWidth={highlightBaseline ? '3' : '2'}
        />
        <text x="239" y="418" textAnchor="middle" fontSize="14" fontWeight="700" fill="#78350F">
          Vạch mốc
        </text>

        {/* Three standing position marks (near, middle, far) in midground */}
        <line x1="395" y1="452" x2="383" y2="506" stroke="#FFFFFF" strokeWidth="5" strokeDasharray="9 7" strokeLinecap="round" />
        <line x1="580" y1="452" x2="568" y2="506" stroke="#FFFFFF" strokeWidth="5" strokeDasharray="9 7" strokeLinecap="round" />
        <line x1="785" y1="452" x2="773" y2="506" stroke="#FFFFFF" strokeWidth="5" strokeDasharray="9 7" strokeLinecap="round" />
      </g>
    )}

    <HoaBanBranch x={0} y={104} scale={1.08} />
    <HoaBanBranch x={1278} y={42} scale={1.1} flip />
  </svg>
);
