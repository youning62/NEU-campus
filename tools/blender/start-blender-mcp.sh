#!/bin/bash
# Headless Blender GUI (Xvfb + Mesa software GL) with the Blender MCP add-on server on localhost:9876.
export DISABLE_TELEMETRY=true BLENDER_MCP_DISABLE_TELEMETRY=true MCP_DISABLE_TELEMETRY=true
export LIBGL_ALWAYS_SOFTWARE=1
if ! pgrep -f "Xvfb :99" >/dev/null; then Xvfb :99 -screen 0 1600x1000x24 >/tmp/xvfb.log 2>&1 & sleep 2; fi
export DISPLAY=:99
pgrep -f "blender-5.2.6-linux-x64/blender" >/dev/null && { echo "blender already running"; exit 0; }
nohup blender "${1:-}" >/tmp/blender-gui.log 2>&1 &
for i in $(seq 1 60); do (echo > /dev/tcp/127.0.0.1/9876) 2>/dev/null && { echo "MCP server up on 9876"; exit 0; }; sleep 2; done
echo "MCP server did not start; see /tmp/blender-gui.log"; tail -20 /tmp/blender-gui.log; exit 1
