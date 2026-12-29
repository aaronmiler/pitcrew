import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useEffect, useState } from "react"
import { Link, useNavigate, useParams } from "react-router"

import Badge, { CiBadge, missingResolver } from "../../components/Badge"
import { IncidentNote } from "../../components/ServiceStatus"
import StatusPlate, { repoState } from "../../components/StatusPlate"
import { ArrowLeft } from "../../components/Icon"
import { errorMessage, timeAgo } from "../../lib/format"
import { LIVE, useManualRefresh } from "../../lib/refresh"
import { apiRepositories } from "../../lib/routes"
import type { FindingStatus, RepositoryDetail } from "../../types"
import FindingRow from "./FindingRow"
import ScanSummary from "./ScanSummary"

const STATUS_ORDER: FindingStatus[] = ["needs_attention", "open", "in_pr"]

const EVENT_FLAGS: Record<string, string> = {
  detected: "flag-red",
  pr_opened: "flag-blue",
  pr_updated: "flag-blue",
  held: "flag-yellow",
  needs_attention: "flag-yellow",
  merged: "flag-green",
  resolved: "flag-green",
}

const EVENT_LABELS: Record<string, string> = {
  detected: "Detected",
  pr_opened: "PR opened",
  pr_updated: "Added to PR",
  held: "Held for cooldown",
  needs_attention: "Needs attention",
  merged: "PR merged",
  resolved: "Resolved",
}

