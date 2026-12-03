import urllib.request,json,pathlib,concurrent.futures
root=pathlib.Path('sources/wikelo');root.mkdir(exist_ok=True)
def get(url,name):
 req=urllib.request.Request(url,headers={'User-Agent':'DSA-Archive/1.0 source verification'})
 with urllib.request.urlopen(req,timeout=55) as r: data=r.read()
 (root/name).write_bytes(data)
 print(name,len(data),data[:100].decode(errors='replace'),flush=True)
 return json.loads(data)
base='https://api.star-citizen.wiki/api/missions?page[size]=100&filter[mission_giver]=Wikelo'
first=get(base,'filtered-1.json')
print('filtered total',first.get('meta',{}).get('total'),flush=True)
pages=[first]
def page(n): return get(base+'&page[number]='+str(n),'filtered-'+str(n)+'.json')
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
 pages+=list(pool.map(page,range(2,first['meta']['last_page']+1)))
missions=[x for p in pages for x in p['data'] if x.get('mission_giver')=='Wikelo' and x.get('released') is True and not x.get('not_for_release') and not x.get('work_in_progress')]
print('released',len(missions),flush=True)
def detail(x):
 name=x['uuid']+'.json';cached=root/name
 if cached.exists(): return json.loads(cached.read_text(encoding='utf-8'))
 for attempt in range(3):
  try: return get(x['link'],name)
  except Exception:
   if attempt==2: raise
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool: records=list(pool.map(detail,missions))
(root/'verified-missions.json').write_text(json.dumps({'source':base,'checked_at':'2026-10-24','data':[r['data'] for r in records]},ensure_ascii=False),encoding='utf-8')
