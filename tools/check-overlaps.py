#!/usr/bin/env python3
"""Report OSM ids claimed by more than one dispatch brief or per-building module."""
import re, glob, collections
own = collections.defaultdict(set)
for f in glob.glob('research/dispatch/*/*.md') + glob.glob('src/world/b/*/*.js') + glob.glob('src/world/shopblocks/*.js'):
    if '/_' in f: continue
    txt = open(f).read()
    m = re.search(r'replaces[^\n]*?(\[[^\]]*\])', txt)
    if not m: continue
    key = re.sub(r'^(research/dispatch/|src/world/b/|src/world/)', '', f).rsplit('.', 1)[0]
    for i in re.findall(r"['\"`]([wr]\d{5,})['\"`]", m.group(1)): own[i].add(key)
bad = 0
for i, v in sorted(own.items()):
    slugs = {x.split('/')[-1] for x in v}
    if len(slugs) > 1: print(i, sorted(v)); bad += 1
print(f'{bad} overlapping ids')
