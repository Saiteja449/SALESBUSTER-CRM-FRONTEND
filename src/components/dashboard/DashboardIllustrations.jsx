import React from "react";

export function SunGlowIcon({ className = "w-11 h-11" }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="sunOuterGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FACC15" stopOpacity="0.45" />
          <stop offset="70%" stopColor="#FDE047" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#FEF08A" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sunCore" x1="20%" y1="15%" x2="85%" y2="85%">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="55%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="28" fill="url(#sunOuterGlow)" />
      {/* Sun rays */}
      <g stroke="#FBBF24" strokeWidth="2.4" strokeLinecap="round" opacity="0.8">
        <line x1="32" y1="7" x2="32" y2="12" />
        <line x1="32" y1="52" x2="32" y2="57" />
        <line x1="7" y1="32" x2="12" y2="32" />
        <line x1="52" y1="32" x2="57" y2="32" />
        <line x1="14.3" y1="14.3" x2="17.8" y2="17.8" />
        <line x1="46.2" y1="46.2" x2="49.7" y2="49.7" />
        <line x1="49.7" y1="14.3" x2="46.2" y2="17.8" />
        <line x1="17.8" y1="46.2" x2="14.3" y2="49.7" />
      </g>
      <circle cx="32" cy="32" r="14" fill="url(#sunCore)" />
      <circle cx="27.5" cy="27.5" r="4" fill="#FEF9C3" opacity="0.55" />
    </svg>
  );
}

