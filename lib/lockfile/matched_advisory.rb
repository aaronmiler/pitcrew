module Lockfile
  # A GitHub-only advisory, shaped like bundler-audit's: `id` is the advisory's source id.
  class MatchedAdvisory
    attr_reader :id, :patched_versions

    def initialize(id:, patched_versions:)
      @id = id
      @patched_versions = patched_versions
    end
  end
end
