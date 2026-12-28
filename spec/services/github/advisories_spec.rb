require "rails_helper"

RSpec.describe Github::Advisories do
  include GithubAppHelpers

  def advisory(ghsa, vulnerabilities)
    {
      ghsa_id: ghsa, cve_id: nil, summary: "Bad thing", html_url: "https://github.com/advisories/#{ghsa}",
      severity: "unknown", published_at: "2026-12-01T00:00:00Z", github_reviewed_at: "2026-12-01T00:00:00Z",
      withdrawn_at: nil, vulnerabilities:
    }
  end

  def vulnerability(name, range, patched)
    { package: { ecosystem: "rubygems", name: }, vulnerable_version_range: range, first_patched_version: patched }
  end

  it "follows the pages and returns one record per package" do
    next_url = "#{GithubAppHelpers::GITHUB_API}/advisories?after=abc"
    first = json_response([advisory("GHSA-aaaa-bbbb-cccc", [
      vulnerability("rails", "< 7.0.1", "7.0.1"), vulnerability("rails", ">= 7.1.0, < 7.1.2", "7.1.2")
    ])])
    first[:headers]["Link"] = "<#{next_url}>; rel=\"next\""
    stub_request(:get, "#{GithubAppHelpers::GITHUB_API}/advisories")
      .with(query: { ecosystem: "rubygems", per_page: "100", modified: ">=2026-12-01T00:00:00Z" })
      .to_return(first)
    stub_request(:get, next_url)
      .to_return(json_response([advisory("GHSA-dddd-eeee-ffff", [vulnerability("rack", "< 3.1.5", nil)])]))

    records = described_class.call(since: Time.utc(2026, 12, 1))

    expect(records.map(&:package_name)).to eq(["rails", "rack"])
    expect(records.first).to have_attributes(
      ranges: ["< 7.0.1", ">= 7.1.0, < 7.1.2"], patched_versions: [">= 7.0.1", ">= 7.1.2"], severity: nil
    )
    expect(records.last.patched_versions).to eq([])
  end
end
