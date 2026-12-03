import urllib.request,json,pathlib,concurrent.futures
mids=[27976358,3461580127734560,57234212]
def get(mid):
 try:
  url=f'https://api.bilibili.com/x/web-interface/card?mid={mid}'
  with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0','Referer':'https://www.bilibili.com/'}),timeout=20) as r:x=json.load(r)
  pathlib.Path(f'sources/creators/card-{mid}.json').write_text(json.dumps(x,ensure_ascii=False),encoding='utf-8')
  print(mid,x.get('code'),{k:x.get('data',{}).get('card',{}).get(k) for k in ['mid','name','face']},flush=True)
 except Exception as e:print(mid,str(e),flush=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as p:list(p.map(get,mids))
