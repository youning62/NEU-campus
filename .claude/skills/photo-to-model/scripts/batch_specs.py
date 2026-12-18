"""Spec packs for every brief in research/dispatch/<region>/<slug>.md whose research/buildings/<slug>/ folder does not exist yet
(existing folders are never touched: building agents own them).
Usage (repo root): python3 -I .claude/skills/photo-to-model/scripts/batch_specs.py [skip-slug,skip-slug]
"""
import os,re,subprocess,sys
D='research/dispatch'; skip=set(sys.argv[1].split(',')) | {'site-core'} if len(sys.argv)>1 else {'site-core'}
order=['core/richards-hall','columbus/exp','core/ell-hall','core/dodge-hall','core/hayden-hall','core/churchill-hall','core/curry-student-center',
 'fenway/huntington-497','fenway/wit-555-huntington','fenway/wentworth-quad','columbus/ruggles-station','columbus/international-village','columbus/isec-bridge']
allf=[f'{r}/{f[:-3]}' for r in sorted(os.listdir(D)) if os.path.isdir(f'{D}/{r}') for f in sorted(os.listdir(f'{D}/{r}')) if f.endswith('.md') and not f.startswith('_')]
for k in order+[x for x in allf if x not in order]:
    slug=k.split('/')[1]
    if slug in skip or not os.path.exists(f'{D}/{k}.md'): continue
    t=open(f'{D}/{k}.md').read()
    ids=re.findall(r"'(w\d+|r\d+)'",t) or re.findall(r'`(w\d+|r\d+)`',t) or re.findall(r'\b(w\d{5,})\b',t)
    if not ids: print('noid',slug,flush=True); continue
    # never touch a folder that already exists: a building agent may own it (its spec.md, mapillary/, compares)
    if os.path.exists(f'research/buildings/{slug}'): print('exists',slug,flush=True); continue
    r=subprocess.run([sys.executable,'-I','.claude/skills/photo-to-model/scripts/make_spec.py',ids[0],'--slug',slug,'--per','2'],capture_output=True,text=True)
    print(slug,ids[0],(r.stdout+r.stderr).strip()[-200:],flush=True)
