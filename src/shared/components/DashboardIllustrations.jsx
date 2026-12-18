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
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="managerBg" x1="0" y1="0" x2="260" y2="110">
          <stop offset="0%" stopColor="#EFF6FF" />
          <stop offset="100%" stopColor="#DBEAFE" />
        </linearGradient>

        <linearGradient id="managerSuit" x1="0" y1="65" x2="0" y2="110">
          <stop offset="0%" stopColor="#3159B8" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </linearGradient>

        <linearGradient id="managerChart" x1="0" y1="20" x2="0" y2="110">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#93C5FD" />
        </linearGradient>

        <clipPath id="managerClip">
          <rect width="260" height="110" rx="16" />
        </clipPath>
      </defs>

      <g clipPath="url(#managerClip)">
        {/* Background */}
        <rect width="260" height="110" fill="url(#managerBg)" />

        <circle cx="225" cy="18" r="42" fill="#FFFFFF" opacity=".25" />
        <circle cx="35" cy="105" r="55" fill="#FFFFFF" opacity=".2" />

        {/* Growth chart */}
        <g opacity=".9">
          <rect x="188" y="79" width="10" height="31" rx="3" fill="url(#managerChart)" opacity=".65" />
          <rect x="202" y="66" width="10" height="44" rx="3" fill="url(#managerChart)" opacity=".75" />
          <rect x="216" y="51" width="10" height="59" rx="3" fill="url(#managerChart)" opacity=".85" />
          <rect x="230" y="36" width="10" height="74" rx="3" fill="url(#managerChart)" />

          <path
            d="M183 57 L207 40 L218 46 L246 15"
            stroke="#2563EB"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M234 16 L247 14 L245 28"
            stroke="#2563EB"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        {/* Left team member */}
        <g>
          {/* Hair */}
          <path
            d="M60 64 C57 49 61 34 76 34 C91 34 94 48 91 66 L88 81 L62 81 Z"
            fill="#172033"
          />

          {/* Body */}
          <path
            d="M49 110 C50 87 58 77 74 77 C90 77 98 88 99 110 Z"
            fill="#4285EA"
          />

          <path d="M66 78 L74 94 L82 78" fill="#EFF6FF" />

          {/* Face */}
          <ellipse cx="74" cy="53" rx="12" ry="13" fill="#FDBA74" />
          <path
            d="M62 49 C62 35 87 35 86 50 C80 43 69 43 62 49"
            fill="#172033"
          />

          <circle cx="70" cy="53" r="1.3" fill="#263247" />
          <circle cx="78" cy="53" r="1.3" fill="#263247" />
          <path
            d="M70 59 Q74 62 78 59"
            stroke="#9A3412"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </g>

        {/* Right team member */}
        <g>
          {/* Body */}
          <path
            d="M143 110 C144 89 152 79 166 79 C181 79 190 89 191 110 Z"
            fill="#2864D8"
          />

          <path d="M160 79 L167 94 L174 79" fill="#DBEAFE" />

          {/* Face */}
          <ellipse cx="167" cy="57" rx="11" ry="12" fill="#FDBA74" />

          <path
            d="M156 54 C156 42 178 42 178 54 C173 48 162 48 156 54"
            fill="#172033"
          />

          <circle cx="163" cy="57" r="1.2" fill="#263247" />
          <circle cx="171" cy="57" r="1.2" fill="#263247" />
          <path
            d="M163 62 Q167 65 171 62"
            stroke="#9A3412"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </g>

        {/* Center Manager */}
        <g>
          {/* Neck */}
          <rect x="117" y="62" width="11" height="12" rx="4" fill="#FDBA74" />

          {/* Suit */}
          <path
            d="M89 110 C90 83 102 70 122 70 C143 70 155 84 155 110 Z"
            fill="url(#managerSuit)"
          />

          {/* Shirt */}
          <path
            d="M111 70 L122 101 L133 70 L128 68 L116 68 Z"
            fill="#FFFFFF"
          />

          {/* Tie */}
          <path
            d="M119 73 L125 73 L127 78 L124 96 L122 100 L119 96 L117 78 Z"
            fill="#3B82F6"
          />

          {/* Head */}
          <ellipse cx="122" cy="48" rx="14" ry="15" fill="#FDBA74" />

          {/* Hair */}
          <path
            d="M108 46 C106 30 117 27 127 29 C136 31 139 38 136 47 C131 39 115 38 108 46 Z"
            fill="#172033"
          />

          {/* Face */}
          <circle cx="117" cy="48" r="1.5" fill="#263247" />
          <circle cx="127" cy="48" r="1.5" fill="#263247" />

          <path
            d="M118 54 Q122 58 126 54"
            stroke="#9A3412"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </g>

        {/* Soft bottom highlight */}
        <path
          d="M0 105 Q80 99 130 105 T260 100 V110 H0 Z"
          fill="#FFFFFF"
          opacity=".12"
        />
      </g>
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
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="goldCoinBody" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#B7790B" />
          <stop offset="25%" stopColor="#F59E0B" />
          <stop offset="55%" stopColor="#FDE047" />
          <stop offset="80%" stopColor="#E9A008" />
          <stop offset="100%" stopColor="#B7790B" />
        </linearGradient>

        <linearGradient id="goldCoinTop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFF7AE" />
          <stop offset="45%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>

        <linearGradient id="goldCoinSide" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>

        <filter id="coinShadow" x="-30%" y="-30%" width="160%" height="170%">
          <feGaussianBlur stdDeviation="1.5" />
        </filter>
      </defs>

      {/* Soft shadow */}
      <ellipse
        cx="33"
        cy="58"
        rx="25"
        ry="3"
        fill="#92400E"
        opacity=".15"
        filter="url(#coinShadow)"
      />

      {/* Back coin stack */}
      <g>
        <path
          d="M34 22 H62 V48 C62 51.5 55.7 54 48 54 C40.3 54 34 51.5 34 48 Z"
          fill="url(#goldCoinBody)"
        />

        {[29, 35, 41, 47].map((y, i) => (
          <ellipse
            key={y}
            cx="48"
            cy={y}
            rx="14"
            ry="4.8"
            stroke="#A16207"
            strokeWidth=".9"
            opacity=".65"
            fill="none"
          />
        ))}

        <ellipse
          cx="48"
          cy="22"
          rx="14"
          ry="5.5"
          fill="url(#goldCoinTop)"
          stroke="#D97706"
          strokeWidth="1"
        />

        <ellipse
          cx="48"
          cy="22"
          rx="10.5"
          ry="3.5"
          stroke="#FFF7AE"
          strokeWidth=".8"
          opacity=".85"
        />

        <path
          d="M38 22 Q48 17 58 22"
          stroke="white"
          strokeWidth="1"
          opacity=".6"
          strokeLinecap="round"
        />
      </g>

      {/* Front coin stack */}
      <g>
        <path
          d="M5 37 H37 V51 C37 55 29.8 58 21 58 C12.2 58 5 55 5 51 Z"
          fill="url(#goldCoinBody)"
        />

        {[43, 49, 55].map((y) => (
          <ellipse
            key={y}
            cx="21"
            cy={y}
            rx="16"
            ry="5"
            fill="none"
            stroke="#A16207"
            strokeWidth=".9"
            opacity=".6"
          />
        ))}

        <ellipse
          cx="21"
          cy="37"
          rx="16"
          ry="6"
          fill="url(#goldCoinTop)"
          stroke="#D97706"
          strokeWidth="1"
        />

        <ellipse
          cx="21"
          cy="37"
          rx="12"
          ry="4"
          fill="none"
          stroke="#FFF7AE"
          strokeWidth=".8"
        />

        {/* Coin shine */}
        <path
          d="M9 36 Q20 29 32 36"
          stroke="white"
          strokeWidth="1.3"
          strokeLinecap="round"
          opacity=".7"
        />
      </g>

      {/* Floating shine */}
      <path
        d="M8 12 L9.5 16 L13 17.5 L9.5 19 L8 23 L6.5 19 L3 17.5 L6.5 16 Z"
        fill="#FBBF24"
      />

      <path
        d="M56 5 L57 8 L60 9 L57 10 L56 13 L55 10 L52 9 L55 8 Z"
        fill="#FDE047"
      />
    </svg>
  );
}



