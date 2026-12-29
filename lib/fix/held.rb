module Fix
  # A finding whose fix exists but is still cooling down.
  class Held
    attr_reader :finding, :until_time

    def initialize(finding:, until_time:)
      @finding = finding
      @until_time = until_time
    end
  end
end
