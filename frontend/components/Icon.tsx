// Lucide shapes at 1em, in currentColor (the DS fonts have no arrows or triangles).
const svg = {
  width: "1em",
  height: "1em",
  viewBox: "0 0 24 24",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
  className: "inline-block align-[-0.125em]",
} as const

export const ArrowLeft = () => (
  <svg {...svg} fill="none">
    <path d="m12 19-7-7 7-7M19 12H5" />
  </svg>
)

// A filled triangle for change; `down` flips it.
export const Triangle = ({ down = false }: { down?: boolean }) => (
  <svg {...svg} fill="currentColor" style={down ? { transform: "rotate(180deg)" } : undefined}>
    <path d="M13.73 4a2 2 0 0 0-3.46 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
  </svg>
)

export const Sun = () => (
  <svg {...svg} fill="none">
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2m-7.07-2.93 1.41-1.41m11.32-11.32 1.41-1.41M2 12h2m16 0h2M6.34 6.34 4.93 4.93m14.14 14.14-1.41-1.41" />
  </svg>
)

export const Moon = () => (
  <svg {...svg} fill="none">
    <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
  </svg>
)

export const Monitor = () => (
  <svg {...svg} fill="none">
    <rect width="20" height="14" x="2" y="3" rx="2" />
    <path d="M8 21h8M12 17v4" />
  </svg>
)
