require "rails_helper"

RSpec.describe GithubAdvisoryImport do
  def record(**overrides)
    Github::AdvisoryRecord.new(
      ghsa: "GHSA-aaaa-bbbb-cccc", cve: "CVE-2026-1111", package_name: "rack", title: "Bad thing",
      url: "https://github.com/advisories/GHSA-aaaa-bbbb-cccc", severity: "low", ranges: [">= 3.0.0, < 3.1.5"],
      patched_versions: [">= 3.1.5"], published_at: 2.days.ago, reviewed_at: 2.days.ago, withdrawn_at: nil,
      **overrides
    )
  end

  it "creates a GitHub-only advisory under its GHSA" do
    expect(described_class.call(records: [record], baseline: false)).to be(true)

    expect(Advisory.sole).to have_attributes(
      source_id: "GHSA-aaaa-bbbb-cccc", cve: "CVE-2026-1111", criticality: "low", rubysec_seen_at: nil,
      sources: ["github"], baseline: false
    )
  end

  it "adds to a ruby-advisory-db row without replacing its fields" do
    advisory = create(:advisory, cve: "CVE-2026-1111", title: "Theirs", criticality: "high")

    described_class.call(records: [record], baseline: false)

    expect(Advisory.sole).to eq(advisory)
    expect(advisory.reload).to have_attributes(
      ghsa: "GHSA-aaaa-bbbb-cccc", title: "Theirs", criticality: "high", github_severity: "low",
      sources: ["ruby-advisory-db", "github"]
    )
  end

  it "reports no change when nothing that affects matching moved" do
    described_class.call(records: [record], baseline: true)

    expect(described_class.call(records: [record], baseline: false)).to be(false)
    expect(Advisory.sole).to be_baseline
  end

  it "skips one withdrawn before it was ever seen" do
    described_class.call(records: [record(withdrawn_at: 1.day.ago)], baseline: false)

    expect(Advisory.count).to eq(0)
  end
end
