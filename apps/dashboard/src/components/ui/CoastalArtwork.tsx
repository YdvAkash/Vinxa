import React from 'react';

/**
 * Hexagonal "V" Coastal Sunrise & Rolling Waves Emblem (matches 01_welcome_screen & 10_app_icon)
 */
export const VinxaCoastalEmblem: React.FC<{ size?: number; className?: string }> = ({
  size = 56,
  className = ''
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 96 96"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`shrink-0 select-none ${className}`}
    aria-hidden="true"
  >
    {/* Outer Hand-Inked Parchment Tile */}
    <rect
      x="5"
      y="5"
      width="86"
      height="86"
      rx="20"
      fill="#FAF7F2"
      stroke="#232220"
      strokeWidth="2.4"
    />
    <rect
      x="9"
      y="9"
      width="78"
      height="78"
      rx="16"
      stroke="#232220"
      strokeWidth="1.1"
      strokeDasharray="180 6"
      opacity="0.7"
    />

    {/* Hexagon Frame */}
    <polygon
      points="48,14 78,31 78,65 48,82 18,65 18,31"
      fill="#F2ECE1"
      stroke="#232220"
      strokeWidth="2.5"
      strokeLinejoin="round"
    />

    {/* Rising Coral Sun & Rays */}
    <circle cx="54" cy="40" r="13" fill="#E2725B" stroke="#232220" strokeWidth="1.6" />
    <path
      d="M54 21V24M64 24L62 27M70 33L67 34.5M44 24L46 27"
      stroke="#E2725B"
      strokeWidth="2"
      strokeLinecap="round"
    />

    {/* Seagulls */}
    <path
      d="M31 28C33 26.2 35 26.5 36 28C37 26.5 39 26.2 41 28"
      stroke="#232220"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M41 33C42.3 31.8 43.6 32 44.3 33C45 32 46.3 31.8 47.6 33"
      stroke="#232220"
      strokeWidth="1.3"
      strokeLinecap="round"
    />

    {/* Rolling Ocean Waves inside Hexagon */}
    <path
      d="M20 55C26 51 32 58 39 54C46 50 52 57 59 53C66 49 72 54 76 52V64L48 80L20 64V55Z"
      fill="#3B7A9E"
      stroke="#232220"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path
      d="M21 62C28 58 35 65 43 61C51 57 58 64 66 60C71 58 74 60 76 61L48 78L21 62Z"
      fill="#88C9B9"
      stroke="#232220"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />

    {/* Bold Chiseled "V" Monogram */}
    <path
      d="M28 31H38.5L48 56.5L57.5 31H68L52.5 68.5H43.5L28 31Z"
      fill="#7C93A6"
      stroke="#232220"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <path
      d="M31.5 33.5H36.5L48 63.5L59.5 33.5H63.5L51 66H45L31.5 33.5Z"
      fill="#88C9B9"
      opacity="0.85"
    />
  </svg>
);

/**
 * Soft Multiply-Blended Palm-Frond Corner Shadows (matches 01-08 reference screens)
 */
export const PalmCornerShadows: React.FC = () => (
  <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none" aria-hidden="true">
    {/* Top-Left Palm Frond */}
    <svg
      className="absolute -top-6 -left-8 w-64 sm:w-80 h-64 sm:h-80 text-[#232220] opacity-[0.07]"
      viewBox="0 0 300 300"
      fill="currentColor"
    >
      <path d="M-10,-10 C60,20 140,45 235,35 C160,55 95,52 25,35 C95,68 175,98 255,102 C165,112 95,95 20,62 C85,108 150,152 215,175 C135,168 75,132 12,85 C60,142 105,198 145,238 C82,210 38,158 2,102 C25,165 48,225 62,272 C18,225 -2,165 -10,110 Z" />
    </svg>

    {/* Top-Right Palm Frond */}
    <svg
      className="absolute -top-8 -right-8 w-64 sm:w-80 h-64 sm:h-80 text-[#232220] opacity-[0.065] transform scale-x-[-1]"
      viewBox="0 0 300 300"
      fill="currentColor"
    >
      <path d="M-10,-10 C65,18 150,38 240,28 C165,52 95,48 25,32 C98,65 180,92 250,98 C168,108 92,90 22,58 C88,105 148,148 205,172 C130,162 72,128 12,82 C55,138 98,192 135,230 C78,202 35,152 0,98 Z" />
    </svg>
  </div>
);

/**
 * Hand-Drawn Beach Lounge Chair, Rising Sun & Seagulls (matches 02_home_empty_screen.png)
 */
export const EmptyBeachChairIllustration: React.FC<{ className?: string }> = ({
  className = 'w-48 h-40'
}) => (
  <svg
    viewBox="0 0 240 190"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`mx-auto select-none ${className}`}
    aria-hidden="true"
  >
    {/* Sun & Rays */}
    <circle cx="156" cy="44" r="18" fill="#E5DEC9" stroke="#57534E" strokeWidth="1.6" />
    <circle cx="156" cy="44" r="14" fill="#E2725B" fillOpacity="0.28" />
    <path
      d="M156 16V22M156 66V72M128 44H134M178 44H184M136 24L141 29M171 59L176 64M176 24L171 29M141 59L136 64"
      stroke="#57534E"
      strokeWidth="1.6"
      strokeLinecap="round"
    />

    {/* Seagulls */}
    <path
      d="M84 36C87 33 90 33.5 92 36C94 33.5 97 33 100 36"
      stroke="#232220"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <path
      d="M64 48C66 46 68.5 46.2 70 48C71.5 46.2 74 46 76 48"
      stroke="#232220"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    <path
      d="M188 68C190 66 192.5 66.2 194 68C195.5 66.2 198 66 200 68"
      stroke="#232220"
      strokeWidth="1.4"
      strokeLinecap="round"
    />

    {/* Sand Shore Lines */}
    <path
      d="M36 146H204M54 156H188M78 165H162"
      stroke="#7C93A6"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeDasharray="18 8"
    />
    <ellipse cx="118" cy="150" rx="58" ry="8" fill="#88C9B9" fillOpacity="0.22" />

    {/* Beach Lounge Chair Frame & Striped Sling */}
    <path
      d="M68 74L118 148M98 68L154 142"
      stroke="#232220"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <path
      d="M158 118L76 146M172 114L114 148"
      stroke="#232220"
      strokeWidth="2.8"
      strokeLinecap="round"
    />
    {/* Canvas Fabric Sling */}
    <path
      d="M72 75C88 96 105 114 128 118L168 112C144 108 122 92 98 68L72 75Z"
      fill="#FAF7F2"
      stroke="#232220"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path
      d="M83 72C99 93 116 110 139 115L150 113.5C128 108 109 91 91 70L83 72Z"
      fill="#88C9B9"
      fillOpacity="0.45"
    />
  </svg>
);