export function ManagerTeamIllustration({ className = "w-56 h-24" }) {
  return (
    <svg
      viewBox="0 0 260 110"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="mgrWave1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#DBEAFE" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#BFDBFE" stopOpacity="0.4" />
        </linearGradient>
        <linearGradient id="mgrBar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#93C5FD" />
        </linearGradient>
      </defs>
      {/* Background wave */}
      <path
        d="M15 110 C40 60, 95 48, 145 70 C190 90, 225 45, 260 35 L260 110 Z"
        fill="url(#mgrWave1)"
      />
      {/* Rising Bar Chart on Right */}
      <rect x="192" y="76" width="10" height="34" rx="2.5" fill="url(#mgrBar)" opacity="0.7" />
      <rect x="206" y="62" width="10" height="48" rx="2.5" fill="url(#mgrBar)" opacity="0.8" />
      <rect x="220" y="48" width="10" height="62" rx="2.5" fill="url(#mgrBar)" opacity="0.9" />
      <rect x="234" y="34" width="10" height="76" rx="2.5" fill="url(#mgrBar)" />
      {/* Upward Trend Arrow */}
      <path
        d="M188 52 L212 36 L220 42 L244 18"
        stroke="#2563EB"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M234 18 L245 17 L244 28"
        stroke="#2563EB"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Left Team Member (Woman) */}
      <path d="M52 110 C52 86, 62 78, 74 78 C86 78, 96 86, 96 110 Z" fill="#3B82F6" />
      <path d="M68 78 L74 92 L80 78 Z" fill="#EFF6FF" />
      {/* Hair back */}
      <path d="M60 54 C60 40, 88 40, 88 54 L90 72 C85 75, 63 75, 58 72 Z" fill="#1E293B" />
      {/* Head */}
      <circle cx="74" cy="57" r="11" fill="#FDBA74" />
      {/* Hair front */}
      <path d="M63 54 C64 44, 84 44, 85 54 C80 49, 68 49, 63 54 Z" fill="#1E293B" />
      {/* Eyes & Smile */}
      <circle cx="70" cy="57" r="1.2" fill="#1E293B" />
      <circle cx="78" cy="57" r="1.2" fill="#1E293B" />
      <path d="M71 62 Q74 64.5 77 62" stroke="#9A3412" strokeWidth="1.3" strokeLinecap="round" />

      {/* Right Team Member (Man) */}
      <path d="M148 110 C148 86, 158 78, 170 78 C182 78, 192 86, 192 110 Z" fill="#2563EB" />
      <path d="M164 78 L170 90 L176 78 Z" fill="#DBEAFE" />
      {/* Head */}
      <circle cx="170" cy="57" r="11" fill="#FDBA74" />
      <path d="M159 54 C159 42, 181 42, 181 54 C178 48, 162 48, 159 54 Z" fill="#0F172A" />
      <circle cx="166" cy="57" r="1.2" fill="#1E293B" />
      <circle cx="174" cy="57" r="1.2" fill="#1E293B" />
      <path d="M167 62 Q170 64.5 173 62" stroke="#9A3412" strokeWidth="1.3" strokeLinecap="round" />

      {/* Center Manager (Suit & Tie) */}
      <path d="M92 110 C92 78, 106 68, 122 68 C138 68, 152 78, 152 110 Z" fill="#1E3A8A" />
      {/* Shirt & Tie */}
      <path d="M113 68 L122 96 L131 68 Z" fill="#FFFFFF" />
      <path d="M120 71 L124 71 L125 90 L122 95 L119 90 Z" fill="#3B82F6" />
      {/* Neck */}
      <rect x="117" y="61" width="10" height="9" rx="3" fill="#FDBA74" />
      {/* Head */}
      <circle cx="122" cy="46" r="14" fill="#FDBA74" />
      {/* Hair */}
      <path
        d="M108 44 C107 28, 137 26, 136 44 C132 36, 114 36, 108 44 Z"
        fill="#0F172A"
      />
      {/* Eyes & Smile */}
      <circle cx="117" cy="46" r="1.5" fill="#1E293B" />
      <circle cx="127" cy="46" r="1.5" fill="#1E293B" />
      <path d="M118 52 Q122 55 126 52" stroke="#9A3412" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function TargetArrowIllustration({ className = "w-44 h-24" }) {
  return (
    <svg
      viewBox="0 0 200 110"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="targetWave" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#DBEAFE" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#BFDBFE" stopOpacity="0.35" />
        </linearGradient>
        <linearGradient id="targetRed" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F43F5E" />
          <stop offset="100%" stopColor="#E11D48" />
        </linearGradient>
      </defs>
      {/* Background wave */}
      <path
        d="M10 110 C45 65, 95 58, 130 78 C160 95, 180 60, 200 50 L200 110 Z"
        fill="url(#targetWave)"
      />
      {/* Target Shadow */}
      <ellipse cx="136" cy="96" rx="30" ry="5" fill="#93C5FD" opacity="0.4" />
      {/* Concentric Bullseye */}
      <circle cx="136" cy="56" r="34" fill="url(#targetRed)" />
      <circle cx="136" cy="56" r="25" fill="#FFFFFF" />
      <circle cx="136" cy="56" r="16" fill="url(#targetRed)" />
      <circle cx="136" cy="56" r="7.5" fill="#FFFFFF" />
      <circle cx="136" cy="56" r="3.5" fill="#E11D48" />
      {/* Arrow shaft */}
      <line
        x1="138"
        y1="54"
        x2="178"
        y2="16"
        stroke="#1E3A8A"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      {/* Arrow feathers */}
      <path d="M167 27 L170 15 L178 16 Z" fill="#3B82F6" />
      <path d="M167 27 L179 24 L178 16 Z" fill="#1D4ED8" />
      {/* Arrowhead */}
      <path d="M135 57 L141 49 L144 54 Z" fill="#0F172A" />
    </svg>
  );
}

export function GoldCoinsIllustration({ className = "w-14 h-14" }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="coinGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <linearGradient id="coinTop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="100%" stopColor="#FBBF24" />
        </linearGradient>
      </defs>
      {/* Back tall stack */}
      <path d="M32 48 C32 51.3 40 54 50 54 C60 54 62 51.3 62 48 L62 22 L32 22 Z" fill="url(#coinGold)" />
      <ellipse cx="47" cy="22" rx="15" ry="5.5" fill="url(#coinTop)" stroke="#D97706" strokeWidth="1" />
      <ellipse cx="47" cy="28" rx="15" ry="5" fill="none" stroke="#B45309" strokeWidth="0.8" opacity="0.45" />
      <ellipse cx="47" cy="34" rx="15" ry="5" fill="none" stroke="#B45309" strokeWidth="0.8" opacity="0.45" />
      <ellipse cx="47" cy="40" rx="15" ry="5" fill="none" stroke="#B45309" strokeWidth="0.8" opacity="0.45" />
      <ellipse cx="47" cy="46" rx="15" ry="5" fill="none" stroke="#B45309" strokeWidth="0.8" opacity="0.45" />
      {/* Front shorter stack */}
      <path d="M8 52 C8 55.3 15 58 23 58 C31 58 38 55.3 38 52 L38 36 L8 36 Z" fill="url(#coinGold)" />
      <ellipse cx="23" cy="36" rx="15" ry="5.5" fill="url(#coinTop)" stroke="#D97706" strokeWidth="1" />
      <ellipse cx="23" cy="42" rx="15" ry="5" fill="none" stroke="#B45309" strokeWidth="0.8" opacity="0.45" />
      <ellipse cx="23" cy="48" rx="15" ry="5" fill="none" stroke="#B45309" strokeWidth="0.8" opacity="0.45" />
    </svg>
  );
}

