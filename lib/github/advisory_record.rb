module Github
  # One advisory from GitHub's database, for one package.
  class AdvisoryRecord
    attr_reader :ghsa, :cve, :package_name, :title, :url, :severity, :ranges, :patched_versions,
      :published_at, :reviewed_at, :withdrawn_at

    def initialize(ghsa:, cve:, package_name:, title:, url:, severity:, ranges:, patched_versions:,
      published_at:, reviewed_at:, withdrawn_at:)
      @ghsa = ghsa
      @cve = cve
      @package_name = package_name
      @title = title
      @url = url
      @severity = severity
      @ranges = ranges
      @patched_versions = patched_versions
      @published_at = published_at
      @reviewed_at = reviewed_at
      @withdrawn_at = withdrawn_at
    end
  end
end
