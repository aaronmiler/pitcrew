class ScanRepositoryJob < ApplicationJob
  include GoodJob::ActiveJobExtensions::Concurrency

  # One scan per repo at a time; a duplicate just waits its turn.
  good_job_control_concurrency_with(perform_limit: 1, key: -> { "scan-repository-#{arguments.first}" })

  def perform(repository_id, force: false)
    repository = Repository.enabled.find_by(id: repository_id)
    return unless repository

    # Before the first sync (a fresh deploy) there's nothing to scan against. Skip: the
    # sync's first clone rescans every enabled repo.
    return unless AdvisoryDb.cloned?

    result = scan(repository, force:)
    repository.clear_error!("scan")
    Rails.logger.info("[ScanRepositoryJob] #{repository.full_name}: #{result}")
    enqueue_fix(repository, result)
  end

  private

  def scan(repository, force:)
    RepositoryScan.call(repository:, force:)
  rescue StandardError => e
    repository.record_error!("scan", e)
    raise
  end

  # Forced when the default branch's lockfile changed under an open PR: merge the default
  # branch in so the PR stays current.
  def enqueue_fix(repository, result)
    # An expired cooldown is a reason to fix even when nothing else changed.
    if result.key?(:skipped)
      FixRepositoryJob.perform_later(repository.id) if repository.findings.hold_expired.exists?
      return
    end

    pr_open = repository.open_fix_pull_request.present?
    changed = result[:lockfile_changed]
    return unless fix_needed?(repository, pr_open:, changed:, resolved: result[:resolved])

    FixRepositoryJob.perform_later(repository.id, force: pr_open && changed)
  end

  # Open findings that aren't held, or a changed lockfile that leaves a kept-current gem
  # behind (new releases are GemReleasesJob's trigger). With an open PR, also when the
  # default branch's lockfile changed or something resolved (the PR may have nothing left
  # and should close).
  def fix_needed?(repository, pr_open:, changed:, resolved:)
    return true if repository.findings.actionable.exists?
    return true if changed && repository.behind_gems.any?

    pr_open && (changed || resolved.to_i.positive?)
  end
end
