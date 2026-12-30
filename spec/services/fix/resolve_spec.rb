require "rails_helper"

RSpec.describe Fix::Resolve do
  around do |example|
    Dir.mktmpdir("resolve") do |dir|
      @dir = Pathname(dir)
      with_env("ADVISORY_DB_PATH" => AdvisoryDbHelpers::FIXTURE_DB.to_s) { example.run }
    end
  end

  let(:repository) { create(:repository) }
  let(:advisory) { create(:advisory, :github_only, package_name: "rack-session", criticality: "low", github_ranges: ["< 2.1.1"]) }
  let!(:finding) { create(:finding, repository:, advisory:, locked_version: "2.0.0") }
  let(:calls) { [] }
  let(:releases) { {} }
  # Which fixture the fake resolver writes for a given cooldown ("5", "0" or nil); nil = no change.
  let(:written) { {} }
  # Leaves only the GitHub-only advisory to work on: the fixture database's are ignored.
  let(:ignore) { %w[CVE-2025-27610 CVE-2025-46336] }

  before do
    @dir.join("Gemfile.lock").write(fixture_lockfile("rack_vulnerable"))
    allow(RubygemsReleases).to receive(:call) { releases }
    allow(Resolver::Client).to receive(:call) do |env:, level:, **|
      calls << { level:, env: }
      content = written[env["BUNDLE_COOLDOWN"]]
      @dir.join("Gemfile.lock").write(content) if content
      Resolver::Result.new(ok: true, stdout: "", stderr: "")
    end
  end

  def resolve
    described_class.call(repository:, dir: @dir, ruby_minor: "3.4", findings: [finding], ignore:, behind: {}, token: "t")
  end

  def newer_bundler(content)
    content.sub("2.6.9", described_class::COOLDOWN_BUNDLER)
  end

  context "when a release old enough clears it" do
    let(:releases) { { "2.1.2" => 30.days.ago } }
    let(:written) { { "5" => newer_bundler(fixture_lockfile("rack_patched")) } }

    it "takes it, under the newer Bundler, and keeps the lockfile's BUNDLED WITH" do
      resolution = resolve

      expect(calls.first[:env]).to include("BUNDLE_COOLDOWN" => "5", "BUNDLE_VERSION" => described_class::COOLDOWN_BUNDLER)
      expect(resolution.lockfile).to eq(fixture_lockfile("rack_patched"))
      expect(resolution.held).to eq([])
    end
  end

  context "when the only fix is too new" do
    let(:releases) { { "2.1.2" => 1.day.ago } }
    let(:written) { { "0" => fixture_lockfile("rack_patched") } }

    it "holds it until the release is old enough, leaving the lockfile alone" do
      resolution = resolve

      expect(resolution.lockfile).to eq(fixture_lockfile("rack_vulnerable"))
      expect(resolution.held.map(&:finding)).to eq([finding])
      expect(resolution.held.first.until_time).to be_within(1.minute).of(4.days.from_now)
    end
  end

  context "when the resolver ignored the cooldown" do
    let(:releases) { { "2.1.2" => 1.day.ago } }
    let(:written) { { "5" => fixture_lockfile("rack_patched"), "0" => fixture_lockfile("rack_patched") } }

    it "throws that round away and holds" do
      resolution = resolve

      expect(resolution.lockfile).to eq(fixture_lockfile("rack_vulnerable"))
      expect(resolution.held.map(&:finding)).to eq([finding])
    end
  end

  context "when the cooldown round changes no versions" do
    let(:written) { { "5" => newer_bundler(fixture_lockfile("rack_vulnerable")).sub("PLATFORMS\n", "PLATFORMS\n  extra\n") } }

    it "leaves the lockfile exactly as it was" do
      expect(resolve.lockfile).to eq(fixture_lockfile("rack_vulnerable"))
    end
  end

  it "holds nothing an upgrade without the cooldown can't fix either" do
    expect(resolve.held).to eq([])
  end

  it "skips the cooldown when it's off" do
    Setting.current.update!(cooldown_days: 0)

    resolve

    expect(calls.map { it[:env].keys }.flatten).not_to include("BUNDLE_COOLDOWN")
  end
end
