require "rails_helper"

RSpec.describe RubygemsReleases do
  it "returns each version's first release time, and nothing for an unknown gem" do
    stub_request(:get, "https://rubygems.org/api/v1/versions/rack.json").to_return(
      status: 200,
      body: [
        { number: "3.1.0", created_at: "2026-06-02T00:00:00.000Z" },
        { number: "3.1.0", created_at: "2026-06-01T00:00:00.000Z" }
      ].to_json
    )
    stub_request(:get, "https://rubygems.org/api/v1/versions/private.json").to_return(status: 404)

    expect(described_class.call(name: "rack")).to eq("3.1.0" => Time.utc(2026, 6, 1))
    expect(described_class.call(name: "private")).to eq({})
  end
end