export function AiRobotIllustration({ className = "w-28 h-28" }) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="botBody" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#DBEAFE" />
        </linearGradient>
        <linearGradient id="botVisor" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
      </defs>
      {/* Sparkles */}
      <path d="M18 32 L20 26 L22 32 L28 34 L22 36 L20 42 L18 36 L12 34 Z" fill="#60A5FA" />
      <path d="M100 22 L101.5 18 L103 22 L107 23.5 L103 25 L101.5 29 L100 25 L96 23.5 Z" fill="#818CF8" />
      <circle cx="96" cy="44" r="2" fill="#38BDF8" />
      {/* Antenna */}
      <line x1="60" y1="22" x2="60" y2="12" stroke="#93C5FD" strokeWidth="3" strokeLinecap="round" />
      <circle cx="60" cy="10" r="4" fill="#3B82F6" />
      {/* Ears */}
      <rect x="21" y="38" width="8" height="16" rx="4" fill="#60A5FA" />
      <rect x="91" y="38" width="8" height="16" rx="4" fill="#60A5FA" />
      {/* Head */}
      <rect x="27" y="22" width="66" height="48" rx="20" fill="url(#botBody)" stroke="#BFDBFE" strokeWidth="2" />
      {/* Visor */}
      <rect x="35" y="33" width="50" height="26" rx="11" fill="url(#botVisor)" />
      {/* Glowing Eyes */}
      <circle cx="49" cy="45" r="4.5" fill="#38BDF8" />
      <circle cx="71" cy="45" r="4.5" fill="#38BDF8" />
      <circle cx="47.5" cy="43.5" r="1.5" fill="#E0F2FE" />
      <circle cx="69.5" cy="43.5" r="1.5" fill="#E0F2FE" />
      {/* Smile */}
      <path d="M54 53 Q60 57 66 53" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
      {/* Body */}
      <path d="M38 74 C38 69, 82 69, 82 74 L86 106 C86 112, 34 112, 34 106 Z" fill="url(#botBody)" stroke="#BFDBFE" strokeWidth="2" />
      {/* Chest Badge */}
      <rect x="49" y="82" width="22" height="14" rx="5" fill="#EFF6FF" stroke="#93C5FD" strokeWidth="1.5" />
      <circle cx="60" cy="89" r="3.5" fill="#3B82F6" />
      {/* Waving Arm */}
      <path d="M35 80 C22 76, 17 66, 20 58" stroke="#BFDBFE" strokeWidth="7" strokeLinecap="round" />
      <circle cx="20" cy="56" r="4.5" fill="#60A5FA" />
      {/* Right Arm */}
      <path d="M85 80 C94 84, 96 92, 92 98" stroke="#BFDBFE" strokeWidth="7" strokeLinecap="round" />
    </svg>
  );
}

