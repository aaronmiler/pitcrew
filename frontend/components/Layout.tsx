import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { NavLink, Outlet, useLocation } from "react-router"

import { shortAgo } from "../lib/format"
import { LIVE } from "../lib/refresh"
import { apiRepositories, apiSessions } from "../lib/routes"
import type { RepositoryListItem, User } from "../types"
import { Monitor, Moon, Sun } from "./Icon"
import ServiceStatus from "./ServiceStatus"

// `also`: a path prefix that marks the link current too (a repo's page lives under /repos/).
const LINKS = [
  { to: "/", label: "Repos", end: true, also: "/repos/" },
  { to: "/advisories", label: "Advisories", end: false },
  { to: "/reports", label: "Reports", end: false },
  { to: "/access", label: "Access", end: false },
  { to: "/settings", label: "Settings", end: false },
]

const csrfToken = () => document.querySelector<HTMLMetaElement>("meta[name=csrf-token]")?.content ?? ""

type Theme = "auto" | "dark" | "light"
const THEMES: Record<Theme, { next: Theme; label: string; icon: React.ReactNode }> = {
  auto: { next: "dark", label: "System", icon: <Monitor /> },
  dark: { next: "light", label: "Dark", icon: <Moon /> },
  light: { next: "auto", label: "Light", icon: <Sun /> },
}

const storedTheme = (): Theme => {
  const stored = localStorage.getItem("cascadia-theme")
  return stored === "dark" || stored === "light" ? stored : "auto"
}

// Findings still outstanding, and how long since the newest scan, across enabled repos.
const readouts = (repos: RepositoryListItem[]) => {
  const enabled = repos.filter((repo) => repo.enabled)
  const counts = enabled.reduce(
    (sum, { findingCounts: c }) => ({
      open: sum.open + c.open + c.needsAttention,
      inPr: sum.inPr + c.inPr,
    }),
    { open: 0, inPr: 0 }
  )
  const latest = enabled
    .map((repo) => repo.lastScan.checkedAt ?? repo.lastScannedAt)
    .filter((at): at is string => !!at)
    .sort()
    .pop()
  const exposure =
    counts.open > 0
      ? { flag: "flag-red", text: `${counts.open} exposed` }
      : counts.inPr > 0
        ? { flag: "flag-blue", text: `${counts.inPr} in PR` }
        : { flag: "flag-green", text: "Clear" }
  return { exposure, synced: latest ? `Synced ${shortAgo(latest)}` : "No scan yet" }
}

const Layout = () => {
  const { data: user } = useQuery({ queryKey: ["session"], queryFn: () => apiSessions.show<User>() })
  const { data: repos } = useQuery({
    queryKey: ["repositories"],
    queryFn: () => apiRepositories.index<RepositoryListItem[]>(),
    ...LIVE,
  })
  const { pathname } = useLocation()
  const [theme, setTheme] = useState<Theme>(storedTheme)

  const cycleTheme = () => {
    const next = THEMES[theme].next
    localStorage.setItem("cascadia-theme", next)
    document.documentElement.setAttribute("data-theme", next)
    setTheme(next)
  }
  const status = repos && readouts(repos)

  return (
    <div className="min-h-screen">
      <nav className="nav-bar" aria-label="Main">
        <NavLink className="app-name" to="/">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            width="24"
            height="24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="miter"
            strokeLinecap="square"
            aria-hidden="true"
            className="app-glyph"
          >
            <path d="M2.5 11V3h19v8" />
            <path d="M8.5 21V9h7v6h-7" />
          </svg>
          Pitcrew
        </NavLink>
        <ul className="nav-links">
          {LINKS.map(({ to, label, end, also }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) => (isActive || (also && pathname.startsWith(also)) ? "active" : undefined)}
              >
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
        {status && (
          <div className="readouts">
            <span className={`readout ${status.exposure.flag}`}>{status.exposure.text}</span>
            <span className="readout">{status.synced}</span>
          </div>
        )}
        <div className="nav-actions">
          {user && <span className="mono text-xs text-muted">@{user.githubLogin}</span>}
          <button
            type="button"
            className="btn btn--ghost btn--icon"
            aria-label={`Theme: ${THEMES[theme].label}. Switch.`}
            title={`Theme: ${THEMES[theme].label}`}
            onClick={cycleTheme}
          >
            {THEMES[theme].icon}
          </button>
          {user && (
            <form method="post" action="/sign_out">
              <input type="hidden" name="_method" value="delete" />
              <input type="hidden" name="authenticity_token" value={csrfToken()} />
              <button type="submit" className="btn btn--secondary btn--compact">
                Sign out
              </button>
            </form>
          )}
        </div>
      </nav>
      <ServiceStatus />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}

export default Layout