/**
 * Hand-Drawn Lifebuoy 'i' Consent Badge (matches 03_recording_screen.png)
 */
export const LifebuoyBadge: React.FC<{ size?: number; className?: string }> = ({
  size = 34,
  className = ''
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 44 44"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`shrink-0 select-none ${className}`}
    aria-hidden="true"
  >
    <circle cx="22" cy="22" r="19" fill="#FAF7F2" stroke="#232220" strokeWidth="2" />
    {/* Coral Stripes on Lifebuoy */}
    <path d="M16 4.5L18.5 12.5M28 4.5L25.5 12.5" stroke="#E2725B" strokeWidth="4.5" />
    <path d="M16 39.5L18.5 31.5M28 39.5L25.5 31.5" stroke="#E2725B" strokeWidth="4.5" />
    <path d="M4.5 16L12.5 18.5M4.5 28L12.5 25.5" stroke="#E2725B" strokeWidth="4.5" />
    <path d="M39.5 16L31.5 18.5M39.5 28L31.5 25.5" stroke="#E2725B" strokeWidth="4.5" />
    <circle cx="22" cy="22" r="19" stroke="#232220" strokeWidth="2" />
    <circle cx="22" cy="22" r="11" fill="#FAF7F2" stroke="#232220" strokeWidth="1.8" />
    {/* 'i' symbol */}
    <circle cx="22" cy="17.5" r="1.5" fill="#232220" />
    <path d="M22 21V27" stroke="#232220" strokeWidth="2.3" strokeLinecap="round" />
  </svg>
);

/**
 * Bottom-Right "CONSENT VERIFIED" Padlock + Palm Stamp
 */
export const ConsentVerifiedStamp: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    className={`inline-flex items-center gap-2 px-3 py-1.5 bg-[#FAF7F2]/90 border-[1.5px] border-[#232220] rounded-lg shadow-xs transform -rotate-2 select-none ${className}`}
  >
    <svg width="24" height="24" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      {/* Mini Padlock */}
      <rect x="4" y="15" width="13" height="12" rx="2.5" fill="#88C9B9" stroke="#232220" strokeWidth="1.8" />
      <path d="M7 15V11.5C7 9 8.8 7.5 10.5 7.5C12.2 7.5 14 9 14 11.5V15" stroke="#232220" strokeWidth="1.8" />
      <circle cx="10.5" cy="20.5" r="1.3" fill="#232220" />
      {/* Mini Palm Tree */}
      <path d="M23 27C23.5 22 24.5 17 25 13" stroke="#232220" strokeWidth="1.8" strokeLinecap="round" />
      <path
        d="M25 13C22 11 19 12 18 14M25 13C27.5 11 30 12 31 14M25 13C23 9.5 20.5 9 19 10M25 13C27 9.5 29.5 9.5 30.5 11"
        stroke="#232220"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
    <div className="leading-none text-left">
      <div className="text-[10px] font-extrabold tracking-wider text-[#232220] uppercase">
        Consent Verified
      </div>
      <div className="text-[9px] text-[#57534E] font-semibold">Privacy-First Audio</div>
    </div>
  </div>
);

/**
 * Small Wave Squiggle Doodle for Section Headers & Margins
 */
export const WaveDoodle: React.FC<{ className?: string }> = ({ className = 'w-12 h-4' }) => (
  <svg viewBox="0 0 64 18" fill="none" className={`select-none ${className}`} aria-hidden="true">
    <path
      d="M2 10C7 4 12 4 17 10C22 16 27 16 32 10C37 4 42 4 47 10C52 16 57 16 62 10"
      stroke="#3B7A9E"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);
