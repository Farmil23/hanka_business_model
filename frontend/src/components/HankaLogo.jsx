export default function HankaLogo({ size = 28, color = 'currentColor', style = {}, className = '' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      className={className}
      style={{ display: 'inline-block', flexShrink: 0, ...style }}
      aria-label="Hanka Logo"
    >
      {/* Outer broken circle arcs */}
      <path d="M 33 12.5 A 41 41 0 0 1 67 12.5" stroke={color} strokeWidth="5.5" strokeLinecap="butt" />
      <path d="M 80.5 22.5 A 41 41 0 0 1 80.5 77.5" stroke={color} strokeWidth="5.5" strokeLinecap="butt" />
      <path d="M 67 87.5 A 41 41 0 0 1 33 87.5" stroke={color} strokeWidth="5.5" strokeLinecap="butt" />
      <path d="M 19.5 77.5 A 41 41 0 0 1 19.5 22.5" stroke={color} strokeWidth="5.5" strokeLinecap="butt" />

      {/* Upper-left pillar + inward stub */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M 27 18 L 41 26 L 41 41.5 L 48.5 41.5 C 46.5 44.5 45.5 46.5 44 47.5 L 27 47.5 Z M 32 26.5 L 32 42.5 L 36 42.5 L 36 28.8 Z"
        fill={color}
      />

      {/* Lower-right pillar + inward stub */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M 73 82 L 59 74 L 59 58.5 L 51.5 58.5 C 53.5 55.5 54.5 53.5 56 52.5 L 73 52.5 Z M 68 73.5 L 68 57.5 L 64 57.5 L 64 71.2 Z"
        fill={color}
      />

      {/* Upper-right pillar + interlocking S-bridge to lower-left */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M 73 18 L 59 26 L 59 41.5 C 51 41.5 48 52.5 41 52.5 L 27 52.5 L 27 82 L 41 74 L 41 58.5 C 49 58.5 52 47.5 59 47.5 L 73 47.5 Z M 68 26.5 L 68 42.5 L 64 42.5 L 64 28.8 Z M 32 73.5 L 32 57.5 L 36 57.5 L 36 71.2 Z"
        fill={color}
      />
    </svg>
  )
}
