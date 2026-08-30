// Inline SVG icons — no external requests, no icon library beyond lucide.
// Two families:
//   • TabIcon: colourful illustrated glyphs for Mall / Gift cards / Coupons
//   • GameIcon: app-icon style rounded tiles for the three portfolio games,
//     used in the game switcher (32), wallet rows (20) and Serve toast (16)

export function TabIcon({ id, size = 26, active = true }) {
  const style = { opacity: active ? 1 : 0.55, filter: active ? "none" : "saturate(0.7)" };
  const common = { width: size, height: size, viewBox: "0 0 32 32", "aria-hidden": true, style };
  if (id === "mall") {
    // Storefront with striped awning
    return (
      <svg {...common}>
        {/* awning stripes */}
        <path d="M4 10 L28 10 L26 15 L6 15 Z" fill="#EC4899" />
        <path d="M9 10 L11 15" stroke="#FFFFFF" strokeWidth="1.5" />
        <path d="M15 10 L15 15" stroke="#FFFFFF" strokeWidth="1.5" />
        <path d="M21 10 L21 15" stroke="#FFFFFF" strokeWidth="1.5" />
        {/* storefront body */}
        <rect x="7" y="15" width="18" height="12" rx="1.5" fill="#7C3AED" />
        {/* door */}
        <rect x="13" y="19" width="6" height="8" rx="0.5" fill="#5B21B6" />
        <circle cx="17.5" cy="23" r="0.6" fill="#FFFFFF" />
      </svg>
    );
  }
  if (id === "giftcard") {
    // Gift box with ribbon and bow
    return (
      <svg {...common}>
        {/* box body */}
        <rect x="5" y="13" width="22" height="14" rx="1.5" fill="#EC4899" />
        {/* vertical ribbon */}
        <rect x="14.5" y="13" width="3" height="14" fill="#EF4444" />
        {/* box lid */}
        <rect x="4" y="10" width="24" height="4" rx="1" fill="#DB2777" />
        <rect x="14.5" y="10" width="3" height="4" fill="#EF4444" />
        {/* bow */}
        <path d="M16 10 C 11 6 10 10 13 11 L16 10 Z" fill="#EF4444" />
        <path d="M16 10 C 21 6 22 10 19 11 L16 10 Z" fill="#EF4444" />
        <circle cx="16" cy="10.5" r="1.3" fill="#B91C1C" />
      </svg>
    );
  }
  if (id === "coupon") {
    // Percent tag with punch hole
    return (
      <svg {...common}>
        {/* tag shape */}
        <path
          d="M6 5 L20 5 L27 12 L27 26 L6 26 Z"
          fill="#F59E0B"
        />
        {/* orange accent stripe */}
        <path d="M6 5 L20 5 L27 12 L23 12 L6 12 Z" fill="#F97316" />
        {/* punch hole */}
        <circle cx="21" cy="10" r="1.6" fill="#FFFFFF" />
        {/* percent */}
        <circle cx="12" cy="17" r="1.8" fill="#FFFFFF" />
        <circle cx="19" cy="22" r="1.8" fill="#FFFFFF" />
        <line x1="10" y1="24" x2="21" y2="15" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  return null;
}

// Game icon — a rounded-square tile with a gradient and simple white glyph.
// Size 16 (toast), 20 (wallet row), 32 (game switcher). Rendered as inline
// SVG so the same identity carries visibly across all three surfaces.
export function GameIcon({ id, size = 32, className = "" }) {
  const R = size * 0.375; // 12px on a 32px tile
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 32 32",
    "aria-hidden": true,
    className,
  };
  if (id === "tiffintycoon") {
    return (
      <svg {...common}>
        <defs>
          <linearGradient id={`tt-gr-tt-${size}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FBBF24" />
            <stop offset="100%" stopColor="#F97316" />
          </linearGradient>
        </defs>
        <rect width="32" height="32" rx={R} fill={`url(#tt-gr-tt-${size})`} />
        {/* stacked tiffin: two tiers + handle */}
        <path d="M10 20 L22 20 L21 25 L11 25 Z" fill="#FFFFFF" />
        <path d="M11 15 L21 15 L20.5 20 L11.5 20 Z" fill="#FFFFFF" />
        <rect x="14" y="12" width="4" height="2" rx="0.5" fill="#FFFFFF" />
        <path d="M11 10 Q16 6 21 10" stroke="#FFFFFF" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === "carromclub") {
    return (
      <svg {...common}>
        <defs>
          <linearGradient id={`tt-gr-cc-${size}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#166534" />
            <stop offset="100%" stopColor="#052E16" />
          </linearGradient>
          <radialGradient id={`tt-gr-cc-disc-${size}`} cx="50%" cy="40%">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="100%" stopColor="#B45309" />
          </radialGradient>
        </defs>
        <rect width="32" height="32" rx={R} fill={`url(#tt-gr-cc-${size})`} />
        {/* felt pocket corners */}
        <circle cx="6"  cy="6"  r="1.6" fill="#052E16" />
        <circle cx="26" cy="6"  r="1.6" fill="#052E16" />
        <circle cx="6"  cy="26" r="1.6" fill="#052E16" />
        <circle cx="26" cy="26" r="1.6" fill="#052E16" />
        {/* brass striker */}
        <circle cx="16" cy="16" r="5.5" fill={`url(#tt-gr-cc-disc-${size})`} />
        <circle cx="16" cy="16" r="5.5" fill="none" stroke="#FEF3C7" strokeWidth="0.6" />
      </svg>
    );
  }
  if (id === "sugarrush") {
    return (
      <svg {...common}>
        <defs>
          <linearGradient id={`tt-gr-sr-${size}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%"  stopColor="#F472B6" />
            <stop offset="100%" stopColor="#34D399" />
          </linearGradient>
        </defs>
        <rect width="32" height="32" rx={R} fill={`url(#tt-gr-sr-${size})`} />
        {/* wrapped sweet: centre + two twist ends */}
        <ellipse cx="16" cy="16" rx="5" ry="4.5" fill="#FFFFFF" />
        <path d="M11 16 L6 12 L7 16 L6 20 Z" fill="#FFFFFF" />
        <path d="M21 16 L26 12 L25 16 L26 20 Z" fill="#FFFFFF" />
        {/* candy stripe */}
        <path d="M13.5 14 Q16 16 18.5 18" stroke="#EC4899" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      </svg>
    );
  }
  return null;
}


// Product glyph — designed white-ish SVG that sits on the card's tinted
// thumb tile. One glyph per category, deliberately soft so it reads as
// texture behind the brand text, not competing with it.
export function ProductGlyph({ category, size = 68 }) {
  const common = {
    width: size, height: size, viewBox: "0 0 64 64",
    "aria-hidden": true,
  };
  const stroke = "rgba(255,255,255,0.9)";
  const fill = "rgba(255,255,255,0.28)";
  const sw = 2.4;

  switch (category) {
    case "Food":
      return (
        <svg {...common}>
          <circle cx="32" cy="34" r="18" fill={fill} />
          <circle cx="32" cy="34" r="18" fill="none" stroke={stroke} strokeWidth={sw} />
          <path d="M20 34 Q32 22 44 34" fill={stroke} opacity="0.85" />
          <circle cx="26" cy="30" r="1.4" fill="#FFFFFF" />
          <circle cx="36" cy="28" r="1.4" fill="#FFFFFF" />
        </svg>
      );
    case "Beauty":
      return (
        <svg {...common}>
          <rect x="26" y="12" width="12" height="6" rx="1" fill={stroke} />
          <rect x="22" y="18" width="20" height="34" rx="3" fill={fill} stroke={stroke} strokeWidth={sw} />
          <rect x="26" y="30" width="12" height="3" fill={stroke} opacity="0.7" />
        </svg>
      );
    case "Baby":
      return (
        <svg {...common}>
          <path d="M28 10 L36 10 L36 14 L28 14 Z" fill={stroke} />
          <path d="M27 14 L37 14 L37 18 L27 18 Z" fill={stroke} opacity="0.85" />
          <rect x="24" y="20" width="16" height="32" rx="4" fill={fill} stroke={stroke} strokeWidth={sw} />
          <line x1="27" y1="30" x2="37" y2="30" stroke={stroke} strokeWidth="1.4" opacity="0.7" />
          <line x1="27" y1="36" x2="37" y2="36" stroke={stroke} strokeWidth="1.4" opacity="0.7" />
        </svg>
      );
    case "Electronics":
      return (
        <svg {...common}>
          <rect x="14" y="26" width="30" height="12" rx="2" fill={fill} stroke={stroke} strokeWidth={sw} />
          <rect x="44" y="29" width="8"  height="6" rx="1" fill={stroke} />
          <line x1="20" y1="32" x2="26" y2="32" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <line x1="30" y1="32" x2="36" y2="32" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
        </svg>
      );
    case "Gift cards":
      return (
        <svg {...common}>
          <rect x="10" y="18" width="44" height="28" rx="3" fill={fill} stroke={stroke} strokeWidth={sw} />
          <rect x="10" y="24" width="44" height="5" fill={stroke} opacity="0.8" />
          <rect x="16" y="34" width="8" height="6" rx="1" fill={stroke} opacity="0.85" />
          <line x1="30" y1="38" x2="48" y2="38" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" opacity="0.8" />
        </svg>
      );
    case "Travel":
      return (
        <svg {...common}>
          <path
            d="M10 20 L54 20 L54 28 A3 3 0 0 0 54 40 L54 48 L10 48 L10 40 A3 3 0 0 0 10 28 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth={sw}
          />
          <line x1="30" y1="20" x2="30" y2="48" stroke={stroke} strokeWidth="1.5" strokeDasharray="2 3" opacity="0.85" />
          <path d="M14 30 L26 34 L14 38 Z" fill={stroke} opacity="0.9" />
        </svg>
      );
    case "Home":
    default:
      return (
        <svg {...common}>
          <path
            d="M14 46 C 14 26 30 14 50 14 C 50 34 34 50 14 46 Z"
            fill={fill}
            stroke={stroke}
            strokeWidth={sw}
          />
          <path d="M18 46 L44 20" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <path d="M28 40 L38 30" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
          <path d="M22 38 L30 30" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
        </svg>
      );
  }
}
