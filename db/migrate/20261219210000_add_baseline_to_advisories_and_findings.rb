class AddBaselineToAdvisoriesAndFindings < ActiveRecord::Migration[8.1]
  # Marks backlog, so reports can leave it out of speed measures:
  #   advisories: imported by an initial sync (a fresh clone), not detected as they landed.
  #   findings:   found on a repo's first scan, so a backlog rather than a detection.
  # Existing rows are backfilled: advisories first seen within an hour of the very first one,
  # and each repo's findings detected in its earliest scan (they share one detected_at).
  def change
    add_column :advisories, :baseline, :boolean, default: false, null: false
    add_column :findings, :baseline, :boolean, default: false, null: false

    reversible do |direction|
      direction.up do
        execute <<~SQL.squish
          UPDATE advisories SET baseline = TRUE
          WHERE first_seen_at < (SELECT MIN(first_seen_at) + INTERVAL '1 hour' FROM advisories)
        SQL
        execute <<~SQL.squish
          UPDATE findings SET baseline = TRUE
          WHERE detected_at = (SELECT MIN(earlier.detected_at) FROM findings earlier WHERE earlier.repository_id = findings.repository_id)
        SQL
      end
    end
  end
end
