module Github
  # A checked-out branch (Github::Checkout): its head and tree, and the token that read it.
  class WorkingCopy
    attr_reader :head, :tree, :token

    def initialize(head:, tree:, token:)
      @head = head
      @tree = tree
      @token = token
    end

    def inspect
      "#<Github::WorkingCopy head: #{head.inspect}, tree: #{tree.inspect}, token: [FILTERED]>"
    end
  end
end
