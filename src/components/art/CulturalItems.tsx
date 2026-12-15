import React, { useEffect, useId, useState } from 'react';

let cachedTransparentXuongUrl: string | null = null;
let xuongProcessPromise: Promise<string> | null = null;

function getTransparentXuongUrl(): Promise<string> {
  if (cachedTransparentXuongUrl) return Promise.resolve(cachedTransparentXuongUrl);
  if (xuongProcessPromise) return xuongProcessPromise;

  xuongProcessPromise = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve('/assets/aistudio/image_5cfb361c.png');
          return;
        }
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;

        const visited = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let head = 0;
        let tail = 0;

        const isExteriorWhite = (idx: number) => {
          const p = idx * 4;
          return data[p] >= 247 && data[p + 1] >= 247 && data[p + 2] >= 247;
        };

        const enqueue = (x: number, y: number) => {
          if (x < 0 || x >= w || y < 0 || y >= h) return;
          const idx = y * w + x;
          if (visited[idx]) return;
          if (isExteriorWhite(idx)) {
            visited[idx] = 1;
            queue[tail++] = idx;
          }
        };

        for (let x = 0; x < w; x++) {
          enqueue(x, 0);
          enqueue(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
          enqueue(0, y);
          enqueue(w - 1, y);
        }

        while (head < tail) {
          const idx = queue[head++];
          const p = idx * 4;
          data[p + 3] = 0;
          const x = idx % w;
          const y = (idx - x) / w;
          enqueue(x + 1, y);
          enqueue(x - 1, y);
          enqueue(x, y + 1);
          enqueue(x, y - 1);
        }

        // Soft 1px feather on silhouette edge pixels adjacent to cleared background
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const idx = y * w + x;
            if (visited[idx]) continue;
            const hasClearedNeighbor =
              visited[idx - 1] || visited[idx + 1] || visited[idx - w] || visited[idx + w];
            if (hasClearedNeighbor) {
              const p = idx * 4;
              if (data[p] >= 232 && data[p + 1] >= 232 && data[p + 2] >= 232) {
                data[p + 3] = Math.min(data[p + 3], 90);
              }
            }
          }
        }

        ctx.putImageData(imageData, 0, 0);
        cachedTransparentXuongUrl = canvas.toDataURL('image/png');
        resolve(cachedTransparentXuongUrl);
      } catch {
        resolve('/assets/aistudio/image_5cfb361c.png');
      }
    };
    img.onerror = () => resolve('/assets/aistudio/image_5cfb361c.png');
    img.src = '/assets/aistudio/image_5cfb361c.png';
  });

  return xuongProcessPromise;
}

export type XuongPose =
  | 'idle'
  | 'welcome'
  | 'guide'
  | 'talk'
  | 'celebrate'
  | 'pickup'
  | 'carry'
  | 'throw';

/** Miniature stitched Quả Còn held in Xương's hand during pickup / wind-up throw */
const HeldConBallGraphic: React.FC<{
  variant: number;
  x: number;
  y: number;
  numberBadge?: number | null;
}> = ({
  variant,
  x,
  y,
  numberBadge = null,
}) => {
  const [c1, c2, c3, c4] = CON_COLORS[variant % CON_COLORS.length];
  return (
    <g transform={`translate(${x}, ${y}) scale(0.75)`}>
      <path d="M0 -8 Q5 -24 18 -29" stroke="#78350F" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      <circle cx="19" cy="-29" r="3.5" fill={c1} />
      <path d="M-20 8 L-29 22 M-20 8 L-24 24" stroke={c1} strokeWidth="4" strokeLinecap="round" />
      <path d="M20 8 L29 22 M20 8 L24 24" stroke={c3} strokeWidth="4" strokeLinecap="round" />
      <path d="M0 24 L-7 46 M0 24 L0 49 M0 24 L7 46" stroke={c2} strokeWidth="4.5" strokeLinecap="round" />
      <polygon points="0,-16 20,6 0,6" fill={c1} stroke="#1E293B" strokeWidth="1.5" />
      <polygon points="0,-16 -20,6 0,6" fill={c2} stroke="#1E293B" strokeWidth="1.5" />
      <polygon points="-20,6 0,6 0,26" fill={c3} stroke="#1E293B" strokeWidth="1.5" />
      <polygon points="20,6 0,6 0,26" fill={c4} stroke="#1E293B" strokeWidth="1.5" />
      {numberBadge !== null && numberBadge !== undefined ? (
        <g>
          <circle cx="0" cy="6" r="14.5" fill="#FFFBEB" stroke="#1E293B" strokeWidth="2.4" />
          <text
            x="0"
            y="6.5"
            textAnchor="middle"
            dominantBaseline="central"
            fontSize="18"
            fontWeight="800"
            fill="#0F172A"
          >
            {numberBadge}
          </text>
        </g>
      ) : (
        <circle cx="0" cy="6" r="4.8" fill="#FFFBEB" stroke="#1E293B" strokeWidth="1.5" />
      )}
    </g>
  );
};

