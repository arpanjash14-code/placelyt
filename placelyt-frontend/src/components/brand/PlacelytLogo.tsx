import { useId } from 'react'
import { useTheme } from '../../context/useTheme'
import './PlacelytLogo.css'

interface PlacelytLogoProps {
  /** 'full' renders the SVG mark + Placelyt wordmark; 'mark' renders only the icon */
  variant?: 'full' | 'mark'
  /** Size preset for navbars, sidebars, or hero lockups */
  size?: 'sm' | 'md' | 'lg'
  /** Optional tagline below the wordmark */
  showTagline?: boolean
  /** Force a specific theme instead of reading from ThemeContext */
  themeOverride?: 'light' | 'dark'
  className?: string
}

const MARK_DIMENSIONS: Record<'sm' | 'md' | 'lg', { width: number; height: number }> = {
  sm: { width: 32, height: 25 },
  md: { width: 41, height: 31 },
  lg: { width: 58, height: 45 },
}

export function PlacelytLogo({
  variant = 'full',
  size = 'md',
  showTagline = false,
  themeOverride,
  className = '',
}: PlacelytLogoProps) {
  const { theme } = useTheme()
  const activeTheme = themeOverride ?? theme
  const isDark = activeTheme === 'dark'

  const uid = useId().replace(/:/g, '')
  const blueGradId = `pl-blue-${uid}`
  const stepGradId = `pl-step-${uid}`
  const tealGradId = `pl-teal-${uid}`
  const footGradId = `pl-foot-${uid}`
  const maskId = `pl-mask-${uid}`

  const { width, height } = MARK_DIMENSIONS[size]

  return (
    <span
      className={`placelyt-logo placelyt-logo--${size} placelyt-logo--${activeTheme} ${className}`.trim()}
    >
      <svg
        className="placelyt-logo__mark"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 138 106"
        width={width}
        height={height}
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={blueGradId} x1="14" y1="96" x2="110" y2="14" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={isDark ? '#2563EB' : '#1D4ED8'} />
            <stop offset="55%" stopColor={isDark ? '#3B82F6' : '#2563EB'} />
            <stop offset="100%" stopColor={isDark ? '#60A5FA' : '#38BDF8'} />
          </linearGradient>
          <linearGradient id={stepGradId} x1="2" y1="104" x2="46" y2="88" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1D4ED8" />
            <stop offset="100%" stopColor={isDark ? '#3B82F6' : '#2563EB'} />
          </linearGradient>
          <linearGradient id={tealGradId} x1="26" y1="57" x2="117" y2="7" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0EA5E9" />
            <stop offset="45%" stopColor="#14B8A6" />
            <stop offset="100%" stopColor="#2DD4BF" />
          </linearGradient>
          <linearGradient id={footGradId} x1="50" y1="78" x2="69" y2="104" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#93C5FD" />
            <stop offset="100%" stopColor="#60A5FA" />
          </linearGradient>

          {/* Uniform radial cutout so the upper and lower P-bowl stay 100% symmetrical */}
          <mask id={maskId}>
            <rect width="138" height="106" fill="white" />
            <path
              d="M24 49 H75 L104 20"
              stroke="black"
              strokeWidth="22"
              strokeLinecap="butt"
              strokeLinejoin="round"
            />
            <polygon points="86,10 120,4 115,38" fill="black" />
          </mask>
        </defs>

        {/* Complete symmetrical wide geometric "P" bowl (outer R=32, inner R=15, centered at 78,46) */}
        <path
          d="M50 14 H78 A32 32 0 0 1 78 78 H50 Z M67 31 V61 H78 A15 15 0 0 0 78 31 Z"
          fillRule="evenodd"
          fill={`url(#${blueGradId})`}
          mask={`url(#${maskId})`}
        />

        {/* Lower P-stem foot (Navy in Light Mode, Sky Blue in Dark Mode) */}
        <path
          d="M50 78 H69 V86 C69 96 60.5 104 50 104 V78 Z"
          fill={isDark ? `url(#${footGradId})` : '#0B1220'}
        />

        {/* Step 1 (bottom, wide horizontal bar) */}
        <path
          d="M14 88 H46 V104 H2 L7.8 92.4 C9 89.8 11.2 88 14 88 Z"
          fill={`url(#${stepGradId})`}
        />

        {/* Step 2 (middle horizontal bar) */}
        <path
          d="M26 66 H46 V82 H14 L19.8 70.4 C21 67.8 23.2 66 26 66 Z"
          fill={`url(#${blueGradId})`}
        />

        {/* Step 3 + Rising Teal Growth Arrow (passes radially through P center 78,46) */}
        <path
          d="M36 41 H71.7 L95.35 17.35 L89.85 11.85 L117 7 L112.15 34.15 L106.65 28.65 L81.3 54 C79.5 55.8 77 57 74.3 57 H26 L31.8 45.4 C33 42.8 34.2 41 36 41 Z"
          fill={`url(#${tealGradId})`}
        />

        {/* 4-Point Milestone Sparkle */}
        <path
          d="M127 1 L128.9 5.6 L133.5 7.5 L128.9 9.4 L127 14 L125.1 9.4 L120.5 7.5 L125.1 5.6 Z"
          fill={isDark ? '#2DD4BF' : '#14B8A6'}
        />
      </svg>

      {variant === 'full' && (
        <span className="placelyt-logo__text">
          <span className="placelyt-logo__wordmark brand-font">
            <span className="placelyt-logo__place">Place</span>
            <span className="placelyt-logo__lyt">lyt</span>
          </span>
          {showTagline && (
            <span className="placelyt-logo__tagline">
              <span className="placelyt-logo__rule" aria-hidden="true" />
              Tracking Your Next Milestone
              <span className="placelyt-logo__rule" aria-hidden="true" />
            </span>
          )}
        </span>
      )}
    </span>
  )
}
