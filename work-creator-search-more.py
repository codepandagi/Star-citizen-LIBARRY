import json,urllib.request,urllib.parse,pathlib,concurrent.futures
terms=['漓江之滨','UniKhan','神奈川_Official']
def get(term):
 try:
  url='https://api.bilibili.com/x/web-interface/search/type?search_type=bili_user&keyword='+urllib.parse.quote(term)
  with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0','Referer':'https://www.bilibili.com/'}),timeout=15) as r:x=json.load(r)
  pathlib.Path('sources/creators/search-'+terms.index(term).__str__()+'.json').write_text(json.dumps(x,ensure_ascii=False),encoding='utf-8')
  print(term,x.get('code'),[(a.get('mid'),a.get('uname')) for a in x.get('data',{}).get('result',[])][:5],flush=True)
 except Exception as e:print(term,str(e),flush=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:list(pool.map(get,terms))
