require "rails_helper"

RSpec.describe Lockfile::PlatformAdditions do
  let(:before) do
    <<~LOCK
      GEM
        remote: https://rubygems.org/
        specs:
          bigdecimal (4.1.3)
          nokogiri (1.19.7-arm64-darwin)
            racc (~> 1.4)
          racc (1.8.1)

      PLATFORMS
        arm64-darwin

      DEPENDENCIES
        nokogiri

      BUNDLED WITH
         2.6.9
    LOCK
  end

  it "drops platform variants a resolve added, and what only they needed" do
    after = before.sub("bigdecimal (4.1.3)", "bigdecimal (4.1.4)\n    mini_portile2 (2.8.9)")
      .sub("    nokogiri (1.19.7-arm64-darwin)", "    nokogiri (1.19.7)\n      mini_portile2 (~> 2.8.2)\n      racc (~> 1.4)\n    nokogiri (1.19.7-arm64-darwin)")

    expect(described_class.new(before:, after:).remove).to eq(before.sub("4.1.3", "4.1.4"))
  end

  it "keeps a genuinely new dependency" do
    after = before.sub("    bigdecimal (4.1.3)\n", "    bigdecimal (4.1.4)\n      brandnew\n    brandnew (1.0.0)\n")

    expect(described_class.new(before:, after:).remove).to eq(after)
  end

  it "keeps a generic gem that replaces the platform one" do
    after = before.sub("nokogiri (1.19.7-arm64-darwin)", "nokogiri (1.19.8)")

    expect(described_class.new(before:, after:).remove).to eq(after)
  end
end
