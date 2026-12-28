# Merges GitHub's advisories into `advisories`, one row per package + vulnerability. Where
# ruby-advisory-db has the advisory too, its fields stand (they're what `bundle audit`
# uses); GitHub only adds its own dates, severity and ranges.
# Returns whether anything that affects matching changed, so repos need rescanning.
#   baseline: the first sync, so what's new here is backlog.
class GithubAdvisoryImport < ApplicationService
  MATCHING_ATTRIBUTES = %w[github_ranges withdrawn_at].freeze

  def call(records:, baseline:)
    @baseline = baseline
    records.map { import(it) }.any?
  end

  private

  def import(record)
    advisory = find(record) || Advisory.new(ecosystem: "rubygems", package_name: record.package_name, source_id: record.ghsa)
    created = advisory.new_record?
    return false if created && record.withdrawn_at

    assign(advisory, record)
    advisory.baseline = @baseline if created
    advisory.save!
    created || advisory.saved_changes.keys.intersect?(MATCHING_ATTRIBUTES)
  rescue ActiveRecord::RecordInvalid, ActiveRecord::RecordNotUnique => e
    Rails.logger.warn("[GithubAdvisoryImport] skipped #{record.ghsa} #{record.package_name}: #{e.message}")
    false
  end

  # By GHSA, else by CVE when that row doesn't already belong to another GHSA.
  def find(record)
    scope = Advisory.where(ecosystem: "rubygems", package_name: record.package_name)
    scope.find_by(ghsa: record.ghsa) || (record.cve && scope.find_by(cve: record.cve, ghsa: nil))
  end

  def assign(advisory, record)
    advisory.assign_attributes(
      ghsa: record.ghsa, github_ranges: record.ranges, github_severity: record.severity,
      ghsa_published_at: record.published_at, ghsa_reviewed_at: record.reviewed_at, withdrawn_at: record.withdrawn_at
    )
    advisory.github_seen_at ||= Time.current
    advisory.first_seen_at ||= Time.current
    return if advisory.rubysec_seen_at

    advisory.assign_attributes(
      cve: record.cve, title: record.title, url: record.url, criticality: record.severity,
      patched_versions: record.patched_versions, published_on: record.published_at&.to_date
    )
  end
end
