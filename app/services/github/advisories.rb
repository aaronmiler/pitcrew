module Github
  # Reviewed rubygems advisories from GitHub's Advisory Database: all of them, or those
  # published or updated since a time. Anonymous, like AdvisoryDates (60 requests/hour); a
  # full listing is a dozen or so pages of 100.
  class Advisories < ApplicationService
    def call(since: nil)
      client = Octokit::Client.new
      query = { ecosystem: "rubygems", per_page: 100 }
      query[:modified] = ">=#{since.utc.iso8601}" if since
      page = client.get("advisories", query) # Octokit has no helper for this endpoint
      records = records_from(page)

      while (following = client.last_response.rels[:next])
        records.concat(records_from(client.get(following.href)))
      end
      records
    end

    private

    # One record per package: an advisory lists a range for each affected release line.
    def records_from(page)
      page.flat_map do |advisory|
        advisory.vulnerabilities.select { it.package.ecosystem == "rubygems" }.group_by { it.package.name }
          .map { |name, vulnerabilities| record(advisory, name, vulnerabilities) }
      end
    end

    def record(advisory, name, vulnerabilities)
      AdvisoryRecord.new(
        ghsa: advisory.ghsa_id, cve: advisory.cve_id, package_name: name,
        title: advisory.summary, url: advisory.html_url,
        severity: advisory.severity == "unknown" ? nil : advisory.severity,
        ranges: vulnerabilities.filter_map { it.vulnerable_version_range.presence },
        patched_versions: vulnerabilities.filter_map { it.first_patched_version.presence }.map { ">= #{it}" },
        published_at: advisory.published_at, reviewed_at: advisory.github_reviewed_at,
        withdrawn_at: advisory.withdrawn_at
      )
    end
  end
end
