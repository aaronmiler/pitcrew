import { duration } from "../../lib/format"
import type { Report } from "../../types"
import SectorStrip from "./SectorStrip"

const Exposure = ({ report }: { report: Report }) => {
  const { exposure } = report
  const stages = [
    ["Published → detected", exposure.publishedToDetected, "Advisories published after the repo was added"],
    ["Detected → PR opened", exposure.detectedToPr, null],
    ["· high and critical", exposure.detectedToPrUrgent, "Includes unrated"],
    ["· low and medium", exposure.detectedToPrRoutine, "Can be held for a cooldown"],
    ["PR opened → merged", exposure.prToMerged, null],
    ["Detected → merged", exposure.detectedToMerged, null],
    ["Published → merged", exposure.publishedToMerged, "The full exposure window"],
  ] as const

  return (
    <div className="space-y-3 lg:col-span-2">
      <h2 className="label">01 // Exposure window</h2>
      <SectorStrip report={report} />
      <div className="overflow-x-auto">
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Stage</th>
                <th>Median</th>
                <th>Fixes measured</th>
              </tr>
            </thead>
            <tbody>
              {stages.map(([label, stage, note]) => (
                <tr key={label}>
                  <td>
                    {label}
                    {note && <div className="text-xs text-muted">{note}</div>}
                  </td>
                  <td className="font-mono">{duration(stage.median)}</td>
                  <td className="text-muted">{stage.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="text-xs text-muted">Over findings merged in a Pitcrew PR during the period.</p>
    </div>
  )
}

export default Exposure
