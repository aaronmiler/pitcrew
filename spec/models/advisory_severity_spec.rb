require "rails_helper"

RSpec.describe Advisory, "#holdable?" do
  it "holds only low and medium advisories that only GitHub has" do
    expect(build(:advisory, :github_only, criticality: "low")).to be_holdable
    expect(build(:advisory, :github_only, criticality: "low", github_severity: "critical")).not_to be_holdable
    expect(build(:advisory, :github_only, criticality: nil)).not_to be_holdable
    expect(build(:advisory, criticality: "low")).not_to be_holdable
  end
end
