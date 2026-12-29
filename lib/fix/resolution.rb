module Fix
  # What Fix::Resolve left in the checkout: the updated lockfile, and the findings it held back.
  class Resolution
    attr_reader :lockfile, :held

    def initialize(lockfile:, held:)
      @lockfile = lockfile
      @held = held
    end
  end
end
