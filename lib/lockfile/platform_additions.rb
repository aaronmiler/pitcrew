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

    # Specs new to a gem that still has every platform it had before. A gem that swapped
    # platforms is left as the resolver wrote it.
    def added_variants
      had = specs(@before).group_by { |name, _platform| name }
      specs(@after).group_by { |name, _platform| name }.flat_map do |name, variants|
        next [] unless had[name]

        old_platforms = had[name].map { |_name, platform| platform }
        new_platforms = variants.map { |_name, platform| platform }
        next [] unless (old_platforms - new_platforms).empty?

        variants - had[name]
      end
    end

    # Gems the resolve introduced that nothing left depends on.
    def orphans(dropped)
      known = specs(@before).map { |name, _platform| name }
      needed = dependencies(without(dropped))
      specs(@after).reject { |name, _platform| known.include?(name) || needed.include?(name) }
    end

    # [name, platform] pairs; platform is nil for the generic platform.
    def specs(content)
      content.lines.filter_map do |line|
        match = line.match(SPEC)
        [match[1], match[3]] if match
      end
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
