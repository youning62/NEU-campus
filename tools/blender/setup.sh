#!/bin/bash
# One-time setup of the Blender toolchain on a fresh Linux machine/container (run as root).
# Installs Blender 5.2.6 LTS (sha256-checked), Xvfb + Mesa, the Blender MCP server + add-on
# (telemetry off), and the official extensions used by this project.
set -euo pipefail
cd "$(dirname "$0")"
V=5.2.6; D=/opt/blender-$V-linux-x64
if [ ! -x $D/blender ]; then
  cd /tmp
  curl -fsSLO https://download.blender.org/release/Blender5.2/blender-$V-linux-x64.tar.xz
  curl -fsSL https://download.blender.org/release/Blender5.2/blender-$V.sha256 | grep linux-x64.tar.xz | sha256sum -c -
  tar -xf blender-$V-linux-x64.tar.xz -C /opt && rm blender-$V-linux-x64.tar.xz
  ln -sf $D/blender /usr/local/bin/blender
  cd - >/dev/null
fi
command -v Xvfb >/dev/null || { apt-get update -qq && apt-get install -y -qq xvfb libgl1 libegl1 libxkbcommon0 libsm6 libxi6 libxrender1 libxxf86vm1 libxfixes3 >/dev/null; }
command -v uv >/dev/null || pip install -q uv
uv tool install -q mcp-for-blender==2.6.7 || true
blender -b --python install_addon.py 2>&1 | grep "ADDON OK"
# official extensions (extensions.blender.org); hashes are part of the download URLs
for e in "archimesh 44745a86dd472e296e06cd45c511e002a1105512a73" "perspective_match ac7590ae3ccc0f2c00b3574cd14adad80d49eccef2f"; do
  set -- $e
  blender -c extension list 2>/dev/null | grep -q "^  $1 \[installed\]" && continue
  url=$(curl -fsSL https://extensions.blender.org/api/v1/extensions/ | python3 -c "import json,sys;print(next(x['archive_url'] for x in json.load(sys.stdin)['data'] if x['id']=='$1'))")
  curl -fsSL "$url" -o /tmp/$1.zip
  sha256sum /tmp/$1.zip | grep -q "^$2" || { echo "sha mismatch $1"; exit 1; }
  blender -c extension install-file -r user_default --enable /tmp/$1.zip | grep STATUS
done
echo "Blender toolchain ready. Start the MCP-enabled Blender with tools/blender/start-blender-mcp.sh"
