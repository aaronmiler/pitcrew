class AddCooldown < ActiveRecord::Migration[8.1]
  # Low and medium GitHub-only advisories wait until their fix release is this old.
  def change
    add_column :settings, :cooldown_days, :integer, default: 5, null: false
    add_column :findings, :held_until, :datetime
  end
end