export function WhatsAppBadgeIcon({ className = "w-9 h-9" }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <circle cx="20" cy="20" r="18" fill="#22C55E" />
      <path
        d="M20 10.5C14.75 10.5 10.5 14.6 10.5 19.66C10.5 21.62 11.15 23.43 12.25 24.91L11.1 29.1L15.44 27.97C16.83 28.81 18.38 29.26 20 29.26C25.25 29.26 29.5 25.16 29.5 20.1C29.5 15.04 25.25 10.5 20 10.5ZM25.26 23.86C25.04 24.48 24.01 25.05 23.49 25.12C23.02 25.19 22.43 25.22 21.78 25.01C21.38 24.88 20.87 24.71 20.22 24.43C17.48 23.25 15.69 20.47 15.55 20.28C15.42 20.1 14.44 18.8 14.44 17.46C14.44 16.12 15.14 15.46 15.39 15.19C15.64 14.92 15.94 14.85 16.12 14.85C16.3 14.85 16.49 14.85 16.65 14.86C16.82 14.87 17.05 14.8 17.27 15.33C17.5 15.88 18.04 17.22 18.11 17.36C18.18 17.5 18.23 17.66 18.13 17.85C18.04 18.03 17.99 18.15 17.85 18.31C17.71 18.47 17.56 18.67 17.44 18.79C17.3 18.93 17.16 19.08 17.32 19.35C17.48 19.63 18.03 20.53 18.85 21.26C19.9 22.19 20.78 22.48 21.05 22.62C21.32 22.76 21.48 22.74 21.64 22.55C21.8 22.37 22.32 21.76 22.5 21.48C22.69 21.21 22.87 21.25 23.12 21.35C23.37 21.44 24.71 22.1 24.98 22.23C25.25 22.37 25.43 22.44 25.5 22.55C25.57 22.67 25.57 23.24 25.26 23.86Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export function InstagramBadgeIcon({ className = "w-9 h-9" }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="igGrad" x1="10%" y1="90%" x2="90%" y2="10%">
          <stop offset="0%" stopColor="#FACC15" />
          <stop offset="35%" stopColor="#F97316" />
          <stop offset="70%" stopColor="#EC4899" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="36" height="36" rx="10" fill="url(#igGrad)" />
      <rect x="9.5" y="9.5" width="21" height="21" rx="6" stroke="#FFFFFF" strokeWidth="2.2" />
      <circle cx="20" cy="20" r="4.8" stroke="#FFFFFF" strokeWidth="2.2" />
      <circle cx="25.8" cy="14.2" r="1.4" fill="#FFFFFF" />
    </svg>
  );
}

export function PhoneBadgeIcon({ className = "w-9 h-9" }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <circle cx="20" cy="20" r="18" fill="#EFF6FF" stroke="#DBEAFE" strokeWidth="1" />
      <path
        d="M14.2 12.5C14.7 12.1 15.4 12.2 15.8 12.7L17.6 15.1C17.9 15.6 17.8 16.2 17.4 16.6L16.2 17.6C16.9 19.2 18.2 20.8 19.9 21.8C20.6 22.2 21.3 22.5 22 22.7L23.1 21.5C23.5 21.1 24.1 21 24.6 21.3L27.1 22.9C27.6 23.3 27.8 24 27.4 24.5C26.5 25.9 25 26.8 23.3 26.8C18.3 26.8 13.2 21.7 13.2 16.7C13.2 15 13.5 13.4 14.2 12.5Z"
        fill="#2563EB"
      />
    </svg>
  );
}

export function WebsiteBadgeIcon({ className = "w-9 h-9" }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <circle cx="20" cy="20" r="18" fill="#EFF6FF" stroke="#DBEAFE" strokeWidth="1" />
      <circle cx="20" cy="20" r="9.5" stroke="#1E3A8A" strokeWidth="1.8" />
      <ellipse cx="20" cy="20" rx="4.2" ry="9.5" stroke="#1E3A8A" strokeWidth="1.6" />
      <line x1="10.8" y1="20" x2="29.2" y2="20" stroke="#1E3A8A" strokeWidth="1.6" />
      <path d="M12.2 15.5 H27.8" stroke="#1E3A8A" strokeWidth="1.4" />
      <path d="M12.2 24.5 H27.8" stroke="#1E3A8A" strokeWidth="1.4" />
    </svg>
  );
}

export function MailQuoteBadgeIcon({ className = "w-9 h-9" }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <circle cx="20" cy="20" r="18" fill="#E0F2FE" stroke="#BAE6FD" strokeWidth="1" />
      <rect x="11" y="13.5" width="18" height="13" rx="2.5" fill="#0284C7" />
      <path d="M11.8 14.5 L20 20.5 L28.2 14.5" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
