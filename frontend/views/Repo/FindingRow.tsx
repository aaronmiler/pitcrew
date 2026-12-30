import { FindingStatusBadge, FLAG, FINDING_TONE } from "../../components/Badge"
import { timeAgo } from "../../lib/format"
import type { Finding } from "../../types"

interface IFindingRow {
  finding: Finding
}

const FindingRow = ({ finding }: IFindingRow) => (
  <tr>
    <td className={`edge ${FLAG[FINDING_TONE[finding.status]]} whitespace-nowrap`}>
      <span className="mono">{finding.advisory.packageName}</span>
    </td>
    <td>
      {finding.advisory.url ? (
        <a href={finding.advisory.url} target="_blank" rel="noreferrer" className="hover:underline">
          <span className="mono">{finding.advisory.identifier}</span>
        </a>
      ) : (
        <span className="mono">{finding.advisory.identifier}</span>
      )}
      {finding.advisory.title && <div className="text-muted">{finding.advisory.title}</div>}
    </td>
    <td>
      <span className="mono">{finding.lockedVersion}</span>
    </td>
    <td className="space-y-1">
      <div className="space-x-1">
        <FindingStatusBadge status={finding.status} />
        {finding.pullRequestNumber && <span className="text-muted">#{finding.pullRequestNumber}</span>}
      </div>
      {finding.reason && <div className="text-muted">{finding.reason}</div>}
      {finding.status === "open" && finding.heldUntil && new Date(finding.heldUntil) > new Date() && (
        <div className="text-muted">Held for cooldown. PR on {new Date(finding.heldUntil).toLocaleDateString()}.</div>
      )}
      <div className="text-xs text-muted">detected {timeAgo(finding.detectedAt)}</div>
    </td>
  </tr>
)

export default FindingRow
