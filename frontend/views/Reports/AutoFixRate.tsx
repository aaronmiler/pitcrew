import SplitBar from "../../components/SplitBar"
import { percent } from "../../lib/format"

interface IAutoFixRate {
  autoFixed: number
  needsAttention: number
}

// The auto-fix rate with its two inputs as a bar: merged by Pitcrew (green) vs flagged for
// a person (yellow). Closed counts every resolution, so these needn't add up to it.
const AutoFixRate = ({ autoFixed, needsAttention }: IAutoFixRate) => {
  const outcomes = autoFixed + needsAttention
  return (
    <div className="flex items-center gap-3">
      <span className="w-10 font-mono">{percent(outcomes === 0 ? null : autoFixed / outcomes)}</span>
      <div className="w-24">
        <SplitBar
          left={{ value: autoFixed, label: "Auto-fixed", className: "bg-flag-green-line" }}
          right={{ value: needsAttention, label: "Needed a person", className: "bg-flag-yellow-line" }}
        />
      </div>
    </div>
  )
}

export default AutoFixRate
