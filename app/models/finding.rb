class Finding < ApplicationRecord
  belongs_to :repository
  belongs_to :advisory
  belongs_to :fix_pull_request, optional: true
  has_many :events, -> { order(:occurred_at) }, class_name: "FindingEvent", dependent: :destroy

  enum :status, {
    open: "open",
    in_pr: "in_pr",
    needs_attention: "needs_attention",
    resolved: "resolved"
  }, validate: true

  validates :locked_version, :detected_at, presence: true
  validates :advisory_id, uniqueness: { scope: :repository_id }

  delegate :ecosystem, to: :advisory

  # Open and not waiting out a cooldown.
  scope :actionable, -> { open.where(held_until: nil).or(open.where(held_until: ..Time.current)) }
  scope :hold_expired, -> { open.where(held_until: ..Time.current) }

  # State changes. Each appends its event: finding_events is the append-only history value
  # reporting reads, so status never changes without one (or, for repeats, without a reason).

  # Seen in the lockfile: new, or back after being resolved. `baseline` marks a backlog found
  # on the repo's first scan, which reports leave out of speed measures.
  def detect!(locked_version, at: Time.current, baseline: false)
    update!(status: "open", locked_version:, detected_at: at, resolved_at: nil, reason: nil, baseline:, held_until: nil)
    record_event!(:detected, at:, locked_version:, sources: advisory.sources)
  end

  # Gone from the lockfile.
  def resolve!(at: Time.current)
    update!(status: "resolved", resolved_at: at, held_until: nil)
    record_event!(:resolved, at:)
  end

  # Carried by a Pitcrew PR (kind: :pr_opened or :pr_updated). The event is only for a
  # finding new to this PR; re-publishing the same PR doesn't repeat it.
  def move_to_pr!(pull_request, kind, at: Time.current)
    transaction do
      record_event!(kind, at:, pr: pull_request.number) if !in_pr? || fix_pull_request_id != pull_request.id
      update!(status: "in_pr", fix_pull_request: pull_request, reason: nil, held_until: nil)
    end
  end

  # Needs a human. The reason always updates; the event is only for the change of status.
  def flag!(reason, at: Time.current, **metadata)
    transaction do
      record_event!(:needs_attention, at:, reason:, **metadata) unless needs_attention?
      update!(status: "needs_attention", reason:, held_until: nil)
    end
  end

  # Fixable, but the release is too new. Stays open; the event is only for the first hold.
  def hold!(until_time, at: Time.current)
    transaction do
      record_event!(:held, at:, until: until_time.iso8601) if held_until.nil?
      update!(held_until: until_time)
    end
  end

  # No longer a reason to wait (ruby-advisory-db listed it, or it was rated higher).
  def release!
    update!(held_until: nil)
  end

  # Its PR merged. Status stays in_pr until the next scan sees the new lockfile.
  def merged!(pull_request)
    record_event!(:merged, at: pull_request.merged_at, pr: pull_request.number)
  end

  private

  def record_event!(kind, at:, **metadata)
    events.create!(kind:, occurred_at: at, metadata:)
  end
end
