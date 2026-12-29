# When each version of a gem was released, from rubygems.org: { "1.2.3" => Time }. Empty
# when unknown (a private gem, or rubygems.org unavailable).
class RubygemsReleases < ApplicationService
  URL = "https://rubygems.org/api/v1/versions/%s.json".freeze

  def call(name:)
    response = HTTPX.get(format(URL, ERB::Util.url_encode(name)))
    return {} if response.is_a?(HTTPX::ErrorResponse) || response.status != 200

    # One entry per platform: a version is as old as its first one.
    JSON.parse(response.body.to_s).each_with_object({}) do |release, found|
      released_at = Time.iso8601(release["created_at"])
      found[release["number"]] = [found[release["number"]], released_at].compact.min
    end
  end
end
