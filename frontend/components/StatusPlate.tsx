import type { Tone } from "./Badge"

// Outlined in the flag color; filled when a person has to act.
const OUTLINE: Record<Tone, string> = {
  gray: "border-flag-gray text-flag-gray",
  green: "border-flag-green text-flag-green",
  red: "border-flag-red text-flag-red",
  amber: "border-flag-yellow text-flag-yellow",
  blue: "border-flag-blue text-flag-blue",
}

const FILLED: Record<Tone, string> = {
  gray: "border-flag-gray bg-flag-gray text-surface",
  green: "border-flag-green bg-flag-green text-surface",
  red: "border-flag-red bg-flag-red text-surface",
  amber: "border-flag-yellow-fill bg-flag-yellow-fill text-chrome",
  blue: "border-flag-blue bg-flag-blue text-surface",
}

interface IRepoState {
  enabled: boolean
  lastError: string | null
  open: number
  inPr: number
  needsAttention: number
}

interface IPlate {
  label: string
  tone: Tone
  filled: boolean
}

// A repo's state, worst first: its last scan or fix failed, a finding needs a person, a
// finding has no PR yet, everything open is in a PR, or nothing is open.
export const repoState = ({ enabled, lastError, open, inPr, needsAttention }: IRepoState): IPlate => {
  if (!enabled) return { label: "Standby", tone: "gray", filled: false }
  if (lastError) return { label: "Fault", tone: "red", filled: true }
  if (needsAttention > 0) return { label: "Attention", tone: "amber", filled: true }
  if (open > 0) return { label: "Exposed", tone: "red", filled: false }
  if (inPr > 0) return { label: "In PR", tone: "blue", filled: false }
  return { label: "Nominal", tone: "green", filled: false }
}

const StatusPlate = ({ label, tone, filled }: IPlate) => (
  <span
    className={`inline-block border-[1.5px] px-2 py-1 font-display text-[13px] leading-none font-semibold tracking-[0.12em] whitespace-nowrap uppercase ${filled ? FILLED[tone] : OUTLINE[tone]}`}
  >
    {label}
  </span>
)

export default StatusPlate
