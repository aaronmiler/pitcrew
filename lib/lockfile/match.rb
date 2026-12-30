module Lockfile
  # A locked gem that an advisory applies to, shaped like bundler-audit's UnpatchedGem.
  class Match
    attr_reader :gem, :advisory

    def initialize(gem:, advisory:)
      @gem = gem
      @advisory = advisory
    end
  end
end