/** Flat-vector articulated puff sleeve + forearm + cute rounded hand matching image_5cfb361c.png colors & proportions */
const XuongArm: React.FC<{
  side: 'left' | 'right';
  pose: XuongPose;
  isSpeaking: boolean;
  heldBallVariant?: number | null;
  heldBallNumber?: number | null;
}> = ({ side, pose, isSpeaking, heldBallVariant = null, heldBallNumber = null }) => {
  // Coordinates anchored in 587x752 viewBox matching image_5cfb361c.png (~70px forearm from cuff to wrist)
  if (side === 'left') {
    // Viewer-left arm (inner side facing festival activities)
    if (pose === 'welcome') {
      return (
        <g>
          <path
            d="M256 309 C234 305, 217 311, 211 322 C209 332, 220 343, 238 345 L256 344 Z"
            fill="#F3EEF5"
          />
          <path d="M214 316 L207 333" stroke="#0E0D0C" strokeWidth="5.5" strokeLinecap="round" />
          <g className="animate-xuong-wave" style={{ transformOrigin: '211px 325px' }}>
            <path
              d="M211 325 Q187 316 177 296 Q172 284 172 271"
              fill="none"
              stroke="#FFE3CE"
              strokeWidth="21"
              strokeLinecap="round"
            />
            <ellipse cx="171" cy="264" rx="13" ry="14" fill="#FFE3CE" />
            <path d="M181 267 Q189 261 187 254" stroke="#FFE3CE" strokeWidth="7" strokeLinecap="round" fill="none" />
            <path d="M163 255 L160 242 M169 252 L169 238 M176 254 L178 240 M181 258 L185 246" stroke="#FFE3CE" strokeWidth="6" strokeLinecap="round" fill="none" />
            <path d="M165 268 Q172 271 178 268" stroke="#F0C6AC" strokeWidth="2" strokeLinecap="round" fill="none" />
          </g>
        </g>
      );
    }

    if (pose === 'celebrate') {
      return (
        <g>
          <path
            d="M256 309 C234 305, 217 310, 211 321 C209 331, 220 342, 238 344 L256 343 Z"
            fill="#F3EEF5"
          />
          <path d="M214 315 L207 332" stroke="#0E0D0C" strokeWidth="5.5" strokeLinecap="round" />
          <g className="animate-xuong-wave" style={{ transformOrigin: '211px 324px' }}>
            <path
              d="M211 324 Q190 306 180 282 Q176 271 174 261"
              fill="none"
              stroke="#FFE3CE"
              strokeWidth="21"
              strokeLinecap="round"
            />
            <ellipse cx="173" cy="255" rx="13" ry="13" fill="#FFE3CE" />
            <path d="M182 259 Q190 253 188 246" stroke="#FFE3CE" strokeWidth="7" strokeLinecap="round" fill="none" />
            <path d="M165 246 L161 233 M172 243 L171 229 M179 245 L181 232" stroke="#FFE3CE" strokeWidth="6" strokeLinecap="round" fill="none" />
          </g>
        </g>
      );
    }

    if (pose === 'pickup') {
      // Natural 70px forearm reaching down while upper body crouches/leans slightly forward
      return (
        <g>
          <path
            d="M256 312 C236 318, 222 334, 219 351 C222 360, 235 363, 248 355 L256 348 Z"
            fill="#F3EEF5"
          />
          <path d="M218 348 L240 357" stroke="#0E0D0C" strokeWidth="5.5" strokeLinecap="round" />
          <path
            d="M229 352 Q212 388 198 418"
            fill="none"
            stroke="#FFE3CE"
            strokeWidth="21"
            strokeLinecap="round"
          />
          {heldBallVariant !== null && heldBallVariant !== undefined && (
            <HeldConBallGraphic variant={heldBallVariant} x={186} y={436} numberBadge={heldBallNumber} />
          )}
          <ellipse cx="194" cy="425" rx="12.5" ry="13.5" fill="#FFE3CE" />
          <path d="M187 434 L183 445 M193 436 L191 447 M200 434 L200 444" stroke="#FFE3CE" strokeWidth="5.8" strokeLinecap="round" fill="none" />
        </g>
      );
    }

    if (pose === 'carry') {
      // Natural forward carry pose holding Quả Còn while walking to the mark
      return (
        <g>
          <path
            d="M256 310 C235 311, 220 322, 217 335 C217 347, 230 354, 246 350 L256 346 Z"
            fill="#F3EEF5"
          />
          <path d="M216 332 L231 346" stroke="#0E0D0C" strokeWidth="5.5" strokeLinecap="round" />
          <path
            d="M224 339 Q198 354 176 341"
            fill="none"
            stroke="#FFE3CE"
            strokeWidth="21"
            strokeLinecap="round"
          />
          {heldBallVariant !== null && heldBallVariant !== undefined && (
            <HeldConBallGraphic variant={heldBallVariant} x={162} y={335} numberBadge={heldBallNumber} />
          )}
          <ellipse cx="171" cy="340" rx="12.5" ry="12.5" fill="#FFE3CE" />
          <path d="M163 335 L155 330 M162 342 L154 340" stroke="#FFE3CE" strokeWidth="5.8" strokeLinecap="round" fill="none" />
        </g>
      );
    }

    if (pose === 'throw') {
      // Throwing wind-up / release with accurate ~68px forearm length (no elastic stretching)
      return (
        <g>
          <path
            d="M256 310 C235 306, 220 312, 215 322 C213 332, 224 342, 240 344 L256 342 Z"
            fill="#F3EEF5"
          />
          <path d="M218 316 L212 333" stroke="#0E0D0C" strokeWidth="5.5" strokeLinecap="round" />
          <path
            d="M215 324 Q190 304 173 268"
            fill="none"
            stroke="#FFE3CE"
            strokeWidth="21"
            strokeLinecap="round"
          />
          {heldBallVariant !== null && heldBallVariant !== undefined && (
            <HeldConBallGraphic variant={heldBallVariant} x={160} y={258} numberBadge={heldBallNumber} />
          )}
          <ellipse cx="170" cy="262" rx="13" ry="13" fill="#FFE3CE" />
          <path d="M162 254 L156 242 M169 251 L167 238 M176 253 L178 241" stroke="#FFE3CE" strokeWidth="6" strokeLinecap="round" fill="none" />
        </g>
      );
    }

    if (pose === 'guide' || pose === 'talk') {
      return (
        <g>
          <path
            d="M256 310 C235 311, 220 322, 217 335 C217 347, 230 354, 246 350 L256 346 Z"
            fill="#F3EEF5"
          />
          <path d="M216 332 L231 346" stroke="#0E0D0C" strokeWidth="5.5" strokeLinecap="round" />
          <g
            className={isSpeaking ? 'animate-xuong-gesture' : ''}
            style={{ transformOrigin: '224px 339px' }}
          >
            <path
              d="M224 339 Q198 356 174 346 Q165 342 158 336"
              fill="none"
              stroke="#FFE3CE"
              strokeWidth="21"
              strokeLinecap="round"
            />
            <ellipse cx="154" cy="332" rx="13" ry="12.5" fill="#FFE3CE" />
            <path d="M159 322 Q163 313 156 309" stroke="#FFE3CE" strokeWidth="7" strokeLinecap="round" fill="none" />
            <path d="M145 327 L133 322 M143 333 L130 331 M146 339 L134 341" stroke="#FFE3CE" strokeWidth="6" strokeLinecap="round" fill="none" />
          </g>
        </g>
      );
    }

    // Idle: relaxed arm resting naturally beside waist/skirt (~70px forearm)
    return (
      <g>
        <path
          d="M256 310 C236 314, 223 328, 221 346 C223 356, 237 359, 251 351 L256 347 Z"
          fill="#F3EEF5"
        />
        <path d="M221 343 L242 353" stroke="#0E0D0C" strokeWidth="5.5" strokeLinecap="round" />
        <path
          d="M232 349 Q222 384 218 418"
          fill="none"
          stroke="#FFE3CE"
          strokeWidth="21"
          strokeLinecap="round"
        />
        <ellipse cx="217" cy="426" rx="12.5" ry="14" fill="#FFE3CE" />
        <path d="M226 422 Q231 429 226 437" stroke="#FFE3CE" strokeWidth="6.5" strokeLinecap="round" fill="none" />
        <path d="M210 436 L209 447 M217 438 L218 449 M223 436 L225 446" stroke="#FFE3CE" strokeWidth="5.8" strokeLinecap="round" fill="none" />
      </g>
    );
  }

  // Viewer-right arm (outer side near frame edge)
  if (pose === 'celebrate') {
    return (
      <g>
        <path
          d="M352 309 C374 305, 391 310, 397 321 C399 331, 388 342, 370 344 L352 343 Z"
          fill="#F3EEF5"
        />
        <path d="M394 315 L401 332" stroke="#0E0D0C" strokeWidth="5.5" strokeLinecap="round" />
        <g className="animate-xuong-wave" style={{ transformOrigin: '397px 324px' }}>
          <path
            d="M397 324 Q418 306 428 282 Q432 271 434 261"
            fill="none"
            stroke="#FFE3CE"
            strokeWidth="21"
            strokeLinecap="round"
          />
          <ellipse cx="435" cy="255" rx="13" ry="13" fill="#FFE3CE" />
          <path d="M426 259 Q418 253 420 246" stroke="#FFE3CE" strokeWidth="7" strokeLinecap="round" fill="none" />
          <path d="M443 246 L447 233 M436 243 L437 229 M429 245 L427 232" stroke="#FFE3CE" strokeWidth="6" strokeLinecap="round" fill="none" />
        </g>
      </g>
    );
  }

  if (pose === 'throw' || pose === 'pickup' || pose === 'carry') {
    return (
      <g>
        <path
          d="M352 310 C372 314, 386 327, 389 344 C387 354, 373 357, 359 350 L352 346 Z"
          fill="#F3EEF5"
        />
        <path d="M389 341 L369 352" stroke="#0E0D0C" strokeWidth="5.5" strokeLinecap="round" />
        <path
          d="M379 347 Q399 376 410 404"
          fill="none"
          stroke="#FFE3CE"
          strokeWidth="21"
          strokeLinecap="round"
        />
        <ellipse cx="412" cy="412" rx="12.5" ry="13.5" fill="#FFE3CE" />
        <path d="M407 421 L408 433 M413 422 L416 434 M419 419 L423 429" stroke="#FFE3CE" strokeWidth="5.8" strokeLinecap="round" fill="none" />
      </g>
    );
  }

  if (pose === 'guide' || pose === 'talk') {
    return (
      <g>
        <path
          d="M352 310 C372 314, 385 328, 387 346 C385 356, 371 359, 357 351 L352 347 Z"
          fill="#F3EEF5"
        />
        <path d="M387 343 L366 353" stroke="#0E0D0C" strokeWidth="5.5" strokeLinecap="round" />
        <path
          d="M377 349 Q390 381 384 414"
          fill="none"
          stroke="#FFE3CE"
          strokeWidth="21"
          strokeLinecap="round"
        />
        <ellipse cx="381" cy="422" rx="12.5" ry="13.5" fill="#FFE3CE" />
        <path d="M373 420 Q369 427 374 433" stroke="#FFE3CE" strokeWidth="6" strokeLinecap="round" fill="none" />
        <path d="M386 432 L386 442 M380 433 L378 443" stroke="#FFE3CE" strokeWidth="5.8" strokeLinecap="round" fill="none" />
      </g>
    );
  }

  // Idle & Welcome: relaxed natural arm resting downward beside waist/skirt
  return (
    <g>
      <path
        d="M352 310 C372 314, 385 328, 387 346 C385 356, 371 359, 357 351 L352 347 Z"
        fill="#F3EEF5"
      />
      <path d="M387 343 L366 353" stroke="#0E0D0C" strokeWidth="5.5" strokeLinecap="round" />
      <path
        d="M376 349 Q386 384 390 418"
        fill="none"
        stroke="#FFE3CE"
        strokeWidth="21"
        strokeLinecap="round"
      />
      <ellipse cx="391" cy="426" rx="12.5" ry="14" fill="#FFE3CE" />
      <path d="M382 422 Q377 429 382 437" stroke="#FFE3CE" strokeWidth="6.5" strokeLinecap="round" fill="none" />
      <path d="M398 436 L399 447 M391 438 L390 449 M385 436 L383 446" stroke="#FFE3CE" strokeWidth="5.8" strokeLinecap="round" fill="none" />
    </g>
  );
};

