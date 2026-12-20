/** Abstract welcome illustration: a site, its connection line and an energy card. */
export function WelcomeIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 360 300" className={className} role="img" aria-label="Illustration of a factory site connected to an energy profile card">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#EAF2FF" />
          <stop offset="1" stopColor="#F7F8FA" />
        </linearGradient>
        <linearGradient id="bar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5A93F8" />
          <stop offset="1" stopColor="#3478F6" />
        </linearGradient>
        <filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="8" stdDeviation="10" floodColor="#172033" floodOpacity="0.08" />
        </filter>
      </defs>
      <rect x="0" y="0" width="360" height="300" rx="32" fill="url(#sky)" />
      {/* grid line */}
      <path d="M0 232 H360" stroke="#E2E6EC" strokeWidth="2" />
      {/* factory */}
      <g transform="translate(26 120)">
        <rect x="0" y="52" width="150" height="60" rx="10" fill="#FFFFFF" filter="url(#soft)" />
        <path d="M0 62 L40 34 L40 52 L80 28 L80 52 L120 24 L120 52 L150 52 L150 62 Z" fill="#DCE6F7" />
        <rect x="112" y="0" width="16" height="40" rx="4" fill="#C9D7F0" />
        <circle cx="120" cy="-10" r="7" fill="#E9EEF6" />
        <circle cx="132" cy="-22" r="9" fill="#F0F3F8" />
        {[14, 46, 78, 110].map((x) => (
          <rect key={x} x={x} y="72" width="22" height="16" rx="4" fill="#EAF2FF" />
        ))}
        <rect x="62" y="92" width="26" height="20" rx="4" fill="#C9D7F0" />
      </g>
      {/* pole and line */}
      <g stroke="#A0A8B5" strokeWidth="3" strokeLinecap="round">
        <path d="M206 232 V112" />
        <path d="M194 122 H218" />
      </g>
      <path d="M176 172 C188 140 196 126 206 122" fill="none" stroke="#3478F6" strokeWidth="2.5" strokeDasharray="5 6" />
      <path d="M218 122 C236 118 244 104 252 92" fill="none" stroke="#3478F6" strokeWidth="2.5" strokeDasharray="5 6" />
      {/* energy card */}
      <g transform="translate(222 26)" filter="url(#soft)">
        <rect width="120" height="118" rx="20" fill="#FFFFFF" />
        <rect x="14" y="14" width="46" height="7" rx="3.5" fill="#E2E6EC" />
        <rect x="14" y="27" width="70" height="10" rx="5" fill="#172033" />
        {[
          [14, 34],
          [30, 46],
          [46, 40],
          [62, 58],
          [78, 50],
          [94, 66],
        ].map(([x, h], i) => (
          <rect key={x} x={x} y={104 - h} width="10" height={h} rx="5" fill={i === 5 ? "url(#bar)" : "#EEF0F3"} />
        ))}
      </g>
      {/* check badge */}
      <g transform="translate(316 18)">
        <circle r="15" cx="15" cy="15" fill="#20A66A" />
        <path d="M9 15.5 L13.5 20 L21.5 11" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      {/* bolt */}
      <g transform="translate(150 54)">
        <circle cx="18" cy="18" r="18" fill="#FFFFFF" filter="url(#soft)" />
        <path d="M20 8 L11 20 H18 L16 28 L25 16 H18 Z" fill="#3478F6" />
      </g>
    </svg>
  );
}
