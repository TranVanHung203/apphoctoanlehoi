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
  { main: '#2A1810', fold: '#442619', border1: '#0EA5E9', border2: '#FACC15', border3: '#EF4444', motif: 'dots' as const },
  { main: '#162033', fold: '#253654', border1: '#10B981', border2: '#F43F5E', border3: '#FDE047', motif: 'chevron' as const },
  { main: '#3B1622', fold: '#572133', border1: '#F97316', border2: '#FEF08A', border3: '#14B8A6', motif: 'lattice' as const },
  { main: '#1F2937', fold: '#334155', border1: '#A855F7', border2: '#38BDF8', border3: '#FB7185', motif: 'star' as const },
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
  if (motif === 'dots') {
    return (
      <g fill="#FFFFFF">
        {[21, 31, 40, 49, 59].map((cx) => (
          <circle key={cx} cx={cx} cy={yCenter} r="2.6" />
        ))}
      </g>
    );
  }
  if (motif === 'chevron') {
    return (
      <g stroke="#FFFBEB" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
        {[23, 40, 57].map((cx) => (
          <path key={cx} d={`M${cx - 5} ${yCenter + 2} L${cx} ${yCenter - 4} L${cx + 5} ${yCenter + 2}`} />
        ))}
      </g>
    );
  }
  if (motif === 'lattice') {
    return (
      <g stroke="#FFFBEB" strokeWidth="1.7" fill="none">
        <line x1="18" y1={yCenter - 3} x2="62" y2={yCenter - 3} />
        <line x1="18" y1={yCenter + 3} x2="62" y2={yCenter + 3} />
        {[24, 34, 44, 54].map((cx) => (
          <line key={cx} x1={cx} y1={yCenter - 5} x2={cx} y2={yCenter + 5} />
        ))}
      </g>
    );
  }
  if (motif === 'star') {
    return (
      <g stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round">
        {[24, 40, 56].map((cx) => (
          <g key={cx}>
            <line x1={cx} y1={yCenter - 5} x2={cx} y2={yCenter + 5} />
            <line x1={cx - 5} y1={yCenter} x2={cx + 5} y2={yCenter} />
            <circle cx={cx} cy={yCenter} r="1.6" fill="#FDE047" stroke="none" />
          </g>
        ))}
      </g>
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

  // Folded / laid out in 3/4 perspective on table (tight viewBox so scarf fills the frame boldly)
  return (
    <svg viewBox="4 12 112 52" className={className} aria-hidden="true">
      {/* Soft drop shadow */}
      <ellipse cx="60" cy="58" rx="48" ry="6" fill="rgba(0,0,0,0.2)" />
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
      {palette.motif === 'dots' && (
        <>
          <circle cx="21" cy="30" r="2.2" fill="#FFF" />
          <circle cx="19" cy="40" r="2.2" fill="#FFF" />
          <circle cx="99" cy="30" r="2.2" fill="#FFF" />
          <circle cx="101" cy="40" r="2.2" fill="#FFF" />
        </>
      )}
      {palette.motif === 'chevron' && (
        <>
          <path d="M16 39 L23 31 L27 39" stroke="#FFFBEB" strokeWidth="2" fill="none" />
          <path d="M93 39 L97 31 L104 39" stroke="#FFFBEB" strokeWidth="2" fill="none" />
        </>
      )}
      {palette.motif === 'lattice' && (
        <>
          <path d="M17 31 H29 M15 41 H27 M22 25 L19 47" stroke="#FFFBEB" strokeWidth="1.8" fill="none" />
          <path d="M91 31 H103 M93 41 H105 M98 25 L101 47" stroke="#FFFBEB" strokeWidth="1.8" fill="none" />
        </>
      )}
      {palette.motif === 'star' && (
        <>
          <path d="M22 29 V41 M16 35 H28" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          <circle cx="22" cy="35" r="2.1" fill="#FDE047" />
          <path d="M98 29 V41 M92 35 H104" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          <circle cx="98" cy="35" r="2.1" fill="#FDE047" />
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

export const COM_LAM_SLOT_LAYOUTS: Record<
  number,
  Array<{ xPct: number; yPct: number; rot: number }>
> = {
  1: [{ xPct: 50, yPct: 38, rot: -4 }],
  2: [
    { xPct: 41, yPct: 38, rot: -10 },
    { xPct: 59, yPct: 38, rot: 10 },
  ],
  3: [
    { xPct: 36, yPct: 40, rot: -13 },
    { xPct: 50, yPct: 36, rot: -1 },
    { xPct: 64, yPct: 40, rot: 13 },
  ],
  4: [
    { xPct: 34, yPct: 41, rot: -15 },
    { xPct: 45, yPct: 37, rot: -5 },
    { xPct: 56, yPct: 37, rot: 5 },
    { xPct: 67, yPct: 41, rot: 15 },
  ],
  5: [
    { xPct: 32, yPct: 42, rot: -16 },
    { xPct: 41, yPct: 37, rot: -7 },
    { xPct: 50, yPct: 35, rot: 0 },
    { xPct: 59, yPct: 37, rot: 7 },
    { xPct: 68, yPct: 42, rot: 16 },
  ],
  6: [
    { xPct: 31, yPct: 42, rot: -17 },
    { xPct: 39, yPct: 38, rot: -9 },
    { xPct: 47, yPct: 35, rot: -2 },
    { xPct: 55, yPct: 36, rot: 4 },
    { xPct: 63, yPct: 38, rot: 11 },
    { xPct: 70, yPct: 42, rot: 17 },
  ],
  8: [
    { xPct: 29, yPct: 43, rot: -19 },
    { xPct: 35, yPct: 39, rot: -13 },
    { xPct: 42, yPct: 36, rot: -7 },
    { xPct: 48, yPct: 34, rot: -2 },
    { xPct: 54, yPct: 34, rot: 3 },
    { xPct: 60, yPct: 36, rot: 8 },
    { xPct: 66, yPct: 39, rot: 14 },
    { xPct: 72, yPct: 43, rot: 19 },
  ],
};

export function getComLamSlotLayout(
  count: number,
): Array<{ xPct: number; yPct: number; rot: number }> {
  if (count <= 0) return [];
  if (COM_LAM_SLOT_LAYOUTS[count]) return COM_LAM_SLOT_LAYOUTS[count];
  return Array.from({ length: count }, (_, idx) => {
    const t = count === 1 ? 0.5 : idx / (count - 1);
    return {
      xPct: 25 + t * 50,
      yPct: 36 - Math.sin(t * Math.PI) * 9,
      rot: (t - 0.5) * 44,
    };
  });
}

const BAMBOO_TUBE_PALETTES = [
  { body: '#8D9E52', mid: '#A4B465', dark: '#5E6E30', char: '#6E4726', rim: '#C7B87A' },
  { body: '#9BA658', mid: '#B0BA6D', dark: '#677434', char: '#784D28', rim: '#D1C082' },
  { body: '#85964C', mid: '#9BAE60', dark: '#58672B', char: '#653F20', rim: '#BFA96D' },
];

/** Cooked & cooled Thai Cơm Lam bamboo sticky-rice tube in clean 2D flat vector */
export const ComLamTubeSvg: React.FC<{
  variant?: number;
  orientation?: 'upright' | 'lying';
  className?: string;
}> = ({ variant = 0, orientation = 'upright', className = 'w-10 h-20' }) => {
  const p = BAMBOO_TUBE_PALETTES[variant % BAMBOO_TUBE_PALETTES.length];

  if (orientation === 'lying') {
    return (
      <svg viewBox="0 0 116 54" className={className} aria-hidden="true">
        {/* Grounded plate contact shadow */}
        <ellipse cx="58" cy="39" rx="46" ry="9" fill="#3B1A06" opacity="0.24" />
        {/* Cylindrical roasted bamboo shell */}
        <path
          d="M 16 20 L 92 14 C 98 14, 102 20, 102 27 C 102 34, 98 39, 92 39 L 16 36 C 11 36, 9 32, 9 28 C 9 24, 11 20, 16 20 Z"
          fill={p.body}
          stroke="#424C1D"
          strokeWidth="1.6"
        />
        {/* Sunlit upper cylindrical sheen */}
        <path d="M 18 22 L 90 16.5 L 90 23 L 18 26.5 Z" fill={p.mid} opacity="0.72" />
        {/* Subtle roasted fire-char marks */}
        <path d="M 38 30 Q 48 34 62 32" stroke={p.char} strokeWidth="3.2" strokeLinecap="round" opacity="0.48" fill="none" />
        <path d="M 66 22 Q 74 20 82 23" stroke={p.char} strokeWidth="2.2" strokeLinecap="round" opacity="0.38" fill="none" />
        {/* Bamboo node ring (đốt tre) */}
        <path d="M 52 17 Q 55 27 52 38" stroke={p.dark} strokeWidth="2.8" fill="none" strokeLinecap="round" />
        <path d="M 54 17 Q 57 27 54 38" stroke="#DCE2B8" strokeWidth="1.1" opacity="0.5" fill="none" strokeLinecap="round" />
        {/* Sealed natural bamboo node bottom cap (left end) */}
        <ellipse cx="14" cy="28" rx="5.5" ry="8.5" fill={p.dark} stroke="#424C1D" strokeWidth="1.4" />
        {/* Diagonal cut top mouth revealing packed sticky rice */}
        <ellipse cx="94" cy="26.5" rx="9" ry="12.5" fill={p.rim} stroke="#424C1D" strokeWidth="1.6" />
        <ellipse cx="94.5" cy="26.5" rx="6.4" ry="9.8" fill="#FFFDF5" />
        <circle cx="93" cy="23.5" r="1.3" fill="#EFE6CC" />
        <circle cx="96" cy="27.5" r="1.4" fill="#EFE6CC" />
        <circle cx="93" cy="30.5" r="1.1" fill="#EFE6CC" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 46 108" className={className} aria-hidden="true">
      {/* Subtle cylindrical shadow */}
      <ellipse cx="23" cy="99" rx="13" ry="4.5" fill="#2A1204" opacity="0.24" />
      {/* Upright cooked bamboo tube body */}
      <path
        d="M 11 19 C 11 14, 35 14, 35 19 L 36 93 C 36 99, 10 99, 10 93 Z"
        fill={p.body}
        stroke="#424C1D"
        strokeWidth="1.7"
      />
      {/* Left highlight strip */}
      <path d="M 13.5 22 L 19.5 22 L 19 92 L 13 92 Z" fill={p.mid} opacity="0.72" />
      {/* Roasted toasted patina marks */}
      <path d="M 24 38 Q 29 48 25 58" stroke={p.char} strokeWidth="2.8" strokeLinecap="round" opacity="0.45" fill="none" />
      <path d="M 16 68 Q 22 76 18 85" stroke={p.char} strokeWidth="2.4" strokeLinecap="round" opacity="0.38" fill="none" />
      {/* Bamboo node joint (đốt tre) */}
      <path d="M 10 56 Q 23 60 36 56" stroke={p.dark} strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M 10 58.5 Q 23 62.5 36 58.5" stroke="#DCE2B8" strokeWidth="1.2" opacity="0.5" fill="none" strokeLinecap="round" />
      {/* Diagonal peeled opening showing glutinous sticky rice inside */}
      <ellipse cx="23" cy="18" rx="12" ry="7.2" fill={p.rim} stroke="#424C1D" strokeWidth="1.6" />
      <ellipse cx="23" cy="17.8" rx="9" ry="5.1" fill="#FFFDF5" />
      <circle cx="19.5" cy="17" r="1.2" fill="#E8DEC2" />
      <circle cx="24" cy="18.8" r="1.3" fill="#E8DEC2" />
      <circle cx="26.5" cy="16.5" r="1.1" fill="#E8DEC2" />
    </svg>
  );
};

/** Same-size woven Thai bamboo basket with closed/grounded-open/lidless modes and optional front number tag */
export const ComLamBasketSvg: React.FC<{
  tubes?: Array<{ id: string; variant: number }>;
  numberTag?: number | null;
  highlight?: 'amber' | 'sky' | null;
  showInternalTubes?: boolean;
  isOpen?: boolean;
  hideLid?: boolean;
  lidProgress?: number;
  draggedTubeId?: string | null;
  selectedTubeId?: string | null;
  className?: string;
}> = ({
  tubes = [],
  numberTag = null,
  highlight = null,
  showInternalTubes = true,
  isOpen = true,
  hideLid = false,
  lidProgress,
  draggedTubeId = null,
  selectedTubeId = null,
  className = 'w-full h-full',
}) => {
  const uid = useId().replace(/:/g, '');
  const bodyGradId = `clBasketBody-${uid}`;
  const lidGradId = `clBasketLid-${uid}`;
  const cavityClipId = `clBasketCavity-${uid}`;
  const slotLayout = getComLamSlotLayout(tubes.length);

  const effectiveLidT = lidProgress !== undefined ? Math.max(0, Math.min(1, lidProgress)) : isOpen ? 1 : 0;
  const showOpenSeatedTubes = isOpen || effectiveLidT > 0.15;
  const easeT = effectiveLidT * effectiveLidT * (3 - 2 * effectiveLidT);
  const lidX = 105 + (178 - 105) * easeT;
  const lidY = 80 + (146 - 80) * easeT - 64 * Math.sin(Math.PI * effectiveLidT);
  const lidScale = 1 - 0.24 * easeT;
  const lidRot = 8 * Math.sin(Math.PI * effectiveLidT);
  const lidShadowOpacity = Math.max(0, (effectiveLidT - 0.7) / 0.3) * 0.24;

  return (
    <svg viewBox="0 0 210 182" className={`overflow-visible ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id={bodyGradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#EAC16A" />
          <stop offset="55%" stopColor="#CC8D34" />
          <stop offset="100%" stopColor="#9C5D1B" />
        </linearGradient>
        <linearGradient id={lidGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F5D37E" />
          <stop offset="65%" stopColor="#D69436" />
          <stop offset="100%" stopColor="#A9641B" />
        </linearGradient>
        {/* Clips tubes strictly inside the open mouth & inner bowl so they never poke outside basket walls */}
        <clipPath id={cavityClipId}>
          <path d="M 43 -12 L 167 -12 L 167 85 C 167 128, 150 146, 105 146 C 60 146, 43 128, 43 85 Z" />
        </clipPath>
      </defs>

      {/* Soft grounded shadow on wooden table */}
      <ellipse cx="105" cy="156" rx="76" ry="15" fill="#451A03" opacity="0.26" />

      {/* Highlight ring hugging the basket */}
      {highlight && (
        <ellipse
          cx="105"
          cy="112"
          rx="84"
          ry="58"
          fill={highlight === 'amber' ? '#FBBF24' : '#38BDF8'}
          fillOpacity="0.16"
          stroke={highlight === 'amber' ? '#F59E0B' : '#0EA5E9'}
          strokeWidth="4.2"
        />
      )}

      {/* Back woven rim & dark interior cavity */}
      <ellipse cx="105" cy="84" rx="66" ry="22" fill="#8C4814" stroke="#5E2D0A" strokeWidth="2" />
      <ellipse cx="105" cy="85" rx="60" ry="18.5" fill="#4A240B" />

      {/* Cơm Lam tubes nestled inside the basket bowl (occluded cleanly by front woven belly & rim) */}
      {showOpenSeatedTubes && showInternalTubes && (
        <g clipPath={`url(#${cavityClipId})`}>
          {tubes.map((tube, idx) => {
            const slot = slotLayout[idx % slotLayout.length];
            const cx = (slot.xPct / 100) * 210;
            const cy = (slot.yPct / 100) * 182;
            const p = BAMBOO_TUBE_PALETTES[tube.variant % BAMBOO_TUBE_PALETTES.length];
            const isDragged = draggedTubeId === tube.id;
            const isSelected = selectedTubeId === tube.id;
            return (
              <g
                key={tube.id}
                transform={`translate(${cx}, ${cy}) rotate(${slot.rot})`}
                opacity={isDragged ? 0.22 : 1}
              >
                {isSelected && (
                  <rect
                    x="-13"
                    y="-42"
                    width="26"
                    height="78"
                    rx="9"
                    fill="#38BDF8"
                    fillOpacity="0.28"
                    stroke="#0EA5E9"
                    strokeWidth="2.8"
                  />
                )}
                <path
                  d="M -10 -34 C -10 -38, 10 -38, 10 -34 L 11 32 C 11 37, -11 37, -11 32 Z"
                  fill={p.body}
                  stroke="#424C1D"
                  strokeWidth="1.5"
                />
                <path d="M -8 -31 L -3 -31 L -3.5 31 L -8.5 31 Z" fill={p.mid} opacity="0.72" />
                <path d="M 2 -14 Q 6 -4 3 6" stroke={p.char} strokeWidth="2.3" strokeLinecap="round" opacity="0.42" fill="none" />
                <path d="M -10.5 -2 Q 0 1.5 10.5 -2" stroke={p.dark} strokeWidth="2.5" fill="none" strokeLinecap="round" />
                <ellipse cx="0" cy="-34.5" rx="10" ry="5.6" fill={p.rim} stroke="#424C1D" strokeWidth="1.4" />
                <ellipse cx="0" cy="-34.7" rx="7.2" ry="3.8" fill="#FFFDF5" />
              </g>
            );
          })}
        </g>
      )}

      {/* Woven front belly body of basket (masks lower bases of upright tubes cleanly) */}
      <path
        d="M 39 84 C 36 122, 50 153, 68 156 L 142 156 C 160 153, 174 122, 171 84 A 66 21 0 0 1 39 84 Z"
        fill={`url(#${bodyGradId})`}
        stroke="#6B340E"
        strokeWidth="2.4"
      />
      {/* Clean bamboo cross-weave lines */}
      <g stroke="#7A3B12" strokeWidth="1.5" opacity="0.35" fill="none">
        <path d="M 43 103 Q 105 117 167 103" />
        <path d="M 48 121 Q 105 134 162 121" />
        <path d="M 56 139 Q 105 149 154 139" />
        <path d="M 74 91 Q 71 124 78 155" />
        <path d="M 105 95 L 105 156" />
        <path d="M 136 91 Q 139 124 132 155" />
      </g>

      {/* Thick braided front basket lip */}
      <path
        d="M 36 84 A 69 22 0 0 0 174 84"
        fill="none"
        stroke="#8C4814"
        strokeWidth="8.5"
        strokeLinecap="round"
      />
      <path
        d="M 37 82.5 A 68 21.5 0 0 0 173 82.5"
        fill="none"
        stroke="#E9B25A"
        strokeWidth="3.4"
        strokeLinecap="round"
      />

      {/* Woven lid: seated tightly on rim when closed (t=0) or resting flat on table beside basket (t=1) */}
      {!hideLid && (
        <g>
          {lidShadowOpacity > 0.01 && (
            <ellipse
              cx={lidX}
              cy={lidY + 5}
              rx={70 * lidScale}
              ry={18 * lidScale}
              fill="#451A03"
              opacity={lidShadowOpacity}
            />
          )}
          <g transform={`translate(${lidX}, ${lidY}) rotate(${lidRot}) scale(${lidScale})`}>
            <ellipse cx="0" cy="3" rx="68" ry="21" fill="#8C4814" />
            <path
              d="M -66 0 C -62 -32, -35 -42, 0 -42 C 35 -42, 62 -32, 66 0 A 66 20 0 0 1 -66 0 Z"
              fill={`url(#${lidGradId})`}
              stroke="#6B340E"
              strokeWidth="2.4"
            />
            <path d="M -51 -12 Q 0 -1 51 -12" stroke="#8C4814" strokeWidth="2.1" opacity="0.38" fill="none" />
            <path d="M -38 -26 Q 0 -17 38 -26" stroke="#8C4814" strokeWidth="1.9" opacity="0.38" fill="none" />
            <path d="M -14 -41 C -14 -54, 14 -54, 14 -41" fill="none" stroke="#6B340E" strokeWidth="5.8" strokeLinecap="round" />
            <path d="M -14 -41.5 C -14 -54, 14 -54, 14 -41.5" fill="none" stroke="#E9B25A" strokeWidth="2.6" strokeLinecap="round" />
          </g>
        </g>
      )}

      {/* Front number card attached directly to the front rim */}
      {numberTag !== null && numberTag !== undefined && (
        <g transform="translate(105, 134)">
          <rect
            x="-23"
            y="-18"
            width="46"
            height="36"
            rx="10"
            fill="#FFFBEB"
            stroke="#92400E"
            strokeWidth="3"
          />
          <line x1="-14" y1="-13.5" x2="14" y2="-13.5" stroke="#FDE68A" strokeWidth="1.8" strokeLinecap="round" />
          <text
            x="0"
            y="1"
            textAnchor="middle"
            dominantBaseline="central"
            fontSize="24"
            fontWeight="900"
            fill="#451A03"
          >
            {numberTag}
          </text>
        </g>
      )}
    </svg>
  );
};

export const FOOD_BAG_SLOT_LAYOUTS: Record<
  number,
  Array<{ xPct: number; yPct: number; rot: number }>
> = {
  1: [{ xPct: 50, yPct: 38, rot: -4 }],
  2: [
    { xPct: 41, yPct: 38, rot: -8 },
    { xPct: 59, yPct: 38, rot: 8 },
  ],
  3: [
    { xPct: 36, yPct: 40, rot: -11 },
    { xPct: 50, yPct: 36, rot: 0 },
    { xPct: 64, yPct: 40, rot: 11 },
  ],
  4: [
    { xPct: 34, yPct: 41, rot: -12 },
    { xPct: 44, yPct: 36, rot: -4 },
    { xPct: 56, yPct: 36, rot: 5 },
    { xPct: 66, yPct: 41, rot: 12 },
  ],
  5: [
    { xPct: 32, yPct: 42, rot: -13 },
    { xPct: 41, yPct: 37, rot: -6 },
    { xPct: 50, yPct: 34, rot: 0 },
    { xPct: 59, yPct: 37, rot: 6 },
    { xPct: 68, yPct: 42, rot: 13 },
  ],
};

export function getFoodBagSlotLayout(
  count: number,
): Array<{ xPct: number; yPct: number; rot: number }> {
  if (count <= 0) return [];
  if (FOOD_BAG_SLOT_LAYOUTS[count]) return FOOD_BAG_SLOT_LAYOUTS[count];
  return Array.from({ length: count }, (_, idx) => {
    const t = count === 1 ? 0.5 : idx / (count - 1);
    return {
      xPct: 32 + t * 36,
      yPct: 41 - Math.sin(t * Math.PI) * 7,
      rot: (t - 0.5) * 26,
    };
  });
}

/** Traditional woven Thai cloth food pouch (túi đựng thức ăn) with open & tied-closed states */
export const FoodBagSvg: React.FC<{
  tubes?: Array<{ id: string; variant: number }>;
  isClosed?: boolean;
  showInternalTubes?: boolean;
  draggedTubeId?: string | null;
  selectedTubeId?: string | null;
  highlight?: 'amber' | 'sky' | null;
  className?: string;
}> = ({
  tubes = [],
  isClosed = false,
  showInternalTubes = true,
  draggedTubeId = null,
  selectedTubeId = null,
  highlight = null,
  className = 'w-full h-full',
}) => {
  const uid = useId().replace(/:/g, '');
  const bagGradId = `foodBagBody-${uid}`;
  const bagCavityClipId = `foodBagCavity-${uid}`;
  const slotLayout = getFoodBagSlotLayout(tubes.length);

  return (
    <svg viewBox="0 0 210 205" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={bagGradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F5E3C3" />
          <stop offset="55%" stopColor="#E4C696" />
          <stop offset="100%" stopColor="#C89E63" />
        </linearGradient>
        <clipPath id={bagCavityClipId}>
          <path d="M 52 -12 L 158 -12 L 158 92 C 158 140, 142 164, 105 164 C 68 164, 52 140, 52 92 Z" />
        </clipPath>
      </defs>

      {/* Soft grounded shadow on wooden table */}
      <ellipse cx="105" cy="182" rx="68" ry="15" fill="#451A03" opacity="0.25" />

      {/* Highlight aura when dragging over or ready for placement */}
      {highlight && (
        <ellipse
          cx="105"
          cy="126"
          rx="79"
          ry="64"
          fill={highlight === 'amber' ? '#FBBF24' : '#38BDF8'}
          fillOpacity="0.16"
          stroke={highlight === 'amber' ? '#F59E0B' : '#0EA5E9'}
          strokeWidth="4.2"
        />
      )}

      {/* Open state: back cuff & dark pouch interior cavity + upright tubes occluded by front pouch wall */}
      {!isClosed && (
        <g>
          <ellipse cx="105" cy="82" rx="56" ry="19" fill="#9A6B3B" stroke="#6E4420" strokeWidth="2" />
          <ellipse cx="105" cy="84" rx="50" ry="15.5" fill="#4F2D12" />

          {showInternalTubes && (
            <g clipPath={`url(#${bagCavityClipId})`}>
              {tubes.map((tube, idx) => {
                const slot = slotLayout[idx % slotLayout.length];
                const cx = (slot.xPct / 100) * 210;
                const cy = (slot.yPct / 100) * 205;
                const p = BAMBOO_TUBE_PALETTES[tube.variant % BAMBOO_TUBE_PALETTES.length];
                const isDragged = draggedTubeId === tube.id;
                const isSelected = selectedTubeId === tube.id;
                return (
                  <g
                    key={tube.id}
                    transform={`translate(${cx}, ${cy}) rotate(${slot.rot})`}
                    opacity={isDragged ? 0.22 : 1}
                  >
                    {isSelected && (
                      <rect
                        x="-13"
                        y="-42"
                        width="26"
                        height="78"
                        rx="9"
                        fill="#38BDF8"
                        fillOpacity="0.28"
                        stroke="#0EA5E9"
                        strokeWidth="2.8"
                      />
                    )}
                    <path
                      d="M -10 -34 C -10 -38, 10 -38, 10 -34 L 11 32 C 11 37, -11 37, -11 32 Z"
                      fill={p.body}
                      stroke="#424C1D"
                      strokeWidth="1.5"
                    />
                    <path d="M -8 -31 L -3 -31 L -3.5 31 L -8.5 31 Z" fill={p.mid} opacity="0.72" />
                    <path d="M 2 -14 Q 6 -4 3 6" stroke={p.char} strokeWidth="2.3" strokeLinecap="round" opacity="0.42" fill="none" />
                    <path d="M -10.5 -2 Q 0 1.5 10.5 -2" stroke={p.dark} strokeWidth="2.5" fill="none" strokeLinecap="round" />
                    <ellipse cx="0" cy="-34.5" rx="10" ry="5.6" fill={p.rim} stroke="#424C1D" strokeWidth="1.4" />
                    <ellipse cx="0" cy="-34.7" rx="7.2" ry="3.8" fill="#FFFDF5" />
                  </g>
                );
              })}
            </g>
          )}
        </g>
      )}

      {/* Closed state: gathered & tied top fabric crown above pouch neck */}
      {isClosed && (
        <g>
          <path
            d="M 64 46 Q 86 35 105 42 Q 124 35 146 46 L 136 80 L 74 80 Z"
            fill="#F3DFBC"
            stroke="#7C4A22"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M 88 44 L 94 78 M 105 42 L 105 78 M 122 44 L 116 78" stroke="#B68952" strokeWidth="1.8" opacity="0.7" fill="none" />
        </g>
      )}

      {/* Main stitched fabric bag body (masks lower bases of upright tubes when open) */}
      <path
        d={
          isClosed
            ? 'M 66 78 C 46 105, 42 152, 56 172 C 66 181, 144 181, 154 172 C 168 152, 164 105, 144 78 Z'
            : 'M 49 82 C 42 118, 43 156, 56 173 C 66 182, 144 182, 154 173 C 167 156, 168 118, 161 82 A 56 19 0 0 1 49 82 Z'
        }
        fill={`url(#${bagGradId})`}
        stroke="#7C4A22"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />

      {/* Traditional Thai woven brocade motif band across lower bag front */}
      <path
        d="M 48 138 Q 105 147 162 138 L 160 155 Q 105 164 50 155 Z"
        fill="#B91C1C"
        opacity="0.9"
      />
      <path
        d="M 52 146 L 65 141 L 78 148 L 91 142 L 105 149 L 119 142 L 132 148 L 145 141 L 158 146"
        stroke="#FCD34D"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* Open pouch front rim & relaxed drawstring cord loops */}
      {!isClosed && (
        <g>
          <path
            d="M 47 82 A 58 20 0 0 0 163 82"
            fill="none"
            stroke="#9A6B3B"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path
            d="M 48 80.5 A 57 19 0 0 0 162 80.5"
            fill="none"
            stroke="#F6E6CA"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path d="M 46 86 Q 36 102 44 114" stroke="#B91C1C" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          <path d="M 164 86 Q 174 102 166 114" stroke="#B91C1C" strokeWidth="3.2" strokeLinecap="round" fill="none" />
        </g>
      )}

      {/* Closed pouch drawstring tie & bow cinched around the neck */}
      {isClosed && (
        <g>
          <rect x="64" y="73" width="82" height="10" rx="5" fill="#B91C1C" stroke="#7F1D1D" strokeWidth="1.6" />
          <path d="M 105 78 C 89 67, 81 84, 102 80" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1.5" />
          <path d="M 105 78 C 121 67, 129 84, 108 80" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1.5" />
          <path d="M 102 81 L 92 98 M 108 81 L 118 98" stroke="#B91C1C" strokeWidth="3.4" strokeLinecap="round" />
          <circle cx="105" cy="78" r="4.5" fill="#F59E0B" stroke="#7F1D1D" strokeWidth="1.4" />
        </g>
      )}
    </svg>
  );
};

/** Clean ceramic serving plate in 3/4 view contrasting with toasted bamboo Cơm Lam */
export const ServePlateSvg: React.FC<{
  highlight?: 'amber' | 'sky' | null;
  className?: string;
}> = ({ highlight = null, className = 'w-full h-full' }) => (
  <svg viewBox="0 0 220 140" className={className} aria-hidden="true">
    {/* Soft grounded contact shadow on wooden table */}
    <ellipse cx="110" cy="82" rx="92" ry="40" fill="#451A03" opacity="0.24" />
    {highlight && (
      <ellipse
        cx="110"
        cy="74"
        rx="97"
        ry="43"
        fill={highlight === 'amber' ? '#FBBF24' : '#38BDF8'}
        fillOpacity="0.16"
        stroke={highlight === 'amber' ? '#F59E0B' : '#0EA5E9'}
        strokeWidth="4"
      />
    )}
    <ellipse cx="110" cy="77" rx="92" ry="40" fill="#4E78A0" />
    <ellipse cx="110" cy="72" rx="92" ry="39" fill="#9BC3E6" stroke="#5B89B4" strokeWidth="1.5" />
    <ellipse cx="110" cy="73" rx="71" ry="29" fill="#77A7D2" opacity="0.6" />
    <ellipse cx="110" cy="74.5" rx="69.5" ry="27.5" fill="#CBE2F6" />
  </svg>
);

/** Wide-mouth, low-walled rectangular woven rattan basket (giỏ mây hình chữ nhật, miệng rộng, thành thấp) for holding Khăn Piêu */
export const RattanScarfBasketSvg: React.FC<{
  highlight?: 'amber' | 'sky' | null;
  className?: string;
}> = ({ highlight = null, className = 'w-full h-full' }) => {
  const uid = useId().replace(/:/g, '');
  const floorClipId = `rattanFloor-${uid}`;
  const wallGradId = `rattanWall-${uid}`;

  return (
    <svg viewBox="0 0 460 200" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={wallGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#D89E4E" />
          <stop offset="100%" stopColor="#9C6324" />
        </linearGradient>
        {/* Clips subtle woven rattan floor texture cleanly inside the open rectangular interior */}
        <clipPath id={floorClipId}>
          <path d="M 40 26 L 420 26 Q 428 26 430 34 L 435 154 Q 435 160 427 160 L 33 160 Q 25 160 25 154 L 30 34 Q 32 26 40 26 Z" />
        </clipPath>
      </defs>

      {/* Soft grounded contact shadow on wooden table */}
      <path
        d="M 32 165 L 428 165 L 438 186 Q 438 195 422 195 L 38 195 Q 22 195 22 186 Z"
        fill="#3B1A08"
        opacity="0.28"
      />

      {/* Gentle highlight halo when Xuong mentions the basket or when dragging over */}
      {highlight && (
        <path
          d="M 28 6 L 432 6 Q 446 6 448 20 L 456 176 Q 456 192 438 192 L 22 192 Q 4 192 4 176 L 12 20 Q 14 6 28 6 Z"
          fill={highlight === 'amber' ? '#FDE68A' : '#BAE6FD'}
          fillOpacity="0.22"
          stroke={highlight === 'amber' ? '#F59E0B' : '#0EA5E9'}
          strokeWidth="4.5"
        />
      )}

      {/* Subtle braided rattan carrying handles at left & right upper corners */}
      <path
        d="M 25 68 C 8 68, 8 106, 23 106"
        fill="none"
        stroke="#7A4918"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M 25 68 C 11 68, 11 106, 23 106"
        fill="none"
        stroke="#D8A152"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M 435 68 C 452 68, 452 106, 437 106"
        fill="none"
        stroke="#7A4918"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M 435 68 C 449 68, 449 106, 437 106"
        fill="none"
        stroke="#D8A152"
        strokeWidth="3.2"
        strokeLinecap="round"
      />

      {/* Outer low-walled rectangular rattan body (front & side walls) */}
      <path
        d="M 32 18 L 428 18 L 442 158 L 432 180 Q 428 188 416 188 L 44 188 Q 32 188 28 180 L 18 158 Z"
        fill={`url(#${wallGradId})`}
        stroke="#6D3F14"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />

      {/* Inner back & side wall depth */}
      <path
        d="M 36 15 L 424 15 Q 434 15 435 25 L 438 158 Q 438 164 430 164 L 30 164 Q 22 164 22 158 L 25 25 Q 26 15 36 15 Z"
        fill="#A46D2D"
      />

      {/* Wide, open flat woven rattan floor (no dividers, scarves stay clearly visible) */}
      <path
        d="M 40 26 L 420 26 Q 428 26 430 34 L 435 154 Q 435 160 427 160 L 33 160 Q 25 160 25 154 L 30 34 Q 32 26 40 26 Z"
        fill="#F2D7A0"
        stroke="#8C5921"
        strokeWidth="1.6"
      />

      {/* Subtle woven rattan floor texture inside the open base */}
      <g clipPath={`url(#${floorClipId})`} stroke="#D8B36F" strokeWidth="1.4" opacity="0.65">
        {Array.from({ length: 16 }).map((_, i) => {
          const x = 44 + i * 24;
          return <line key={`rv-${i}`} x1={x} y1="24" x2={x - 4} y2="164" />;
        })}
        {Array.from({ length: 8 }).map((_, i) => {
          const y = 38 + i * 16;
          return <line key={`rh-${i}`} x1="24" y1={y} x2="436" y2={y} opacity="0.7" />;
        })}
      </g>

      {/* Low front woven wall facade & rattan weave ribs below the front rim */}
      <path
        d="M 21 162 L 439 162 L 431 180 Q 427 187 415 187 L 45 187 Q 33 187 29 180 Z"
        fill="#BA7D33"
        stroke="#6D3F14"
        strokeWidth="2"
      />
      <g stroke="#7B4917" strokeWidth="1.4" opacity="0.48" fill="none">
        <line x1="26" y1="171" x2="434" y2="171" />
        <line x1="31" y1="179" x2="429" y2="179" />
        {Array.from({ length: 15 }).map((_, i) => {
          const x = 48 + i * 26;
          return <line key={`fw-${i}`} x1={x} y1="162" x2={x - 2} y2="187" />;
        })}
      </g>

      {/* Crisp braided top rattan rim framing the wide rectangular opening */}
      <path
        d="M 35 13 L 425 13 Q 436 13 437 24 L 441 155 Q 441 163 431 163 L 29 163 Q 19 163 19 155 L 23 24 Q 24 13 35 13 Z"
        fill="none"
        stroke="#6D3F14"
        strokeWidth="8.5"
        strokeLinejoin="round"
      />
      <path
        d="M 35 13 L 425 13 Q 436 13 437 24 L 441 155 Q 441 163 431 163 L 29 163 Q 19 163 19 155 L 23 24 Q 24 13 35 13 Z"
        fill="none"
        stroke="#E4B25E"
        strokeWidth="5.2"
        strokeLinejoin="round"
      />
      <path
        d="M 35 13 L 425 13 Q 436 13 437 24 L 441 155 Q 441 163 431 163 L 29 163 Q 19 163 19 155 L 23 24 Q 24 13 35 13 Z"
        fill="none"
        stroke="#9C6324"
        strokeWidth="1.6"
        strokeDasharray="6 6"
        strokeLinejoin="round"
      />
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
  grounded?: boolean;
  className?: string;
}> = ({
  variant = 0,
  numberBadge,
  grounded = false,
  className = 'w-16 h-20',
}) => {
  const [c1, c2, c3, c4] = CON_COLORS[variant % CON_COLORS.length];
  return (
    <svg viewBox="0 0 80 104" className={className} aria-hidden="true">
      {/* Grounded contact shadow when resting on sandy courtyard / grass */}
      {grounded && (
        <ellipse cx="40" cy="80" rx="23" ry="7.5" fill="#78582A" opacity="0.28" />
      )}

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

const BASKET_SLOTS = [
  { cx: 68, cy: 70 },
  { cx: 92, cy: 71 },
  { cx: 116, cy: 70 },
  { cx: 79, cy: 64 },
  { cx: 105, cy: 64 },
  { cx: 58, cy: 73 },
  { cx: 126, cy: 73 },
  { cx: 92, cy: 62 },
  { cx: 104, cy: 75 },
];

/** Traditional woven Thai bamboo basket (Giỏ đan tre có nắp) with grounded-lid physics and interior occlusion */
export const BambooBasketSvg: React.FC<{
  isOpen: boolean;
  lidProgress?: number;
  hideLid?: boolean;
  ballVariants?: number[];
  highlight?: 'amber' | 'sky' | null;
  className?: string;
}> = ({
  isOpen,
  lidProgress,
  hideLid = false,
  ballVariants = [],
  highlight = null,
  className = 'w-full h-full',
}) => {
  const uid = useId().replace(/:/g, '');
  const bodyGradId = `basketBody-${uid}`;
  const lidGradId = `basketLid-${uid}`;
  const cavityClipId = `basketCavity-${uid}`;

  const effectiveLidT = lidProgress !== undefined ? Math.max(0, Math.min(1, lidProgress)) : isOpen ? 1 : 0;
  const showInsideBalls = isOpen || effectiveLidT > 0.15;
  const easeT = effectiveLidT * effectiveLidT * (3 - 2 * effectiveLidT);
  const lidX = 92 + (170 - 92) * easeT;
  const lidY = 68 + (139 - 68) * easeT - 60 * Math.sin(Math.PI * effectiveLidT);
  const lidScale = 1 - 0.16 * easeT;
  const lidRot = 8 * Math.sin(Math.PI * effectiveLidT);
  const lidShadowOpacity = Math.max(0, (effectiveLidT - 0.72) / 0.28) * 0.5;

  return (
    <svg viewBox="0 0 184 162" className={`overflow-visible ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id={bodyGradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E4B35A" />
          <stop offset="55%" stopColor="#C8872F" />
          <stop offset="100%" stopColor="#9A5B18" />
        </linearGradient>
        <linearGradient id={lidGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F5CF74" />
          <stop offset="100%" stopColor="#BD7421" />
        </linearGradient>
        {/* Clips Quả Còn strictly inside the basket's interior walls */}
        <clipPath id={cavityClipId}>
          <path d="M 42 46 C 42 46, 142 46, 142 46 L 143 76 C 143 108, 128 128, 92 128 C 56 128, 41 108, 41 76 Z" />
        </clipPath>
      </defs>

      {/* Contact shadow on sandy courtyard */}
      <ellipse cx="92" cy="142" rx="68" ry="13" fill="#B59B62" opacity="0.52" />

      {/* Focus highlight ring */}
      {highlight && (
        <ellipse
          cx="92"
          cy="94"
          rx="74"
          ry="58"
          fill={highlight === 'amber' ? '#FBBF24' : '#38BDF8'}
          fillOpacity="0.16"
          stroke={highlight === 'amber' ? '#F59E0B' : '#0EA5E9'}
          strokeWidth="4"
        />
      )}

      {/* Back dark opening cavity */}
      <ellipse cx="92" cy="70" rx="54" ry="19" fill="#6D3812" />
      <ellipse cx="92" cy="71" rx="49" ry="16" fill="#4A240B" />

      {/* Stashed Quả Còn seated inside basket bowl (occluded cleanly by woven front body & rim) */}
      {showInsideBalls && (
        <g clipPath={`url(#${cavityClipId})`}>
          {ballVariants.slice(0, 9).map((variant, idx) => {
            const [c1, c2, c3, c4] = CON_COLORS[variant % CON_COLORS.length];
            const pos = BASKET_SLOTS[idx % BASKET_SLOTS.length];
            return (
              <g key={idx} transform={`translate(${pos.cx}, ${pos.cy}) scale(0.56)`}>
                <path d="M0 -8 Q4 -19 14 -23" stroke="#78350F" strokeWidth="3" strokeLinecap="round" fill="none" />
                <path d="M0 10 L-4 22 M0 10 L4 22" stroke={c2} strokeWidth="3.5" strokeLinecap="round" />
                <polygon points="0,-14 14,0 0,0" fill={c1} stroke="#1E293B" strokeWidth="1.5" />
                <polygon points="0,-14 -14,0 0,0" fill={c2} stroke="#1E293B" strokeWidth="1.5" />
                <polygon points="-14,0 0,0 0,14" fill={c3} stroke="#1E293B" strokeWidth="1.5" />
                <polygon points="14,0 0,0 0,14" fill={c4} stroke="#1E293B" strokeWidth="1.5" />
                <circle cx="0" cy="0" r="3.5" fill="#FFFBEB" />
              </g>
            );
          })}
        </g>
      )}

      {/* Woven basket body */}
      <path
        d="M38 72 C36 108, 48 138, 62 141 L122 141 C136 138, 148 108, 146 72 A54 18 0 0 1 38 72 Z"
        fill={`url(#${bodyGradId})`}
        stroke="#78350F"
        strokeWidth="2.2"
      />
      {/* Woven basket texture bands */}
      <g stroke="#7C3A10" strokeWidth="1.5" opacity="0.34" fill="none">
        <path d="M41 90 Q92 103 143 90" />
        <path d="M46 108 Q92 120 138 108" />
        <path d="M54 125 Q92 135 130 125" />
        <path d="M68 78 Q66 108 72 140" />
        <path d="M92 82 L92 141" />
        <path d="M116 78 Q118 108 112 140" />
      </g>

      {/* Thick braided top rim */}
      <path
        d="M35 72 A57 19 0 0 0 149 72"
        fill="none"
        stroke="#9A5416"
        strokeWidth="7.5"
        strokeLinecap="round"
      />
      <path
        d="M36 70.5 A56 18.5 0 0 0 148 70.5"
        fill="none"
        stroke="#E4AC54"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Woven lid: seated tightly on top rim when closed (t=0) or resting flat on sand beside basket (t=1) */}
      {!hideLid && (
        <g>
          {lidShadowOpacity > 0.01 && (
            <ellipse
              cx={lidX}
              cy={lidY + 4}
              rx={56 * lidScale}
              ry={14 * lidScale}
              fill="#B59B62"
              opacity={lidShadowOpacity}
            />
          )}
          <g transform={`translate(${lidX}, ${lidY}) rotate(${lidRot}) scale(${lidScale})`}>
            <ellipse cx="0" cy="2" rx="55" ry="18" fill="#8C4414" />
            <path
              d="M-53 0 C-50 -26, -26 -34, 0 -34 C26 -34, 50 -26, 53 0 A53 16 0 0 1 -53 0 Z"
              fill={`url(#${lidGradId})`}
              stroke="#78350F"
              strokeWidth="2.2"
            />
            <path d="M-40 -10 Q0 -1 40 -10" stroke="#9A5416" strokeWidth="2" opacity="0.4" fill="none" />
            <path d="M-29 -22 Q0 -15 29 -22" stroke="#9A5416" strokeWidth="1.8" opacity="0.4" fill="none" />
            <path d="M-12 -33 C-12 -44, 12 -44, 12 -33" fill="none" stroke="#78350F" strokeWidth="5.2" strokeLinecap="round" />
            <path d="M-12 -33.5 C-12 -44, 12 -44, 12 -33.5" fill="none" stroke="#E4AC54" strokeWidth="2.4" strokeLinecap="round" />
          </g>
        </g>
      )}
    </svg>
  );
};

/** 9 cleanly separated non-overlapping slots nestled inside the wide-mouth Stage 3 bamboo basket (viewBox 320x210) */
export const CON_BASKET_SLOTS: ReadonlyArray<{ xPct: number; yPct: number }> = [
  { xPct: 24, yPct: 35.5 },
  { xPct: 41.3, yPct: 35.5 },
  { xPct: 58.7, yPct: 35.5 },
  { xPct: 76, yPct: 35.5 },
  { xPct: 17.5, yPct: 45 },
  { xPct: 33.8, yPct: 48 },
  { xPct: 50, yPct: 49 },
  { xPct: 66.2, yPct: 48 },
  { xPct: 82.5, yPct: 45 },
];

/** Back interior layer of the wide-mouth Stage 3 bamboo basket (renders behind interactive ball buttons) */
export const TungConBasketBackSvg: React.FC<{
  highlight?: 'amber' | 'sky' | null;
  className?: string;
}> = ({ highlight = null, className = 'w-full h-full' }) => (
  <svg viewBox="0 0 320 210" className={`overflow-visible ${className}`} aria-hidden="true">
    {/* Contact shadow on sandy courtyard */}
    <ellipse cx="160" cy="186" rx="134" ry="20" fill="#B59B62" opacity="0.52" />

    {/* Optional focus highlight halo when Xương refers to the basket or dragging over */}
    {highlight && (
      <ellipse
        cx="160"
        cy="112"
        rx="142"
        ry="72"
        fill={highlight === 'amber' ? '#FBBF24' : '#38BDF8'}
        fillOpacity="0.16"
        stroke={highlight === 'amber' ? '#F59E0B' : '#0EA5E9'}
        strokeWidth="4.5"
      />
    )}

    {/* Wide oval back rim & dark warm interior bowl */}
    <ellipse cx="160" cy="84" rx="130" ry="42" fill="#7A3F13" stroke="#5A2B09" strokeWidth="2.4" />
    <ellipse cx="160" cy="86" rx="122" ry="37" fill="#4E260B" />
    <ellipse cx="160" cy="94" rx="108" ry="27" fill="#3D1C06" opacity="0.82" />
  </svg>
);

/** Front woven bamboo belly, braided front rim & grounded animated lid (renders in front of ball lower bases) */
export const TungConBasketFrontSvg: React.FC<{
  isOpen: boolean;
  lidProgress?: number;
  className?: string;
}> = ({ isOpen, lidProgress, className = 'w-full h-full' }) => {
  const uid = useId().replace(/:/g, '');
  const bodyGradId = `tcBasketBody-${uid}`;
  const lidGradId = `tcBasketLid-${uid}`;

  const effectiveLidT =
    lidProgress !== undefined ? Math.max(0, Math.min(1, lidProgress)) : isOpen ? 1 : 0;
  const easeT = effectiveLidT * effectiveLidT * (3 - 2 * effectiveLidT);
  const lidX = 160 + (278 - 160) * easeT;
  const lidY = 82 + (176 - 82) * easeT - 74 * Math.sin(Math.PI * effectiveLidT);
  const lidScaleX = 1 - 0.36 * easeT;
  const lidScaleY = 1 - 0.44 * easeT;
  const lidRot = 7 * Math.sin(Math.PI * effectiveLidT);
  const lidShadowOpacity = Math.max(0, (effectiveLidT - 0.65) / 0.35) * 0.48;

  return (
    <svg viewBox="0 0 320 210" className={`overflow-visible ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id={bodyGradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#EAC16A" />
          <stop offset="55%" stopColor="#CA8930" />
          <stop offset="100%" stopColor="#9A5B18" />
        </linearGradient>
        <linearGradient id={lidGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F5CF74" />
          <stop offset="100%" stopColor="#BD7421" />
        </linearGradient>
      </defs>

      {/* Woven front belly body covering only the lower bases below the wide mouth curve */}
      <path
        d="M 30 84 C 30 144, 58 184, 96 188 L 224 188 C 262 184, 290 144, 290 84 A 130 42 0 0 1 30 84 Z"
        fill={`url(#${bodyGradId})`}
        stroke="#78350F"
        strokeWidth="2.4"
      />

      {/* Bamboo weave texture bands */}
      <g stroke="#7C3A10" strokeWidth="1.6" opacity="0.34" fill="none">
        <path d="M 38 118 Q 160 150 282 118" />
        <path d="M 52 146 Q 160 174 268 146" />
        <path d="M 74 170 Q 160 188 246 170" />
        <path d="M 88 114 Q 86 150 96 186" />
        <path d="M 124 122 Q 124 156 128 188" />
        <path d="M 160 126 L 160 188" />
        <path d="M 196 122 Q 196 156 192 188" />
        <path d="M 232 114 Q 234 150 224 186" />
      </g>

      {/* Thick braided front rim */}
      <path
        d="M 28 84 A 132 43 0 0 0 292 84"
        fill="none"
        stroke="#9A5416"
        strokeWidth="9.5"
        strokeLinecap="round"
      />
      <path
        d="M 29 82 A 131 42 0 0 0 291 82"
        fill="none"
        stroke="#E4AC54"
        strokeWidth="3.8"
        strokeLinecap="round"
      />

      {/* Woven bamboo lid: seated tightly over the wide rim when closed (t=0) or resting flat on sand beside basket (t=1) */}
      <g>
        {lidShadowOpacity > 0.01 && (
          <ellipse
            cx={lidX}
            cy={lidY + 8}
            rx={130 * lidScaleX}
            ry={38 * lidScaleY}
            fill="#B59B62"
            opacity={lidShadowOpacity}
          />
        )}
        <g transform={`translate(${lidX}, ${lidY}) rotate(${lidRot}) scale(${lidScaleX}, ${lidScaleY})`}>
          <ellipse cx="0" cy="4" rx="131" ry="42" fill="#8C4414" />
          <path
            d="M -129 0 C -120 -36, -64 -48, 0 -48 C 64 -48, 120 -36, 129 0 A 129 40 0 0 1 -129 0 Z"
            fill={`url(#${lidGradId})`}
            stroke="#78350F"
            strokeWidth="2.4"
          />
          <path d="M -98 -14 Q 0 2 98 -14" stroke="#9A5416" strokeWidth="2.2" opacity="0.38" fill="none" />
          <path d="M -68 -30 Q 0 -18 68 -30" stroke="#9A5416" strokeWidth="2" opacity="0.38" fill="none" />
          <path d="M -18 -46 C -18 -60, 18 -60, 18 -46" fill="none" stroke="#78350F" strokeWidth="6.2" strokeLinecap="round" />
          <path d="M -18 -46.5 C -18 -60, 18 -60, 18 -46.5" fill="none" stroke="#E4AC54" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      </g>
    </svg>
  );
};