export function AiRobotIllustration({ className = "w-28 h-28" }) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="aiRobotShell" x1="24" y1="12" x2="91" y2="108">
          <stop stopColor="#FFFFFF" />
          <stop offset=".55" stopColor="#E6F1FF" />
          <stop offset="1" stopColor="#BBD5FF" />
        </linearGradient>

        <linearGradient id="aiRobotFace" x1="34" y1="28" x2="85" y2="65">
          <stop stopColor="#263B66" />
          <stop offset="1" stopColor="#101D38" />
        </linearGradient>

        <linearGradient id="aiRobotBlue" x1="35" y1="70" x2="85" y2="115">
          <stop stopColor="#60A5FA" />
          <stop offset="1" stopColor="#2563EB" />
        </linearGradient>

        <radialGradient id="aiEyeGlow">
          <stop stopColor="#FFFFFF" />
          <stop offset=".35" stopColor="#67E8F9" />
          <stop offset="1" stopColor="#38BDF8" />
        </radialGradient>

        <filter id="aiRobotShadow" x="-30%" y="-30%" width="160%" height="170%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>

      {/* Ground shadow */}
      <ellipse cx="60" cy="112" rx="28" ry="4"
        fill="#3B82F6" opacity=".16" filter="url(#aiRobotShadow)" />

      {/* Floating sparkles */}
      <path d="M16 36 L19 28 L22 36 L30 39 L22 42 L19 50 L16 42 L8 39 Z"
        fill="#60A5FA" />
      <path d="M99 19 L101 13 L103 19 L109 21 L103 23 L101 29 L99 23 L93 21 Z"
        fill="#818CF8" />
      <circle cx="100" cy="48" r="2.5" fill="#38BDF8" />
      <circle cx="23" cy="72" r="2" fill="#A5B4FC" />

      {/* Antenna */}
      <path d="M60 21 V13" stroke="#93C5FD" strokeWidth="3" strokeLinecap="round" />
      <circle cx="60" cy="10" r="6" fill="#DBEAFE" />
      <circle cx="60" cy="10" r="3.5" fill="#3B82F6" />

      {/* Left ear */}
      <rect x="19" y="40" width="12" height="23" rx="6" fill="#93C5FD" />
      <rect x="22" y="45" width="6" height="12" rx="3" fill="#3B82F6" />

      {/* Right ear */}
      <rect x="89" y="40" width="12" height="23" rx="6" fill="#93C5FD" />
      <rect x="92" y="45" width="6" height="12" rx="3" fill="#3B82F6" />

      {/* Robot head */}
      <rect x="27" y="23" width="66" height="51" rx="21"
        fill="url(#aiRobotShell)" stroke="#BFDBFE" strokeWidth="2" />

      {/* Top highlight */}
      <path d="M42 27 Q60 19 78 27"
        stroke="white" strokeWidth="3" strokeLinecap="round" opacity=".9" />

      {/* Face screen */}
      <rect x="34" y="34" width="52" height="30" rx="12"
        fill="url(#aiRobotFace)" />

      {/* Eyes */}
      <ellipse cx="49" cy="46" rx="5" ry="6"
        fill="url(#aiEyeGlow)" />
      <ellipse cx="71" cy="46" rx="5" ry="6"
        fill="url(#aiEyeGlow)" />

      <circle cx="47.5" cy="44" r="1.5" fill="white" />
      <circle cx="69.5" cy="44" r="1.5" fill="white" />

      {/* Friendly smile */}
      <path d="M53 55 Q60 61 67 55"
        stroke="#67E8F9" strokeWidth="2.2"
        strokeLinecap="round" />

      {/* Neck */}
      <rect x="53" y="70" width="14" height="7" rx="3"
        fill="#93C5FD" />

      {/* Robot body */}
      <path d="M38 76 Q38 71 46 71 H74 Q82 71 82 76
        L87 105 Q88 111 81 112 H39 Q32 111 33 105 Z"
        fill="url(#aiRobotShell)" stroke="#BFDBFE" strokeWidth="2" />

      {/* Chest blue panel */}
      <rect x="44" y="82" width="32" height="20" rx="7"
        fill="#DBEAFE" stroke="#93C5FD" strokeWidth="1.3" />

      {/* AI symbol */}
      <circle cx="60" cy="92" r="6.5" fill="#2563EB" />
      <path d="M60 86.5 L61.8 90.5 L66 92 L61.8 93.5 L60 97.5 L58.2 93.5 L54 92 L58.2 90.5 Z"
        fill="white" />

      {/* Left waving arm */}
      <path d="M36 81 Q24 77 20 65 Q17 59 21 54"
        stroke="#C7DCFA" strokeWidth="9" strokeLinecap="round" />
      <circle cx="21" cy="53" r="5" fill="#60A5FA" />
      <circle cx="21" cy="53" r="2" fill="#DBEAFE" />

      {/* Right arm */}
      <path d="M84 81 Q97 85 95 97"
        stroke="#C7DCFA" strokeWidth="9" strokeLinecap="round" />
      <circle cx="95" cy="98" r="4" fill="#60A5FA" />

      {/* Small side details */}
      <circle cx="38" cy="76" r="2" fill="#60A5FA" />
      <circle cx="82" cy="76" r="2" fill="#60A5FA" />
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
