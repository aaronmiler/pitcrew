import { Link } from "react-router"

import { duration } from "../../lib/format"
import type { Report } from "../../types"
import AutoFixRate from "./AutoFixRate"

const RepoTable = ({ report }: { report: Report }) => (
  <div className="space-y-3">
    <h2 className="label">03 // By repo</h2>
    {report.repos.length === 0 ? (
      <p className="mono text-sm text-muted">0 enabled.</p>
    ) : (
      <div className="overflow-x-auto">
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Repo</th>
                <th>Closed</th>
                <th>Auto-fixed</th>
                <th>Needed a person</th>
                <th>Auto-fix rate</th>
                <th>Detected → merged</th>
                <th>Open now</th>
              </tr>
            </thead>
            <tbody>
              {report.repos.map((repo) => (
                <tr key={repo.id}>
                  <td>
                    <Link to={`/repos/${repo.fullName}`} className="hover:underline">
                      <span className="mono">{repo.fullName}</span>
                    </Link>
                  </td>
                  <td>{repo.closed}</td>
                  <td>{repo.autoFixed}</td>
                  <td>{repo.needsAttention}</td>
                  <td>
                    <AutoFixRate autoFixed={repo.autoFixed} needsAttention={repo.needsAttention} />
                  </td>
                  <td className="font-mono">{duration(repo.detectedToMerged)}</td>
                  <td>{repo.openNow}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    )}
  </div>
)

export default RepoTable
