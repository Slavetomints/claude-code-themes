# frozen_string_literal: true

# Cache busting for the site's CSS and JS: `{{ '/assets/js/app.js' | versioned | relative_url }}`
# gives `/assets/js/app.js?v=` and the start of the file's SHA-256, so a file's URL changes only
# when its content does. Browsers keep what didn't change and fetch what did after a deploy.
# A path to a file that isn't there fails the build rather than shipping a broken link, unless
# it's marked optional (`versioned: true`), for files a build step may not have made yet: then
# it's left plain.

require 'digest'

module Versioned
  # Digests by file and modification time, so `jekyll serve` picks up edits.
  @digests = {}

  class << self
    def digest(file)
      key = [file, File.mtime(file).to_f]
      @digests[key] ||= Digest::SHA256.file(file).hexdigest[0, 10]
    end
  end

  def versioned(path, optional = false)
    site = @context.registers[:site]
    file = File.join(site.source, path.to_s.delete_prefix('/'))
    unless File.file?(file)
      return path if optional

      raise ArgumentError, "versioned: no such file #{path}"
    end

    "#{path}?v=#{Versioned.digest(file)}"
  end
end

Liquid::Template.register_filter(Versioned)
