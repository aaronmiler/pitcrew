import type { CiStatus, FindingStatus, Repository } from "../types"

export type Tone = "gray" | "green" | "red" | "amber" | "blue"

// Racing flags (see racing.css). The plate takes its color from the flag class.
export const FLAG: Record<Tone, string> = {
  gray: "flag-gray",
  green: "flag-green",
  red: "flag-red",
  amber: "flag-yellow",
  blue: "flag-blue",
}

export const FINDING_TONE: Record<FindingStatus, Tone> = {
  open: "red",
  in_pr: "blue",
  needs_attention: "amber",
  resolved: "green",
}

const FINDING: Record<FindingStatus, [string, Tone]> = {
  open: ["open", "red"],
  in_pr: ["in PR", "blue"],
  needs_attention: ["needs attention", "amber"],
  resolved: ["resolved", "green"],
}

const CI: Record<Exclude<CiStatus, null>, [string, Tone]> = {
  pending: ["CI pending", "gray"],
  passing: ["CI passing", "green"],
  failing: ["CI failing", "red"],
}

interface IBadge {
  tone?: Tone
  children: React.ReactNode
}

const Badge = ({ tone = "gray", children }: IBadge) => (
  <span className={`badge whitespace-nowrap ${FLAG[tone]}`}>{children}</span>
)

export const FindingStatusBadge = ({ status }: { status: FindingStatus }) => {
  const [label, tone] = FINDING[status]
  return <Badge tone={tone}>{label}</Badge>
}

export const CiBadge = ({ status }: { status: CiStatus }) => {
  if (!status) return null
  const [label, tone] = CI[status]
  return <Badge tone={tone}>{label}</Badge>
}

const ECOSYSTEMS: Record<string, string> = { bundler: "Bundler", npm: "npm", yarn: "Yarn", pnpm: "pnpm" }

// A repo's ecosystems: a tag, not a status, so always neutral. Nothing until a sync has checked.
export const EcosystemBadges = ({ repo }: { repo: Pick<Repository, "ecosystems" | "supportedEcosystems"> }) => {
  if (!repo.ecosystems) return null
  if (repo.ecosystems.length === 0) return <Badge>no lockfile</Badge>
  return (
    <>
      {repo.ecosystems.map((ecosystem) => (
        <Badge key={ecosystem}>{ECOSYSTEMS[ecosystem] ?? ecosystem}</Badge>
      ))}
    </>
  )
}

type RubyRepo = Pick<Repository, "runtimes" | "resolverConfigured" | "rubyMinor">

// The minor that picks the repo's resolver: its .ruby-version's, else the one set in the UI.
export const rubyMinor = (repo: Pick<Repository, "runtimes" | "rubyMinor">) =>
  repo.runtimes.ruby
    ?.replace(/^ruby-/, "")
    .split(".")
    .slice(0, 2)
    .join(".") ?? repo.rubyMinor

// The Ruby minor a repo needs a resolver for, when none is configured; else null.
export const missingResolver = (repo: RubyRepo) =>
  repo.resolverConfigured === false ? (rubyMinor(repo) ?? "unknown") : null

// The repo's Ruby (or the minor set for it, when it declares none); a tag, always neutral. With no resolver
// for its minor the tooltip says fixes get flagged (the repo's state plate carries the signal).
export const RubyBadge = ({ repo }: { repo: RubyRepo }) => {
  const label = repo.runtimes.ruby ?? (repo.rubyMinor && `${repo.rubyMinor} (set)`)
  if (!label) return null
  if (repo.resolverConfigured === false) {
    return (
      <span title={`No Ruby ${rubyMinor(repo)} resolver: fixes will be flagged until you add one.`}>
        <Badge>Ruby {label}</Badge>
      </span>
    )
  }
  return <Badge>Ruby {label}</Badge>
}

export default Badge
