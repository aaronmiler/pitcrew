require "rails_helper"

RSpec.describe GithubAdvisorySyncJob, type: :job do
  include ActiveJob::TestHelper

  let!(:enabled) { create(:repository, enabled: true) }
  let(:records) { [instance_double(Github::AdvisoryRecord)] }
  let(:changed) { false }

  before do
    freeze_time
    create(:repository, enabled: false)
    allow(Github::Advisories).to receive(:call).and_return(records)
    allow(GithubAdvisoryImport).to receive(:call).and_return(changed)
  end

  it "fetches everything on the first run and imports it as baseline" do
    Setting.current.update_columns(github_advisories_synced_at: nil)

    described_class.perform_now

    expect(Github::Advisories).to have_received(:call).with(since: nil)
    expect(GithubAdvisoryImport).to have_received(:call).with(records:, baseline: true)
    expect(Setting.current.github_advisories_synced_at).to eq(Time.current)
  end

  it "re-reads an hour before the last run after that, and not as baseline" do
    Setting.current.update_columns(github_advisories_synced_at: 6.hours.ago)

    described_class.perform_now

    expect(Github::Advisories).to have_received(:call).with(since: 7.hours.ago)
    expect(GithubAdvisoryImport).to have_received(:call).with(records:, baseline: false)
    expect(Setting.current.github_advisories_synced_at).to eq(Time.current)
  end

  it "rescans nothing when the import changed nothing that matches" do
    described_class.perform_now

    expect(Setting.current.github_advisories_changed_at).to be_nil
    expect(ScanRepositoryJob).not_to have_been_enqueued
  end

  it "keeps its place when the fetch fails, so the next run covers the gap" do
    Setting.current.update_columns(github_advisories_synced_at: 6.hours.ago)
    allow(Github::Advisories).to receive(:call).and_raise(Octokit::BadGateway)

    expect { described_class.new.perform }.to raise_error(Octokit::BadGateway)

    expect(Setting.current.github_advisories_synced_at).to eq(6.hours.ago)
  end

  context "when the import changed what matches" do
    let(:changed) { true }

    it "records when, and rescans enabled repos" do
      described_class.perform_now

      expect(Setting.current.github_advisories_changed_at).to eq(Time.current)
      expect(ScanRepositoryJob).to have_been_enqueued.with(enabled.id, force: true).exactly(:once)
    end
  end
end
