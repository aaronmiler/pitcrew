import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useMemo, useState } from "react"
import { Link } from "react-router"

import Badge, { CiBadge, EcosystemBadges, FLAG, missingResolver, RubyBadge, rubyMinor } from "../../components/Badge"
import JobFailures from "../../components/JobFailures"
import StatusPlate, { repoState } from "../../components/StatusPlate"
import { errorMessage, pluralize, timeAgo } from "../../lib/format"
import { LIVE, useManualRefresh } from "../../lib/refresh"
import { apiRepositories } from "../../lib/routes"
import type { RepositoryListItem } from "../../types"

type Filter = "enabled" | "all"

// repoState labels, worst first.
const RANK = ["Fault", "Attention", "Exposed", "In PR", "No resolver", "Nominal", "Standby"]

const Repos = () => {
  const [filter, setFilter] = useState<Filter>("enabled")
  const [search, setSearch] = useState("")
  const [notice, setNotice] = useState<string | null>(null)

  const queryClient = useQueryClient()
  const {
    data: repositories = [],
    isPending,
    refetch,
  } = useQuery({
    queryKey: ["repositories"],
    queryFn: () => apiRepositories.index<RepositoryListItem[]>(),
    ...LIVE,
  })
  const { refresh, refreshing } = useManualRefresh(() =>
    Promise.all([refetch(), queryClient.invalidateQueries({ queryKey: ["job_failures"] })])
  )

  // Ranked worst first: the tower's order.
  const visible = useMemo(
    () =>
      repositories
        .filter(
          (repo) => (filter === "all" || repo.enabled) && repo.fullName.toLowerCase().includes(search.toLowerCase())
        )
        .map((repo) => ({
          repo,
          rank: RANK.indexOf(
            repoState({
              ...repo.findingCounts,
              enabled: repo.enabled,
              lastError: repo.lastError,
              noResolver: missingResolver(repo),
            }).label
          ),
        }))
        .sort((a, b) => a.rank - b.rank || a.repo.fullName.localeCompare(b.repo.fullName))
        .map(({ repo }) => repo),
    [repositories, filter, search]
  )
  const enabledCount = repositories.filter((repo) => repo.enabled).length

  const toggle = useMutation({
    mutationFn: (repo: RepositoryListItem) =>
      apiRepositories.update({ params: { id: repo.id }, data: { enabled: !repo.enabled } }),
    onSuccess: (_, repo) => {
      setNotice(
        repo.enabled
          ? `${repo.fullName} disabled.`
          : repo.resolverConfigured === false
            ? `${repo.fullName} enabled; first scan queued. There's no Ruby ${rubyMinor(repo)} resolver yet, so its fixes will be flagged until you add one (Settings → Resolvers).`
            : `${repo.fullName} enabled; first scan queued.`
      )
      queryClient.invalidateQueries({ queryKey: ["repositories"] })
    },
  })
  const scan = useMutation({
    mutationFn: (repo: RepositoryListItem) => apiRepositories.scan({ params: { id: repo.id } }),
    onSuccess: (_, repo) => setNotice(`Scan queued for ${repo.fullName}. Results will appear here shortly.`),
  })
  const sync = useMutation({
    mutationFn: () => apiRepositories.sync(),
    onSuccess: () => setNotice("Syncing repos from GitHub. New repos will appear here shortly."),
  })
  const error = errorMessage(toggle.error ?? scan.error ?? sync.error)

  return (
    <section className="space-y-4">
      <header className="page-head">
        <span className="eyebrow">Timing tower</span>
        <h1 className="page-heading">Repos</h1>
        <p className="mono text-sm text-muted">
          {enabledCount}/{repositories.length} enabled
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <select className="form-input w-auto" value={filter} onChange={(e) => setFilter(e.target.value as Filter)}>
          <option value="enabled">Enabled</option>
          <option value="all">All repos</option>
        </select>
        <input
          className="form-input w-64"
          placeholder="Filter by name"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="ml-auto flex gap-2">
          <button type="button" className="btn btn--secondary" onClick={refresh} disabled={refreshing}>
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
          <button type="button" className="btn btn--secondary" onClick={() => sync.mutate()} disabled={sync.isPending}>
            Sync repos from GitHub
          </button>
        </div>
      </div>

      <JobFailures />
      {notice && <p className="text-sm text-muted">{notice}</p>}
      {error && <p className="text-sm text-flag-red">{error}</p>}

      {isPending ? (
        <p className="mono text-sm text-muted">Loading…</p>
      ) : visible.length === 0 ? (
        <p className="mono text-sm text-muted">
          {filter === "enabled" ? "0 enabled. Switch to All to add." : "0 match."}
        </p>
      ) : (
        <ol className="border border-hairline bg-surface">
          <li className="label flex gap-4 border-b border-hairline px-4 py-2" aria-hidden="true">
            <span className="flex-1">Repo</span>
            <span className="hidden w-24 sm:block">State</span>
            <span className="hidden w-28 md:block">PR</span>
            <span className="w-16 text-right">Gap</span>
            <span className="hidden w-44 lg:block" />
          </li>
          {visible.map((repo) => {
            const plate = repoState({
              ...repo.findingCounts,
              enabled: repo.enabled,
              lastError: repo.lastError,
              noResolver: missingResolver(repo),
            })
            const gap = repo.findingCounts.open + repo.findingCounts.inPr + repo.findingCounts.needsAttention
            return (
              <li
                key={repo.id}
                className={`edge ${FLAG[plate.tone]} flex items-center gap-4 border-b border-hairline px-4 py-3 last:border-b-0 ${
                  repo.ecosystems && repo.supportedEcosystems.length === 0 && !repo.enabled ? "opacity-50" : ""
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <Link to={`/repos/${repo.fullName}`} className="font-medium hover:underline">
                      <span className="mono">{repo.fullName}</span>
                    </Link>
                    <EcosystemBadges repo={repo} />
                    <RubyBadge repo={repo} />
                  </div>
                  <div className="mono flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                    {repo.enabled ? (
                      <>
                        <span>
                          {timeAgo(repo.lastScan.checkedAt ?? repo.lastScannedAt)}
                          {repo.lastScan.gemsChecked !== undefined &&
                            ` · ${pluralize(repo.lastScan.gemsChecked, "gem")}`}
                        </span>
                        {repo.findingCounts.open > 0 && <span>{repo.findingCounts.open} open</span>}
                        {repo.findingCounts.inPr > 0 && <span>{repo.findingCounts.inPr} in PR</span>}
                        {repo.findingCounts.needsAttention > 0 && (
                          <span>{repo.findingCounts.needsAttention} need attention</span>
                        )}
                      </>
                    ) : (
                      <span>—</span>
                    )}
                    {repo.lastError && (
                      <span title={repo.lastError}>
                        <Badge tone="red">
                          {repo.lastErrorSource} failed {timeAgo(repo.lastErrorAt)}
                        </Badge>
                      </span>
                    )}
                  </div>
                </div>
                <span className="hidden w-24 sm:block">
                  <StatusPlate {...plate} />
                </span>
                <span className="mono hidden w-28 items-center gap-1 text-sm md:flex">
                  {repo.openPullRequest && (
                    <>
                      <a href={repo.openPullRequest.url} className="hover:underline" target="_blank" rel="noreferrer">
                        #{repo.openPullRequest.number}
                      </a>
                      <CiBadge status={repo.openPullRequest.ciStatus} />
                    </>
                  )}
                </span>
                <span className="mono w-16 text-right text-lg text-ink">{gap > 0 ? `+${gap}` : "0"}</span>
                <span className="hidden w-44 items-center justify-end gap-3 lg:flex">
                  <input
                    type="checkbox"
                    className="form-checkbox"
                    aria-label={`Enable ${repo.fullName}`}
                    checked={repo.enabled}
                    disabled={toggle.isPending}
                    onChange={() => toggle.mutate(repo)}
                  />
                  {repo.enabled && (
                    <button
                      type="button"
                      className="btn btn--secondary btn--compact"
                      onClick={() => scan.mutate(repo)}
                      disabled={scan.isPending}
                    >
                      Scan now
                    </button>
                  )}
                </span>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}

export default Repos