/** Official attached Xương character sprite (/assets/aistudio/image_5cfb361c.png) with flexible poses & talking mouth */
export const XuongCharacter: React.FC<{
  className?: string;
  pose?: XuongPose;
  heldBallVariant?: number | null;
  heldBallNumber?: number | null;
  celebrate?: boolean;
  isSpeaking?: boolean;
  isWalking?: boolean;
  onClick?: () => void;
}> = ({
  className = '',
  pose,
  heldBallVariant = null,
  heldBallNumber = null,
  celebrate = false,
  isSpeaking = false,
  isWalking = false,
  onClick,
}) => {
  const uid = useId().replace(/:/g, '');
  const mouthClipId = `xuongMouthClip-${uid}`;
  const bodyClipId = `xuongBodyClip-${uid}`;
  const [src, setSrc] = useState<string>(
    cachedTransparentXuongUrl ?? '/assets/aistudio/image_5cfb361c.png',
  );

  useEffect(() => {
    let mounted = true;
    getTransparentXuongUrl().then((url) => {
      if (mounted) setSrc(url);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const resolvedPose: XuongPose =
    pose ?? (celebrate ? 'celebrate' : isSpeaking ? 'talk' : 'idle');

  const bodyTransform =
    resolvedPose === 'pickup'
      ? 'translate(-12 36) rotate(-7 294 580)'
      : resolvedPose === 'throw'
        ? 'translate(-4 4) rotate(-3 294 580)'
        : undefined;

  const svgGraphic = (
    <svg
      viewBox="0 0 587 752"
      preserveAspectRatio="xMidYMax meet"
      role={onClick ? undefined : 'img'}
      aria-label={onClick ? undefined : 'Nhân vật Xương mặc trang phục dân tộc Thái'}
      aria-hidden={onClick ? true : undefined}
      className={`w-full h-full drop-shadow-[0_10px_14px_rgba(15,23,42,0.18)] ${
        isWalking
          ? 'animate-xuong-walk'
          : celebrate || resolvedPose === 'celebrate'
            ? 'animate-float-slow'
            : resolvedPose === 'pickup' || resolvedPose === 'throw'
              ? 'transition-transform duration-200'
              : 'animate-xuong-breathe'
      }`}
    >
      <defs>
        {/* Mask static T-pose outstretched arms while preserving Khăn Piêu tails, torso, skirt & legs */}
        <clipPath id={bodyClipId}>
          <polygon points="0,0 587,0 587,298 434,300 434,308 359,308 359,360 587,360 587,752 0,752 0,360 249,360 249,308 188,308 188,300 0,298" />
        </clipPath>
      </defs>

      <g transform={bodyTransform}>
        <image
          href={src}
          x="0"
          y="0"
          width="587"
          height="752"
          clipPath={`url(#${bodyClipId})`}
        />

        {/* Dynamic pose-driven articulated arms */}
        <XuongArm
          side="left"
          pose={resolvedPose}
          isSpeaking={isSpeaking}
          heldBallVariant={heldBallVariant}
          heldBallNumber={heldBallNumber}
        />
        <XuongArm side="right" pose={resolvedPose} isSpeaking={isSpeaking} />

        {isSpeaking && (
        <g>
          {/* Mask static closed smile in exact skin tone (#FFE3CE) */}
          <ellipse cx="300.5" cy="259.5" rx="20" ry="5.5" fill="#FFE3CE" />

          {/* Animated cheerful talking mouth anchored to top lip at (300.5, 258) */}
          <g transform="translate(300.5, 258)">
            <g className="animate-xuong-talk">
              <defs>
                <clipPath id={mouthClipId}>
                  <path d="M -13.5 -0.5 Q 0 -1.5 13.5 -0.5 C 13.5 11.5 7.5 15 0 15 C -7.5 15 -13.5 11.5 -13.5 -0.5 Z" />
                </clipPath>
              </defs>
              <path
                d="M -13.5 -0.5 Q 0 -1.5 13.5 -0.5 C 13.5 11.5 7.5 15 0 15 C -7.5 15 -13.5 11.5 -13.5 -0.5 Z"
                fill="#8E2D24"
              />
              <g clipPath={`url(#${mouthClipId})`}>
                <rect x="-10" y="-2" width="20" height="4.2" rx="2" fill="#FFFFFF" />
                <ellipse cx="0" cy="12.5" rx="8.5" ry="4.5" fill="#F28B82" />
              </g>
              <path
                d="M -13.5 -0.5 Q 0 -1.5 13.5 -0.5 C 13.5 11.5 7.5 15 0 15 C -7.5 15 -13.5 11.5 -13.5 -0.5 Z"
                fill="none"
                stroke="#B25039"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </g>
          </g>
        </g>
      )}
      </g>
    </svg>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        data-testid="xuong-character"
        data-speaking={isSpeaking ? 'true' : 'false'}
        data-pose={resolvedPose}
        aria-label="Bấm vào Xương để nghe lại lời hướng dẫn"
        title="Bấm vào Xương để nghe lại"
        className={`pointer-events-auto select-none flex items-end justify-center bg-transparent border-0 p-0 rounded-2xl cursor-pointer transition-transform duration-150 hover:scale-[1.03] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${className}`}
      >
        {svgGraphic}
      </button>
    );
  }

  return (
    <div
      data-testid="xuong-character"
      data-speaking={isSpeaking ? 'true' : 'false'}
      data-pose={resolvedPose}
      className={`pointer-events-none select-none flex items-end justify-center ${className}`}
    >
      {svgGraphic}
    </div>
  );
};

const SCARF_ACCENTS = [
  { main: '#18181B', fold: '#27272A', border1: '#E11D48', border2: '#4ADE80', border3: '#F472B6', motif: 'zigzag' as const },
  { main: '#1E1B4B', fold: '#312E81', border1: '#F59E0B', border2: '#EC4899', border3: '#38BDF8', motif: 'diamond' as const },
  { main: '#14241C', fold: '#1F3A2C', border1: '#DC2626', border2: '#FACC15', border3: '#10B981', motif: 'wave' as const },
  { main: '#2B192E', fold: '#432548', border1: '#EC4899', border2: '#22C55E', border3: '#F97316', motif: 'cross' as const },
];

function renderScarfMotif(motif: (typeof SCARF_ACCENTS)[number]['motif'], yCenter: number) {
  if (motif === 'zigzag') {
    return (
      <path
        d={`M18 ${yCenter + 2} L27 ${yCenter - 4} L36 ${yCenter + 2} L45 ${yCenter - 4} L54 ${yCenter + 2} L62 ${yCenter - 3}`}
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    );
  }
  if (motif === 'diamond') {
    return (
      <g stroke="#FFFBEB" strokeWidth="1.8" fill="none">
        {[24, 40, 56].map((cx) => (
          <polygon key={cx} points={`${cx},${yCenter - 5} ${cx + 5},${yCenter} ${cx},${yCenter + 5} ${cx - 5},${yCenter}`} />
        ))}
      </g>
    );
  }
  if (motif === 'wave') {
    return (
      <path
        d={`M18 ${yCenter} Q24 ${yCenter - 6} 30 ${yCenter} T42 ${yCenter} T54 ${yCenter} T62 ${yCenter}`}
        stroke="#FEF08A"
        strokeWidth="2.2"
        strokeLinecap="round"
        fill="none"
      />
    );
  }
  return (
    <g stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round">
      {[23, 40, 57].map((cx) => (
        <g key={cx}>
          <line x1={cx - 4} y1={yCenter - 4} x2={cx + 4} y2={yCenter + 4} />
          <line x1={cx + 4} y1={yCenter - 4} x2={cx - 4} y2={yCenter + 4} />
        </g>
      ))}
    </g>
  );
}

/** Precision 2D flat-vector tall standing bamboo display frame (3, 5, or 4 equal-width slots) grounded cleanly on stall floor */
export const BAMBOO_FRAME_SLOT_W = 56;
export const BAMBOO_FRAME_PAD_X = 18;
export const BAMBOO_FRAME_H = 310;

export const BambooScarfFrameSvg: React.FC<{
  slotCount: number;
  isSelected?: boolean;
  isCompleted?: boolean;
  className?: string;
}> = ({ slotCount, isSelected = false, isCompleted = false, className = 'w-full h-full' }) => {
  const uid = useId().replace(/:/g, '');
  const hGradId = `bambooH-${uid}`;
  const vGradId = `bambooV-${uid}`;
  const innerW = slotCount * BAMBOO_FRAME_SLOT_W;
  const totalW = innerW + BAMBOO_FRAME_PAD_X * 2;
  const xStart = BAMBOO_FRAME_PAD_X;
  const xEnd = BAMBOO_FRAME_PAD_X + innerW;

  return (
    <svg
      viewBox={`0 0 ${totalW} ${BAMBOO_FRAME_H}`}
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={hGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#EED492" />
          <stop offset="55%" stopColor="#CFA653" />
          <stop offset="100%" stopColor="#9C712B" />
        </linearGradient>
        <linearGradient id={vGradId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#E5C57B" />
          <stop offset="55%" stopColor="#C99E4B" />
          <stop offset="100%" stopColor="#966C27" />
        </linearGradient>
      </defs>

      {/* Subtle selection halo tightly hugging frame bounds */}
      {isSelected && !isCompleted && (
        <rect
          x={xStart - 11}
          y="10"
          width={innerW + 22}
          height="295"
          rx="12"
          fill="#38BDF8"
          fillOpacity="0.1"
          stroke="#0EA5E9"
          strokeWidth="3.5"
        />
      )}

      {/* Grounded contact shadows directly beneath the two outer bamboo stand feet */}
      <ellipse cx={xStart} cy="304" rx="24" ry="5.5" fill="#5C4422" opacity="0.22" />
      <ellipse cx={xStart} cy="302" rx="18" ry="4.5" fill="#452D12" opacity="0.34" />
      <ellipse cx={xEnd} cy="304" rx="24" ry="5.5" fill="#5C4422" opacity="0.22" />
      <ellipse cx={xEnd} cy="302" rx="18" ry="4.5" fill="#452D12" opacity="0.34" />

      {/* Lower horizontal bamboo tie-bar connecting outer & inner poles cleanly */}
      <rect
        x={xStart - 2}
        y="178"
        width={innerW + 4}
        height="8"
        rx="4"
        fill={`url(#${hGradId})`}
        stroke="#6B4A1B"
        strokeWidth="1.5"
      />

      {/* Vertical bamboo poles (tall outer legs reach down to stall ground; inner dividers meet lower tie-bar) */}
      {Array.from({ length: slotCount + 1 }).map((_, idx) => {
        const cx = xStart + idx * BAMBOO_FRAME_SLOT_W;
        const isOuter = idx === 0 || idx === slotCount;
        const poleW = isOuter ? 11 : 8;
        const poleTop = 26;
        const poleBottom = isOuter ? 298 : 184;

        return (
          <g key={idx}>
            <rect
              x={cx - poleW / 2}
              y={poleTop}
              width={poleW}
              height={poleBottom - poleTop}
              rx={poleW / 2}
              fill={`url(#${vGradId})`}
              stroke="#6B4A1B"
              strokeWidth="1.5"
            />
            {/* Subtle vertical bamboo node rings */}
            <line
              x1={cx - poleW / 2 + 1}
              y1="98"
              x2={cx + poleW / 2 - 1}
              y2="98"
              stroke="#7A531E"
              strokeWidth="1.6"
            />
            {isOuter && (
              <>
                <line
                  x1={cx - poleW / 2 + 1}
                  y1="238"
                  x2={cx + poleW / 2 - 1}
                  y2="238"
                  stroke="#7A531E"
                  strokeWidth="1.6"
                />
                {/* Grounded bamboo base skid resting flat on the stall earthen floor */}
                <rect
                  x={cx - 14}
                  y="294"
                  width="28"
                  height="9"
                  rx="4.5"
                  fill="#9A6F2E"
                  stroke="#5C3D14"
                  strokeWidth="1.5"
                />
                <rect x={cx - 10} y="295.5" width="20" height="2.8" rx="1.4" fill="#DFBC70" opacity="0.65" />
              </>
            )}
          </g>
        );
      })}

      {/* Top horizontal bamboo pole for draping Khăn Piêu */}
      <rect
        x={xStart - 10}
        y="17"
        width={innerW + 20}
        height="14"
        rx="7"
        fill={`url(#${hGradId})`}
        stroke={isSelected && !isCompleted ? '#0284C7' : '#6B4A1B'}
        strokeWidth={isSelected && !isCompleted ? '2.2' : '1.7'}
      />
      {/* Highlight sheen along top edge of horizontal pole */}
      <line
        x1={xStart - 4}
        y1="20.5"
        x2={xEnd + 4}
        y2="20.5"
        stroke="#F9E8B2"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.7"
      />

      {/* Bamboo node rings centered in each slot + precision rattan lashings at every joint */}
      {Array.from({ length: slotCount }).map((_, sIdx) => {
        const midX = xStart + (sIdx + 0.5) * BAMBOO_FRAME_SLOT_W;
        return (
          <line
            key={`node-${sIdx}`}
            x1={midX}
            y1="18"
            x2={midX}
            y2="30"
            stroke="#7A531E"
            strokeWidth="1.6"
            opacity="0.55"
          />
        );
      })}
      {Array.from({ length: slotCount + 1 }).map((_, idx) => {
        const cx = xStart + idx * BAMBOO_FRAME_SLOT_W;
        return (
          <g key={`tie-${idx}`}>
            {/* Top pole rattan lashing */}
            <rect x={cx - 5.5} y="16" width="11" height="16" rx="2.5" fill="#7A4E1D" stroke="#4E3110" strokeWidth="1" />
            <line x1={cx - 3.5} y1="18" x2={cx + 3.5} y2="30" stroke="#C6934B" strokeWidth="1.4" strokeLinecap="round" />
            <line x1={cx + 3.5} y1="18" x2={cx - 3.5} y2="30" stroke="#C6934B" strokeWidth="1.4" strokeLinecap="round" />
            {/* Lower tie-bar rattan lashing */}
            <rect x={cx - 4.5} y="177" width="9" height="10" rx="2" fill="#7A4E1D" stroke="#4E3110" strokeWidth="0.9" />
          </g>
        );
      })}
    </svg>
  );
};

/** Thai Khăn Piêu scarf SVG (folded on 3/4 table OR draped over a horizontal bamboo pole) */
export const KhanPieuSvg: React.FC<{
  colorIndex?: number;
  variant?: 'table' | 'draped';
  className?: string;
}> = ({ colorIndex = 0, variant = 'table', className = 'w-24 h-16' }) => {
  const palette = SCARF_ACCENTS[colorIndex % SCARF_ACCENTS.length];

  if (variant === 'draped') {
    return (
      <svg viewBox="0 0 80 124" className={className} aria-hidden="true">
        {/* Back tail peeking slightly below horizontal bamboo bar for depth */}
        <path
          d="M21 18 L59 18 L61 46 L19 46 Z"
          fill="#090D16"
          opacity="0.72"
        />
        {/* Top curved fold wrapping directly OVER the horizontal bamboo bar (bar sits around y=16..24) */}
        <path
          d="M18 19 Q18 7 40 7 Q62 7 62 19 L65 102 L15 102 Z"
          fill={palette.main}
          stroke="#0F172A"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Soft highlight over the rounded top fold where scarf rests on bamboo pole */}
        <path
          d="M20 15 Q40 8 60 15"
          stroke={palette.fold}
          strokeWidth="5"
          strokeLinecap="round"
          fill="none"
          opacity="0.85"
        />
        {/* Subtle crease line under the bamboo bar */}
        <path
          d="M17 24 Q40 27 63 24"
          stroke="#090D16"
          strokeWidth="2.5"
          fill="none"
          opacity="0.55"
        />
        {/* Vertical cloth drape shadow */}
        <path d="M40 26 L40 70" stroke="#334155" strokeWidth="1.8" opacity="0.45" />
        {/* Upper decorative motif band */}
        <rect x="16" y="42" width="48" height="4" fill={palette.border2} opacity="0.85" />
        {/* Embroidered lower border */}
        <rect x="15" y="72" width="50" height="12" fill={palette.border1} />
        <rect x="15" y="84" width="50" height="9" fill={palette.border2} />
        <rect x="15" y="93" width="50" height="9" fill={palette.border3} />
        {renderScarfMotif(palette.motif, 78)}
        {/* Tassels (cút piêu) */}
        <circle cx="19" cy="110" r="4.5" fill={palette.border1} />
        <circle cx="40" cy="110" r="4.5" fill={palette.border2} />
        <circle cx="61" cy="110" r="4.5" fill={palette.border3} />
      </svg>
    );
  }

  // Folded / laid out in 3/4 perspective on table
  return (
    <svg viewBox="0 0 120 72" className={className} aria-hidden="true">
      {/* Soft drop shadow */}
      <ellipse cx="60" cy="60" rx="48" ry="8" fill="rgba(0,0,0,0.18)" />
      {/* Folded scarf trapezoid (3/4 tilt) */}
      <polygon points="22,18 98,18 110,54 10,54" fill={palette.main} stroke="#0F172A" strokeWidth="2" />
      {/* Left embroidered band */}
      <polygon points="22,18 38,18 30,54 10,54" fill={palette.border1} />
      <polygon points="34,18 44,18 37,54 27,54" fill={palette.border2} />
      {/* Right embroidered band */}
      <polygon points="82,18 98,18 110,54 90,54" fill={palette.border1} />
      <polygon points="76,18 86,18 93,54 83,54" fill={palette.border3} />
      {/* Distinct per-scarf embroidered stitch patterns */}
      {palette.motif === 'zigzag' && (
        <>
          <path d="M18 30 L27 25 L23 39 L15 44" stroke="#FFF" strokeWidth="2" fill="none" />
          <path d="M101 30 L92 25 L96 39 L104 44" stroke="#FFF" strokeWidth="2" fill="none" />
        </>
      )}
      {palette.motif === 'diamond' && (
        <>
          <polygon points="24,27 29,36 22,45 17,36" stroke="#FFFBEB" strokeWidth="1.8" fill="none" />
          <polygon points="96,27 103,36 98,45 91,36" stroke="#FFFBEB" strokeWidth="1.8" fill="none" />
        </>
      )}
      {palette.motif === 'wave' && (
        <>
          <path d="M17 30 Q26 36 16 44" stroke="#FEF08A" strokeWidth="2" fill="none" />
          <path d="M103 30 Q94 36 104 44" stroke="#FEF08A" strokeWidth="2" fill="none" />
        </>
      )}
      {palette.motif === 'cross' && (
        <>
          <path d="M19 30 L27 42 M27 30 L17 42" stroke="#FFF" strokeWidth="2" strokeLinecap="round" />
          <path d="M93 30 L103 42 M101 30 L93 42" stroke="#FFF" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {/* Center folded stripe accent */}
      <line x1="48" y1="22" x2="72" y2="22" stroke={palette.border2} strokeWidth="2.5" opacity="0.85" />
      {/* Tassels */}
      <circle cx="11" cy="57" r="4" fill={palette.border1} />
      <circle cx="24" cy="57" r="4" fill={palette.border2} />
      <circle cx="96" cy="57" r="4" fill={palette.border3} />
      <circle cx="109" cy="57" r="4" fill={palette.border1} />
    </svg>
  );
};

/** Woven bamboo Mẹt Tre & Lồng Bàn Tre in clean 2D flat-vector 3/4 perspective */
const MET_RIM_TIE_ANGLES = [22, 65, 115, 158, 202, 245, 295, 338];
const MET_LID_PATH =
  'M 22 73 C 22 29, 56 14, 100 14 C 144 14, 178 29, 178 73 A 78 24 0 0 1 22 73 Z';

export const BambooMetSvg: React.FC<{
  showLid?: boolean;
  cakeCount?: number;
  highlight?: 'amber' | 'sky' | null;
  className?: string;
}> = ({ showLid = false, cakeCount = 0, highlight = null, className = 'w-48 h-32' }) => {
  const uid = useId().replace(/:/g, '');
  const trayClipId = `metTrayClip-${uid}`;
  const lidClipId = `metLidClip-${uid}`;
  const lidGradId = `metLidGrad-${uid}`;

  const cakePositions =
    cakeCount <= 2
      ? [
          { cx: 76, cy: 73 },
          { cx: 124, cy: 75 },
        ]
      : [
          { cx: 74, cy: 66 },
          { cx: 120, cy: 65 },
          { cx: 84, cy: 82 },
          { cx: 128, cy: 81 },
        ];

  return (
    <svg viewBox="0 0 200 130" className={className} aria-hidden="true">
      <defs>
        <clipPath id={trayClipId}>
          <ellipse cx="100" cy="75.5" rx="74" ry="24.5" />
        </clipPath>
        <clipPath id={lidClipId}>
          <path d={MET_LID_PATH} />
        </clipPath>
        <linearGradient id={lidGradId} x1="20%" y1="10%" x2="85%" y2="95%">
          <stop offset="0%" stopColor="#F7D378" />
          <stop offset="55%" stopColor="#E2A03D" />
          <stop offset="100%" stopColor="#BE6E1D" />
        </linearGradient>
      </defs>

      {/* Soft grounded contact shadow on wooden table */}
      <ellipse cx="100" cy="88" rx="88" ry="30" fill="#451A03" opacity="0.22" />

      {/* Tight elliptical focus rim hugging only the mẹt itself */}
      {highlight && (
        <ellipse
          cx="100"
          cy="77"
          rx="91"
          ry="34"
          fill={highlight === 'amber' ? '#FBBF24' : '#38BDF8'}
          fillOpacity="0.14"
          stroke={highlight === 'amber' ? '#F59E0B' : '#0EA5E9'}
          strokeWidth="3.8"
        />
      )}

      {/* Outer woven bamboo rim (cạp mẹt) with 3/4 side depth */}
      <ellipse cx="100" cy="80" rx="87" ry="31" fill="#8C4414" />
      <ellipse cx="100" cy="75" rx="87" ry="30" fill="#BA6522" />
      <ellipse cx="100" cy="74.5" rx="83.5" ry="28.5" fill="#D58235" />

      {/* Rattan lashing ties evenly binding the bamboo rim */}
      {MET_RIM_TIE_ANGLES.map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const x1 = 100 + 75.5 * Math.cos(rad);
        const y1 = 75 + 25.5 * Math.sin(rad);
        const x2 = 100 + 86.5 * Math.cos(rad);
        const y2 = 75 + 30.2 * Math.sin(rad);
        return (
          <g key={deg}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#6F340E" strokeWidth="4.2" strokeLinecap="round" />
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#E9AC63" strokeWidth="1.4" strokeLinecap="round" />
          </g>
        );
      })}

      {/* Inner recessed bamboo bed */}
      <ellipse cx="100" cy="74.5" rx="76" ry="25.5" fill="#9E5218" />

      {!showLid && (
        <g>
          <g clipPath={`url(#${trayClipId})`}>
            {/* Top inner wall shadow + warm sunlit woven bed */}
            <ellipse cx="100" cy="75.5" rx="74" ry="24.5" fill="#DCA748" />
            <ellipse cx="100" cy="78" rx="73" ry="24" fill="#F4D382" />
            <ellipse cx="96" cy="78" rx="50" ry="15" fill="#FAE6A7" opacity="0.55" />

            {/* Clean criss-cross bamboo weave strips (nan tre) */}
            <g stroke="#C98B2B" strokeWidth="1.5" opacity="0.34" fill="none">
              {[58, 66, 74, 82, 90].map((y) => (
                <path key={`h-${y}`} d={`M24 ${y} Q100 ${y + 3} 176 ${y}`} />
              ))}
              {[-60, -35, -10, 15, 40, 65, 90, 115, 140, 165].map((x) => (
                <line key={`d1-${x}`} x1={x} y1="48" x2={x + 48} y2="104" />
              ))}
              {[-10, 15, 40, 65, 90, 115, 140, 165, 190, 215].map((x) => (
                <line key={`d2-${x}`} x1={x} y1="48" x2={x - 48} y2="104" />
              ))}
            </g>
            <g stroke="#FDF2C6" strokeWidth="1.1" opacity="0.38" fill="none">
              {[60, 68, 76, 84, 92].map((y) => (
                <path key={`hl-${y}`} d={`M24 ${y} Q100 ${y + 3} 176 ${y}`} />
              ))}
            </g>
          </g>

          {/* Bánh giầy resting on cut banana leaves inside when open */}
          {Array.from({ length: cakeCount }).map((_, idx) => {
            const p = cakePositions[idx % cakePositions.length];
            return (
              <g key={idx} transform={`translate(${p.cx}, ${p.cy})`}>
                <ellipse cx="0" cy="6" rx="17" ry="8" fill="#9A5B1A" opacity="0.26" />
                <path
                  d="M-16 2 Q-15 -6 -9 -6.5 L10 -6.5 Q16 -5 16 2 L14 4 L16 6 Q14 11 8 11 L-10 11 Q-16 9 -16 2 Z"
                  fill="#22A84A"
                />
                <path d="M-14 2.5 Q0 1 14 2.5" stroke="#BBF7D0" strokeWidth="1.2" fill="none" />
                <ellipse cx="0" cy="2.2" rx="11.5" ry="6.4" fill="#DCE5EE" />
                <ellipse cx="0" cy="0" rx="11" ry="5.8" fill="#FFFFFF" />
                <ellipse cx="-3.5" cy="-1.5" rx="4.2" ry="1.7" fill="#F8FAFC" opacity="0.9" />
              </g>
            );
          })}
        </g>
      )}

      {/* Domed woven bamboo lid (Lồng bàn tre) seated cleanly inside the mẹt rim */}
      {showLid && (
        <g>
          <ellipse cx="100" cy="76" rx="78" ry="24.5" fill="#7C3A10" opacity="0.35" />

          <g clipPath={`url(#${lidClipId})`}>
            <path d={MET_LID_PATH} fill={`url(#${lidGradId})`} />

            {/* Soft sunlit upper-left dome highlight */}
            <ellipse
              cx="72"
              cy="36"
              rx="34"
              ry="16"
              transform="rotate(-18 72 36)"
              fill="#FDEAA8"
              opacity="0.48"
            />

            {/* Radial meridian bamboo ribs */}
            <g stroke="#B96A1D" strokeWidth="1.6" opacity="0.34" fill="none">
              <path d="M100 14 L100 97" />
              <path d="M94 14.5 Q72 44 68 96" />
              <path d="M106 14.5 Q128 44 132 96" />
              <path d="M87 16 Q48 43 41 90" />
              <path d="M113 16 Q152 43 159 90" />
              <path d="M80 18 Q33 39 25 79" />
              <path d="M120 18 Q167 39 175 79" />
            </g>

            {/* Latitudinal 3/4 woven bamboo bands curving parallel to the front rim */}
            <g fill="none">
              <path d="M56 26 A 44 11 0 0 0 144 26" stroke="#BA6B1D" strokeWidth="2" opacity="0.36" />
              <path d="M56 28 A 44 11 0 0 0 144 28" stroke="#FCE9AE" strokeWidth="1.2" opacity="0.4" />
              <path d="M38 40 A 62 17 0 0 0 162 40" stroke="#BA6B1D" strokeWidth="2.2" opacity="0.36" />
              <path d="M38 42 A 62 17 0 0 0 162 42" stroke="#FCE9AE" strokeWidth="1.3" opacity="0.4" />
              <path d="M26 55 A 74 21 0 0 0 174 55" stroke="#BA6B1D" strokeWidth="2.4" opacity="0.36" />
              <path d="M26 57 A 74 21 0 0 0 174 57" stroke="#FCE9AE" strokeWidth="1.3" opacity="0.4" />
            </g>

            {/* Bound bamboo lower rim of the lồng bàn resting flush inside the mẹt */}
            <path d="M 21 71 A 79 24 0 0 0 179 71" fill="none" stroke="#9B4D16" strokeWidth="7" strokeLinecap="round" />
            <path d="M 22 69.5 A 78 23.5 0 0 0 178 69.5" fill="none" stroke="#C97326" strokeWidth="2.2" strokeLinecap="round" />

            {/* Rattan lashing ties on the lồng bàn lower edge */}
            {[
              { x: 48, y1: 86, y2: 91 },
              { x: 74, y1: 92, y2: 97 },
              { x: 100, y1: 94, y2: 99 },
              { x: 126, y1: 92, y2: 97 },
              { x: 152, y1: 86, y2: 91 },
            ].map((t, i) => (
              <line
                key={i}
                x1={t.x}
                y1={t.y1}
                x2={t.x}
                y2={t.y2}
                stroke="#6F340E"
                strokeWidth="3"
                strokeLinecap="round"
              />
            ))}
          </g>

          {/* Top woven bamboo collar & arched loop handle (quai cầm lồng bàn) */}
          <ellipse cx="100" cy="15.5" rx="18" ry="5.8" fill="#9E4F16" />
          <ellipse cx="100" cy="14.5" rx="15" ry="4.4" fill="#CE792B" />
          <path d="M90 14 C90 3.5, 110 3.5, 110 14" fill="none" stroke="#7A380F" strokeWidth="5.2" strokeLinecap="round" />
          <path d="M90 13.5 C90 3.5, 110 3.5, 110 13.5" fill="none" stroke="#BA6722" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
};

/** Authentic Cut Banana Leaf (Miếng lá chuối) lying flat in 3/4 view */
export const BananaLeafSvg: React.FC<{ className?: string }> = ({ className = 'w-16 h-11' }) => (
  <svg viewBox="0 0 96 60" className={className} aria-hidden="true">
    {/* Grounded contact shadow on wooden table */}
    <ellipse cx="48" cy="36" rx="39" ry="18" fill="#3B1A06" opacity="0.24" />
    {/* Broad cut rectangular-oval banana leaf blade with one slight natural split */}
    <path
      d="M11 30 Q12 13 25 11 L71 10 Q83 12 85 24 L77 27 L85 30 Q84 45 71 47 L24 48 Q12 46 11 30 Z"
      fill="#1EA348"
    />
    {/* Upper 3/4 leaf blade sunlit sheen */}
    <path
      d="M13 28 Q14 15 26 13 L70 12 Q80 14 82 23 L13 28 Z"
      fill="#2EC25B"
      opacity="0.65"
    />
    {/* Fine parallel lateral banana-leaf veins (gân lá song song) */}
    <g stroke="#157A35" strokeWidth="1.15" opacity="0.45" fill="none">
      {[22, 30, 38, 46, 54, 62, 70].map((vx) => (
        <g key={vx}>
          <line x1={vx} y1="28" x2={vx + 2.5} y2="12.5" />
          <line x1={vx} y1="30" x2={vx + 2.5} y2="45.5" />
        </g>
      ))}
    </g>
    <g stroke="#86EFAC" strokeWidth="0.9" opacity="0.35" fill="none">
      {[25, 33, 41, 49, 57, 65].map((vx) => (
        <g key={vx}>
          <line x1={vx} y1="28" x2={vx + 2.5} y2="12.5" />
          <line x1={vx} y1="30" x2={vx + 2.5} y2="45.5" />
        </g>
      ))}
    </g>
    {/* Prominent pale-green banana-leaf midrib (sống lá) */}
    <path d="M11 30 Q47 27 82 29" stroke="#C6F6D5" strokeWidth="2.8" strokeLinecap="round" fill="none" />
    <path d="M11 31 Q47 28 82 30" stroke="#15803D" strokeWidth="0.9" opacity="0.35" fill="none" />
  </svg>
);

/** Bánh Giầy (white sticky rice cake), optionally resting on a cut banana leaf */
export const BanhGiaySvg: React.FC<{ hasLeaf?: boolean; className?: string }> = ({
  hasLeaf = false,
  className = 'w-16 h-12',
}) => (
  <svg viewBox="0 0 88 62" className={className} aria-hidden="true">
    {hasLeaf ? (
      <g>
        <ellipse cx="44" cy="39" rx="34" ry="16" fill="#3B1A06" opacity="0.22" />
        <path
          d="M11 34 Q12 18 24 16 L65 15 Q76 17 77 28 L71 31 L77 34 Q76 47 64 49 L23 50 Q12 48 11 34 Z"
          fill="#1EA348"
        />
        <path d="M13 32 Q14 20 25 18 L64 17 Q73 19 75 27 L13 32 Z" fill="#2EC25B" opacity="0.55" />
        <g stroke="#157A35" strokeWidth="1" opacity="0.4" fill="none">
          {[22, 31, 40, 49, 58, 66].map((vx) => (
            <line key={vx} x1={vx} y1="18" x2={vx + 2} y2="47" />
          ))}
        </g>
        <path d="M11 34 Q44 31 75 33" stroke="#C6F6D5" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      </g>
    ) : (
      <ellipse cx="44" cy="37" rx="22" ry="12" fill="#3B1A06" opacity="0.18" />
    )}
    <ellipse cx="44" cy="31.5" rx="21" ry="12" fill="#CBD5E1" stroke="#94A3B8" strokeWidth="0.9" />
    <ellipse cx="44" cy="27.5" rx="20.5" ry="11.2" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="0.8" />
    <ellipse cx="38" cy="24.5" rx="8" ry="3.2" fill="#F8FAFC" opacity="0.9" />
  </svg>
);

/** Simple clean porcelain-blue ceramic plate in 3/4 view for strong contrast with white bánh giầy */
export const ServePlateSvg: React.FC<{
  highlight?: 'amber' | 'sky' | null;
  className?: string;
}> = ({ highlight = null, className = 'w-full h-full' }) => (
  <svg viewBox="0 0 220 140" className={className} aria-hidden="true">
    {/* Soft grounded contact shadow on wooden table */}
    <ellipse cx="110" cy="80" rx="92" ry="40" fill="#451A03" opacity="0.24" />
    {/* Tight elliptical focus rim hugging only the plate */}
    {highlight && (
      <ellipse
        cx="110"
        cy="73"
        rx="96"
        ry="42.5"
        fill={highlight === 'amber' ? '#FBBF24' : '#38BDF8'}
        fillOpacity="0.16"
        stroke={highlight === 'amber' ? '#F59E0B' : '#0EA5E9'}
        strokeWidth="4"
      />
    )}
    {/* Ceramic underside thickness lip */}
    <ellipse cx="110" cy="75" rx="92" ry="40" fill="#4E78A0" />
    {/* Clean porcelain-blue plate top surface */}
    <ellipse cx="110" cy="71" rx="92" ry="39" fill="#9BC3E6" stroke="#5B89B4" strokeWidth="1.5" />
    {/* Subtle recessed inner well */}
    <ellipse cx="110" cy="72" rx="71" ry="29" fill="#77A7D2" opacity="0.6" />
    <ellipse cx="110" cy="73.5" rx="69.5" ry="27.5" fill="#B2D3F0" />
  </svg>
);

/** Traditional wooden & woven-bamboo Preservation Box (Hộp bảo quản bánh) in 3/4 tabletop perspective */
export const StorageBoxSvg: React.FC<{
  isClosed: boolean;
  highlight?: boolean;
  className?: string;
}> = ({ isClosed, highlight = false, className = 'w-full h-full' }) => {
  const uid = useId().replace(/:/g, '');
  const wallGradId = `boxWall-${uid}`;
  const lidGradId = `boxLid-${uid}`;
  const floorClipId = `boxFloor-${uid}`;
  const lidPanelClipId = `boxLidPanel-${uid}`;

  return (
    <svg viewBox="0 0 220 175" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={wallGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#BA6522" />
          <stop offset="65%" stopColor="#9C4D15" />
          <stop offset="100%" stopColor="#7C3A10" />
        </linearGradient>
        <linearGradient id={lidGradId} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#F7D378" />
          <stop offset="55%" stopColor="#E2A03D" />
          <stop offset="100%" stopColor="#BE6E1D" />
        </linearGradient>
        <clipPath id={floorClipId}>
          <path d="M 38 64 Q 38 58 45 58 L 175 58 Q 182 58 182 64 L 188 112 Q 189 119 181 119 L 39 119 Q 31 119 32 112 Z" />
        </clipPath>
        <clipPath id={lidPanelClipId}>
          <path d="M 38 58 Q 38 54 44 54 L 176 54 Q 182 54 182 58 L 187 96 Q 188 101 182 101 L 38 101 Q 32 101 33 96 Z" />
        </clipPath>
      </defs>

      {/* Soft grounded contact shadow on wooden table */}
      <path
        d="M 22 146 Q 22 157 110 157 Q 198 157 198 146 L 194 139 L 26 139 Z"
        fill="#451A03"
        opacity="0.24"
      />

      {/* Tight silhouette highlight matching open or closed state */}
      {highlight && (
        <path
          d={
            isClosed
              ? 'M 28 45 Q 28 38 38 38 L 182 38 Q 192 38 192 45 L 203 102 Q 204 111 196 114 L 192 145 Q 191 154 180 154 L 40 154 Q 29 154 28 145 L 24 114 Q 16 111 17 102 Z'
              : 'M 36 22 Q 36 15 45 15 L 175 15 Q 184 15 184 22 L 188 49 Q 193 52 194 60 L 200 112 L 192 145 Q 191 154 180 154 L 40 154 Q 29 154 28 145 L 20 112 L 26 60 Q 27 52 32 49 Z'
          }
          fill="#38BDF8"
          fillOpacity="0.14"
          stroke="#0EA5E9"
          strokeWidth="4"
          strokeLinejoin="round"
        />
      )}

      {/* OPEN STATE: compact hinged lid angled naturally behind the back rim */}
      {!isClosed && (
        <g>
          {/* Outer rim of angled open lid */}
          <path
            d="M 39 24 Q 39 18 46 18 L 174 18 Q 181 18 181 24 L 186 52 L 34 52 Z"
            fill="#9E5218"
            stroke="#6F340E"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Inner lid wooden frame */}
          <path
            d="M 43 27 Q 43 23 48 23 L 172 23 Q 177 23 177 27 L 181 49 L 39 49 Z"
            fill="#C9762C"
          />
          {/* Recessed lid woven bamboo lining (warm muted tone so it stays behind the tray) */}
          <path
            d="M 48 30 Q 48 27 52 27 L 168 27 Q 172 27 172 30 L 175 47 L 45 47 Z"
            fill="#EED086"
          />
          <g stroke="#C6892C" strokeWidth="1.2" opacity="0.32" fill="none">
            <line x1="47" y1="35" x2="173" y2="35" />
            <line x1="46" y1="42" x2="174" y2="42" />
          </g>
          {/* Subtle inner rim shadow along hinge crease */}
          <rect x="38" y="45" width="144" height="5" fill="#7C3A10" opacity="0.26" />
        </g>
      )}

      {/* BOX BASE BODY (rounded 3/4 trapezoid resting stably on wooden table) */}
      {/* Outer upper wood rim */}
      <path
        d="M 29 56 Q 29 48 39 48 L 181 48 Q 191 48 191 56 L 198 112 Q 199 122 189 124 L 31 124 Q 21 122 22 112 Z"
        fill="#D58235"
        stroke="#6F340E"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Rim top highlight bevel */}
      <path
        d="M 39 50 L 181 50"
        stroke="#F6D58E"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.7"
      />

      {/* Recessed interior cavity when open */}
      {!isClosed && (
        <g>
          {/* Inner depth walls */}
          <path
            d="M 36 58 Q 36 54 42 54 L 178 54 Q 184 54 184 58 L 190 112 Q 191 119 183 119 L 37 119 Q 29 119 30 112 Z"
            fill="#8C4414"
          />
          {/* Sunlit woven bamboo inner bottom bed (matching BambooMetSvg) */}
          <g clipPath={`url(#${floorClipId})`}>
            <rect x="28" y="56" width="164" height="66" fill="#F4D382" />
            {/* Shaded back inner wall drop */}
            <path d="M 32 58 L 188 58 L 186 71 L 34 71 Z" fill="#C48332" opacity="0.45" />
            <path d="M 32 58 L 43 69 L 38 119 L 29 119 Z" fill="#A86520" opacity="0.28" />
            <path d="M 188 58 L 177 69 L 182 119 L 191 119 Z" fill="#A86520" opacity="0.28" />
            {/* Subtle bamboo mat weave */}
            <g stroke="#C98B2B" strokeWidth="1.3" opacity="0.34" fill="none">
              {[74, 84, 94, 104, 113].map((y) => (
                <line key={`bh-${y}`} x1="32" y1={y} x2="188" y2={y} />
              ))}
              {[-10, 10, 30, 50, 70, 90, 110, 130, 150, 170].map((x) => (
                <line key={`bd1-${x}`} x1={x} y1="62" x2={x + 36} y2="122" />
              ))}
              {[25, 45, 65, 85, 105, 125, 145, 165, 185, 205].map((x) => (
                <line key={`bd2-${x}`} x1={x} y1="62" x2={x - 36} y2="122" />
              ))}
            </g>
          </g>
          {/* Two small brass back hinges joining lid to back rim */}
          <rect x="64" y="45" width="14" height="7" rx="2" fill="#EAB308" stroke="#78350F" strokeWidth="1.2" />
          <rect x="142" y="45" width="14" height="7" rx="2" fill="#EAB308" stroke="#78350F" strokeWidth="1.2" />
        </g>
      )}

      {/* Front vertical wooden wall of the box */}
      <path
        d="M 22 114 Q 22 122 31 122 L 189 122 Q 198 122 198 114 L 191 142 Q 189 150 179 150 L 41 150 Q 31 150 29 142 Z"
        fill={`url(#${wallGradId})`}
        stroke="#6F340E"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Subtle wood grain curve on front face */}
      <path d="M 42 134 Q 110 138 178 134" stroke="#7C3A10" strokeWidth="1.4" opacity="0.35" fill="none" />
      {/* Brass/bamboo front clasp tab */}
      <rect x="92" y="127" width="36" height="11" rx="4.5" fill="#F4C75C" stroke="#78350F" strokeWidth="1.5" />
      <line x1="97" y1="130" x2="123" y2="130" stroke="#FEF3C7" strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />

      {/* CLOSED STATE: smooth beveled wooden & woven-bamboo lid seated flush on top of box */}
      {isClosed && (
        <g>
          {/* Lid lower overhang lip */}
          <path
            d="M 21 101 L 199 101 L 197 112 Q 196 119 187 119 L 33 119 Q 24 119 23 112 Z"
            fill="#9E5218"
            stroke="#6F340E"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Main lid upper sloped face */}
          <path
            d="M 31 48 Q 31 41 40 41 L 180 41 Q 189 41 189 48 L 199 101 Q 199 109 189 109 L 31 109 Q 21 109 21 101 Z"
            fill="#C9742A"
            stroke="#6F340E"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Inset woven bamboo top panel */}
          <g clipPath={`url(#${lidPanelClipId})`}>
            <rect x="28" y="50" width="164" height="56" fill={`url(#${lidGradId})`} />
            <g stroke="#B96A1D" strokeWidth="1.4" opacity="0.34" fill="none">
              {[62, 72, 82, 92].map((y) => (
                <line key={`lh-${y}`} x1="30" y1={y} x2="190" y2={y} />
              ))}
              {[-10, 12, 34, 56, 78, 100, 122, 144, 166].map((x) => (
                <line key={`ld1-${x}`} x1={x} y1="50" x2={x + 34} y2="104" />
              ))}
              {[24, 46, 68, 90, 112, 134, 156, 178, 200].map((x) => (
                <line key={`ld2-${x}`} x1={x} y1="50" x2={x - 34} y2="104" />
              ))}
            </g>
            {/* Soft top-left highlight */}
            <ellipse cx="78" cy="68" rx="36" ry="12" fill="#FDEAA8" opacity="0.35" />
          </g>
          {/* Panel bevel border */}
          <path
            d="M 38 58 Q 38 54 44 54 L 176 54 Q 182 54 182 58 L 187 96 Q 188 101 182 101 L 38 101 Q 32 101 33 96 Z"
            fill="none"
            stroke="#8C4414"
            strokeWidth="1.8"
          />
          {/* Top wooden/bamboo lid handle */}
          <path
            d="M 92 73 C 92 62, 128 62, 128 73"
            fill="none"
            stroke="#6F340E"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          <path
            d="M 92 72.5 C 92 62, 128 62, 128 72.5"
            fill="none"
            stroke="#E5A24C"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          {/* Center brass latch bridging closed lid lip to box base */}
          <rect x="96" y="108" width="28" height="16" rx="4" fill="#F4C75C" stroke="#78350F" strokeWidth="1.6" />
          <circle cx="110" cy="116" r="2.5" fill="#78350F" />
        </g>
      )}
    </svg>
  );
};

/** Authentic Thai Quả Còn — colorful stitched diamond pouch with long braided cord & cloth tassels */
const CON_COLORS = [
  ['#EF4444', '#FACC15', '#22C55E', '#38BDF8'],
  ['#EC4899', '#FACC15', '#10B981', '#6366F1'],
  ['#F97316', '#EF4444', '#38BDF8', '#22C55E'],
  ['#E11D48', '#22C55E', '#F59E0B', '#0EA5E9'],
];

export const QuaConSvg: React.FC<{
  variant?: number;
  numberBadge?: number;
  className?: string;
}> = ({
  variant = 0,
  numberBadge,
  className = 'w-16 h-20',
}) => {
  const [c1, c2, c3, c4] = CON_COLORS[variant % CON_COLORS.length];
  return (
    <svg viewBox="0 0 80 104" className={className} aria-hidden="true">
      {/* Long braided throwing cord curving upwards */}
      <path
        d="M40 34 Q46 14 62 8"
        stroke="#78350F"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="63" cy="8" r="3.5" fill={c1} />

      {/* Colorful cloth tassels at corners and bottom */}
      <path d="M18 52 L8 66 M18 52 L14 68" stroke={c1} strokeWidth="4" strokeLinecap="round" />
      <path d="M62 52 L72 66 M62 52 L66 68" stroke={c3} strokeWidth="4" strokeLinecap="round" />
      <path d="M40 72 L33 95 M40 72 L40 98 M40 72 L47 95" stroke={c2} strokeWidth="4.5" strokeLinecap="round" />
      <path d="M36 72 L27 91" stroke={c4} strokeWidth="3.5" strokeLinecap="round" />
      <path d="M44 72 L53 91" stroke={c1} strokeWidth="3.5" strokeLinecap="round" />

      {/* Stitched multi-panel fabric pouch (4 colorful triangles forming diamond-sphere) */}
      <polygon points="40,30 62,52 40,52" fill={c1} stroke="#1E293B" strokeWidth="1.5" />
      <polygon points="40,30 18,52 40,52" fill={c2} stroke="#1E293B" strokeWidth="1.5" />
      <polygon points="18,52 40,52 40,74" fill={c3} stroke="#1E293B" strokeWidth="1.5" />
      <polygon points="62,52 40,52 40,74" fill={c4} stroke="#1E293B" strokeWidth="1.5" />

      {/* Either miniature stitched center button or crisp attached number badge */}
      {numberBadge !== undefined ? (
        <g>
          <circle cx="40" cy="52" r="15.5" fill="#FFFBEB" stroke="#1E293B" strokeWidth="2.4" />
          <text
            x="40"
            y="52.5"
            textAnchor="middle"
            dominantBaseline="central"
            fontSize="19"
            fontWeight="800"
            fill="#0F172A"
          >
            {numberBadge}
          </text>
        </g>
      ) : (
        <circle cx="40" cy="52" r="5" fill="#FFFBEB" stroke="#1E293B" strokeWidth="1.5" />
      )}
    </svg>
  );
};
