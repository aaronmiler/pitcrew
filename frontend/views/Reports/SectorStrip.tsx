import { duration } from "../../lib/format"
import type { Report } from "../../types"

// The exposure window as a lap: three sectors sized by their medians, then the lap time.
// An unmeasured sector has an empty bar. Gray is waiting on ruby-advisory-db, trim is
// Pitcrew's work, blue is the PR in review.
const SectorStrip = ({ report }: { report: Report }) => {
  const { exposure } = report
  const sectors = [
    { name: "S1", label: "Published → detected", median: exposure.publishedToDetected.median, color: "bg-flag-gray" },
    { name: "S2", label: "Detected → PR opened", median: exposure.detectedToPr.median, color: "bg-livery-trim" },
    { name: "S3", label: "PR opened → merged", median: exposure.prToMerged.median, color: "bg-flag-blue" },
  ]
  const measured = sectors.reduce((sum, sector) => sum + Math.max(sector.median ?? 0, 0), 0)

  return (
    <div className="card space-y-3">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <div className="flex min-w-0 flex-1 gap-1">
          {sectors.map((sector) => (
            <div
              key={sector.name}
              className="min-w-28 basis-0"
              style={{ flexGrow: measured > 0 ? Math.max(sector.median ?? 0, 0) : 1 }}
            >
              <div className={`h-1.5 ${sector.median === null ? "bg-hairline" : sector.color}`} />
              <div className="mt-2 font-mono text-lg text-ink">{duration(sector.median)}</div>
              <div className="label">
                {sector.name} · {sector.label}
              </div>
            </div>
          ))}
        </div>
        <div className="border-l border-hairline pl-6">
          <div className="font-display text-[32px] leading-none font-semibold text-ink">
            {duration(exposure.publishedToMerged.median)}
          </div>
          <div className="label mt-1">Lap · published → merged</div>
        </div>
      </div>
      <p className="text-xs text-muted">
        Medians, each over its own set of fixes, so the sectors needn&apos;t add up to the lap.
      </p>
    </div>
  )
}

export default SectorStrip
