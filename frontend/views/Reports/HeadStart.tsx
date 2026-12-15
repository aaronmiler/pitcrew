import SplitBar from "../../components/SplitBar"
import { duration, pluralize } from "../../lib/format"
import type { Report } from "../../types"

const HeadStart = ({ report }: { report: Report }) => {
  const { headStart } = report
  return (
    <div className="space-y-3">
      <h2 className="label">02 // Head start on GitHub</h2>
      <div className="card space-y-2">
        <span className="label">Median lead</span>
        <div className="stat-value">{duration(headStart.median)}</div>
        {headStart.count === 0 ? (
          <p className="text-sm text-muted">No new advisories with GitHub review dates in this period.</p>
        ) : (
          <>
            <p className="text-sm">
              Of {pluralize(headStart.count, "new advisory", "new advisories")}, ruby-advisory-db had {headStart.ahead}{" "}
              first; GitHub had {headStart.behind} first.
            </p>
            <SplitBar
              legend
              left={{ value: headStart.ahead, label: "ruby-advisory-db first", className: "bg-chart-ink" }}
              right={{ value: headStart.behind, label: "GitHub first", className: "bg-chart-muted" }}
            />
          </>
        )}
        <p className="text-xs text-muted">
          Dependabot alerts once GitHub reviews an advisory; Pitcrew acts once ruby-advisory-db has it. Negative means
          GitHub was first.
        </p>
      </div>
    </div>
  )
}

export default HeadStart
