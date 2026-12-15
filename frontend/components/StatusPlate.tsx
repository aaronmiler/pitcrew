import { FLAG, type Tone } from "./Badge"

interface IRepoState {
  enabled: boolean
  lastError: string | null
  open: number
  inPr: number
  needsAttention: number
  // The Ruby minor with no resolver, or null.
  noResolver: string | null
}

interface IPlate {
  label: string
  tone: Tone
  filled: boolean
  title?: string
}

// A repo's state, worst first: its last scan or fix failed, a finding needs a person, a
// finding has no PR yet, everything open is in a PR, there's no resolver to fix with, or
// nothing is open. A missing resolver under any worse state shows in the tooltip.
export const repoState = ({ enabled, lastError, open, inPr, needsAttention, noResolver }: IRepoState): IPlate => {
  if (!enabled) return { label: "Standby", tone: "gray", filled: false }
  const title = noResolver ? `No Ruby ${noResolver} resolver: fixes will be flagged until you add one.` : undefined
  if (lastError) return { label: "Fault", tone: "red", filled: true, title }
  if (needsAttention > 0) return { label: "Attention", tone: "amber", filled: true, title }
  if (open > 0) return { label: "Exposed", tone: "red", filled: false, title }
  if (inPr > 0) return { label: "In PR", tone: "blue", filled: false, title }
  if (noResolver) return { label: "No resolver", tone: "amber", filled: false, title }
  return { label: "Nominal", tone: "green", filled: false }
}

// Outlined in the flag color; filled when a person has to act.
const StatusPlate = ({ label, tone, filled, title }: IPlate) => (
  <span title={title} className={`badge whitespace-nowrap ${filled ? "badge--solid " : ""}${FLAG[tone]}`}>
    {label}
  </span>
)

export default StatusPlate
