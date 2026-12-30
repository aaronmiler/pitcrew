# Indexes what GitHub's advisory database published or updated since the last run, and
# rescans enabled repos if that changed what matches.
class GithubAdvisorySyncJob < ApplicationJob
  OVERLAP = 1.hour # re-read a little, so nothing falls between two runs

  def perform
    setting = Setting.current
    started_at = Time.current
    last_synced_at = setting.github_advisories_synced_at
    records = Github::Advisories.call(since: last_synced_at&.ago(OVERLAP))
    changed = GithubAdvisoryImport.call(records:, baseline: last_synced_at.nil?)

    setting.update_columns(github_advisories_synced_at: started_at)
    return unless changed

    # Before the rescans: a scan audits whenever this differs from the one it last used.
    setting.update_columns(github_advisories_changed_at: started_at)
    Repository.enabled.find_each { |repository| ScanRepositoryJob.perform_later(repository.id, force: true) }
  end
end
