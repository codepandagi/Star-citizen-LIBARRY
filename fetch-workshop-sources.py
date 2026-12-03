import json,pathlib,urllib.request,concurrent.futures
root=pathlib.Path('.');cache=root/'sources/blueprint-details';cache.mkdir(exist_ok=True)
pages=[root/'sources/blueprints.json']+[root/f'sources/blueprints-{n}.json' for n in range(2,18)]
rows=[x for f in pages for x in json.loads(f.read_text(encoding='utf-8-sig'))['data']]
todo=[x for x in rows if not (cache/(x['uuid']+'.json')).exists()]
print('blueprint details remaining',len(todo),flush=True)
def get(x):
 for attempt in range(3):
  try:
   with urllib.request.urlopen(urllib.request.Request(x['link'],headers={'User-Agent':'DSA-Archive/1.0'}),timeout=35) as r:d=json.load(r)
   if d['data']['uuid']!=x['uuid']:raise ValueError('identity')
   if d['data'].get('version',d['data'].get('game_version'))!='4.10.2-LIVE.12881860':raise ValueError('version')
   (cache/(x['uuid']+'.json')).write_text(json.dumps(d,ensure_ascii=False),encoding='utf-8');return 1
  except Exception:
   if attempt==2:return 0
done=0
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
 for n,result in enumerate(pool.map(get,todo)):
  done+=result
  if n%100==0:print('blueprints',n+1,'/',len(todo),'success',done,flush=True)
vendor='https://unpkg.com/html2canvas@1.4.1/dist/html2canvas.min.js'
with urllib.request.urlopen(vendor,timeout=40) as r:(root/'public/snapshot-vendor.js').write_bytes(r.read())
with urllib.request.urlopen('https://unpkg.com/html2canvas@1.4.1/LICENSE',timeout=40) as r:(root/'sources/html2canvas-LICENSE.txt').write_bytes(r.read())
print('complete cache',len(list(cache.glob('*.json'))),'/',len(rows),'snapshot vendor cached',flush=True)
