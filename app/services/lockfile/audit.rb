require "bundler/audit/scanner" # not loaded by requiring the gem

module Lockfile
  # What a lockfile's content is vulnerable to: bundler-audit against the local
  # ruby-advisory-db, plus the advisories only GitHub has so far (Lockfile::GithubAudit).
  # Returns results with `gem` and `advisory` (one per gem spec + advisory; platform
  # variants of one gem repeat).
  class Audit < ApplicationService
    CONFIG_PATHS = %w[config/bundler-audit.yml .bundler-audit.yml].freeze

    def self.ignore_list(yaml)
      Array(YAML.safe_load(yaml.to_s)&.dig("ignore"))
    end

    def call(content:, ignore: [])
      Dir.mktmpdir("pitcrew-audit") do |dir|
        File.write(File.join(dir, "Gemfile.lock"), content)
        Bundler::Audit::Scanner.new(dir, "Gemfile.lock", AdvisoryDb.database).scan_specs(ignore:).to_a
      end + GithubAudit.call(content:, ignore:)
    end
  end
end
