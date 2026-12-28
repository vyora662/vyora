export function Logo() {
  return (
    <span className="inline-flex items-center gap-2 text-xl font-semibold tracking-wide">
      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
        <defs>
          <linearGradient id="vy" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#8B5CF6" />
            <stop offset="1" stopColor="#EC4899" />
          </linearGradient>
        </defs>
        {/* an orbit (the world) around a V that doubles as a play mark */}
        <circle cx="16" cy="16" r="14" fill="none" stroke="url(#vy)" strokeWidth="2" strokeDasharray="70 18" />
        <path d="M9 11 L16 24 L23 11 L16 15 Z" fill="url(#vy)" />
      </svg>
      VYORA
    </span>
  );
}
