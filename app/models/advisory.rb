class Advisory < ApplicationRecord
  SEVERITIES = %w[none low medium high critical].freeze

  has_many :findings, dependent: :restrict_with_exception

  enum :ecosystem, { rubygems: "rubygems", npm: "npm" }, validate: true

  validates :package_name, :source_id, :first_seen_at, presence: true
  validates :source_id, uniqueness: { scope: %i[ecosystem package_name] }
  validates :cve, uniqueness: { scope: %i[ecosystem package_name] }, allow_nil: true
  validates :ghsa, uniqueness: { scope: %i[ecosystem package_name] }, allow_nil: true

  # Listed by GitHub and not (yet) by ruby-advisory-db.
  scope :github_only, -> { rubygems.where(rubysec_seen_at: nil, withdrawn_at: nil).where.not(github_seen_at: nil) }

  # Which databases have it.
  def sources
    { "ruby-advisory-db" => rubysec_seen_at, "github" => github_seen_at }.compact.keys
  end

  # The higher of the two sources'; nil when neither rates it.
  def severity
    [criticality, github_severity].compact.max_by { SEVERITIES.index(it) || -1 }
  end

  # Unrated counts as urgent, so nothing serious waits by accident.
  def urgent?
    !%w[none low medium].include?(severity)
  end

  # Can wait out the cooldown: not urgent, and only GitHub has it, so `bundle audit` won't
  # fail a deploy over it yet.
  def holdable?
    rubysec_seen_at.nil? && github_seen_at.present? && !urgent?
  end

  # The id people recognize: CVE first, then GHSA, then the source's own id.
  def identifier
    cve.presence || ghsa.presence || source_id
  end
end
