class AddGithubAdvisorySource < ActiveRecord::Migration[8.1]
  # GitHub's advisory database as a second detection source. Existing advisories all came
  # from ruby-advisory-db.
  def change
    add_column :advisories, :rubysec_seen_at, :datetime
    add_column :advisories, :github_seen_at, :datetime
    add_column :advisories, :github_ranges, :string, array: true, default: [], null: false
    add_column :advisories, :github_severity, :string
    add_column :advisories, :withdrawn_at, :datetime
    add_column :settings, :github_advisories_synced_at, :datetime
    add_column :settings, :github_advisories_changed_at, :datetime

    reversible do |direction|
      direction.up { execute "UPDATE advisories SET rubysec_seen_at = first_seen_at" }
    end
  end
end
