#!/usr/bin/env python3
"""Tiny client for the Blender MCP add-on socket (localhost:9876).
usage: bmcp.py <command_type> [json_params]   e.g. bmcp.py get_scene_info
       bmcp.py exec <file.py>                 run a bpy script inside the live Blender"""
import json, socket, sys
def call(cmd, params=None, port=9876, timeout=600):
    s = socket.create_connection(("127.0.0.1", port), timeout=timeout)
    s.sendall(json.dumps({"type": cmd, "params": params or {}}).encode())
    buf = b""
    while True:
        chunk = s.recv(1 << 20)
        if not chunk: break
        buf += chunk
        try: return json.loads(buf.decode())
        except json.JSONDecodeError: continue
    return json.loads(buf.decode())
if __name__ == "__main__":
    if sys.argv[1] == "exec":
        r = call("execute_code", {"code": open(sys.argv[2]).read()})
    else:
        r = call(sys.argv[1], json.loads(sys.argv[2]) if len(sys.argv) > 2 else {})
    print(json.dumps(r, indent=1)[:4000])
