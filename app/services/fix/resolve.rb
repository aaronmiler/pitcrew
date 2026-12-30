module Fix
  # Runs the resolver sidecar against a checkout: every vulnerable gem (plus its exact-pin
  # family) at --patch, re-audit, --minor for what's left. Findings that can wait (low or
  # medium, only on GitHub) get the same two levels in a second round under Bundler's
  # cooldown, so only releases at least Setting.cooldown_days old are picked. Then
  # kept-current gems still behind, with no level flag (the newest the Gemfile allows).
  # `bundle lock` exits 0 even when it changed nothing, so the re-audit decides, never the
  # exit code. Leaves the result in the checkout and returns a Fix::Resolution.
  #   findings: what this run may fix; the ones that can wait are picked from these
  #   ignore:   advisories to leave alone (the repo's ignore list + needs_attention findings)
  #   behind:   { gem => latest } kept-current gems behind on the default branch
  #   token:    the installation token, for private github: gem sources
  class Resolve < ApplicationService
    LEVELS = %i[patch minor].freeze
    # The first with cooldown is 4.0.13. Keep in step with Dockerfile.resolver.
    COOLDOWN_BUNDLER = "4.1.4".freeze
    BUNDLED_WITH = /\n+BUNDLED WITH\n[^\n]*\n?/

    def call(repository:, dir:, ruby_minor:, findings:, ignore:, behind:, token:)
      @repository = repository
      @dir = dir
      @ruby_minor = ruby_minor
      @env = credentials(token)
      @ignore = ignore
      @days = Setting.current.cooldown_days
      waiting = @days.positive? ? findings.select { it.advisory.holdable? } : []

      upgrade(ignore: ignore + waiting.map { it.advisory.identifier })
      cool_down(waiting) if waiting.any?
      held = hold(waiting)

      still_behind = behind_in(lockfile, behind)
      run(still_behind, :latest) if still_behind.any?
      Resolution.new(lockfile:, held:)
    end

    private

    def lockfile
      @dir.join("Gemfile.lock").read
    end

    def write(content)
      @dir.join("Gemfile.lock").write(content)
    end

    # --patch, then --minor for what's still flagged. `only` narrows it to those findings.
    def upgrade(ignore:, only: nil, env: @env)
      LEVELS.each do |level|
        remaining = flagged(ignore:, only:)
        break if remaining.empty?

        run(remaining.map { it.gem.name }, level, env:)
      end
    end

    def flagged(ignore:, only: nil)
      results = Lockfile::Audit.call(content: lockfile, ignore:)
      return results unless only

      wanted = only.map { [it.advisory.package_name, it.advisory.source_id] }
      results.select { wanted.include?([it.gem.name, it.advisory.id]) }
    end

    # A lockfile's BUNDLED WITH would switch back to an older Bundler, which ignores the
    # cooldown, so the version is forced; the original section is put back afterwards. If
    # something too new got through anyway, the round is thrown away and they stay held.
    def cool_down(waiting)
      before = lockfile
      env = @env.merge("BUNDLE_VERSION" => COOLDOWN_BUNDLER, "BUNDLE_COOLDOWN" => @days.to_s)
      upgrade(ignore: @ignore, only: waiting, env:)

      if Lockfile::Versions.changes(before, lockfile).empty?
        write(before) # whatever else the newer Bundler rewrote isn't ours to commit
      elsif too_new?(before, lockfile)
        Rails.logger.error("[Fix::Resolve] #{@repository.full_name}: cooldown not applied; does the Ruby #{@ruby_minor} resolver have Bundler #{COOLDOWN_BUNDLER}?")
        write(before)
      else
        write(tidy(before, lockfile))
      end
    end

    # Undoes what the newer Bundler changes beyond versions.
    def tidy(before, after)
      tidied = Lockfile::PlatformAdditions.new(before:, after:).remove
      original = before[BUNDLED_WITH].to_s
      tidied.match?(BUNDLED_WITH) ? tidied.sub(BUNDLED_WITH) { original } : tidied
    end

    def too_new?(before, after)
      Lockfile::Versions.changes(before, after).any? do |change|
        released_at = releases(change.name)[change.to]
        released_at && released_at > @days.days.ago
      end
    end

    # A finding still flagged is held only if an upgrade without the cooldown would clear
    # it; otherwise it's blocked like any other (Fix::Analyze says why).
    def hold(waiting)
      stuck = still_flagged_among(waiting)
      return [] if stuck.empty?

      snapshot = lockfile
      upgrade(ignore: @ignore, only: stuck, env: @env.merge("BUNDLE_COOLDOWN" => "0"))
      fixable = stuck - still_flagged_among(stuck)
      write(snapshot)
      fixable.map { Held.new(finding: it, until_time: cooled_at(it)) }
    end

    def still_flagged_among(findings)
      keys = flagged(ignore: @ignore, only: findings).map { [it.gem.name, it.advisory.id] }
      findings.select { keys.include?([it.advisory.package_name, it.advisory.source_id]) }
    end

    # When the nearest safe release turns old enough. Unknown, or already past: look again
    # tomorrow.
    def cooled_at(finding)
      tomorrow = 1.day.from_now
      safe = nearest_safe_version(finding)
      return tomorrow unless safe

      released_at = releases(finding.advisory.package_name)[safe.to_s]
      return tomorrow unless released_at

      cooled = released_at + @days.days
      cooled.future? ? cooled : tomorrow
    end

    def nearest_safe_version(finding)
      ranges = finding.advisory.github_ranges.map { Gem::Requirement.new(it.split(",").map(&:strip)) }
      locked = Gem::Version.new(finding.locked_version)
      releases(finding.advisory.package_name).keys.map { Gem::Version.new(it) }
        .select { |version| !version.prerelease? && version > locked && ranges.none? { it.satisfied_by?(version) } }.min
    end

    def releases(name)
      (@releases ||= {})[name] ||= RubygemsReleases.call(name:)
    end

    # One resolver call for the gems plus their exact-pin families.
    def run(gems, level, env: @env)
      targets = Lockfile::Targets.call(content: lockfile, gems:)
      result = Resolver::Client.call(ruby_minor: @ruby_minor, dir: @dir.basename.to_s, gems: targets, level:, env:)
      Rails.logger.warn("[Fix::Resolve] #{@repository.full_name} --#{level}: #{result.stderr.lines.last}") unless result.ok
    end

    def behind_in(content, behind)
      versions = Lockfile::Versions.new(content).versions
      behind.select { |gem, latest| versions[gem] && Gem::Version.new(versions[gem]) < Gem::Version.new(latest) }.keys
    end

    # Gem source credentials, plus the installation token for private github: gem sources.
    def credentials(token)
      env = GemSourceCredential.all.to_h { [it.env_key, it.secret] }
      env["BUNDLE_GITHUB__COM"] ||= "x-access-token:#{token}"
      env
    end
  end
end
