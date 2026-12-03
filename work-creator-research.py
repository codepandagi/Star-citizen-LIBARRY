import json, urllib.request, pathlib, concurrent.futures
p=pathlib.Path('sources/creators');p.mkdir(exist_ok=True)
def get(bvid):
 try:
  req=urllib.request.Request('https://api.bilibili.com/x/web-interface/view?bvid='+bvid,headers={'User-Agent':'Mozilla/5.0','Referer':'https://www.bilibili.com/'})
  with urllib.request.urlopen(req,timeout=20) as r: x=json.load(r)
  (p/(bvid+'.json')).write_text(json.dumps(x,ensure_ascii=False),encoding='utf-8')
  print(bvid,x.get('code'),x.get('data',{}).get('owner'),flush=True)
 except Exception as e:print(bvid,str(e),flush=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:list(pool.map(get,['BV1w4pveQELK','BV1br4EzHEDs','BV1ee4y1J7JX']))
