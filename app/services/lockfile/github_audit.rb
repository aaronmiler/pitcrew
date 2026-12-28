module Lockfile
  # Advisories only GitHub has so far, which bundler-audit can't know about. Once
  # ruby-advisory-db lists one, bundler-audit matches it instead.
  class GithubAudit < ApplicationService
    def call(content:, ignore: [])
      specs = Bundler::LockfileParser.new(content).specs
      advisories = Advisory.github_only.where(package_name: specs.map(&:name))
        .reject { ignore.intersect?([it.source_id, it.cve, it.ghsa].compact) }
        .group_by(&:package_name)

      specs.flat_map do |spec|
        advisories.fetch(spec.name, []).select { vulnerable?(it, spec.version) }.map do |advisory|
          Match.new(gem: spec, advisory: MatchedAdvisory.new(id: advisory.source_id, patched_versions: advisory.patched_versions))
        end
      end
    end

    private

    def vulnerable?(advisory, version)
      advisory.github_ranges.any? { Gem::Requirement.new(it.split(",").map(&:strip)).satisfied_by?(version) }
    rescue Gem::Requirement::BadRequirementError => e
      Rails.logger.warn("[Lockfile::GithubAudit] #{advisory.source_id}: #{e.message}")
      false
    end
  end
end
