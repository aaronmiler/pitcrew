module Github
  # One file as GitHub has it (Github::RepoFile).
  class FileContent
    attr_reader :sha, :content

    def initialize(sha:, content:)
      @sha = sha
      @content = content
    end
  end
end
