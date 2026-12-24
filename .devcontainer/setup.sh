#!/usr/bin/env bash
# Runs once when the dev container is created (devcontainer.json's postCreateCommand):
# ImageMagick 7 (Debian ships 6, and the preview tools need `magick`), shellcheck and pipx
# for the linters, the pinned npm tools, and the site's gems.
set -euo pipefail

# ImageMagick 7's portable Linux build, pinned by version and checksum.
im_version=7.1.2-38
im_sha256=a9be9e5cffddb10d037efa72929cc2f165d01d40efceb783855493eff307ebcd
im_name="ImageMagick-${im_version}-portable-Q16-HDRI-linux-x64"
tmp="$(mktemp -d)"
curl -sSfL -o "$tmp/im.tar.xz" "https://github.com/ImageMagick/ImageMagick/releases/download/${im_version}/${im_name}.tar.xz"
echo "${im_sha256}  $tmp/im.tar.xz" | sha256sum -c -
sudo mkdir -p /opt/imagemagick
sudo tar -xJf "$tmp/im.tar.xz" -C /opt/imagemagick --strip-components=1
sudo ln -sf /opt/imagemagick/bin/magick /usr/local/bin/magick
rm -rf "$tmp"
magick --version | head -n 1

sudo apt-get update -qq
sudo apt-get install -y -qq shellcheck pipx

npm ci
(cd site && bundle install)
