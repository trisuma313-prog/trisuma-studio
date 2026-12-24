"use client";

export function TrisumaLogo({ size = 36 }: { size?: number }) {
  return (
    <div className="flex items-center gap-3 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 drop-shadow-[0_0_12px_rgba(245,158,11,0.35)]"
      >
        <defs>
          <linearGradient id="trisumaGold" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="50%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
        </defs>
        {/* Lingkaran Bingkai Tipis Eksklusif */}
        <circle cx="32" cy="32" r="29" stroke="url(#trisumaGold)" strokeWidth="1.5" strokeOpacity="0.45" />
        {/* Mahkota Trisula */}
        <path
          d="M32 10L36 22L32 25L28 22L32 10Z"
          fill="url(#trisumaGold)"
        />
        <path
          d="M15 20L21 31L26 26L23 22L15 20Z"
          fill="url(#trisumaGold)"
        />
        <path
          d="M49 20L43 31L38 26L41 22L49 20Z"
          fill="url(#trisumaGold)"
        />
        {/* Batang Tengah & Dasar Mahkota */}
        <path
          d="M21 31C21 37 25.5 41 32 41C38.5 41 43 37 43 31"
          stroke="url(#trisumaGold)"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M32 25V49"
          stroke="url(#trisumaGold)"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M20 49H44"
          stroke="url(#trisumaGold)"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {/* Permata Inti */}
        <circle cx="32" cy="33" r="2.2" fill="#FFFBEB" />
      </svg>
      <div className="leading-none">
        <div className="flex items-baseline gap-1.5">
          <span className="text-lg font-extrabold tracking-[0.2em] bg-gradient-to-r from-amber-200 via-amber-400 to-amber-600 bg-clip-text text-transparent">
            TRISUMA
          </span>
          <span className="text-[10px] font-semibold tracking-[0.35em] text-muted uppercase">
            studio
          </span>
        </div>
        <p className="mt-1 text-[9px] tracking-[0.2em] text-amber-500 uppercase">
          AI Photo &amp; Cinema Engine
        </p>
      </div>
    </div>
  );
}