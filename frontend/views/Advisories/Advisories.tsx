import { useQuery } from "@tanstack/react-query"
import { useState } from "react"

import Badge from "../../components/Badge"
import { timeAgo } from "../../lib/format"
import { apiAdvisories } from "../../lib/routes"
import type { Advisory } from "../../types"

const Advisories = () => {
  const [draft, setDraft] = useState("")
  const [query, setQuery] = useState("")

  const { data: advisories = [], isPending } = useQuery({
    queryKey: ["advisories", query],
    queryFn: () => apiAdvisories.index<Advisory[]>({ query: query ? { q: query } : {} }),
  })

  const handleSearch = (event: React.FormEvent) => {
    event.preventDefault()
    setQuery(draft.trim())
  }

  return (
    <section className="space-y-4">
      <header className="page-head">
        <span className="eyebrow">ruby-advisory-db</span>
        <h1 className="page-heading">Advisories</h1>
        <p className="mono text-sm text-muted">Newest published first. Up to 100.</p>
      </header>
      <div className="flex flex-wrap items-center gap-3">
        <form onSubmit={handleSearch} className="flex gap-2">
          <input
            className="form-input w-64"
            placeholder="Gem, CVE or GHSA"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <button type="submit" className="btn btn--secondary">
            Search
          </button>
        </form>
      </div>

      {isPending ? (
        <p className="mono text-sm text-muted">Loading…</p>
      ) : advisories.length === 0 ? (
        <p className="mono text-sm text-muted">0 match.</p>
      ) : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Advisory</th>
                <th>Gem</th>
                <th>Fixed in</th>
                <th>Published</th>
                <th>Affects</th>
              </tr>
            </thead>
            <tbody>
              {advisories.map((advisory) => (
                <tr key={advisory.id}>
                  <td
                    className={`edge ${advisory.criticality === "critical" || advisory.criticality === "high" ? "flag-red" : "flag-gray"}`}
                  >
                    {advisory.url ? (
                      <a href={advisory.url} target="_blank" rel="noreferrer" className="hover:underline">
                        <span className="mono">{advisory.identifier}</span>
                      </a>
                    ) : (
                      <span className="mono">{advisory.identifier}</span>
                    )}
                    {advisory.criticality && (
                      <span className="ml-1">
                        <Badge
                          tone={advisory.criticality === "critical" || advisory.criticality === "high" ? "red" : "gray"}
                        >
                          {advisory.criticality}
                        </Badge>
                      </span>
                    )}
                    {advisory.title && <div className="text-muted">{advisory.title}</div>}
                  </td>
                  <td>
                    <span className="mono">{advisory.packageName}</span>
                  </td>
                  <td className="text-muted">
                    {advisory.patchedVersions.length > 0 ? (
                      <span className="mono">{advisory.patchedVersions.join(", ")}</span>
                    ) : (
                      "no fix yet"
                    )}
                  </td>
                  <td className="text-muted">{advisory.publishedOn ?? timeAgo(advisory.firstSeenAt)}</td>
                  <td>{advisory.affectedRepositories ? `${advisory.affectedRepositories} repos` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

export default Advisories
