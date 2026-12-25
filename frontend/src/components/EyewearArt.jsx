import { useId } from 'react'

/**
 * Editorial studio-lit eyewear visual component.
 * Displays an uploaded user photo when provided, otherwise renders a high-craft
 * studio frame illustration matching the listing's frameStyle on an alabaster studio backdrop.
 */
export default function EyewearArt({
  frameStyle = 'tortoise-rect',
  imageUrl = null,
  alt = 'Eyewear frame',
  className = '',
  showBackdrop = true,
  fit = 'contain',
}) {
  const uid = useId().replace(/:/g, '')

  if (imageUrl) {
    return (
      <div
        className={`relative overflow-hidden bg-[#F3F0EA] ${className}`}
      >
        <img
          src={imageUrl}
          alt={alt}
          className={`h-full w-full object-center transition-transform duration-500 ease-out ${
            fit === 'cover'
              ? 'object-cover group-hover:scale-[1.03]'
              : 'object-contain group-hover:scale-[1.02]'
          }`}
        />
      </div>
    )
  }

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden ${
        showBackdrop
          ? 'bg-[radial-gradient(ellipse_at_50%_38%,#FFFFFF_0%,#F4F1EB_58%,#EAE4DA_100%)]'
          : ''
      } ${className}`}
    >
      {/* Subtle studio floor vignette */}
      {showBackdrop && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#DFD8CC]/35 to-transparent"
        />
      )}

      <svg
        viewBox="0 0 420 200"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative z-10 h-full w-full max-w-[88%] drop-shadow-[0_14px_20px_rgba(32,26,18,0.10)] transition-transform duration-500 ease-out group-hover:scale-[1.045] group-hover:-translate-y-0.5"
        role="img"
        aria-label={alt}
      >
        <defs>
          {/* Soft floor shadow */}
          <radialGradient id={`shadow-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#1E1810" stopOpacity="0.22" />
            <stop offset="65%" stopColor="#1E1810" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#1E1810" stopOpacity="0" />
          </radialGradient>

          {/* Clear anti-reflective lens */}
          <linearGradient id={`lens-clear-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.72" />
            <stop offset="40%" stopColor="#E6F0EC" stopOpacity="0.30" />
            <stop offset="72%" stopColor="#FFFFFF" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#C9DDD6" stopOpacity="0.38" />
          </linearGradient>

          {/* Blue-light champagne clear lens */}
          <linearGradient id={`lens-blue-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F5FAFF" stopOpacity="0.65" />
            <stop offset="50%" stopColor="#D7E6F5" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#E9EEF4" stopOpacity="0.42" />
          </linearGradient>

          {/* G-15 Forest Green Polarized Sun lens */}
          <linearGradient id={`lens-green-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1F342C" stopOpacity="0.96" />
            <stop offset="60%" stopColor="#2E4B3E" stopOpacity="0.90" />
            <stop offset="100%" stopColor="#4A6B5C" stopOpacity="0.82" />
          </linearGradient>

          {/* Warm Brown Gradient Aviator lens */}
          <linearGradient id={`lens-brown-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#4A2E1B" stopOpacity="0.90" />
            <stop offset="55%" stopColor="#7C5332" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#C89F72" stopOpacity="0.36" />
          </linearGradient>

          {/* Smoked Charcoal Sun lens */}
          <linearGradient id={`lens-smoke-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#222120" stopOpacity="0.94" />
            <stop offset="55%" stopColor="#3B3A37" stopOpacity="0.86" />
            <stop offset="100%" stopColor="#5C5A55" stopOpacity="0.78" />
          </linearGradient>

          {/* Havana Tortoiseshell Acetate */}
          <linearGradient id={`tortoise-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3E2211" />
            <stop offset="22%" stopColor="#8A4F22" />
            <stop offset="38%" stopColor="#291409" />
            <stop offset="58%" stopColor="#A66731" />
            <stop offset="76%" stopColor="#331B0E" />
            <stop offset="100%" stopColor="#6D3D19" />
          </linearGradient>

          {/* Honey Amber Translucent */}
          <linearGradient id={`honey-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#B8762E" stopOpacity="0.94" />
            <stop offset="50%" stopColor="#DCA256" stopOpacity="0.84" />
            <stop offset="100%" stopColor="#995D22" stopOpacity="0.95" />
          </linearGradient>

          {/* Brushed Champagne Gold */}
          <linearGradient id={`gold-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#DFC28C" />
            <stop offset="38%" stopColor="#A78349" />
            <stop offset="70%" stopColor="#EAD2A3" />
            <stop offset="100%" stopColor="#8B6935" />
          </linearGradient>

          {/* Brushed Titanium */}
          <linearGradient id={`titanium-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4A4A48" />
            <stop offset="40%" stopColor="#8A8985" />
            <stop offset="75%" stopColor="#363532" />
            <stop offset="100%" stopColor="#72706B" />
          </linearGradient>

          {/* Matte Obsidian */}
          <linearGradient id={`obsidian-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#2B2A28" />
            <stop offset="50%" stopColor="#161514" />
            <stop offset="100%" stopColor="#0D0C0B" />
          </linearGradient>

          {/* Ivory Cream */}
          <linearGradient id={`ivory-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FBF8F1" />
            <stop offset="50%" stopColor="#EAE0CD" />
            <stop offset="100%" stopColor="#D6C9B2" />
          </linearGradient>

          {/* Crystal Clear Champagne */}
          <linearGradient id={`crystal-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#EFECE4" stopOpacity="0.9" />
            <stop offset="50%" stopColor="#DFD8CA" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#C9BFA9" stopOpacity="0.88" />
          </linearGradient>

          {/* Slate Metal */}
          <linearGradient id={`slate-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4A555B" />
            <stop offset="45%" stopColor="#2E363B" />
            <stop offset="100%" stopColor="#5D6970" />
          </linearGradient>
        </defs>

        {/* Ground contact shadow */}
        <ellipse cx="210" cy="176" rx="146" ry="9" fill={`url(#shadow-${uid})`} />

        {/* Render selected silhouette */}
        {renderSilhouette(frameStyle, uid)}
      </svg>
    </div>
  )
}

function TempleArms({ stroke, width = 6, backOpacity = 0.35 }) {
  return (
    <g strokeLinecap="round">
      <path d="M56 76 L26 60 L14 64" stroke={stroke} strokeWidth={width} opacity={backOpacity} fill="none" />
      <path d="M364 76 L394 60 L406 64" stroke={stroke} strokeWidth={width} opacity={backOpacity} fill="none" />
    </g>
  )
}

function LensSheen({ x, y, w = 22, h = 42, opacity = 0.42 }) {
  return (
    <g opacity={opacity} pointerEvents="none">
      <path
        d={`M${x} ${y + h} L${x + w} ${y} L${x + w + 10} ${y} L${x + 10} ${y + h} Z`}
        fill="#FFFFFF"
      />
      <path
        d={`M${x + w + 16} ${y + h * 0.55} L${x + w + 29} ${y + 8} L${x + w + 33} ${y + 8} L${x + w + 20} ${y + h * 0.55} Z`}
        fill="#FFFFFF"
      />
    </g>
  )
}

function renderSilhouette(style, uid) {
  switch (style) {
    case 'titanium-round':
      return (
        <g>
          <TempleArms stroke={`url(#gold-${uid})`} width={3.5} backOpacity={0.55} />
          {/* Rear bridge + nose pads */}
          <path d="M188 94 Q210 78 232 94" stroke={`url(#gold-${uid})`} strokeWidth="3.5" fill="none" />
          <ellipse cx="187" cy="108" rx="4" ry="7" fill="#EAE4D6" stroke="#B6945C" strokeWidth="1" />
          <ellipse cx="233" cy="108" rx="4" ry="7" fill="#EAE4D6" stroke="#B6945C" strokeWidth="1" />
          {/* Lenses */}
          <circle cx="136" cy="106" r="52" fill={`url(#lens-clear-${uid})`} />
          <circle cx="284" cy="106" r="52" fill={`url(#lens-clear-${uid})`} />
          {/* Delicate sheen */}
          <LensSheen x={106} y={76} w={18} h={52} opacity={0.45} />
          <LensSheen x={254} y={76} w={18} h={52} opacity={0.45} />
          {/* Thin brushed gold rims */}
          <circle cx="136" cy="106" r="52" stroke={`url(#titanium-${uid})`} strokeWidth="5" fill="none" />
          <circle cx="284" cy="106" r="52" stroke={`url(#titanium-${uid})`} strokeWidth="5" fill="none" />
          <circle cx="136" cy="106" r="49" stroke={`url(#gold-${uid})`} strokeWidth="1.2" opacity="0.65" fill="none" />
          <circle cx="284" cy="106" r="49" stroke={`url(#gold-${uid})`} strokeWidth="1.2" opacity="0.65" fill="none" />
          {/* End pieces */}
          <rect x="74" y="88" width="12" height="5" rx="2.5" fill={`url(#gold-${uid})`} />
          <rect x="334" y="88" width="12" height="5" rx="2.5" fill={`url(#gold-${uid})`} />
        </g>
      )

    case 'obsidian-square':
      return (
        <g>
          <TempleArms stroke="#171614" width={8} backOpacity={0.28} />
          <rect x="72" y="64" width="120" height="84" rx="18" fill={`url(#lens-clear-${uid})`} stroke={`url(#obsidian-${uid})`} strokeWidth="12" />
          <rect x="228" y="64" width="120" height="84" rx="18" fill={`url(#lens-clear-${uid})`} stroke={`url(#obsidian-${uid})`} strokeWidth="12" />
          {/* Bridge */}
          <path d="M188 86 Q210 74 232 86" stroke={`url(#obsidian-${uid})`} strokeWidth="12" strokeLinecap="round" fill="none" />
          <LensSheen x={96} y={76} w={20} h={56} opacity={0.38} />
          <LensSheen x={252} y={76} w={20} h={56} opacity={0.38} />
          {/* Subtle silver rivets */}
          <circle cx="80" cy="79" r="2.2" fill="#D5D2CA" />
          <circle cx="86" cy="79" r="2.2" fill="#D5D2CA" />
          <circle cx="334" cy="79" r="2.2" fill="#D5D2CA" />
          <circle cx="340" cy="79" r="2.2" fill="#D5D2CA" />
          {/* End lugs */}
          <rect x="57" y="74" width="15" height="9" rx="3" fill="#171614" />
          <rect x="348" y="74" width="15" height="9" rx="3" fill="#171614" />
        </g>
      )

    case 'honey-cateye':
      return (
        <g>
          <TempleArms stroke="#A66A29" width={7} backOpacity={0.3} />
          {/* Left cat-eye */}
          <path
            d="M66 64 C98 54, 160 58, 192 84 C194 126, 170 150, 128 150 C88 150, 74 118, 66 64 Z"
            fill={`url(#lens-clear-${uid})`}
            stroke={`url(#honey-${uid})`}
            strokeWidth="11"
            strokeLinejoin="round"
          />
          {/* Right cat-eye */}
          <path
            d="M354 64 C322 54, 260 58, 228 84 C226 126, 250 150, 292 150 C332 150, 346 118, 354 64 Z"
            fill={`url(#lens-clear-${uid})`}
            stroke={`url(#honey-${uid})`}
            strokeWidth="11"
            strokeLinejoin="round"
          />
          <path d="M188 86 Q210 73 232 86" stroke={`url(#honey-${uid})`} strokeWidth="9" strokeLinecap="round" fill="none" />
          <LensSheen x={96} y={72} w={20} h={58} opacity={0.44} />
          <LensSheen x={256} y={72} w={20} h={58} opacity={0.44} />
          <circle cx="76" cy="70" r="2.2" fill="#FFF3DC" opacity="0.85" />
          <circle cx="344" cy="70" r="2.2" fill="#FFF3DC" opacity="0.85" />
        </g>
      )

    case 'clubmaster':
      return (
        <g>
          <TempleArms stroke="#2B2825" width={6.5} backOpacity={0.28} />
          {/* Thin gold bottom wire */}
          <path d="M74 96 C74 140, 102 150, 134 150 C168 150, 190 136, 192 96" stroke={`url(#gold-${uid})`} strokeWidth="3.2" fill={`url(#lens-clear-${uid})`} />
          <path d="M346 96 C346 140, 318 150, 286 150 C252 150, 230 136, 228 96" stroke={`url(#gold-${uid})`} strokeWidth="3.2" fill={`url(#lens-clear-${uid})`} />
          {/* Gold bridge */}
          <path d="M188 84 Q210 72 232 84" stroke={`url(#gold-${uid})`} strokeWidth="3.8" fill="none" />
          <LensSheen x={100} y={76} w={18} h={52} opacity={0.4} />
          <LensSheen x={256} y={76} w={18} h={52} opacity={0.4} />
          {/* Bold browline acetate caps */}
          <path d="M62 76 C78 52, 166 50, 194 78 L194 94 C162 70, 86 70, 68 94 Z" fill={`url(#obsidian-${uid})`} />
          <path d="M358 76 C342 52, 254 50, 226 78 L226 94 C258 70, 334 70, 352 94 Z" fill={`url(#obsidian-${uid})`} />
          <rect x="66" y="74" width="9" height="3.5" rx="1.5" fill={`url(#gold-${uid})`} />
          <rect x="345" y="74" width="9" height="3.5" rx="1.5" fill={`url(#gold-${uid})`} />
        </g>
      )

    case 'slate-geo':
      return (
        <g>
          <TempleArms stroke="#384146" width={4.5} backOpacity={0.38} />
          <polygon
            points="92,62 174,62 194,86 184,136 146,150 94,142 74,102"
            fill={`url(#lens-clear-${uid})`}
            stroke={`url(#slate-${uid})`}
            strokeWidth="5.5"
            strokeLinejoin="round"
          />
          <polygon
            points="328,62 246,62 226,86 236,136 274,150 326,142 346,102"
            fill={`url(#lens-clear-${uid})`}
            stroke={`url(#slate-${uid})`}
            strokeWidth="5.5"
            strokeLinejoin="round"
          />
          <path d="M192 84 Q210 73 228 84" stroke={`url(#slate-${uid})`} strokeWidth="5" fill="none" />
          <LensSheen x={106} y={76} w={18} h={52} opacity={0.42} />
          <LensSheen x={260} y={76} w={18} h={52} opacity={0.42} />
        </g>
      )

    case 'havana-sun':
      return (
        <g>
          <TempleArms stroke="#4A2B16" width={9} backOpacity={0.32} />
          {/* Classic wayfarer lenses */}
          <path
            d="M66 66 C110 56, 178 58, 194 76 C194 122, 174 150, 128 150 C86 150, 72 122, 66 66 Z"
            fill={`url(#lens-green-${uid})`}
            stroke={`url(#tortoise-${uid})`}
            strokeWidth="12"
            strokeLinejoin="round"
          />
          <path
            d="M354 66 C310 56, 242 58, 226 76 C226 122, 246 150, 292 150 C334 150, 348 122, 354 66 Z"
            fill={`url(#lens-green-${uid})`}
            stroke={`url(#tortoise-${uid})`}
            strokeWidth="12"
            strokeLinejoin="round"
          />
          <path d="M188 78 Q210 68 232 78" stroke={`url(#tortoise-${uid})`} strokeWidth="12" strokeLinecap="round" fill="none" />
          <LensSheen x={96} y={76} w={22} h={56} opacity={0.22} />
          <LensSheen x={252} y={76} w={22} h={56} opacity={0.22} />
          {/* Gold hinge pins */}
          <rect x="74" y="72" width="11" height="4" rx="2" fill="#DFC28C" />
          <rect x="335" y="72" width="11" height="4" rx="2" fill="#DFC28C" />
        </g>
      )

    case 'gold-aviator':
      return (
        <g>
          <TempleArms stroke={`url(#gold-${uid})`} width={3.2} backOpacity={0.5} />
          {/* Double top bar */}
          <path d="M170 60 L250 60" stroke={`url(#gold-${uid})`} strokeWidth="3.5" strokeLinecap="round" />
          <path d="M186 78 Q210 69 234 78" stroke={`url(#gold-${uid})`} strokeWidth="3" fill="none" />
          {/* Teardrop lenses */}
          <path
            d="M72 78 C72 56, 174 52, 190 78 C196 128, 166 158, 126 156 C86 154, 70 120, 72 78 Z"
            fill={`url(#lens-brown-${uid})`}
            stroke={`url(#gold-${uid})`}
            strokeWidth="3.5"
          />
          <path
            d="M348 78 C348 56, 246 52, 230 78 C224 128, 254 158, 294 156 C334 154, 350 120, 348 78 Z"
            fill={`url(#lens-brown-${uid})`}
            stroke={`url(#gold-${uid})`}
            strokeWidth="3.5"
          />
          <LensSheen x={98} y={76} w={20} h={60} opacity={0.28} />
          <LensSheen x={254} y={76} w={20} h={60} opacity={0.28} />
        </g>
      )

    case 'ivory-chunky':
      return (
        <g>
          <TempleArms stroke="#D8CCB8" width={10} backOpacity={0.45} />
          <rect
            x="68"
            y="60"
            width="124"
            height="90"
            rx="28"
            fill={`url(#lens-smoke-${uid})`}
            stroke={`url(#ivory-${uid})`}
            strokeWidth="15"
          />
          <rect
            x="228"
            y="60"
            width="124"
            height="90"
            rx="28"
            fill={`url(#lens-smoke-${uid})`}
            stroke={`url(#ivory-${uid})`}
            strokeWidth="15"
          />
          <path d="M188 86 Q210 74 232 86" stroke={`url(#ivory-${uid})`} strokeWidth="15" strokeLinecap="round" fill="none" />
          {/* Inner dark lip shadow for realism */}
          <rect x="76" y="68" width="108" height="74" rx="22" stroke="#1E1B16" strokeWidth="1.2" opacity="0.22" fill="none" />
          <rect x="236" y="68" width="108" height="74" rx="22" stroke="#1E1B16" strokeWidth="1.2" opacity="0.22" fill="none" />
          <LensSheen x={96} y={76} w={22} h={54} opacity={0.24} />
          <LensSheen x={256} y={76} w={22} h={54} opacity={0.24} />
        </g>
      )

    case 'crystal-clear':
      return (
        <g>
          <TempleArms stroke="#CFC5B4" width={7} backOpacity={0.45} />
          <rect
            x="72"
            y="64"
            width="120"
            height="86"
            rx="24"
            fill={`url(#lens-blue-${uid})`}
            stroke={`url(#crystal-${uid})`}
            strokeWidth="11"
          />
          <rect
            x="228"
            y="64"
            width="120"
            height="86"
            rx="24"
            fill={`url(#lens-blue-${uid})`}
            stroke={`url(#crystal-${uid})`}
            strokeWidth="11"
          />
          <path d="M188 86 Q210 72 232 86" stroke={`url(#crystal-${uid})`} strokeWidth="10" strokeLinecap="round" fill="none" />
          {/* Subtle inner core edge */}
          <rect x="66.5" y="58.5" width="131" height="97" rx="29" stroke="#B6AB96" strokeWidth="1" opacity="0.45" fill="none" />
          <rect x="222.5" y="58.5" width="131" height="97" rx="29" stroke="#B6AB96" strokeWidth="1" opacity="0.45" fill="none" />
          {/* Visible gold core pins */}
          <rect x="76" y="76" width="10" height="3" rx="1.5" fill="#C4A56E" opacity="0.7" />
          <rect x="334" y="76" width="10" height="3" rx="1.5" fill="#C4A56E" opacity="0.7" />
          <LensSheen x={98} y={78} w={20} h={52} opacity={0.52} />
          <LensSheen x={254} y={78} w={20} h={52} opacity={0.52} />
        </g>
      )

    case 'tortoise-rect':
    default:
      return (
        <g>
          <TempleArms stroke="#4C2B16" width={8} backOpacity={0.32} />
          <rect
            x="70"
            y="64"
            width="122"
            height="82"
            rx="16"
            fill={`url(#lens-clear-${uid})`}
            stroke={`url(#tortoise-${uid})`}
            strokeWidth="11.5"
          />
          <rect
            x="228"
            y="64"
            width="122"
            height="82"
            rx="16"
            fill={`url(#lens-clear-${uid})`}
            stroke={`url(#tortoise-${uid})`}
            strokeWidth="11.5"
          />
          <path d="M188 86 Q210 73 232 86" stroke={`url(#tortoise-${uid})`} strokeWidth="11" strokeLinecap="round" fill="none" />
          <LensSheen x={94} y={76} w={22} h={52} opacity={0.44} />
          <LensSheen x={252} y={76} w={22} h={52} opacity={0.44} />
          {/* Subtle brass pins */}
          <rect x="76" y="74" width="8" height="3.2" rx="1.5" fill="#D5B278" />
          <rect x="336" y="74" width="8" height="3.2" rx="1.5" fill="#D5B278" />
          <rect x="57" y="74" width="13" height="8" rx="2.5" fill={`url(#tortoise-${uid})`} />
          <rect x="350" y="74" width="13" height="8" rx="2.5" fill={`url(#tortoise-${uid})`} />
        </g>
      )
  }
}
