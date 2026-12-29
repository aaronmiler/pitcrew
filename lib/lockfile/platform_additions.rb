module Lockfile
  # The newer Bundler used for the cooldown round also records generic-platform gems
  # ("nokogiri (1.19.7)" beside "nokogiri (1.19.7-arm64-darwin)") that the repo's lockfile
  # didn't have. This takes them back out of its output, with whatever only they needed.
  class PlatformAdditions
    SPEC = /\A {4}(\S+) \(([^-)\s]+)(?:-([^)\s]+))?\)$/
    CHECKSUM = /\A {2}(\S+) \(([^)\s]+)\)/

    def initialize(before:, after:)
      @before = before
      @after = after
    end

    def remove
      dropped = added_variants
      return @after if dropped.empty?

      dropped += orphans(dropped)
      without(dropped)
    end

    private

    # [name, platform] pairs new to a gem that still has every platform it had before. A gem
    # that swapped platforms is left as the resolver wrote it.
    def added_variants
      had = specs(@before).group_by(&:first)
      specs(@after).group_by(&:first).flat_map do |name, variants|
        next [] unless had[name] && (had[name].map(&:last) - variants.map(&:last)).empty?

        variants.map(&:last).difference(had[name].map(&:last)).map { [name, it] }
      end
    end

    # Gems the resolve introduced that nothing left depends on.
    def orphans(dropped)
      known = specs(@before).map(&:first)
      needed = dependencies(without(dropped))
      specs(@after).reject { |name, _| known.include?(name) || needed.include?(name) }
    end

    def specs(content)
      content.lines.filter_map { |line| (match = line.match(SPEC)) && [match[1], match[3]] }
    end

    def dependencies(content)
      content.lines.filter_map { it[/\A {6}(\S+)/, 1] }
    end

    def without(dropped)
      skipping = false
      @after.lines.reject do |line|
        if (match = line.match(SPEC))
          skipping = dropped.include?([match[1], match[3]])
        elsif !line.start_with?(" " * 6)
          skipping = false
        end
        skipping || dropped_checksum?(line, dropped)
      end.join
    end

    def dropped_checksum?(line, dropped)
      match = line.match(CHECKSUM)
      return false unless match && line.include?("sha256=")

      dropped.include?([match[1], match[2].split("-", 2)[1]])
    end
  end
end
