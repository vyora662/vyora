export function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5 text-xl font-semibold tracking-wide">
      <svg
        width="34"
        height="34"
        viewBox="0 0 36 36"
        aria-hidden="true"
        className="shrink-0 drop-shadow-[0_4px_12px_rgba(236,72,153,0.35)]"
      >
        <defs>
          <linearGradient id="vy-app" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#8B5CF6" />
            <stop offset="1" stopColor="#EC4899" />
          </linearGradient>
        </defs>
        <rect width="36" height="36" rx="9" fill="url(#vy-app)" />
        <path
          d="M6.5 14 A12 12 0 0 1 24 6.5"
          fill="none"
          stroke="white"
          strokeOpacity="0.28"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M9.5 11.2 L18 26.6 L26.5 11.2 L20.8 11.2 L18 17.6 L15.2 11.2 Z"
          fill="white"
        />
        <path d="M16.6 9 L20.6 11.5 L16.6 14 Z" fill="white" fillOpacity="0.92" />
      </svg>
      VYORA
    </span>
  );
}
