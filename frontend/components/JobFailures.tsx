import { useQuery } from "@tanstack/react-query"

import { timeAgo } from "../lib/format"
import { LIVE } from "../lib/refresh"
import { apiJobFailures } from "../lib/routes"
import type { JobFailure } from "../types"
import { IncidentNote } from "./ServiceStatus"

// Background jobs that failed in the last 24 hours. Hidden when there are none.
const JobFailures = () => {
  const { data: failures = [] } = useQuery({
    queryKey: ["job_failures"],
    queryFn: () => apiJobFailures.index<JobFailure[]>(),
    ...LIVE,
  })

  if (failures.length === 0) return null

  return (
    <div className="alert alert--negative" role="alert">
      <details>
        <summary className="alert-title cursor-pointer">
          {failures.length === 1 ? "1 background job" : `${failures.length} background jobs`} failed in the last 24
          hours
        </summary>
        <ul className="mt-2 space-y-1">
          {failures.map((failure, index) => (
            <li key={index}>
              <span className="mono">{failure.jobClass}</span>{" "}
              <span className="mono">{timeAgo(failure.finishedAt)}</span>
              <div className="font-mono text-xs break-all">{failure.error}</div>
              {failure.incident && <IncidentNote incident={failure.incident} />}
            </li>
          ))}
        </ul>
      </details>
    </div>
  )
}

export default JobFailures
