import SplitBar from "../../components/SplitBar"
import { pluralize } from "../../lib/format"
import type { Report } from "../../types"

const FirstSource = ({ report }: { report: Report }) => {
  const { count, githubFirst, rubysecFirst, githubOnly } = report.firstSource
  return (
    <div className="space-y-3">
      <h2 className="label">02 // First to report</h2>
      <div className="card space-y-2">
        <span className="label">New advisories</span>
        <div className="stat-value">{count}</div>
        {count === 0 ? (
          <p className="text-sm text-muted">No new advisories in this period.</p>
        ) : (
          <>
            <p className="text-sm">
              GitHub had {githubFirst} first; ruby-advisory-db had {rubysecFirst} first.
              {githubOnly > 0 && ` ${pluralize(githubOnly, "advisory is", "advisories are")} still only on GitHub.`}
            </p>
            <SplitBar
              legend
              left={{ value: githubFirst, label: "GitHub first", className: "bg-chart-ink" }}
              right={{ value: rubysecFirst, label: "ruby-advisory-db first", className: "bg-chart-muted" }}
            />
          </>
        )}
        <p className="text-xs text-muted">
          Pitcrew watches both databases and acts on whichever has an advisory first. `bundle audit` reads
          ruby-advisory-db only.
        </p>
      </div>
    </div>
  )
}

export default FirstSource
