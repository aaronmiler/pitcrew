require "rails_helper"

RSpec.describe Lockfile::GithubAudit do
  let(:content) { fixture_lockfile("rack_vulnerable") } # rack 3.1.0

  it "matches GitHub-only advisories by version range" do
    advisory = create(:advisory, :github_only)
    create(:advisory, :github_only, github_ranges: ["< 3.0.0"])
    create(:advisory, github_ranges: ["< 3.1.24"]) # ruby-advisory-db has it: bundler-audit's job

    matches = described_class.call(content:)

    expect(matches.map { [it.gem.name, it.advisory.id] }).to eq([["rack", advisory.source_id]])
  end

  it "honors the ignore list and skips withdrawn advisories" do
    ignored = create(:advisory, :github_only)
    create(:advisory, :github_only, withdrawn_at: Time.current)

    expect(described_class.call(content:, ignore: [ignored.cve])).to eq([])
  end
end