// Served at /repos/:owner/:name. An old /repos/:id link loads by id, then swaps to that URL.
const Repo = () => {
  const { id, owner, name } = useParams()
  const [notice, setNotice] = useState<string | null>(null)

  const {
    data: repo,
    isPending,
    refetch,
  } = useQuery({
    queryKey: ["repositories", id ?? `${owner}/${name}`],
    queryFn: () =>
      id
        ? apiRepositories.show<RepositoryDetail>({ params: { id } })
        : apiRepositories.byName<RepositoryDetail>({ params: { owner: owner!, name: name! } }),
    ...LIVE,
  })
  const { refresh, refreshing } = useManualRefresh(refetch)

  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const scan = useMutation({
    mutationFn: () => apiRepositories.scan({ params: { id: repo!.id } }),
    onSuccess: () => setNotice("Scan queued. Results will appear here shortly."),
  })
  const setRubyMinor = useMutation({
    mutationFn: (rubyMinor: string) => apiRepositories.update({ params: { id: repo!.id }, data: { rubyMinor } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["repositories"] }),
  })

  useEffect(() => {
    if (id && repo) navigate(`/repos/${repo.fullName}`, { replace: true })
  }, [id, repo, navigate])

  if (isPending) return <p className="mono text-sm text-muted">Loading…</p>
  if (!repo) return <p className="mono text-sm text-muted">Repo not found.</p>

  const findings = [...repo.findings].sort((a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status))
  const count = (status: FindingStatus) => findings.filter((finding) => finding.status === status).length
  const plate = repoState({
    enabled: repo.enabled,
    lastError: repo.lastError,
    open: count("open"),
    inPr: count("in_pr"),
    needsAttention: count("needs_attention"),
    noResolver: missingResolver(repo),
  })

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start gap-3">
        <div>
          <Link to="/" className="mono inline-flex items-center gap-1 text-sm text-muted uppercase hover:underline">
            <ArrowLeft /> Repos
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="page-heading">{repo.fullName.split("/").pop()}</h1>
            <StatusPlate {...plate} />
          </div>
          <a href={repo.url} target="_blank" rel="noreferrer" className="text-sm text-muted hover:underline">
            <span className="mono">{repo.fullName}</span>
          </a>
          <p className="mono text-sm text-muted">
            {repo.enabled ? "Enabled" : "Disabled"} · Ruby {repo.runtimes.ruby ?? "unknown"} · {repo.defaultBranch}
          </p>
          <label className="mt-2 flex items-center gap-2 text-sm text-muted">
            Ruby when there&apos;s no .ruby-version
            <select
              className="form-input"
              value={repo.rubyMinor ?? ""}
              onChange={(e) => setRubyMinor.mutate(e.target.value)}
              disabled={setRubyMinor.isPending}
            >
              <option value="">None (flag fixes)</option>
              {[...new Set([...repo.resolverMinors, ...(repo.rubyMinor ? [repo.rubyMinor] : [])])].map((minor) => (
                <option key={minor} value={minor}>
                  Ruby {minor}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="ml-auto flex gap-2">
          <button type="button" className="btn btn--secondary" onClick={refresh} disabled={refreshing}>
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
          {repo.enabled && (
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => scan.mutate()}
              disabled={scan.isPending}
            >
              Scan now
            </button>
          )}
        </div>
      </div>

      {repo.lastError && (
        <div className="alert alert--negative" role="alert">
          <div>
            <div className="alert-title">
              Last {repo.lastErrorSource} failed {timeAgo(repo.lastErrorAt)}
            </div>
            <div className="font-mono text-xs break-all">{repo.lastError}</div>
            {repo.lastErrorIncident && <IncidentNote incident={repo.lastErrorIncident} />}
          </div>
        </div>
      )}
      {notice && <p className="text-sm text-muted">{notice}</p>}
      {(scan.error ?? setRubyMinor.error) && (
        <p className="text-sm text-flag-red">{errorMessage(scan.error ?? setRubyMinor.error)}</p>
      )}

      <div className="space-y-2">
        <h2 className="label">
          01 // Findings{" "}
          <span className="font-mono font-normal tracking-normal normal-case">
            ({repo.resolvedCount.toLocaleString()} resolved hidden)
          </span>
        </h2>
        {repo.enabled && <ScanSummary scan={repo.lastScan} advisoryDb={repo.advisoryDb} />}
        {findings.length === 0 ? (
          <p className="mono text-sm text-muted">0 outstanding.</p>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Gem</th>
                  <th>Advisory</th>
                  <th>Locked</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {findings.map((finding) => (
                  <FindingRow key={finding.id} finding={finding} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <h2 className="label">02 // Pull requests</h2>
        {repo.pullRequests.length === 0 ? (
          <p className="mono text-sm text-muted">0 PRs.</p>
        ) : (
          <ul className="card space-y-1 text-sm">
            {repo.pullRequests.map((pr) => (
              <li key={pr.id} className="flex items-center gap-2">
                <a href={pr.url} target="_blank" rel="noreferrer" className="mono font-medium hover:underline">
                  #{pr.number}
                </a>
                <Badge tone={pr.state === "open" ? "blue" : pr.state === "merged" ? "green" : "gray"}>{pr.state}</Badge>
                {pr.state === "open" && <CiBadge status={pr.ciStatus} />}
                <span className="mono text-muted">
                  opened {timeAgo(pr.openedAt)}
                  {pr.mergedAt && `, merged ${timeAgo(pr.mergedAt)}`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="space-y-2">
        <h2 className="label">03 // Recent activity</h2>
        {repo.events.length === 0 ? (
          <p className="mono text-sm text-muted">0 events.</p>
        ) : (
          <ul className="border border-hairline bg-surface text-sm">
            {repo.events.map((event) => (
              <li
                key={event.id}
                className={`edge ${EVENT_FLAGS[event.kind] ?? "flag-gray"} flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-hairline px-4 py-2 last:border-b-0`}
              >
                <span className="mono w-28 shrink-0 text-muted">{timeAgo(event.occurredAt)}</span>
                <span className={`badge w-36 shrink-0 justify-center ${EVENT_FLAGS[event.kind] ?? "flag-gray"}`}>
                  {EVENT_LABELS[event.kind] ?? event.kind}
                </span>
                <span>
                  <span className="mono">{event.packageName}</span>{" "}
                  <span className="mono text-muted">{event.advisoryIdentifier}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

export default Repo
