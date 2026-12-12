interface ISide {
  value: number
  label: string
  // Background class for this side's segment.
  className: string
}

interface ISplitBar {
  left: ISide
  right: ISide
  // Show each side's label and count under the bar.
  legend?: boolean
}

// Two counts as one bar split by their share. Nothing when both are zero.
const SplitBar = ({ left, right, legend = false }: ISplitBar) => {
  const total = left.value + right.value
  if (total === 0) return null

  return (
    <div className="space-y-1" title={`${left.label}: ${left.value} · ${right.label}: ${right.value}`}>
      <div className="flex h-2 gap-px bg-surface-soft">
        {left.value > 0 && <div className={left.className} style={{ flexGrow: left.value }} />}
        {right.value > 0 && <div className={right.className} style={{ flexGrow: right.value }} />}
      </div>
      {legend && (
        <div className="flex justify-between text-xs text-muted">
          <span>
            {left.label} <span className="font-mono text-ink">{left.value}</span>
          </span>
          <span>
            {right.label} <span className="font-mono text-ink">{right.value}</span>
          </span>
        </div>
      )}
    </div>
  )
}

export default SplitBar
